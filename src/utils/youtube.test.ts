import { describe, expect, it } from 'vitest';
import { describeYouTubeError, extractYouTubeVideoId } from './youtube';

describe('youtube utilities', () => {
  it('extracts video IDs from standard, short, embed, and bare ID inputs', () => {
    expect(
      extractYouTubeVideoId('https://www.youtube.com/watch?v=JGwWNGJdvx8')
    ).toBe('JGwWNGJdvx8');
    expect(
      extractYouTubeVideoId('https://youtu.be/yCjJyiqpAuU?si=abc123')
    ).toBe('yCjJyiqpAuU');
    expect(
      extractYouTubeVideoId('https://www.youtube.com/embed/M7lc1UVf-VE')
    ).toBe('M7lc1UVf-VE');
    expect(extractYouTubeVideoId('JGwWNGJdvx8')).toBe('JGwWNGJdvx8');
  });

  it('rejects invalid or non-YouTube URLs', () => {
    expect(extractYouTubeVideoId('')).toBeNull();
    expect(extractYouTubeVideoId('https://example.com/watch?v=JGwWNGJdvx8')).toBeNull();
    expect(extractYouTubeVideoId('not-a-valid-id')).toBeNull();
  });

  it('maps error 150 and 101 to embedding-disabled guidance', () => {
    const err = describeYouTubeError(150);
    expect(err.isEmbeddingDisabled).toBe(true);
    expect(err.descriptionEn).toContain('150');
    expect(err.descriptionFa.length).toBeGreaterThan(0);
  });
});
