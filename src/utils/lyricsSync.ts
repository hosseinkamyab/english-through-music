import type { LyricLine, WordTiming } from '../types/song';

export interface ActiveSyncPosition {
  lineIndex: number;
  wordIndex: number;
}

/**
 * Normalizes an English word token for dictionary lookups by stripping
 * surrounding punctuation and converting to lowercase.
 */
export function normalizeWordKey(word: string): string {
  return word
    .toLowerCase()
    .replace(/^[^a-z0-9']+|[^a-z0-9']+$/gi, '');
}

/**
 * Finds the active lyric line and active word index for a given playback time.
 * Keeps the current line selected briefly between words so highlighting feels steady.
 */
export function findActivePosition(
  lines: LyricLine[],
  currentTime: number
): ActiveSyncPosition {
  if (lines.length === 0 || Number.isNaN(currentTime) || currentTime < 0) {
    return { lineIndex: -1, wordIndex: -1 };
  }

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (currentTime >= line.start && currentTime <= line.end) {
      let wordIndex = -1;
      for (let w = 0; w < line.words.length; w += 1) {
        const word = line.words[w];
        if (currentTime >= word.start && currentTime <= word.end) {
          wordIndex = w;
          break;
        }
      }
      return { lineIndex: i, wordIndex };
    }
  }

  return { lineIndex: -1, wordIndex: -1 };
}

/**
 * Looks up a Persian meaning for a tapped word, preferring word-level context
 * overrides before falling back to the song dictionary.
 */
export function lookupWordMeaning(
  word: WordTiming,
  songDictionary: Record<string, string>
): string | null {
  if (word.meaningFa && word.meaningFa.trim().length > 0) {
    return word.meaningFa.trim();
  }
  const key = normalizeWordKey(word.text);
  if (!key) {
    return null;
  }
  return songDictionary[key] ?? null;
}

/**
 * Formats seconds into m:ss for playback status indicators.
 */
export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) {
    return '0:00';
  }
  const totalSeconds = Math.floor(seconds);
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}
