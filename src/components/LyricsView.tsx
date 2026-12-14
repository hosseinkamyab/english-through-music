import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Minimize2,
  Pause,
  Play,
} from 'lucide-react';
import type { LyricLine, WordTiming } from '../types/song';
import {
  findActivePosition,
  findDisplayLineIndex,
  formatTime,
  lookupWordMeaning,
} from '../utils/lyricsSync';

interface LyricsViewProps {
  lines: LyricLine[];
  dictionary: Record<string, string>;
  currentTime: number;
  showEnglish: boolean;
  showPersian: boolean;
  isPlaying: boolean;
  canTogglePlay: boolean;
  variant?: 'card' | 'overlay';
  onToggleEnglish: () => void;
  onTogglePersian: () => void;
  onTogglePlay: () => void;
  onLineSeek: (seconds: number) => void;
  onExitFullscreen?: () => void;
  primaryLyricsLabel?: string;
  translationLabel?: string;
  translationDirection?: 'ltr' | 'rtl';
  pronounceWords?: boolean;
  lyricControlsLanguage?: 'en' | 'fa';
}

const SWIPE_THRESHOLD_PX = 48;
const DRAG_ACTIVATION_PX = 12;

function pronounceWord(text: string): void {
  if (
    typeof window === 'undefined' ||
    !('speechSynthesis' in window) ||
    typeof SpeechSynthesisUtterance === 'undefined'
  ) {
    return;
  }

  const speech = window.speechSynthesis;
  speech.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'en-US';
  speech.speak(utterance);
}

export function LyricsView({
  lines,
  dictionary,
  currentTime,
  showEnglish,
  showPersian,
  isPlaying,
  canTogglePlay,
  variant = 'card',
  onToggleEnglish,
  onTogglePersian,
  onTogglePlay,
  onLineSeek,
  onExitFullscreen,
  primaryLyricsLabel = 'EN',
  translationLabel,
  translationDirection = 'rtl',
  pronounceWords = true,
  lyricControlsLanguage = 'fa',
}: LyricsViewProps) {
  const { lineIndex: activeLineIndex, wordIndex: activeWordIndex } =
    findActivePosition(lines, currentTime);
  const displayIndex = findDisplayLineIndex(lines, currentTime);

  const [dragOffsetX, setDragOffsetX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [tappedWord, setTappedWord] = useState<{
    lineId: string;
    wordIdx: number;
    word: WordTiming;
  } | null>(null);
  const [tooltipNudgeX, setTooltipNudgeX] = useState(0);

  const cardRef = useRef<HTMLDivElement | null>(null);
  const activeWordButtonRef = useRef<HTMLButtonElement | null>(null);
  const tooltipRef = useRef<HTMLDivElement | null>(null);
  const pointerStartRef = useRef<{ x: number; y: number } | null>(null);
  const didSwipeRef = useRef(false);

  const canGoPrev = displayIndex > 0;
  const canGoNext = displayIndex >= 0 && displayIndex < lines.length - 1;

  const currentLine = displayIndex >= 0 ? lines[displayIndex] : null;
  const nextLine =
    displayIndex >= 0 && displayIndex + 1 < lines.length
      ? lines[displayIndex + 1]
      : null;

  // Close floating word meaning when line changes or user taps outside
  useEffect(() => {
    setTappedWord(null);
  }, [currentLine?.id]);

  useEffect(() => {
    if (!tappedWord) return;
    const handleOutsideClick = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node | null;
      if (
        tooltipRef.current?.contains(target) ||
        activeWordButtonRef.current?.contains(target)
      ) {
        return;
      }
      setTappedWord(null);
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('touchstart', handleOutsideClick);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('touchstart', handleOutsideClick);
    };
  }, [tappedWord]);

  // Keep floating tooltip inside card edges on narrow mobile screens
  useLayoutEffect(() => {
    if (!tappedWord || !tooltipRef.current || !cardRef.current) {
      setTooltipNudgeX(0);
      return;
    }
    const cardRect = cardRef.current.getBoundingClientRect();
    const tipRect = tooltipRef.current.getBoundingClientRect();
    const padding = 8;

    let nudge = 0;
    if (tipRect.left < cardRect.left + padding) {
      nudge = cardRect.left + padding - tipRect.left;
    } else if (tipRect.right > cardRect.right - padding) {
      nudge = cardRect.right - padding - tipRect.right;
    }
    setTooltipNudgeX(nudge);
  }, [tappedWord]);

  const goToLine = (targetIndex: number) => {
    const target = lines[targetIndex];
    if (!target) return;
    setTappedWord(null);
    onLineSeek(target.start);
  };

  const handleGoPrev = () => {
    if (canGoPrev) {
      goToLine(displayIndex - 1);
    }
  };

  const handleGoNext = () => {
    if (canGoNext) {
      goToLine(displayIndex + 1);
    }
  };

  // Keyboard arrow navigation on desktop (Left = previous + rewind, Right = next + forward)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === 'ArrowLeft') {
        if (displayIndex > 0) {
          e.preventDefault();
          onLineSeek(lines[displayIndex - 1].start);
        }
      } else if (e.key === 'ArrowRight') {
        if (displayIndex >= 0 && displayIndex < lines.length - 1) {
          e.preventDefault();
          onLineSeek(lines[displayIndex + 1].start);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [displayIndex, lines, onLineSeek]);

  if (!currentLine) {
    return null;
  }

  const isCurrentLineActive = displayIndex === activeLineIndex;
  const isOverlay = variant === 'overlay';

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    pointerStartRef.current = { x: e.clientX, y: e.clientY };
    didSwipeRef.current = false;
    setIsDragging(false);
    setDragOffsetX(0);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointerStartRef.current) return;
    const dx = e.clientX - pointerStartRef.current.x;
    const dy = e.clientY - pointerStartRef.current.y;

    if (Math.abs(dx) > DRAG_ACTIVATION_PX && Math.abs(dx) > Math.abs(dy)) {
      didSwipeRef.current = true;
      setTappedWord(null);
      setIsDragging(true);
      const clamped = Math.max(-110, Math.min(110, dx));
      setDragOffsetX(clamped);
    }
  };

  const handlePointerRelease = () => {
    if (!pointerStartRef.current) return;
    const dx = dragOffsetX;
    pointerStartRef.current = null;
    setIsDragging(false);
    setDragOffsetX(0);

    // Swipe left = previous line + rewind music; Swipe right = next line + advance music
    if (dx <= -SWIPE_THRESHOLD_PX && canGoPrev) {
      handleGoPrev();
    } else if (dx >= SWIPE_THRESHOLD_PX && canGoNext) {
      handleGoNext();
    }
  };

  return (
    <div className={isOverlay ? 'space-y-2.5 select-none' : 'space-y-3 select-none'}>
      {/* Focused Swipeable Lyric Card */}
      <div
        ref={cardRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerRelease}
        onPointerCancel={handlePointerRelease}
        style={{
          transform: `translateX(${dragOffsetX}px)`,
          transition: isDragging ? 'none' : 'transform 180ms ease-out',
        }}
        className={`relative touch-pan-y transition-colors ${
          isOverlay
            ? `rounded-2xl border px-3.5 py-2.5 sm:px-5 sm:py-3 backdrop-blur-md shadow-2xl ${
                isCurrentLineActive
                  ? 'bg-slate-950/70 border-amber-400/50'
                  : 'bg-slate-950/60 border-white/15'
              }`
            : `rounded-3xl border p-4 sm:p-5 shadow-xl ${
                isCurrentLineActive
                  ? 'bg-slate-900 border-amber-400/60 shadow-amber-500/10'
                  : 'bg-slate-900/80 border-slate-800'
              }`
        }`}
      >
        {/* Top Row Inside Lyrics Border: Timestamp + Line + Live + EN/فا + (Exit in Fullscreen) */}
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="flex flex-wrap items-center justify-between gap-2 mb-1.5"
        >
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => onLineSeek(currentLine.start)}
              title="Replay this line"
              className={`inline-flex items-center gap-1 rounded-xl px-2 py-0.5 text-[11px] font-medium transition cursor-pointer ${
                isCurrentLineActive
                  ? 'bg-amber-400/20 text-amber-300'
                  : 'bg-slate-800/90 text-slate-300 hover:text-white'
              }`}
            >
              <Play className="w-2.5 h-2.5 fill-current" />
              <span>{formatTime(currentLine.start)}</span>
            </button>

            <span className="text-[11px] font-medium text-slate-400">
              {displayIndex + 1}/{lines.length}
            </span>

            {isCurrentLineActive && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Live
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleEnglish}
              aria-pressed={showEnglish}
              className={`inline-flex items-center gap-1 rounded-xl px-2 py-1 text-[11px] font-medium border transition cursor-pointer ${
                showEnglish
                  ? 'bg-amber-400/20 border-amber-400/45 text-amber-200'
                  : 'bg-slate-900/80 border-slate-700 text-slate-400'
              }`}
            >
              {showEnglish ? (
                <Eye className="w-3 h-3" />
              ) : (
                <EyeOff className="w-3 h-3" />
              )}
              <span>{primaryLyricsLabel}</span>
            </button>

            <button
              type="button"
              onClick={onTogglePersian}
              aria-pressed={showPersian}
              className={`inline-flex items-center gap-1 rounded-xl px-2 py-1 text-[11px] font-medium border transition cursor-pointer ${
                showPersian
                  ? 'bg-sky-400/20 border-sky-400/45 text-sky-200'
                  : 'bg-slate-900/80 border-slate-700 text-slate-400'
              }`}
            >
              {showPersian ? (
                <Eye className="w-3 h-3" />
              ) : (
                <EyeOff className="w-3 h-3" />
              )}
              <span
                className={translationDirection === 'rtl' ? 'font-persian' : ''}
              >
                {translationLabel ?? '\u0641\u0627'}
              </span>
            </button>

            {isOverlay && onExitFullscreen && (
              <button
                type="button"
                onClick={onExitFullscreen}
                title="Exit Fullscreen"
                className="inline-flex items-center gap-1 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/40 px-2.5 py-1 text-[11px] font-medium text-rose-200 transition cursor-pointer"
              >
                <Minimize2 className="w-3 h-3" />
                <span>Exit</span>
              </button>
            )}
          </div>
        </div>

        {/* Persian Tap Hint or Drag Status */}
        <div className={isOverlay ? 'mb-1.5 text-center' : 'mb-2.5 text-center'}>
          {dragOffsetX <= -20 && canGoPrev ? (
            <span className="text-[11px] text-amber-300">
              ← Release for previous
            </span>
          ) : dragOffsetX >= 20 && canGoNext ? (
            <span className="text-[11px] text-amber-300">
              Release for next →
            </span>
          ) : (
            <span
              dir={lyricControlsLanguage === 'fa' ? 'rtl' : 'ltr'}
              className={(lyricControlsLanguage === 'fa' ? 'font-persian ' : '') + 'text-[11px] text-slate-400'}
            >
              {lyricControlsLanguage === 'en' ? 'Tap a word to see its meaning.' : "روی هر کلمه بزن تا معنیش رو ببینی"}
            </span>
          )}
        </div>

        {/* Body when both EN & فا are hidden */}
        {!showEnglish && !showPersian ? (
          <div className="py-3 text-center space-y-1">
            <p className="text-xs sm:text-sm text-slate-300">
              {lyricControlsLanguage === 'en' ? 'Lyrics and translation are hidden.' : 'English and Persian text are hidden.'}
            </p>
            <p dir={lyricControlsLanguage === 'fa' ? 'rtl' : 'ltr'}
              className={(lyricControlsLanguage === 'fa' ? 'font-persian ' : '') + 'text-xs text-slate-400'}
            >
              {lyricControlsLanguage === 'en' ? 'Turn on the lyrics or translation to show the text.' : "برای مشاهده متن، گزینه EN یا فا را از بالای کادر روشن کنید."}
            </p>
          </div>
        ) : (
          <>
            {/* English Words with Inline Floating Blurred Meaning */}
            {showEnglish && (
              <div
                dir="ltr"
                className={`flex flex-wrap items-baseline justify-center gap-x-1.5 leading-relaxed ${
                  isOverlay ? 'gap-y-1 py-0.5' : 'gap-y-2 py-1'
                }`}
              >
                {currentLine.words.map((word, wordIdx) => {
                  const isActiveWord =
                    isCurrentLineActive && wordIdx === activeWordIndex;
                  const isPastWord =
                    isCurrentLineActive &&
                    activeWordIndex >= 0 &&
                    wordIdx < activeWordIndex;
                  const isTooltipOpen =
                    tappedWord?.lineId === currentLine.id &&
                    tappedWord?.wordIdx === wordIdx;

                  const meaning = isTooltipOpen
                    ? lookupWordMeaning(word, dictionary)
                    : null;

                  return (
                    <div
                      key={`${currentLine.id}-w-${wordIdx}`}
                      className="relative inline-flex"
                    >
                      {isTooltipOpen && (
                        <div
                          ref={tooltipRef}
                          onPointerDown={(e) => e.stopPropagation()}
                          style={{
                            transform: `translateX(calc(-50% + ${tooltipNudgeX}px))`,
                          }}
                          className="absolute bottom-full left-1/2 mb-2.5 z-30 pointer-events-auto rounded-xl bg-slate-900/80 backdrop-blur-md border border-amber-400/40 px-3 py-1.5 shadow-xl shadow-black/50 whitespace-nowrap"
                        >
                          <span
                            dir={translationDirection}
                            className={
                              (translationDirection === 'rtl' ? 'font-persian ' : '') +
                              'block text-sm font-medium text-amber-200'
                            }
                          >
                            {meaning ??
                              (translationDirection === 'rtl'
                                ? '\u0645\u0639\u0646\u06cc \u062b\u0628\u062a \u0646\u0634\u062f\u0647'
                                : 'Meaning unavailable')}
                          </span>
                          <span
                            style={{
                              transform: `translateX(calc(-50% - ${tooltipNudgeX}px)) rotate(45deg)`,
                            }}
                            className="absolute top-full left-1/2 -mt-1 w-2 h-2 bg-slate-900/80 border-r border-b border-amber-400/40"
                          />
                        </div>
                      )}

                      <button
                        ref={isTooltipOpen ? activeWordButtonRef : null}
                        type="button"
                        onClick={() => {
                          if (didSwipeRef.current) {
                            didSwipeRef.current = false;
                            return;
                          }
                          if (pronounceWords) pronounceWord(word.text);
                          setTappedWord((prev) =>
                            prev?.lineId === currentLine.id &&
                            prev?.wordIdx === wordIdx
                              ? null
                              : { lineId: currentLine.id, wordIdx, word }
                          );
                        }}
                        className={`rounded-xl px-2 transition-all duration-100 cursor-pointer active:scale-95 font-medium ${
                          isOverlay
                            ? 'py-0.5 text-base sm:text-xl'
                            : 'py-1 text-lg sm:text-xl'
                        } ${
                          isActiveWord
                            ? 'bg-amber-400 text-slate-950 font-bold shadow-md shadow-amber-400/35 scale-[1.04]'
                            : isTooltipOpen
                              ? 'bg-slate-800 text-amber-200 ring-1 ring-amber-400/50'
                              : isPastWord
                                ? 'text-amber-200/90 hover:bg-slate-800/80'
                                : 'text-white hover:bg-slate-800/80'
                        }`}
                      >
                        {word.text}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Persian Translation */}
            {showPersian && currentLine.persian.trim().length > 0 && (
              <p
                dir={translationDirection}
                className={`${translationDirection === 'rtl' ? 'font-persian ' : ''}text-center leading-relaxed ${
                  isOverlay ? 'text-xs sm:text-base' : 'text-sm sm:text-base'
                } ${
                  showEnglish
                    ? isOverlay
                      ? 'mt-2 pt-2 border-t border-white/10'
                      : 'mt-3 pt-3 border-t border-slate-800/80'
                    : 'py-1'
                } ${isCurrentLineActive ? 'text-sky-200' : 'text-slate-200'}`}
              >
                {currentLine.persian}
              </p>
            )}
          </>
        )}
      </div>

      {/* Bottom Transport Bar: Previous · Play/Pause (same height, wider) · Next */}
      <TransportControls
        lyricControlsLanguage={lyricControlsLanguage}
        canGoPrev={canGoPrev}
        canGoNext={canGoNext}
        isPlaying={isPlaying}
        canTogglePlay={canTogglePlay}
        variant={variant}
        onPrev={handleGoPrev}
        onTogglePlay={onTogglePlay}
        onNext={handleGoNext}
      />

      {/* Subtle Up-Next Preview (card mode only so fullscreen video stays unobstructed) */}
      {!isOverlay && nextLine && (showEnglish || showPersian) && (
        <button
          type="button"
          onClick={() => goToLine(displayIndex + 1)}
          className="w-full text-center rounded-2xl bg-slate-900/40 hover:bg-slate-900/70 border border-slate-800/60 px-4 py-2.5 transition cursor-pointer"
        >
          <span className="block text-[10px] uppercase tracking-wider text-slate-500 mb-0.5">
            Up next · {formatTime(nextLine.start)}
          </span>
          {showEnglish && (
            <span className="block text-xs sm:text-sm text-slate-400 truncate">
              {nextLine.english}
            </span>
          )}
          {!showEnglish && showPersian && nextLine.persian.trim().length > 0 && (
            <span
              dir={translationDirection}
              className={(translationDirection === 'rtl' ? 'font-persian ' : '') + 'block text-xs sm:text-sm text-slate-400 truncate'}
            >
              {nextLine.persian}
            </span>
          )}
        </button>
      )}
    </div>
  );
}

interface TransportControlsProps {
  lyricControlsLanguage: 'en' | 'fa';
  canGoPrev: boolean;
  canGoNext: boolean;
  isPlaying: boolean;
  canTogglePlay: boolean;
  variant: 'card' | 'overlay';
  onPrev: () => void;
  onTogglePlay: () => void;
  onNext: () => void;
}

function TransportControls({
  lyricControlsLanguage,
  canGoPrev,
  canGoNext,
  isPlaying,
  canTogglePlay,
  variant,
  onPrev,
  onTogglePlay,
  onNext,
}: TransportControlsProps) {
  const isOverlay = variant === 'overlay';

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-center gap-2.5">
        <button
          type="button"
          onClick={onPrev}
          disabled={!canGoPrev}
          className={`h-11 inline-flex items-center justify-center gap-1 rounded-2xl disabled:opacity-35 disabled:pointer-events-none border px-3.5 sm:px-4 text-xs sm:text-sm font-medium text-slate-100 transition cursor-pointer shrink-0 ${
            isOverlay
              ? 'bg-slate-950/75 hover:bg-slate-900/90 backdrop-blur-md border-white/15'
              : 'bg-slate-900 hover:bg-slate-800 border-slate-800'
          }`}
        >
          <ChevronLeft className="w-4 h-4 text-amber-300" />
          <span className={lyricControlsLanguage === 'fa' ? 'font-persian' : ''}>
            {lyricControlsLanguage === 'en' ? 'Previous sentence' : "جمله قبلی"}
          </span>
        </button>

        <button
          type="button"
          onClick={onTogglePlay}
          disabled={!canTogglePlay}
          className="h-11 flex-1 max-w-[190px] inline-flex items-center justify-center gap-2 rounded-2xl bg-amber-400 hover:bg-amber-300 disabled:opacity-40 disabled:pointer-events-none px-6 text-sm font-semibold text-slate-950 shadow-lg shadow-amber-500/20 active:scale-[0.99] transition cursor-pointer"
        >
          {isPlaying ? (
            <>
              <Pause className="w-4 h-4 fill-current" />
              <span>Pause</span>
            </>
          ) : (
            <>
              <Play className="w-4 h-4 fill-current" />
              <span>Play</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onNext}
          disabled={!canGoNext}
          className={`h-11 inline-flex items-center justify-center gap-1 rounded-2xl disabled:opacity-35 disabled:pointer-events-none border px-3.5 sm:px-4 text-xs sm:text-sm font-medium text-slate-100 transition cursor-pointer shrink-0 ${
            isOverlay
              ? 'bg-slate-950/75 hover:bg-slate-900/90 backdrop-blur-md border-white/15'
              : 'bg-slate-900 hover:bg-slate-800 border-slate-800'
          }`}
        >
          <span className={lyricControlsLanguage === 'fa' ? 'font-persian' : ''}>
            {lyricControlsLanguage === 'en' ? 'Next sentence' : "جمله بعدی"}
          </span>
          <ChevronRight className="w-4 h-4 text-amber-300" />
        </button>
      </div>

      {!isOverlay && (
        <p className="text-[11px] text-slate-500 text-center">
          Swipe left to go back · swipe right for next
        </p>
      )}
    </div>
  );
}
