// ---------- start: a fresh player (or the saved creator build), then the first screen ----------
// This runs before the platform file below it has loaded: code the first screen reaches must not need Plat.
S=newPlayer();bootSave();if(typeof initAppRoute==='function')initAppRoute();render();if(typeof bootUnleashedSplash==='function')bootUnleashedSplash();
