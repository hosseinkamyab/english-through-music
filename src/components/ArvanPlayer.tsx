import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, ExternalLink, Loader2, Pause, Play } from 'lucide-react';
import type { PlayerController } from './YouTubePlayer';

interface ArvanPlayerProps {
  configUrl: string;
  playerUrl: string;
  isFullscreen?: boolean;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onTimeUpdate: (seconds: number) => void;
  onPlayingChange: (isPlaying: boolean) => void;
  onControllerReady: (controller: PlayerController | null) => void;
  onTryYouTube?: () => void;
}

export function ArvanPlayer({
  configUrl,
  playerUrl,
  isFullscreen = false,
  isPlaying,
  onTogglePlay,
  onTimeUpdate,
  onPlayingChange,
  onControllerReady,
  onTryYouTube,
}: ArvanPlayerProps) {
  const frameRef = useRef<HTMLIFrameElement | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isPointerOverVideo, setIsPointerOverVideo] = useState(false);

  const srcDoc = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    html, body, #r1p_container, #r1p { width:100%; height:100%; margin:0; overflow:hidden; background:#000; }
    #r1p_container { position:relative; }
    #r1p video::-webkit-media-controls,
    #r1p video::-webkit-media-controls-enclosure { display:none !important; }
  </style>
  <script src="https://player.arvancloud.ir/arvanplayer.min.js"></script>
</head>
<body>
  <div id="r1p_container">
    <div id="r1p" class="vjs-theme-arvan arvan-fill"></div>
  </div>
  <script>
    (function () {
      var host = document.getElementById('r1p');
      try {
        new ArvanPlayer(host, ${JSON.stringify(configUrl)}, { skin: '' }, false);
      } catch (error) {
        host.dataset.playerError = error && error.message ? error.message : 'Arvan initialization failed';
        host.dispatchEvent(new Event('playeriniterror'));
      }
    })();
  </script>
</body>
</html>`;

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;

    let disposed = false;
    let observer: MutationObserver | null = null;
    let video: HTMLVideoElement | null = null;
    let host: HTMLElement | null = null;
    let documentRef: Document | null = null;
    let pendingSeekSeconds: number | null = null;
    let pendingPlay = false;
    let resumeAfterSeek = false;
    let seekAttempts = 0;

    const playVideo = () => {
      if (!video) return;
      pendingPlay = false;
      resumeAfterSeek = false;
      void video.play().catch(() => onPlayingChange(false));
    };

    const finishPendingSeek = () => {
      if (!video || pendingSeekSeconds === null) return;
      pendingSeekSeconds = null;
      seekAttempts = 0;
      onTimeUpdate(video.currentTime);
      if (pendingPlay || resumeAfterSeek) playVideo();
    };

    function applyPendingSeek() {
      if (
        !video ||
        pendingSeekSeconds === null ||
        video.readyState < HTMLMediaElement.HAVE_METADATA ||
        video.seeking
      ) {
        return;
      }

      if (Math.abs(video.currentTime - pendingSeekSeconds) <= 0.25) {
        finishPendingSeek();
        return;
      }

      if (seekAttempts >= 3) {
        finishPendingSeek();
        return;
      }

      try {
        seekAttempts += 1;
        video.currentTime = pendingSeekSeconds;
      } catch {
        // Keep the seek pending; the next media event will retry it.
      }
    }

    const reportTime = () => {
      if (!video || !Number.isFinite(video.currentTime)) return;

      if (pendingSeekSeconds !== null) {
        if (video.seeking) {
          return;
        }
        applyPendingSeek();
        if (pendingSeekSeconds !== null) {
          onTimeUpdate(video.currentTime);
          return;
        }
      }

      onTimeUpdate(video.currentTime);
    };

    const handlePlay = () => onPlayingChange(true);
    const handlePause = () => onPlayingChange(false);
    const handleVideoLoaded = () => {
      setIsLoading(false);
      applyPendingSeek();
    };
    const handleError = () => {
      if (disposed) return;
      setIsLoading(false);
      setError('Arvan could not initialize or play the video.');
      onPlayingChange(false);
      onControllerReady(null);
    };

    const connectVideo = () => {
      if (disposed || !host) return;
      const media = host.querySelector('video');
      if (!media || media === video) return;

      if (video) {
        video.removeEventListener('timeupdate', reportTime);
        video.removeEventListener('seeked', reportTime);
        video.removeEventListener('playing', handlePlay);
        video.removeEventListener('pause', handlePause);
        video.removeEventListener('loadeddata', handleVideoLoaded);
        video.removeEventListener('canplay', handleVideoLoaded);
      }

      video = media;
      video.controls = false;
      video.removeAttribute('controls');
      video.disablePictureInPicture = true;
      video.disableRemotePlayback = true;
      video.addEventListener('timeupdate', reportTime);
      video.addEventListener('seeked', reportTime);
      video.addEventListener('playing', handlePlay);
      video.addEventListener('pause', handlePause);
      video.addEventListener('loadeddata', handleVideoLoaded);
      video.addEventListener('canplay', handleVideoLoaded);
      video.addEventListener('loadedmetadata', handleVideoLoaded);
      if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
        setIsLoading(false);
      }

      const controller: PlayerController = {
        play: () => {
          if (!video) return;
          if (pendingSeekSeconds !== null) {
            pendingPlay = true;
            applyPendingSeek();
            return;
          }
          playVideo();
        },
        pause: () => {
          pendingPlay = false;
          resumeAfterSeek = false;
          video?.pause();
        },
        seekTo: (seconds) => {
          if (!video) return;
          const target = Math.max(0, seconds);
          resumeAfterSeek = !video.paused;
          pendingPlay = false;
          seekAttempts = 0;
          pendingSeekSeconds = target;
          onTimeUpdate(target);
          if (resumeAfterSeek) video.pause();
          applyPendingSeek();
        },
      };
      onControllerReady(controller);
    };

    const handleReady = () => {
      if (disposed) return;
      setIsLoading(false);
      connectVideo();
    };

    const setupFrame = () => {
      if (disposed) return;
      try {
        documentRef = frame.contentDocument;
        host = documentRef?.getElementById('r1p') ?? null;
        if (!documentRef || !host) return;
        host.addEventListener('ready', handleReady);
        host.addEventListener('error', handleError);
        host.addEventListener('playeriniterror', handleError);
        host.addEventListener('timeupdate', reportTime);
        host.addEventListener('play', handlePlay);
        host.addEventListener('playing', handlePlay);
        host.addEventListener('pause', handlePause);
        observer = new MutationObserver(connectVideo);
        observer.observe(host, { childList: true, subtree: true });
        connectVideo();
      } catch {
        handleError();
      }
    };

    frame.addEventListener('load', setupFrame);
    setIsLoading(true);
    setError(null);
    onPlayingChange(false);
    onControllerReady(null);
    if (frame.contentDocument?.readyState === 'complete') setupFrame();

    return () => {
      disposed = true;
      frame.removeEventListener('load', setupFrame);
      observer?.disconnect();
      host?.removeEventListener('ready', handleReady);
      host?.removeEventListener('error', handleError);
      host?.removeEventListener('playeriniterror', handleError);
      host?.removeEventListener('timeupdate', reportTime);
      host?.removeEventListener('play', handlePlay);
      host?.removeEventListener('playing', handlePlay);
      host?.removeEventListener('pause', handlePause);
      video?.removeEventListener('timeupdate', reportTime);
      video?.removeEventListener('seeked', reportTime);
      video?.removeEventListener('playing', handlePlay);
      video?.removeEventListener('pause', handlePause);
      video?.removeEventListener('loadeddata', handleVideoLoaded);
      video?.removeEventListener('canplay', handleVideoLoaded);
      video?.removeEventListener('loadedmetadata', handleVideoLoaded);
      video?.pause();
      pendingPlay = false;
      resumeAfterSeek = false;
      pendingSeekSeconds = null;
      onPlayingChange(false);
      onControllerReady(null);
    };
  }, [configUrl, onControllerReady, onPlayingChange, onTimeUpdate, srcDoc]);

  return (
    <div
      className={`relative overflow-hidden bg-black ${isFullscreen ? 'h-full w-full' : 'learning-video-frame rounded-2xl bg-slate-900 border border-slate-800 shadow-xl'}`}
      onPointerEnter={(event) => setIsPointerOverVideo(event.pointerType === 'mouse')}
      onPointerDown={() => setIsPointerOverVideo(true)}
      onPointerLeave={() => setIsPointerOverVideo(false)}
    >
      <iframe
        ref={frameRef}
        title="Arvan video player"
        srcDoc={srcDoc}
        className="absolute inset-0 h-full w-full border-0"
        allow="autoplay; fullscreen 'none'; picture-in-picture 'none'"
        referrerPolicy="strict-origin-when-cross-origin"
      />
      {!isLoading && !error && (
        <button
          type="button"
          onClick={onTogglePlay}
          style={{ display: 'none' }}
          aria-label={isPlaying ? 'Pause video' : 'Play video'}
          title={isPlaying ? 'Pause video' : 'Play video'}
          className={`absolute left-1/2 top-1/2 z-10 grid h-14 w-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-black/55 text-white ring-1 ring-white/35 backdrop-blur-sm transition hover:bg-black/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${isPlaying && !isPointerOverVideo ? 'opacity-0' : 'opacity-100'}`}
        >
          {isPlaying ? (
            <Pause className="h-6 w-6 fill-current" />
          ) : (
            <Play className="ml-0.5 h-6 w-6 fill-current" />
          )}
        </button>
      )}
      {isLoading && !error && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-900/80 text-slate-300">
          <Loader2 className="h-6 w-6 animate-spin text-amber-400" />
          <span className="text-xs">Loading Arvan player...</span>
        </div>
      )}
      {error && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-950/95 p-4 text-center">
          <AlertTriangle className="h-5 w-5 text-amber-300" />
          <p className="text-xs text-slate-200">{error}</p>
          <div className="flex gap-2">
            <a href={playerUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-xl bg-slate-800 px-3 py-2 text-xs text-white">
              <ExternalLink className="h-3.5 w-3.5" /> Open Arvan Player
            </a>
            {onTryYouTube && (
              <button type="button" onClick={onTryYouTube} className="rounded-xl bg-amber-400 px-3 py-2 text-xs font-semibold text-slate-950">Switch to YouTube</button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
