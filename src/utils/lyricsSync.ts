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
 * Uses half-open intervals [start, end) (inclusive on the final item's end)
 * and prefers the latest-started match when VTT cues touch or slightly overlap.
 */
export function findActivePosition(
  lines: LyricLine[],
  currentTime: number
): ActiveSyncPosition {
  if (lines.length === 0 || Number.isNaN(currentTime) || currentTime < 0) {
    return { lineIndex: -1, wordIndex: -1 };
  }

  for (let i = lines.length - 1; i >= 0; i -= 1) {
    const line = lines[i];
    const isLastLine = i === lines.length - 1;
    const withinLine =
      currentTime >= line.start &&
      (isLastLine ? currentTime <= line.end : currentTime < line.end);

    if (withinLine) {
      let wordIndex = -1;
      for (let w = line.words.length - 1; w >= 0; w -= 1) {
        const word = line.words[w];
        const isLastWord = w === line.words.length - 1;
        const withinWord =
          currentTime >= word.start &&
          (isLastWord ? currentTime <= word.end : currentTime < word.end);
        if (withinWord) {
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
 * Returns the line index that should be displayed in the focused card view:
 * - If a line is currently active, returns it.
 * - Before the first line starts, returns 0 so the learner can preview/jump in.
 * - During gaps between lines, keeps the most recently sung line visible.
 */
export function findDisplayLineIndex(
  lines: LyricLine[],
  currentTime: number
): number {
  if (lines.length === 0) {
    return -1;
  }

  const active = findActivePosition(lines, currentTime);
  if (active.lineIndex >= 0) {
    return active.lineIndex;
  }

  if (Number.isNaN(currentTime) || currentTime < lines[0].start) {
    return 0;
  }

  for (let i = lines.length - 1; i >= 0; i -= 1) {
    if (currentTime >= lines[i].start) {
      return i;
    }
  }

  return 0;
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
