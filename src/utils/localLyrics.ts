import type { LyricLine, WordTiming } from '../types/song';

export interface LocalLyricsPayload {
  lines: LyricLine[];
  dictionary: Record<string, string>;
  offsetSeconds?: number;
}

const STORAGE_PREFIX = 'etm_local_lyrics_v1_';
const OFFSET_STORAGE_PREFIX = 'etm_sync_offset_v1_';

export const SAMPLE_CUSTOM_LYRICS_JSON = JSON.stringify(
  {
    offsetSeconds: 0,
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

function parseTimestampToSeconds(raw: string): number {
  const cleaned = raw.trim().replace(',', '.');
  const parts = cleaned.split(':');
  if (parts.length === 3) {
    return Number(parts[0]) * 3600 + Number(parts[1]) * 60 + Number(parts[2]);
  }
  if (parts.length === 2) {
    return Number(parts[0]) * 60 + Number(parts[1]);
  }
  return Number.NaN;
}

function buildWordsFromCueText(
  cueText: string,
  lineStart: number,
  lineEnd: number
): { english: string; words: WordTiming[] } {
  const hasInlineTags = /<\d{1,2}:\d{2}(?::\d{2})?[.,]\d{3}>/.test(cueText);

  if (hasInlineTags) {
    const tokenRegex = /<(\d{1,2}:\d{2}(?::\d{2})?[.,]\d{3})>/g;
    const segments: Array<{ start: number; text: string }> = [];
    let lastIndex = 0;
    let currentTime = lineStart;
    let match: RegExpExecArray | null = tokenRegex.exec(cueText);

    while (match !== null) {
      const textChunk = cueText
        .slice(lastIndex, match.index)
        .replace(/<\/?c[^>]*>/g, '')
        .trim();
      if (textChunk) {
        for (const token of textChunk.split(/\s+/)) {
          segments.push({ start: currentTime, text: token });
        }
      }
      const parsed = parseTimestampToSeconds(match[1]);
      if (Number.isFinite(parsed)) {
        currentTime = parsed;
      }
      lastIndex = tokenRegex.lastIndex;
      match = tokenRegex.exec(cueText);
    }

    const tail = cueText
      .slice(lastIndex)
      .replace(/<\/?c[^>]*>/g, '')
      .trim();
    if (tail) {
      for (const token of tail.split(/\s+/)) {
        segments.push({ start: currentTime, text: token });
      }
    }

    if (segments.length > 0) {
      const words: WordTiming[] = segments.map((seg, idx) => {
        const nextStart =
          idx + 1 < segments.length
            ? Math.max(seg.start + 0.05, segments[idx + 1].start)
            : Math.max(seg.start + 0.1, lineEnd);
        return {
          text: seg.text,
          start: +seg.start.toFixed(3),
          end: +nextStart.toFixed(3),
        };
      });
      return {
        english: words.map((w) => w.text).join(' '),
        words,
      };
    }
  }

  const plain = cueText.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  const tokens = plain.split(' ').filter(Boolean);
  const safeDuration = Math.max(0.2, lineEnd - lineStart);
  const step = safeDuration / Math.max(1, tokens.length);
  const words: WordTiming[] = tokens.map((token, idx) => ({
    text: token,
    start: +(lineStart + idx * step).toFixed(3),
    end: +(lineStart + (idx + 1) * step).toFixed(3),
  }));

  return { english: plain, words };
}

/**
 * Parses WebVTT (.vtt) or SubRip (.srt) subtitle text into LyricLine items.
 * Preserves inline VTT word timestamps (<00:01.200>) when available, or distributes
 * timing proportionally across each line's words.
 */
export function parseVttOrSrtToLyrics(rawText: string): LocalLyricsPayload {
  const blocks = rawText.replace(/\r\n/g, '\n').trim().split(/\n{2,}/);
  const lines: LyricLine[] = [];

  for (const block of blocks) {
    const rawLines = block
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (rawLines.length === 0) continue;
    if (rawLines[0].startsWith('WEBVTT') || rawLines[0].startsWith('NOTE')) {
      continue;
    }

    const timingIdx = rawLines.findIndex((l) => l.includes('-->'));
    if (timingIdx < 0) continue;

    const timingParts = rawLines[timingIdx].split('-->');
    if (timingParts.length < 2) continue;

    const start = parseTimestampToSeconds(timingParts[0]);
    const end = parseTimestampToSeconds(timingParts[1].trim().split(/\s+/)[0]);
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
      continue;
    }

    const cueBody = rawLines.slice(timingIdx + 1).join(' ');
    if (!cueBody.trim()) continue;

    const { english, words } = buildWordsFromCueText(cueBody, start, end);
    if (!english || words.length === 0) continue;

    lines.push({
      id: `vtt-${lines.length + 1}`,
      start: +start.toFixed(3),
      end: +end.toFixed(3),
      english,
      persian: '',
      words,
    });
  }

  if (lines.length === 0) {
    throw new Error('Could not find valid VTT/SRT timestamp cues.');
  }

  return { lines, dictionary: {} };
}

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

  const offsetSeconds =
    typeof record.offsetSeconds === 'number' &&
    Number.isFinite(record.offsetSeconds)
      ? record.offsetSeconds
      : undefined;

  return { lines: validatedLines, dictionary, offsetSeconds };
}

/**
 * Automatically detects JSON vs WebVTT/SRT input and returns validated lyrics.
 */
export function parseLocalLyricsInput(rawInput: string): LocalLyricsPayload {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    throw new Error('Please paste JSON or VTT/SRT lyrics first.');
  }
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    return parseLocalLyricsJson(trimmed);
  }
  return parseVttOrSrtToLyrics(trimmed);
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

export function loadSyncOffsetForSong(songKey: string): number | null {
  try {
    const raw = window.localStorage.getItem(`${OFFSET_STORAGE_PREFIX}${songKey}`);
    if (raw === null) return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function saveSyncOffsetForSong(songKey: string, offsetSeconds: number): void {
  try {
    window.localStorage.setItem(
      `${OFFSET_STORAGE_PREFIX}${songKey}`,
      String(offsetSeconds)
    );
  } catch {
    // ignore storage quota errors
  }
}
