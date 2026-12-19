import * as Speech from 'expo-speech';

const lastSpokenAt: Record<string, number> = {};
const COOLDOWN_MS = 30000; // 30s duplicate suppression

export function speakSafetyAlert(alertKey: string, message: string, enabled = true): boolean {
  if (!enabled) return false;
  const now = Date.now();
  if (lastSpokenAt[alertKey] && now - lastSpokenAt[alertKey] < COOLDOWN_MS) {
    return false;
  }
  lastSpokenAt[alertKey] = now;
  Speech.speak(message, {
    language: 'en-IN',
    rate: 0.95,
    pitch: 1.0,
  });
  return true;
}
