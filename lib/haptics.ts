/**
 * Memicu getaran haptic singkat pada perangkat mobile yang mendukung Vibration API.
 */
export function triggerHaptic(ms = 35): void {
  if (typeof navigator !== "undefined") {
    navigator.vibrate?.(ms);
  }
}
