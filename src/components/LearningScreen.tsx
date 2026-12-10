import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Play,
  Pause,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import type { LyricLine, Song, WordTiming } from '../types/song';
import { formatTime, lookupWordMeaning } from '../utils/lyricsSync';
import {
  clearLocalLyricsForSong,
  loadLocalLyricsForSong,
  saveLocalLyricsForSong,
  type LocalLyricsPayload,
} from '../utils/localLyrics';
import { YouTubePlayer, type PlayerController } from './YouTubePlayer';
import { LyricsView } from './LyricsView';
import { WordDictionarySheet } from './WordDictionarySheet';
import { LocalLyricsPanel } from './LocalLyricsPanel';

interface LearningScreenProps {
  song: Song;
  onBack: () => void;
}

export function LearningScreen({ song, onBack }: LearningScreenProps) {
  const [showEnglish, setShowEnglish] = useState(true);
  const [showPersian, setShowPersian] = useState(true);
  const [rawTime, setRawTime] = useState(0);
  const [offsetSeconds, setOffsetSeconds] = useState(
    song.defaultOffsetSeconds ?? 0
  );
  const [isPlaying, setIsPlaying] = useState(false);
  const [playerController, setPlayerController] =
    useState<PlayerController | null>(null);

  // Fallback demo timer if YouTube is blocked/disabled during local testing
  const [demoTimerMode, setDemoTimerMode] = useState(false);
  const [demoPlaying, setDemoPlaying] = useState(false);

  const [selectedWord, setSelectedWord] = useState<{
    word: WordTiming;
    line: LyricLine;
  } | null>(null);

  const [localPayload, setLocalPayload] = useState<LocalLyricsPayload | null>(
    () => loadLocalLyricsForSong(song.id)
  );
  const [showLocalLoader, setShowLocalLoader] = useState(
    song.lines.length === 0
  );

  const activeLines = localPayload?.lines ?? song.lines;
  const activeDictionary = useMemo(
    () => ({ ...song.dictionary, ...(localPayload?.dictionary ?? {}) }),
    [song.dictionary, localPayload]
  );

  useEffect(() => {
    setRawTime(0);
    setIsPlaying(false);
    setDemoTimerMode(false);
    setDemoPlaying(false);
    setOffsetSeconds(song.defaultOffsetSeconds ?? 0);
    setSelectedWord(null);
    const stored = loadLocalLyricsForSong(song.id);
    setLocalPayload(stored);
    setShowLocalLoader(song.lines.length === 0 && !stored);
  }, [song]);

  // Independent demo timer tick when testing without YouTube video
  useEffect(() => {
    if (!demoTimerMode || !demoPlaying) {
      return;
    }
    const startAt = activeLines[0]?.start ?? 0;
    if (rawTime < startAt) {
      setRawTime(startAt);
    }
    const interval = window.setInterval(() => {
      setRawTime((prev) => {
        const maxEnd = activeLines[activeLines.length - 1]?.end ?? 60;
        const next = prev + 0.1;
        return next > maxEnd ? startAt : next;
      });
    }, 100);
    return () => window.clearInterval(interval);
  }, [demoTimerMode, demoPlaying, activeLines, rawTime]);

  const effectiveTime = Math.max(0, rawTime + offsetSeconds);

  const handleTogglePlay = () => {
    if (demoTimerMode) {
      setDemoPlaying((prev) => !prev);
      return;
    }
    if (!playerController) return;
    if (isPlaying) {
      playerController.pause();
    } else {
      playerController.play();
    }
  };

  const handleSeek = (seconds: number) => {
    if (demoTimerMode) {
      setRawTime(seconds);
      setDemoPlaying(true);
      return;
    }
    if (playerController) {
      playerController.seekTo(seconds);
      playerController.play();
    }
  };

  const handleLoadLocal = (payload: LocalLyricsPayload) => {
    saveLocalLyricsForSong(song.id, payload);
    setLocalPayload(payload);
    setShowLocalLoader(false);
  };

  const handleClearLocal = () => {
    clearLocalLyricsForSong(song.id);
    setLocalPayload(null);
  };

  const wordMeaning = selectedWord
    ? lookupWordMeaning(selectedWord.word, activeDictionary)
    : null;

  return (
    <div className="min-h-dvh max-w-2xl mx-auto flex flex-col">
      {/* Top App Bar + Video Stick Together on Mobile */}
      <div className="sticky top-0 z-20 bg-slate-950/95 backdrop-blur-md border-b border-slate-800/80 px-4 pt-3 pb-3 space-y-3">
        <header className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to songs"
              className="rounded-xl bg-slate-900 border border-slate-800 p-2 text-slate-300 hover:text-white shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-bold text-white truncate">
                {song.title}
              </h1>
              <p className="text-[11px] text-slate-400 truncate">
                {song.artist}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowEnglish((v) => !v)}
              aria-pressed={showEnglish}
              className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-medium border transition cursor-pointer ${
                showEnglish
                  ? 'bg-amber-400/15 border-amber-400/40 text-amber-300'
                  : 'bg-slate-900 border-slate-800 text-slate-400'
              }`}
            >
              {showEnglish ? (
                <Eye className="w-3.5 h-3.5" />
              ) : (
                <EyeOff className="w-3.5 h-3.5" />
              )}
              <span>EN</span>
            </button>

            <button
              type="button"
              onClick={() => setShowPersian((v) => !v)}
              aria-pressed={showPersian}
              className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-medium border transition cursor-pointer ${
                showPersian
                  ? 'bg-sky-400/15 border-sky-400/40 text-sky-300'
                  : 'bg-slate-900 border-slate-800 text-slate-400'
              }`}
            >
              {showPersian ? (
                <Eye className="w-3.5 h-3.5" />
              ) : (
                <EyeOff className="w-3.5 h-3.5" />
              )}
              <span className="font-persian">فا</span>
            </button>
          </div>
        </header>

        {!demoTimerMode ? (
          <YouTubePlayer
            youtubeId={song.youtubeId}
            onTimeUpdate={setRawTime}
            onPlayingChange={setIsPlaying}
            onControllerReady={setPlayerController}
            hasLyrics={activeLines.length > 0}
            onFallbackToDemoTimer={() => {
              setDemoTimerMode(true);
              setDemoPlaying(true);
              setRawTime(activeLines[0]?.start ?? 0);
            }}
          />
        ) : (
          <div className="rounded-2xl bg-slate-900 border border-amber-400/30 p-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-amber-300">
                Demo Timer Mode (No YouTube Video)
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Simulating playback time so you can test word sync &amp;
                tap-to-translate offline or when embedding is disabled.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setDemoPlaying(false);
                setDemoTimerMode(false);
              }}
              className="rounded-xl bg-slate-800 hover:bg-slate-700 px-3 py-1.5 text-xs text-slate-200 shrink-0 cursor-pointer"
            >
              Retry Video
            </button>
          </div>
        )}

        {/* Quick Playback & Sync Offset Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleTogglePlay}
              disabled={!demoTimerMode && !playerController}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-40 border border-slate-800 px-3 py-1.5 font-medium text-slate-100 cursor-pointer"
            >
              {(demoTimerMode ? demoPlaying : isPlaying) ? (
                <>
                  <Pause className="w-3.5 h-3.5 text-amber-300" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 text-amber-300 fill-current" />
                  <span>Play</span>
                </>
              )}
            </button>

            <span className="font-mono text-slate-400">
              {formatTime(effectiveTime)}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-[11px] text-slate-400 hidden sm:inline">
              Sync:
            </span>
            <button
              type="button"
              onClick={() => setOffsetSeconds((v) => +(v - 0.5).toFixed(1))}
              className="rounded-lg bg-slate-900 border border-slate-800 px-2 py-1 text-[11px] text-slate-300 hover:text-white cursor-pointer"
            >
              -0.5s
            </button>
            <button
              type="button"
              onClick={() => setOffsetSeconds(0)}
              title="Reset sync offset"
              className="inline-flex items-center gap-1 rounded-lg bg-slate-900 border border-slate-800 px-2 py-1 text-[11px] text-slate-400 hover:text-white cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>{offsetSeconds >= 0 ? `+${offsetSeconds}s` : `${offsetSeconds}s`}</span>
            </button>
            <button
              type="button"
              onClick={() => setOffsetSeconds((v) => +(v + 0.5).toFixed(1))}
              className="rounded-lg bg-slate-900 border border-slate-800 px-2 py-1 text-[11px] text-slate-300 hover:text-white cursor-pointer"
            >
              +0.5s
            </button>
            <button
              type="button"
              onClick={() => setShowLocalLoader((v) => !v)}
              title="Load local lyrics JSON"
              className="inline-flex items-center gap-1 rounded-lg bg-slate-900 border border-slate-800 px-2 py-1 text-[11px] text-sky-300 hover:border-sky-400/50 cursor-pointer"
            >
              <SlidersHorizontal className="w-3 h-3" />
              <span>JSON</span>
            </button>
          </div>
        </div>
      </div>

      {/* Scrollable Lyrics & Local Loader Content */}
      <main className="flex-1 px-4 py-4 space-y-4">
        {showLocalLoader && (
          <LocalLyricsPanel
            hasCustomLoaded={Boolean(localPayload)}
            onLoadLyrics={handleLoadLocal}
            onClearLyrics={handleClearLocal}
          />
        )}

        {activeLines.length > 0 ? (
          <LyricsView
            lines={activeLines}
            currentTime={effectiveTime}
            showEnglish={showEnglish}
            showPersian={showPersian}
            onWordTap={(word, line) => setSelectedWord({ word, line })}
            onLineSeek={handleSeek}
          />
        ) : (
          <div className="rounded-2xl bg-slate-900/60 border border-slate-800 p-5 text-center space-y-2">
            <p className="text-sm font-medium text-slate-200">
              No lyrics loaded for this video yet
            </p>
            <p className="text-xs text-slate-400">
              Use the Local-Only Lyrics Loader above to test synchronized
              word highlighting privately in your browser.
            </p>
          </div>
        )}
      </main>

      <WordDictionarySheet
        word={selectedWord?.word ?? null}
        line={selectedWord?.line ?? null}
        meaningFa={wordMeaning}
        onClose={() => setSelectedWord(null)}
      />
    </div>
  );
}
