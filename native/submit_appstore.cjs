#!/usr/bin/env node
// Submits an already-uploaded Build a GOAT iOS build to App Store Review via the
// App Store Connect REST API v1 (no macOS runner or browser needed).
//
// Env:
//   ASC_KEY_ID      App Store Connect API Key ID
//   ASC_ISSUER_ID   App Store Connect Issuer ID
//   ASC_KEY_P8      Base64-encoded .p8 private key (or raw PEM)
//   APP_BUNDLE_ID   Defaults to com.buildagoat.game
//   APP_VERSION     Marketing version (e.g. 1.0.2)
//   BUILD_NUMBER    CFBundleVersion build number (e.g. 47)
//   WHATS_NEW       Release notes for "What's New in This Version"
//   RELEASE_TYPE    AFTER_APPROVAL (default) or MANUAL
'use strict';

const crypto = require('crypto');

const API = 'https://api.appstoreconnect.apple.com';
const BUNDLE_ID = process.env.APP_BUNDLE_ID || 'com.buildagoat.game';
const VERSION = (process.env.APP_VERSION || '').trim();
const BUILD_NUMBER = (process.env.BUILD_NUMBER || '').trim();
const WHATS_NEW = (process.env.WHATS_NEW || '').trim();
const RELEASE_TYPE = (process.env.RELEASE_TYPE || 'AFTER_APPROVAL').trim();
const CANCEL_PENDING = String(process.env.CANCEL_PENDING || '').toLowerCase() === 'true';

function b64url(buf) {
  return Buffer.from(buf).toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

function loadPrivateKey(raw) {
  const trimmed = raw.trim();
  const pem = trimmed.includes('BEGIN PRIVATE KEY')
    ? trimmed
    : Buffer.from(trimmed.replace(/\s+/g, ''), 'base64').toString('utf8');
  return crypto.createPrivateKey(pem);
}

function makeToken() {
  const keyId = process.env.ASC_KEY_ID;
  const issuerId = process.env.ASC_ISSUER_ID;
  const keyRaw = process.env.ASC_KEY_P8;
  if (!keyId || !issuerId || !keyRaw) {
    throw new Error('Missing ASC_KEY_ID, ASC_ISSUER_ID, or ASC_KEY_P8 environment variables');
  }
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: 'ES256', kid: keyId, typ: 'JWT' }));
  const payload = b64url(JSON.stringify({ iss: issuerId, iat: now, exp: now + 600, aud: 'appstoreconnect-v1' }));
  const signingInput = `${header}.${payload}`;
  const sig = crypto.sign('sha256', Buffer.from(signingInput), {
    key: loadPrivateKey(keyRaw),
    dsaEncoding: 'ieee-p1363',
  });
  return `${signingInput}.${b64url(sig)}`;
}

async function asc(method, path, body) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${makeToken()}`,
      'Content-Type': 'application/json',
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = { raw: text };
  }
  if (!res.ok) {
    const details = json && json.errors
      ? json.errors.map((e) => `${e.status || res.status} ${e.code || ''}: ${e.title || ''} — ${e.detail || ''}`).join('\n  ')
      : text;
    const err = new Error(`ASC ${method} ${path} failed (${res.status}):\n  ${details}`);
    err.status = res.status;
    err.json = json;
    throw err;
  }
  return json;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForBuild(appId, version, buildNum) {
  const qs = new URLSearchParams({
    'filter[app]': appId,
    'filter[preReleaseVersion.version]': version,
    'filter[version]': buildNum,
    include: 'preReleaseVersion',
  });
  for (let attempt = 1; attempt <= 80; attempt++) {
    const res = await asc('GET', `/v1/builds?${qs.toString()}`);
    const build = res.data && res.data[0];
    if (!build) {
      if (attempt >= 60) {
        throw new Error(`Build ${version} (${buildNum}) not found in App Store Connect`);
      }
      console.log(`[${attempt}] Build ${version} (${buildNum}) not visible yet; waiting 30s...`);
      await sleep(30000);
      continue;
    }
    const state = build.attributes.processingState;
    console.log(`[${attempt}] Build ${version} (${buildNum}) id=${build.id} processingState=${state}`);
    if (state === 'VALID') return build;
    if (state === 'FAILED' || state === 'INVALID') {
      throw new Error(`Build ${version} (${buildNum}) failed processing: ${state}`);
    }
    await sleep(30000);
  }
  throw new Error(`Timed out waiting for build ${version} (${buildNum}) to reach VALID state`);
}

async function main() {
  if (!VERSION || !BUILD_NUMBER) {
    throw new Error('APP_VERSION and BUILD_NUMBER are required');
  }
  console.log(`Submitting ${BUNDLE_ID} version ${VERSION} (build ${BUILD_NUMBER})...`);

  // 1. Find App
  const apps = await asc('GET', `/v1/apps?filter[bundleId]=${encodeURIComponent(BUNDLE_ID)}`);
  const app = apps.data && apps.data[0];
  if (!app) throw new Error(`App not found for bundleId=${BUNDLE_ID}`);
  console.log(`App: ${app.attributes.name} (id=${app.id})`);

  // 2. Wait for Build to finish processing & ensure export compliance is set
  const build = await waitForBuild(app.id, VERSION, BUILD_NUMBER);
  if (build.attributes.usesNonExemptEncryption === null || build.attributes.usesNonExemptEncryption === undefined) {
    console.log('Setting export compliance usesNonExemptEncryption=false on build...');
    await asc('PATCH', `/v1/builds/${build.id}`, {
      data: { type: 'builds', id: build.id, attributes: { usesNonExemptEncryption: false } },
    });
  }

  // 2b. Optionally cancel an existing WAITING_FOR_REVIEW submission so we can replace it
  const extraItemsToCarry = [];
  if (CANCEL_PENDING) {
    const pendingSubs = await asc(
      'GET',
      `/v1/apps/${app.id}/reviewSubmissions?filter[platform]=IOS&filter[state]=WAITING_FOR_REVIEW`
    );
    for (const oldSub of pendingSubs.data || []) {
      console.log(`Found WAITING_FOR_REVIEW submission id=${oldSub.id}; inspecting items before canceling...`);
      try {
        const oldItems = await asc('GET', `/v1/reviewSubmissions/${oldSub.id}/items`);
        for (const it of oldItems.data || []) {
          const rels = it.relationships || {};
          for (const rk of Object.keys(rels)) {
            if (rk === 'reviewSubmission' || rk === 'appStoreVersion') continue;
            const d = rels[rk] && rels[rk].data;
            if (d && d.id && d.type) extraItemsToCarry.push({ relKey: rk, data: { type: d.type, id: d.id } });
          }
        }
      } catch (e) {
        console.warn('Could not read items from old submission:', e.message);
      }
      console.log(`Canceling reviewSubmission id=${oldSub.id}...`);
      await asc('PATCH', `/v1/reviewSubmissions/${oldSub.id}`, {
        data: { type: 'reviewSubmissions', id: oldSub.id, attributes: { canceled: true } },
      });
    }
    if ((pendingSubs.data || []).length) {
      // Wait for App Store Connect to flip the version back to an editable state
      for (let w = 1; w <= 12; w++) {
        await sleep(5000);
        const check = await asc(
          'GET',
          `/v1/apps/${app.id}/appStoreVersions?filter[platform]=IOS&filter[appStoreState]=PREPARE_FOR_SUBMISSION,DEVELOPER_REJECTED,REJECTED,METADATA_REJECTED,INVALID_BINARY`
        );
        if (check.data && check.data.length) {
          console.log(`Editable version ready after ${w * 5}s: ${check.data[0].attributes.versionString} (${check.data[0].attributes.appStoreState})`);
          break;
        }
        console.log(`[${w}] Waiting for canceled version to become editable...`);
      }
    }
  }

  // 3. Find editable iOS App Store Version or create a new one
  const editableStates = 'PREPARE_FOR_SUBMISSION,DEVELOPER_REJECTED,REJECTED,METADATA_REJECTED,INVALID_BINARY';
  const versions = await asc(
    'GET',
    `/v1/apps/${app.id}/appStoreVersions?filter[platform]=IOS&filter[appStoreState]=${editableStates}`
  );
  let ver = versions.data && versions.data[0];
  if (ver) {
    console.log(`Reusing editable version id=${ver.id} (${ver.attributes.versionString}, state=${ver.attributes.appStoreState})`);
    const patchAttrs = {};
    if (ver.attributes.versionString !== VERSION) patchAttrs.versionString = VERSION;
    if (ver.attributes.releaseType !== RELEASE_TYPE) patchAttrs.releaseType = RELEASE_TYPE;
    if (Object.keys(patchAttrs).length) {
      const updated = await asc('PATCH', `/v1/appStoreVersions/${ver.id}`, {
        data: { type: 'appStoreVersions', id: ver.id, attributes: patchAttrs },
      });
      ver = updated.data;
    }
  } else {
    console.log(`Creating new iOS App Store version ${VERSION}...`);
    const created = await asc('POST', '/v1/appStoreVersions', {
      data: {
        type: 'appStoreVersions',
        attributes: {
          platform: 'IOS',
          versionString: VERSION,
          releaseType: RELEASE_TYPE,
        },
        relationships: {
          app: { data: { type: 'apps', id: app.id } },
        },
      },
    });
    ver = created.data;
    console.log(`Created version id=${ver.id} (${ver.attributes.versionString})`);
  }

  // 4. Attach Build to Version
  console.log(`Attaching build ${build.id} to version ${ver.id}...`);
  await asc('PATCH', `/v1/appStoreVersions/${ver.id}/relationships/build`, {
    data: { type: 'builds', id: build.id },
  });

  // 5. Update What's New on existing localizations (preserves all other metadata/screenshots)
  if (WHATS_NEW) {
    const locs = await asc('GET', `/v1/appStoreVersions/${ver.id}/appStoreVersionLocalizations`);
    for (const loc of locs.data || []) {
      console.log(`Updating whatsNew for locale ${loc.attributes.locale} (id=${loc.id})...`);
      await asc('PATCH', `/v1/appStoreVersionLocalizations/${loc.id}`, {
        data: {
          type: 'appStoreVersionLocalizations',
          id: loc.id,
          attributes: { whatsNew: WHATS_NEW },
        },
      });
    }
  }

  // 6. Reuse or create a READY_FOR_REVIEW reviewSubmission container
  const existingSubs = await asc(
    'GET',
    `/v1/apps/${app.id}/reviewSubmissions?filter[platform]=IOS&filter[state]=READY_FOR_REVIEW&include=items`
  );
  let sub = existingSubs.data && existingSubs.data[0];
  let alreadyHasVersion = false;
  if (sub) {
    console.log(`Reusing READY_FOR_REVIEW submission id=${sub.id}`);
    const items = await asc('GET', `/v1/reviewSubmissions/${sub.id}/items?include=appStoreVersion`);
    alreadyHasVersion = (items.data || []).some(
      (it) => it.relationships && it.relationships.appStoreVersion && it.relationships.appStoreVersion.data && it.relationships.appStoreVersion.data.id === ver.id
    );
  } else {
    const createdSub = await asc('POST', '/v1/reviewSubmissions', {
      data: {
        type: 'reviewSubmissions',
        attributes: { platform: 'IOS' },
        relationships: { app: { data: { type: 'apps', id: app.id } } },
      },
    });
    sub = createdSub.data;
    console.log(`Created reviewSubmission id=${sub.id}`);
  }

  if (!alreadyHasVersion) {
    console.log(`Adding appStoreVersion ${ver.id} to reviewSubmission ${sub.id}...`);
    await asc('POST', '/v1/reviewSubmissionItems', {
      data: {
        type: 'reviewSubmissionItems',
        relationships: {
          reviewSubmission: { data: { type: 'reviewSubmissions', id: sub.id } },
          appStoreVersion: { data: { type: 'appStoreVersions', id: ver.id } },
        },
      },
    });
  }

  for (const extra of extraItemsToCarry) {
    try {
      console.log(`Carrying forward ${extra.relKey} (${extra.data.id}) onto reviewSubmission ${sub.id}...`);
      await asc('POST', '/v1/reviewSubmissionItems', {
        data: {
          type: 'reviewSubmissionItems',
          relationships: {
            reviewSubmission: { data: { type: 'reviewSubmissions', id: sub.id } },
            [extra.relKey]: { data: extra.data },
          },
        },
      });
    } catch (e) {
      console.warn(`Note: could not carry ${extra.relKey} (${extra.data.id}):`, e.message);
    }
  }

  // 7. Submit to App Review
  console.log(`Submitting reviewSubmission ${sub.id} to App Review...`);
  const submitted = await asc('PATCH', `/v1/reviewSubmissions/${sub.id}`, {
    data: {
      type: 'reviewSubmissions',
      id: sub.id,
      attributes: { submitted: true },
    },
  });
  console.log(
    `SUCCESS: ${BUNDLE_ID} ${VERSION} (${BUILD_NUMBER}) submitted! ` +
    `submissionId=${submitted.data.id} state=${submitted.data.attributes.state}`
  );
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
