import { describe, expect, it } from 'vitest';
import {
  findActivePosition,
  findDisplayLineIndex,
  formatTime,
  lookupWordMeaning,
  normalizeWordKey,
} from './lyricsSync';
import type { LyricLine } from '../types/song';

const SAMPLE_LINES: LyricLine[] = [
  {
    id: 'l1',
    start: 10,
    end: 14,
    english: 'Twinkle, twinkle, little star,',
    persian: 'بدرخش، بدرخش، ای ستاره کوچک،',
    words: [
      { text: 'Twinkle,', start: 10, end: 11 },
      { text: 'twinkle,', start: 11, end: 12 },
      { text: 'little', start: 12, end: 13 },
      { text: 'star,', start: 13, end: 14 },
    ],
  },
  {
    id: 'l2',
    start: 15,
    end: 18,
    english: 'How I wonder',
    persian: 'چقدر در شگفتم',
    words: [
      { text: 'How', start: 15, end: 16 },
      { text: 'I', start: 16, end: 17, meaningFa: 'من (ضمیر)' },
      { text: 'wonder', start: 17, end: 18 },
    ],
  },
];

describe('lyricsSync utilities', () => {
  it('normalizes punctuation and casing for dictionary keys', () => {
    expect(normalizeWordKey('Twinkle,')).toBe('twinkle');
    expect(normalizeWordKey('"star!"')).toBe('star');
    expect(normalizeWordKey("don't")).toBe("don't");
  });

  it('finds the active line and word for a playback timestamp', () => {
    expect(findActivePosition(SAMPLE_LINES, 5)).toEqual({
      lineIndex: -1,
      wordIndex: -1,
    });
    expect(findActivePosition(SAMPLE_LINES, 12.4)).toEqual({
      lineIndex: 0,
      wordIndex: 2,
    });
    expect(findActivePosition(SAMPLE_LINES, 14.5)).toEqual({
      lineIndex: -1,
      wordIndex: -1,
    });
    expect(findActivePosition(SAMPLE_LINES, 16.5)).toEqual({
      lineIndex: 1,
      wordIndex: 1,
    });
  });

  it('advances cleanly on touching or slightly overlapping VTT boundaries', () => {
    const touchingLines: LyricLine[] = [
      {
        id: 't1',
        start: 10,
        end: 14,
        english: 'Line one',
        persian: 'خط یک',
        words: [
          { text: 'Line', start: 10, end: 12 },
          { text: 'one', start: 12, end: 14 },
        ],
      },
      {
        id: 't2',
        start: 14,
        end: 18,
        english: 'Line two',
        persian: 'خط دو',
        words: [
          { text: 'Line', start: 14, end: 16 },
          { text: 'two', start: 16, end: 18 },
        ],
      },
    ];
    expect(findActivePosition(touchingLines, 14)).toEqual({
      lineIndex: 1,
      wordIndex: 0,
    });
    expect(findActivePosition(touchingLines, 12)).toEqual({
      lineIndex: 0,
      wordIndex: 1,
    });
  });

  it('prefers word-level override meaning before song dictionary lookup', () => {
    const dict = { twinkle: 'درخشیدن', i: 'من' };
    expect(lookupWordMeaning(SAMPLE_LINES[0].words[0], dict)).toBe('درخشیدن');
    expect(lookupWordMeaning(SAMPLE_LINES[1].words[1], dict)).toBe('من (ضمیر)');
    expect(lookupWordMeaning(SAMPLE_LINES[1].words[0], dict)).toBeNull();
  });

  it('formats seconds as m:ss', () => {
    expect(formatTime(0)).toBe('0:00');
    expect(formatTime(9)).toBe('0:09');
    expect(formatTime(75.8)).toBe('1:15');
    expect(formatTime(-2)).toBe('0:00');
  });

  it('chooses a stable display line during intros and gaps between lines', () => {
    expect(findDisplayLineIndex([], 5)).toBe(-1);
    expect(findDisplayLineIndex(SAMPLE_LINES, 2)).toBe(0);
    expect(findDisplayLineIndex(SAMPLE_LINES, 14.5)).toBe(0);
    expect(findDisplayLineIndex(SAMPLE_LINES, 16.5)).toBe(1);
    expect(findDisplayLineIndex(SAMPLE_LINES, 30)).toBe(1);
  });
});
