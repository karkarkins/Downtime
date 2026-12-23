export type ActivityLocation = 'home' | 'anywhere';

/** Roughly how long it takes; 60 means an hour or more. */
export type ActivityMinutes = 10 | 30 | 60;

export type ActivityEnergy = 'low' | 'medium' | 'high';

export type Activity = {
  id: string;
  name: string;
  emoji: string;
  location: ActivityLocation;
  minutes: ActivityMinutes;
  energy: ActivityEnergy;
  /** A tiny way to begin, such as "Read one page". Empty if there isn't one. */
  firstStep: string;
  /** Specific picks, such as shows to watch or friends to call. */
  upNext: string[];
  archived: boolean;
  createdAt: number;
};

/** What prompted a roll. */
export type TriggerSource = 'manual' | 'leaving-work' | 'arrived-home' | 'instagram' | 'tiktok';

export type PausedSource = Extract<TriggerSource, 'instagram' | 'tiktok'>;

export type LogStatus = 'started' | 'done' | 'skipped';

export type LogEntry = {
  id: string;
  activityId: string;
  /** The "up next" item that was suggested with it. */
  pick?: string;
  source: TriggerSource;
  rolledAt: number;
  status: LogStatus;
  completedAt?: number;
};

/** How a pause ended. "ignored" means no button was tapped. */
export type PauseOutcome = 'ignored' | 'started' | 'left' | 'scrolled';

export type PauseEntry = {
  id: string;
  source: PausedSource;
  at: number;
  outcome: PauseOutcome;
};
