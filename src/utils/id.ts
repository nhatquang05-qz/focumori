let sequence = 0;

/**
 * Generates a collision-resistant local identifier with a domain prefix.
 */
export function createId(prefix: string): string {
  sequence = (sequence + 1) % 1_000_000;
  const timestamp = Date.now().toString(36);
  const counter = sequence.toString(36).padStart(4, '0');
  const random = Math.floor(Math.random() * 0xffffff)
    .toString(36)
    .padStart(5, '0');
  return `${prefix}_${timestamp}_${counter}_${random}`;
}

export function nowIso(): string {
  return new Date().toISOString();
}
