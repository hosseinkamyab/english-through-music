import type { LyricLine } from '../types/song';

export interface LocalLyricsPayload {
  lines: LyricLine[];
  dictionary: Record<string, string>;
}

const STORAGE_PREFIX = 'etm_local_lyrics_v1_';

export const SAMPLE_CUSTOM_LYRICS_JSON = JSON.stringify(
  {
    dictionary: {
      hello: 'سلام',
      world: 'دنیا',
      music: 'موسیقی',
      helps: 'کمک می‌کند',
      us: 'به ما',
      learn: 'یاد بگیریم',
    },
    lines: [
      {
        id: 'line-1',
        start: 1.0,
        end: 4.5,
        english: 'Hello world, music helps us learn',
        persian: 'سلام دنیا، موسیقی به ما کمک می‌کند یاد بگیریم',
        words: [
          { text: 'Hello', start: 1.0, end: 1.5 },
          { text: 'world,', start: 1.5, end: 2.1 },
          { text: 'music', start: 2.1, end: 2.7 },
          { text: 'helps', start: 2.7, end: 3.3 },
          { text: 'us', start: 3.3, end: 3.8 },
          { text: 'learn', start: 3.8, end: 4.5 },
        ],
      },
    ],
  },
  null,
  2
);

/**
 * Validates and parses a JSON string containing local-only lyrics and word timings.
 * Never sends data anywhere; intended for local browser testing only.
 */
export function parseLocalLyricsJson(rawJson: string): LocalLyricsPayload {
  const parsed: unknown = JSON.parse(rawJson);
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('JSON must be an object with a "lines" array.');
  }

  const record = parsed as Record<string, unknown>;
  if (!Array.isArray(record.lines) || record.lines.length === 0) {
    throw new Error('The "lines" field must be a non-empty array.');
  }

  const validatedLines: LyricLine[] = record.lines.map((item, idx) => {
    if (!item || typeof item !== 'object') {
      throw new Error(`Line #${idx + 1} must be an object.`);
    }
    const lineObj = item as Record<string, unknown>;
    if (
      typeof lineObj.english !== 'string' ||
      typeof lineObj.persian !== 'string' ||
      typeof lineObj.start !== 'number' ||
      typeof lineObj.end !== 'number' ||
      !Array.isArray(lineObj.words)
    ) {
      throw new Error(
        `Line #${idx + 1} requires english, persian, start, end, and words[].`
      );
    }

    const words = lineObj.words.map((w, wIdx) => {
      if (!w || typeof w !== 'object') {
        throw new Error(`Line #${idx + 1}, word #${wIdx + 1} must be an object.`);
      }
      const wObj = w as Record<string, unknown>;
      if (
        typeof wObj.text !== 'string' ||
        typeof wObj.start !== 'number' ||
        typeof wObj.end !== 'number'
      ) {
        throw new Error(
          `Line #${idx + 1}, word #${wIdx + 1} requires text, start, and end.`
        );
      }
      return {
        text: wObj.text,
        start: wObj.start,
        end: wObj.end,
        meaningFa: typeof wObj.meaningFa === 'string' ? wObj.meaningFa : undefined,
      };
    });

    return {
      id: typeof lineObj.id === 'string' ? lineObj.id : `local-${idx + 1}`,
      start: lineObj.start,
      end: lineObj.end,
      english: lineObj.english,
      persian: lineObj.persian,
      words,
    };
  });

  const dictionary: Record<string, string> = {};
  if (record.dictionary && typeof record.dictionary === 'object') {
    for (const [key, value] of Object.entries(
      record.dictionary as Record<string, unknown>
    )) {
      if (typeof value === 'string') {
        dictionary[key.toLowerCase()] = value;
      }
    }
  }

  return { lines: validatedLines, dictionary };
}

export function loadLocalLyricsForSong(songKey: string): LocalLyricsPayload | null {
  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${songKey}`);
    if (!raw) {
      return null;
    }
    return parseLocalLyricsJson(raw);
  } catch {
    return null;
  }
}

export function saveLocalLyricsForSong(
  songKey: string,
  payload: LocalLyricsPayload
): void {
  window.localStorage.setItem(`${STORAGE_PREFIX}${songKey}`, JSON.stringify(payload));
}

export function clearLocalLyricsForSong(songKey: string): void {
  window.localStorage.removeItem(`${STORAGE_PREFIX}${songKey}`);
}
