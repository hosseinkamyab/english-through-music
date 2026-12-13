import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, ExternalLink, Loader2 } from 'lucide-react';
import { describeYouTubeError } from '../utils/youtube';

interface YTPlayerInstance {
  destroy: () => void;
  getCurrentTime: () => number;
  getPlayerState: () => number;
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
}

interface YTNamespace {
  Player: new (
    element: HTMLElement | string,
    options: {
      videoId: string;
      width?: string | number;
      height?: string | number;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: (event: { target: YTPlayerInstance }) => void;
        onStateChange?: (event: { data: number; target: YTPlayerInstance }) => void;
        onError?: (event: { data: number }) => void;
      };
    }
  ) => YTPlayerInstance;
  PlayerState: {
    PLAYING: number;
    PAUSED: number;
    ENDED: number;
  };
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let apiLoadPromise: Promise<YTNamespace> | null = null;

function loadYouTubeIframeApi(): Promise<YTNamespace> {
  if (window.YT && window.YT.Player) {
    return Promise.resolve(window.YT);
  }
  if (apiLoadPromise) {
    return apiLoadPromise;
  }

  apiLoadPromise = new Promise<YTNamespace>((resolve, reject) => {
    const timeoutId = window.setTimeout(() => {
      reject(new Error('YouTube IFrame API timed out'));
    }, 12000);

    const prevCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      window.clearTimeout(timeoutId);
      if (prevCallback) {
        prevCallback();
      }
      if (window.YT) {
        resolve(window.YT);
      } else {
        reject(new Error('YouTube IFrame API unavailable'));
      }
    };

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[src="https://www.youtube.com/iframe_api"]'
    );
    if (!existingScript) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.async = true;
      tag.onerror = () => {
        window.clearTimeout(timeoutId);
        apiLoadPromise = null;
        reject(new Error('Failed to load YouTube IFrame API script'));
      };
      document.head.appendChild(tag);
    }
  });

  return apiLoadPromise;
}

export interface PlayerController {
  play: () => void;
  pause: () => void;
  seekTo: (seconds: number) => void;
}

interface YouTubePlayerProps {
  youtubeId: string;
  isFullscreen?: boolean;
  onTimeUpdate: (seconds: number) => void;
  onPlayingChange: (isPlaying: boolean) => void;
  onControllerReady: (controller: PlayerController | null) => void;
  onFallbackToDemoTimer?: () => void;
  hasLyrics: boolean;
}

export function YouTubePlayer({
  youtubeId,
  isFullscreen = false,
  onTimeUpdate,
  onPlayingChange,
  onControllerReady,
  onFallbackToDemoTimer,
  hasLyrics,
}: YouTubePlayerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayerInstance | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorCode, setErrorCode] = useState<number | null>(null);
  const [networkError, setNetworkError] = useState<string | null>(null);

  const onTimeUpdateRef = useRef(onTimeUpdate);
  const onPlayingChangeRef = useRef(onPlayingChange);
  const onControllerReadyRef = useRef(onControllerReady);
  const ignoreTimeUpdatesUntilRef = useRef(0);
  onTimeUpdateRef.current = onTimeUpdate;
  onPlayingChangeRef.current = onPlayingChange;
  onControllerReadyRef.current = onControllerReady;

  useEffect(() => {
    let cancelled = false;
    let rafId = 0;
    let lastReportMs = 0;
    let isCurrentlyPlaying = false;

    setIsLoading(true);
    setErrorCode(null);
    setNetworkError(null);
    onPlayingChangeRef.current(false);
    onControllerReadyRef.current(null);

    const pollPlaybackTime = (now: number) => {
      if (cancelled || !isCurrentlyPlaying || !playerRef.current) {
        return;
      }
      if (now - lastReportMs >= 60) {
        lastReportMs = now;
        if (performance.now() >= ignoreTimeUpdatesUntilRef.current) {
          try {
            const current = playerRef.current.getCurrentTime();
            if (typeof current === 'number' && !Number.isNaN(current)) {
              onTimeUpdateRef.current(current);
            }
          } catch {
            // Ignore transient read failures while player initializes
          }
        }
      }
      rafId = window.requestAnimationFrame(pollPlaybackTime);
    };

    loadYouTubeIframeApi()
      .then((YT) => {
        if (cancelled || !containerRef.current) {
          return;
        }
        containerRef.current.innerHTML = '';
        const mountTarget = document.createElement('div');
        containerRef.current.appendChild(mountTarget);

        const player = new YT.Player(mountTarget, {
          videoId: youtubeId,
          width: '100%',
          height: '100%',
          playerVars: {
            playsinline: 1,
            rel: 0,
            controls: 0,
            disablekb: 1,
            fs: 0,
            modestbranding: 1,
            origin: window.location.origin,
          },
          events: {
            onReady: (event) => {
              if (cancelled) return;
              setIsLoading(false);
              onControllerReadyRef.current({
                play: () => event.target.playVideo(),
                pause: () => event.target.pauseVideo(),
                seekTo: (sec: number) => {
                  ignoreTimeUpdatesUntilRef.current = performance.now() + 350;
                  event.target.seekTo(sec, true);
                  onTimeUpdateRef.current(sec);
                },
              });
            },
            onStateChange: (event) => {
              if (cancelled) return;
              const playing = event.data === YT.PlayerState.PLAYING;
              isCurrentlyPlaying = playing;
              onPlayingChangeRef.current(playing);

              if (performance.now() >= ignoreTimeUpdatesUntilRef.current) {
                try {
                  onTimeUpdateRef.current(event.target.getCurrentTime());
                } catch {
                  // ignore
                }
              }

              window.cancelAnimationFrame(rafId);
              if (playing) {
                rafId = window.requestAnimationFrame(pollPlaybackTime);
              }
            },
            onError: (event) => {
              if (cancelled) return;
              setIsLoading(false);
              isCurrentlyPlaying = false;
              onPlayingChangeRef.current(false);
              setErrorCode(event.data);
            },
          },
        });

        playerRef.current = player;
      })
      .catch(() => {
        if (cancelled) return;
        setIsLoading(false);
        setNetworkError(
          'Could not reach YouTube. Check your internet connection or VPN, then reload.'
        );
      });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      onControllerReadyRef.current(null);
      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch {
          // ignore cleanup error
        }
        playerRef.current = null;
      }
    };
  }, [youtubeId]);

  const errorInfo = errorCode !== null ? describeYouTubeError(errorCode) : null;

  return (
    <div
      className={`relative overflow-hidden bg-black ${
        isFullscreen
          ? 'h-full w-full'
          : 'learning-video-frame rounded-2xl bg-slate-900 border border-slate-800 shadow-xl'
      }`}
    >
      <div ref={containerRef} className="w-full h-full pointer-events-none" />

      {isLoading && !errorInfo && !networkError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-900/95 text-slate-300">
          <Loader2 className="w-6 h-6 animate-spin text-amber-400" />
          <span className="text-xs">Loading YouTube player...</span>
        </div>
      )}

      {(errorInfo || networkError) && (
        <div className="absolute inset-0 flex flex-col justify-center gap-3 bg-slate-950/95 p-4 sm:p-5 overflow-y-auto">
          <div className="flex items-start gap-2.5 text-amber-300">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-semibold text-white">
                {errorInfo ? errorInfo.title : 'YouTube Connection Problem'}
              </h3>
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                {errorInfo ? errorInfo.descriptionEn : networkError}
              </p>
              {errorInfo && (
                <p
                  dir="rtl"
                  className="font-persian text-xs text-amber-200/90 mt-1.5 leading-relaxed"
                >
                  {errorInfo.descriptionFa}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <a
              href={`https://www.youtube.com/watch?v=${youtubeId}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 px-3 py-2 text-xs font-medium text-slate-100 transition"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Watch on YouTube</span>
            </a>

            {hasLyrics && onFallbackToDemoTimer && (
              <button
                type="button"
                onClick={onFallbackToDemoTimer}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 px-3 py-2 text-xs font-semibold text-slate-950 transition cursor-pointer"
              >
                <span>Test Lyrics Sync Without Video</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
