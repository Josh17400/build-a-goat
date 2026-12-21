# Build a GOAT — Leaderboards Setup (Apple Game Center + Supabase)

Build a GOAT uses a **hybrid leaderboard** architecture:

1. **Apple Game Center (`GameKit`)** provides automatic iOS profile identity (`teamPlayerID` + `displayName`) and Apple's native Global Leaderboards (`com.buildagoat.game.lb.goat_pro`, `com.buildagoat.game.lb.goat_hof`).
2. **Supabase** powers the in-app Global Leaderboard (with Build a GOAT SVG avatars, archetypes, rings & MVPs), **Find Friends** (search by Game Center display name or 6-character Friend Code), and **Private Friend Leaderboards** (custom leagues joinable by 6-character invite code).

---

## Step 1: Apple Developer & App Store Connect (Game Center)

1. **Apple Developer Portal** (`developer.apple.com` → Identifiers → `com.buildagoat.game`):
   - Enable the **Game Center** capability (already enabled in `native/ios/App/App/App.entitlements`).
   - Regenerate/re-download your provisioning profile if using manual profiles.
2. **App Store Connect** (`appstoreconnect.apple.com` → Build a GOAT → Services → Game Center → Leaderboards → **+**):
   - Create two **Classic** (All-Time, High to Low, Integer) leaderboards:
     - **ID:** `com.buildagoat.game.lb.goat_pro` — Name: `All-Time GOAT Score (Pro)`
     - **ID:** `com.buildagoat.game.lb.goat_hof` — Name: `All-Time GOAT Score (Hall of Fame)`
   - Attach both leaderboards to your next iOS version in App Store Connect.

---

## Step 2: Supabase Project Setup (Free Tier)

1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor → New Query**, paste the full contents of `supabase/schema.sql`, and click **Run**.
3. Go to **Project Settings → API** and copy:
   - **Project URL** (`https://xxxxx.supabase.co`)
   - **anon / public key** (`eyJ...` or `sb_publishable_...`)
4. Paste both values into `PLAT_IDS` in `src/js/platform/platform.js`:
   ```js
   supabaseUrl:'https://YOUR_PROJECT.supabase.co',
   supabaseAnonKey:'YOUR_ANON_KEY',
   ```
5. Rebuild `index.html`:
   ```bash
   node tools/build.cjs
   ```

---

## Local Testing (`?dev=1`)

Before connecting a live Supabase project, open `index.html?dev=1` in any browser to test the complete Global Leaderboard, Find Friends, Friend Requests, and Private Leagues UI using built-in simulated players and local mock state.
