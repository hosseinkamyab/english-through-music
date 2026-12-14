import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Maximize2,
  Minimize2,
  SlidersHorizontal,
} from 'lucide-react';
import type { Song } from '../types/song';
import { formatTime } from '../utils/lyricsSync';
import {
  clearLocalLyricsForSong,
  loadLocalLyricsForSong,
  loadSyncOffsetForSong,
  saveLocalLyricsForSong,
  saveSyncOffsetForSong,
  type LocalLyricsPayload,
} from '../utils/localLyrics';
import { ArvanPlayer } from './ArvanPlayer';
import { YouTubePlayer, type PlayerController } from './YouTubePlayer';
import { LyricsView } from './LyricsView';
import { LocalLyricsPanel } from './LocalLyricsPanel';

interface LearningScreenProps {
  song: Song;
  onBack: () => void;
}

export function LearningScreen({ song, onBack }: LearningScreenProps) {
  const [playerSource, setPlayerSource] = useState<'youtube' | 'arvan'>(() =>
    song.arvanConfigUrl ? 'arvan' : 'youtube'
  );
  const [showEnglish, setShowEnglish] = useState(true);
  const [showPersian, setShowPersian] = useState(true);
  const [rawTime, setRawTime] = useState(0);
  const [offsetSeconds, setOffsetSeconds] = useState<number>(() => {
    const saved = loadSyncOffsetForSong(song.id);
    if (song.id === 'behet-ghol-midam' && (saved === -6 || saved === -12)) return 0;
    if (song.id === 'shape-of-you-test' && (saved === -6 || saved === -12)) return 0;
    if (
      song.id === 'the-fate-of-ophelia' &&
      (saved === -7 || saved === -14)
    ) return 0;
    return saved ?? song.defaultOffsetSeconds ?? 0;
  });
  const [isPlaying, setIsPlaying] = useState(false);
  const [playerController, setPlayerController] =
    useState<PlayerController | null>(null);
  const pendingSeekRef = useRef<number | null>(null);
  const [isFullscreenMode, setIsFullscreenMode] = useState(false);

  // Fallback demo timer if YouTube is blocked/disabled during local testing
  const [demoTimerMode, setDemoTimerMode] = useState(false);
  const [demoPlaying, setDemoPlaying] = useState(false);

  const [localPayload, setLocalPayload] = useState<LocalLyricsPayload | null>(
    () => loadLocalLyricsForSong(song.id)
  );
  const [showLocalLoader, setShowLocalLoader] = useState(
    song.lines.length === 0
  );

  const fullscreenStageRef = useRef<HTMLDivElement | null>(null);

  const handlePlayerControllerReady = useCallback(
    (controller: PlayerController | null) => {
      setPlayerController(controller);
      if (!controller || pendingSeekRef.current === null) return;

      const pendingSeek = pendingSeekRef.current;
      pendingSeekRef.current = null;
      controller.seekTo(pendingSeek);
    },
    []
  );

  const activeLines = localPayload?.lines ?? song.lines;
  const activeDictionary = useMemo(
    () => ({ ...song.dictionary, ...(localPayload?.dictionary ?? {}) }),
    [song.dictionary, localPayload]
  );

  useEffect(() => {
    pendingSeekRef.current = null;
    setRawTime(0);
    setIsPlaying(false);
    setPlayerSource(song.arvanConfigUrl ? 'arvan' : 'youtube');
    setDemoTimerMode(false);
    setDemoPlaying(false);
    const storedLyrics = loadLocalLyricsForSong(song.id);
    const savedOffset = loadSyncOffsetForSong(song.id);
    setLocalPayload(storedLyrics);
    const resetOldShapeOffset =
      song.id === 'shape-of-you-test' &&
      (savedOffset === -6 || savedOffset === -12);
    const resetOldOpheliaOffset =
      song.id === 'the-fate-of-ophelia' &&
      (savedOffset === -7 || savedOffset === -14);
    const resetOldBehetOffset =
      song.id === 'behet-ghol-midam' &&
      (savedOffset === -6 || savedOffset === -12);
    if (resetOldShapeOffset || resetOldOpheliaOffset || resetOldBehetOffset) {
      saveSyncOffsetForSong(song.id, 0);
    }
    setOffsetSeconds(
      (resetOldShapeOffset || resetOldOpheliaOffset || resetOldBehetOffset ? 0 : savedOffset) ??
        storedLyrics?.offsetSeconds ??
        song.defaultOffsetSeconds ??
        0
    );
    setShowLocalLoader(song.lines.length === 0 && !storedLyrics);
  }, [song]);

  // Sync state when user exits native browser fullscreen via Esc or system gesture
  useEffect(() => {
    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) {
        setIsFullscreenMode(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullscreenMode && !document.fullscreenElement) {
        setIsFullscreenMode(false);
      }
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isFullscreenMode]);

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

  const updateOffset = (nextOffset: number) => {
    const rounded = +nextOffset.toFixed(1);
    setOffsetSeconds(rounded);
    saveSyncOffsetForSong(song.id, rounded);
  };

  const enterFullscreen = async () => {
    setIsFullscreenMode(true);
    const stage = fullscreenStageRef.current;
    if (stage?.requestFullscreen) {
      try {
        await stage.requestFullscreen();
      } catch {
        // Fallback: stays in full-viewport CSS Cinema Mode (e.g. on iOS Safari)
      }
    }
  };

  const exitFullscreen = async () => {
    setIsFullscreenMode(false);
    if (document.fullscreenElement && document.exitFullscreen) {
      try {
        await document.exitFullscreen();
      } catch {
        // Ignore if already exited
      }
    }
  };

  const handleTogglePlay = useCallback(() => {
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
  }, [demoTimerMode, isPlaying, playerController]);

  const handlePlayerSourceChange = (source: 'youtube' | 'arvan') => {
    pendingSeekRef.current = null;
    setRawTime(0);
    setIsPlaying(false);
    setPlayerController(null);
    setPlayerSource(source);
  };

  const handleSeekToLyricTime = useCallback(
    (lyricSeconds: number) => {
      const targetVideoTime = Math.max(0, lyricSeconds - offsetSeconds);
      setRawTime(targetVideoTime);
      if (demoTimerMode) {
        pendingSeekRef.current = null;
        return;
      }
      if (playerController) {
        pendingSeekRef.current = null;
        playerController.seekTo(targetVideoTime);
      } else {
        pendingSeekRef.current = targetVideoTime;
      }
    },
    [demoTimerMode, offsetSeconds, playerController]
  );

  const handleLoadLocal = (payload: LocalLyricsPayload) => {
    saveLocalLyricsForSong(song.id, payload);
    setLocalPayload(payload);
    if (typeof payload.offsetSeconds === 'number') {
      updateOffset(payload.offsetSeconds);
    }
    setShowLocalLoader(false);
  };

  const handleClearLocal = () => {
    clearLocalLyricsForSong(song.id);
    setLocalPayload(null);
  };

  const currentPlayingState = demoTimerMode ? demoPlaying : isPlaying;
  const canTogglePlay = demoTimerMode || Boolean(playerController);

  return (
    <div className="learning-screen-root h-dvh max-w-2xl mx-auto flex flex-col overflow-hidden">
      {/* Clean Header */}
      <header className="shrink-0 sticky top-0 z-20 bg-slate-950/95 backdrop-blur-md border-b border-slate-800/80 px-4 py-2 flex items-center gap-2.5">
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
          <p className="text-[11px] text-slate-400 truncate">{song.artist}</p>
        </div>
      </header>

      {/* Centered Video + Controls + Lyrics Below */}
      <main className="learning-page-main min-h-0 flex-1 px-3 py-2 space-y-2 overflow-hidden">
        <div className="learning-content-column mx-auto w-full space-y-2">
          {/* Fullscreen Learning Stage: keeps YouTubePlayer mounted across mode toggles */}
          <div
            ref={fullscreenStageRef}
            className={
              isFullscreenMode
                ? 'fixed inset-0 z-50 bg-black flex flex-col justify-center overflow-hidden portrait:pt-[env(safe-area-inset-top)] portrait:gap-1'
                : 'w-full'
            }
          >
            {/* Subtle landscape rotation prompt on portrait mobile only (no lonely top-corner Exit) */}
            {isFullscreenMode && (
              <div className="pointer-events-none absolute inset-x-0 top-3 z-30 flex justify-center sm:hidden landscape:hidden">
                <span className="text-[11px] text-amber-200 bg-slate-950/75 backdrop-blur-md border border-amber-400/30 px-3 py-1 rounded-full">
                  Rotate phone sideways for widescreen
                </span>
              </div>
            )}

            {/* Fallback Exit only when no lyrics are loaded in fullscreen */}
            {isFullscreenMode && activeLines.length === 0 && (
              <div className="absolute inset-x-0 bottom-5 z-30 flex justify-center">
                <button
                  type="button"
                  onClick={exitFullscreen}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-950/85 hover:bg-slate-900 border border-white/20 backdrop-blur-md px-4 py-2 text-xs font-medium text-white transition cursor-pointer"
                >
                  <Minimize2 className="w-3.5 h-3.5 text-amber-300" />
                  <span>Exit Fullscreen</span>
                </button>
              </div>
            )}

            {/* Video wrapper keeps constant tree depth so YouTube never reloads */}
            <div
              className={
                isFullscreenMode
                  ? 'w-full h-full flex items-center justify-center portrait:h-[32dvh] portrait:shrink-0 portrait:mt-0 landscape:mt-0'
                  : 'w-full'
              }
            >
              <div className={isFullscreenMode ? 'w-full h-full portrait:h-full landscape:h-full' : 'w-full'}>
                {!demoTimerMode ? (
                  playerSource === 'arvan' &&
                  song.arvanConfigUrl &&
                  song.arvanPlayerUrl ? (
                    <ArvanPlayer
                      configUrl={song.arvanConfigUrl}
                      playerUrl={song.arvanPlayerUrl}
                      isFullscreen={isFullscreenMode}
                      isPlaying={currentPlayingState}
                      onTogglePlay={handleTogglePlay}
                      onTimeUpdate={setRawTime}
                      onPlayingChange={setIsPlaying}
                      onControllerReady={handlePlayerControllerReady}
                      onTryYouTube={
                        song.youtubeId
                          ? () => handlePlayerSourceChange('youtube')
                          : undefined
                      }
                    />
                  ) : song.youtubeId ? (
                    <YouTubePlayer
                      youtubeId={song.youtubeId}
                      isFullscreen={isFullscreenMode}
                      onTimeUpdate={setRawTime}
                      onPlayingChange={setIsPlaying}
                      onControllerReady={handlePlayerControllerReady}
                      hasLyrics={activeLines.length > 0}
                      onFallbackToDemoTimer={() => {
                        setDemoTimerMode(true);
                        setDemoPlaying(true);
                        setRawTime(activeLines[0]?.start ?? 0);
                      }}
                    />
                  ) : (
                    <div className="learning-video-frame flex items-center justify-center rounded-2xl bg-slate-950 p-6 text-center text-sm text-slate-300">
                      No YouTube video is configured for this song.
                    </div>
                  )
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
              </div>
            </div>

            {/* Translucent Lyrics + EN/فا + Exit + 3-Button Overlay in Fullscreen Mode */}
            {isFullscreenMode && activeLines.length > 0 && (
              <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 bg-gradient-to-t from-black/85 via-black/40 to-transparent px-3 sm:px-6 pt-8 pb-3 sm:pb-5 portrait:pointer-events-auto portrait:relative portrait:inset-auto portrait:flex-none portrait:bg-none portrait:px-3 portrait:py-0 landscape:top-auto landscape:items-end">
                <div className="pointer-events-auto max-w-2xl mx-auto w-full">
                  <LyricsView
                    lines={activeLines}
                    dictionary={activeDictionary}
                    primaryLyricsLabel={song.primaryLyricsLabel}
                    translationLabel={song.translationLabel}
                    translationDirection={song.translationDirection}
                    pronounceWords={song.pronounceWords}
                    lyricControlsLanguage={song.lyricControlsLanguage}
                    currentTime={effectiveTime}
                    showEnglish={showEnglish}
                    showPersian={showPersian}
                    isPlaying={currentPlayingState}
                    canTogglePlay={canTogglePlay}
                    variant="overlay"
                    onToggleEnglish={() => setShowEnglish((v) => !v)}
                    onTogglePersian={() => setShowPersian((v) => !v)}
                    onTogglePlay={handleTogglePlay}
                    onLineSeek={handleSeekToLyricTime}
                    onExitFullscreen={exitFullscreen}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Row 1 Below Video: Timestamp + VTT/JSON on left, Bold Fullscreen CTA on right corner */}
          <div className="flex items-center justify-between gap-2 pt-0.5">
            <div className="flex min-w-0 items-center gap-2">
              <span className="font-mono text-xs text-slate-400">
                {formatTime(effectiveTime)}
              </span>
              <button
                type="button"
                onClick={() => setShowLocalLoader((v) => !v)}
                title="Load local lyrics JSON or VTT"
                className="inline-flex items-center gap-1 rounded-xl bg-slate-900 border border-slate-800 px-2.5 py-1.5 text-xs text-sky-300 hover:border-sky-400/50 cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>VTT / JSON</span>
              </button>
              <details className="relative">
                <summary className="cursor-pointer select-none rounded-xl bg-slate-900 border border-slate-800 px-2.5 py-1.5 text-[11px] text-slate-300 whitespace-nowrap">
                  Sync {offsetSeconds >= 0 ? `+${offsetSeconds}` : offsetSeconds}s
                </summary>
                <div className="absolute left-0 top-full z-40 mt-1 flex gap-1 rounded-xl border border-slate-700 bg-slate-950 p-2 shadow-xl">
                  <button type="button" onClick={() => updateOffset(offsetSeconds - 1)} className="rounded-lg bg-slate-900 px-2 py-1 text-[11px] text-slate-200">-1s</button>
                  <button type="button" onClick={() => updateOffset(offsetSeconds - 0.5)} className="rounded-lg bg-slate-900 px-2 py-1 text-[11px] text-slate-200">-0.5s</button>
                  <button type="button" onClick={() => updateOffset(0)} title="Reset sync offset" className="rounded-lg bg-slate-900 px-2 py-1 text-[11px] text-slate-200">Reset</button>
                  <button type="button" onClick={() => updateOffset(offsetSeconds + 0.5)} className="rounded-lg bg-slate-900 px-2 py-1 text-[11px] text-slate-200">+0.5s</button>
                  <button type="button" onClick={() => updateOffset(offsetSeconds + 1)} className="rounded-lg bg-slate-900 px-2 py-1 text-[11px] text-slate-200">+1s</button>
                </div>
              </details>
            </div>

            <button
              type="button"
              onClick={enterFullscreen}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-400 hover:from-amber-300 hover:to-orange-300 active:scale-[0.98] px-4 py-2 text-xs sm:text-sm font-bold text-slate-950 shadow-lg shadow-amber-500/25 transition cursor-pointer"
            >
              <Maximize2 className="w-4 h-4" />
              <span>Fullscreen</span>
            </button>
          </div>

        </div>

        {/* Local JSON / VTT Loader (collapsible) */}
        {showLocalLoader && (
          <div className="learning-content-column mx-auto w-full">
            <LocalLyricsPanel
              hasCustomLoaded={Boolean(localPayload)}
              onLoadLyrics={handleLoadLocal}
              onClearLyrics={handleClearLocal}
            />
          </div>
        )}

        {/* Normal Mode Lyrics Card + Bottom Controls Below Video */}
        {!isFullscreenMode && (
          <div className="learning-content-column learning-lyrics-view mx-auto w-full">
            {activeLines.length > 0 ? (
              <LyricsView
                lines={activeLines}
                dictionary={activeDictionary}
                primaryLyricsLabel={song.primaryLyricsLabel}
                translationLabel={song.translationLabel}
                translationDirection={song.translationDirection}
                pronounceWords={song.pronounceWords}
                lyricControlsLanguage={song.lyricControlsLanguage}
                currentTime={effectiveTime}
                showEnglish={showEnglish}
                showPersian={showPersian}
                isPlaying={currentPlayingState}
                canTogglePlay={canTogglePlay}
                variant="card"
                onToggleEnglish={() => setShowEnglish((v) => !v)}
                onTogglePersian={() => setShowPersian((v) => !v)}
                onTogglePlay={handleTogglePlay}
                onLineSeek={handleSeekToLyricTime}
              />
            ) : (
              <div className="rounded-2xl bg-slate-900/60 border border-slate-800 p-5 text-center space-y-2">
                <p className="text-sm font-medium text-slate-200">
                  No lyrics loaded for this video yet
                </p>
                <p className="text-xs text-slate-400">
                  Use the Local-Only Lyrics Loader above to paste JSON or
                  upload a .vtt / .srt file privately in your browser.
                </p>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
