export interface WordTiming {
  /** Exact word token as displayed in the English line */
  text: string;
  /** Start time in seconds relative to video start */
  start: number;
  /** End time in seconds relative to video start */
  end: number;
  /** Optional line-specific Persian meaning that overrides the song dictionary */
  meaningFa?: string;
}

export interface LyricLine {
  id: string;
  start: number;
  end: number;
  english: string;
  persian: string;
  words: WordTiming[];
}

export interface Song {
  id: string;
  title: string;
  artist: string;
  youtubeId?: string;
  /** Optional Arvan player and configuration URLs for testing another host. */
  arvanPlayerUrl?: string;
  arvanConfigUrl?: string;
  arvanHlsUrl?: string;
  level: 'Beginner' | 'Intermediate';
  licenseNote: string;
  isPublicDomainOrAuthorized: boolean;
  defaultOffsetSeconds?: number;
  primaryLyricsLabel?: string;
  translationLabel?: string;
  translationDirection?: 'ltr' | 'rtl';
  pronounceWords?: boolean;
  lyricControlsLanguage?: 'en' | 'fa';
  lines: LyricLine[];
  dictionary: Record<string, string>;
}

export type ScreenRoute =
  | { name: 'welcome' }
  | { name: 'songs' }
  | { name: 'learn'; songId: string; customYoutubeId?: string };
