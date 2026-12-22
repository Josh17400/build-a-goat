// ---------- what the buttons do: run the rule, then redraw ----------
// The rules (career/, economy/, creator/, save/ ...) change the game and never draw. Each handler here is
// the name a button calls, and the name a saved run's action log replays, so these names are part of the
// save format: never rename one. A handler runs its rule and redraws only when the rule did something.
function chooseSchool(i){enroll(i);render();}
function declare(){enterDraft();render();}
function startNBA(){turnPro();UI().spMsg=null;render();scrollTo(0,0);}
function returnSchool(){stayInSchool();render();}
function toggleDaily(){flipDaily();render();}
function buyPerk(k,d){if(setPerk(k,d))render();}
function setDiff(d){if(chooseDiff(d))render();}
function buyGear(k){if(upgradeGear(k))render();}
function spinEra(){if(rollEra())render();}
function applyArch(i){fillArch(i);render();}
function randomBuild(){fillRandom();render();}
function resumeRun(){const ok=loadRun();render();if(ok)scrollTo(0,0);return ok;}
// leaving the recap for a new player: the finished career's saved copy is no longer needed
function buildAnother(){if(canSave())clearRun();R=Math.random;S=newPlayer();render();scrollTo(0,0);}
function quitRun(){leaveRun();render();scrollTo(0,0);}
function abandonRun(){dropRun();render();scrollTo(0,0);}
// interactive March Madness & NABL Playoffs actions (logged for deterministic save replay)
function mmPlay(){if(mmPlayOne()){render();scrollTo(0,0);}}
function mmSkip(){if(mmSkipAll()){mmFinalize();UI().mmTab=null;startSeq();render();scrollTo(0,0);}}
function mmDone(){if(mmFinalize()){UI().mmTab=null;startSeq();render();scrollTo(0,0);}}
function poPlay(){if(poPlayOne(false)){render();scrollTo(0,0);}}
function poSimSeries(){if(poSimCurSeries()){render();scrollTo(0,0);}}
function poNext(){if(poAdvanceRound()){render();scrollTo(0,0);}}
function poSkip(){if(poSkipAll()){startSeq();render();scrollTo(0,0);}}
function poDone(){if(poFinalize()){startSeq();render();scrollTo(0,0);}}
// college transfer portal actions (logged for deterministic save replay)
function openPortal(){if(enterPortal()){render();scrollTo(0,0);}}
function pickTransfer(i){if(transferTo(i)){render();scrollTo(0,0);}}
function cancelPortal(){if(leavePortal()){render();scrollTo(0,0);}}
