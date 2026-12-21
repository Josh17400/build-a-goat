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
}

export declare const GameKit: GameKitPlugin;
