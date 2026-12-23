import { requireOptionalNativeModule, type NativeModule } from 'expo';

export type PauseStatus = {
  /** Milliseconds since 1970; 0 if no pass was ever given. */
  passExpiresAt: number;
  /** When the Shortcuts automation last ran for this app; 0 if never. */
  lastRunAt: number;
};

declare class DowntimePauseModule extends NativeModule<{ onPauseRequested: () => void }> {
  isSupported(): boolean;
  takePendingPause(): string | null;
  grantPass(source: string, seconds: number): void;
  getStatus(source: string): PauseStatus;
}

/** Null on web, in tests, and anywhere else without the iPhone build. */
export default requireOptionalNativeModule<DowntimePauseModule>('DowntimePause');
