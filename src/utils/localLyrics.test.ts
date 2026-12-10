import { describe, expect, it } from 'vitest';
import {
  SAMPLE_CUSTOM_LYRICS_JSON,
  parseLocalLyricsJson,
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
});
