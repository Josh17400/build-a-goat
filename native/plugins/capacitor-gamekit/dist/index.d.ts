export interface GameCenterPlayer {
  playerId: string | null;
  teamPlayerId?: string;
  gamePlayerId?: string;
  displayName?: string;
  alias?: string;
}

export interface GameKitPlugin {
  signIn(): Promise<GameCenterPlayer>;
  submitScore(options: { leaderboardId: string; score: number }): Promise<void>;
  showLeaderboard(options: { leaderboardId: string }): Promise<void>;
  unlockAchievement(options: { achievementId: string; percent?: number }): Promise<void>;
  showAchievements(): Promise<void>;
  requestReview(): Promise<void>;
  cloudGet(options: { key: string }): Promise<{ value: string | null }>;
  cloudPut(options: { key: string; value: string }): Promise<{ synced: boolean }>;
  notifStatus(): Promise<{ status: 'authorized' | 'denied' | 'notDetermined' | 'provisional' }>;
  notifRequest(): Promise<{ granted: boolean; status: string }>;
  notifSchedule(options: { id: string; title?: string; body?: string; delaySec: number }): Promise<{ ok: boolean }>;
  notifCancel(options?: { ids?: string[] }): Promise<{ ok: boolean }>;
  shareContent(options: { text?: string; title?: string; url?: string; imageBase64?: string }): Promise<{ shared: boolean }>;
}

export declare const GameKit: GameKitPlugin;
