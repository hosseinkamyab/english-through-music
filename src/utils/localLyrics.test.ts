import { describe, expect, it } from 'vitest';
import {
  SAMPLE_CUSTOM_LYRICS_JSON,
  parseLocalLyricsInput,
  parseLocalLyricsJson,
  parseVttOrSrtToLyrics,
} from './localLyrics';

describe('localLyrics parser', () => {
  it('parses the sample JSON payload cleanly', () => {
    const parsed = parseLocalLyricsJson(SAMPLE_CUSTOM_LYRICS_JSON);
    expect(parsed.lines).toHaveLength(1);
    expect(parsed.lines[0].words).toHaveLength(6);
    expect(parsed.dictionary.hello).toBe('سلام');
  });

  it('rejects missing lines array', () => {
    expect(() => parseLocalLyricsJson('{"dictionary":{}}')).toThrow();
  });

  it('parses WebVTT cues with inline word timestamps', () => {
    const vtt = `WEBVTT

00:06.000 --> 00:08.500
Hello <00:06.600><c>world</c> <00:07.400><c>again</c>`;
    const parsed = parseVttOrSrtToLyrics(vtt);
    expect(parsed.lines).toHaveLength(1);
    expect(parsed.lines[0].english).toBe('Hello world again');
    expect(parsed.lines[0].words.map((w) => w.start)).toEqual([6, 6.6, 7.4]);
  });

  it('auto-detects VTT vs JSON input', () => {
    const srt = `1
00:00:01,000 --> 00:00:03,000
Sing along now`;
    const parsed = parseLocalLyricsInput(srt);
    expect(parsed.lines[0].words).toHaveLength(3);
  });
});
