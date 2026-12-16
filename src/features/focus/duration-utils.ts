export const FOCUS_PRESET_MINUTES = [15, 25, 50, 90] as const;

export const MIN_FOCUS_MINUTES = 5;
export const MAX_FOCUS_MINUTES = 180;

export interface DurationValidationResult {
  valid: boolean;
  minutes: number | null;
}

export function validateCustomFocusMinutes(
  rawValue: string | number,
): DurationValidationResult {
  const parsed =
    typeof rawValue === 'number'
      ? rawValue
      : Number(rawValue.trim());

  if (
    !Number.isFinite(parsed) ||
    !Number.isInteger(parsed) ||
    parsed < MIN_FOCUS_MINUTES ||
    parsed > MAX_FOCUS_MINUTES
  ) {
    return { valid: false, minutes: null };
  }

  return { valid: true, minutes: parsed };
}

export function formatTimerSeconds(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function secondsToWholeMinutes(totalSeconds: number): number {
  return Math.max(0, Math.round(totalSeconds / 60));
}
