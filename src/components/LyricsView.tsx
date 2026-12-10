import { useEffect, useRef, useState } from 'react';
import { LocateFixed, Play } from 'lucide-react';
import type { LyricLine, WordTiming } from '../types/song';
import { findActivePosition, formatTime } from '../utils/lyricsSync';

interface LyricsViewProps {
  lines: LyricLine[];
  currentTime: number;
  showEnglish: boolean;
  showPersian: boolean;
  onWordTap: (word: WordTiming, line: LyricLine) => void;
  onLineSeek: (seconds: number) => void;
}

export function LyricsView({
  lines,
  currentTime,
  showEnglish,
  showPersian,
  onWordTap,
  onLineSeek,
}: LyricsViewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const lineRefs = useRef<Array<HTMLDivElement | null>>([]);
  const [autoScrollPaused, setAutoScrollPaused] = useState(false);
  const manualScrollTimerRef = useRef<number | null>(null);

  const { lineIndex: activeLineIndex, wordIndex: activeWordIndex } =
    findActivePosition(lines, currentTime);

  useEffect(() => {
    if (autoScrollPaused || activeLineIndex < 0) {
      return;
    }
    const target = lineRefs.current[activeLineIndex];
    if (target) {
      target.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }
  }, [activeLineIndex, autoScrollPaused]);

  useEffect(() => {
    return () => {
      if (manualScrollTimerRef.current !== null) {
        window.clearTimeout(manualScrollTimerRef.current);
      }
    };
  }, []);

  const handleUserScrollIntent = () => {
    if (!autoScrollPaused) {
      setAutoScrollPaused(true);
    }
    if (manualScrollTimerRef.current !== null) {
      window.clearTimeout(manualScrollTimerRef.current);
    }
    manualScrollTimerRef.current = window.setTimeout(() => {
      setAutoScrollPaused(false);
    }, 6000);
  };

  const handleRecenter = () => {
    setAutoScrollPaused(false);
    if (activeLineIndex >= 0) {
      lineRefs.current[activeLineIndex]?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }
  };

  if (!showEnglish && !showPersian) {
    return (
      <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-6 text-center space-y-2">
        <p className="text-sm text-slate-300">
          Both English lyrics and Persian translation are hidden.
        </p>
        <p dir="rtl" className="font-persian text-xs text-slate-400">
          برای مشاهده متن، گزینه English یا فارسی را از بالا روشن کنید.
        </p>
      </div>
    );
  }

  return (
    <div className="relative">
      {autoScrollPaused && activeLineIndex >= 0 && (
        <div className="sticky top-2 z-10 flex justify-center mb-2">
          <button
            type="button"
            onClick={handleRecenter}
            className="inline-flex items-center gap-1.5 rounded-full bg-amber-400 text-slate-950 px-3 py-1 text-xs font-semibold shadow-lg cursor-pointer"
          >
            <LocateFixed className="w-3.5 h-3.5" />
            <span>Follow Active Line</span>
          </button>
        </div>
      )}

      <div
        ref={containerRef}
        onWheel={handleUserScrollIntent}
        onTouchMove={handleUserScrollIntent}
        className="lyrics-scroll space-y-3 pb-10"
      >
        {lines.map((line, lineIdx) => {
          const isActiveLine = lineIdx === activeLineIndex;

          return (
            <div
              key={line.id}
              ref={(el) => {
                lineRefs.current[lineIdx] = el;
              }}
              className={`rounded-2xl border p-4 transition-all duration-200 ${
                isActiveLine
                  ? 'bg-slate-900 border-amber-400/60 shadow-lg shadow-amber-500/5'
                  : 'bg-slate-900/45 border-slate-800/80 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <button
                  type="button"
                  onClick={() => onLineSeek(line.start)}
                  title="Jump to this line"
                  className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-medium transition cursor-pointer ${
                    isActiveLine
                      ? 'bg-amber-400/20 text-amber-300'
                      : 'bg-slate-800/80 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Play className="w-2.5 h-2.5 fill-current" />
                  <span>{formatTime(line.start)}</span>
                </button>
                <span className="text-[11px] text-slate-500">
                  Tap any word for Persian
                </span>
              </div>

              {showEnglish && (
                <div
                  dir="ltr"
                  className="flex flex-wrap items-baseline gap-x-1.5 gap-y-1.5 leading-relaxed"
                >
                  {line.words.map((word, wordIdx) => {
                    const isActiveWord =
                      isActiveLine && wordIdx === activeWordIndex;
                    const isPastWordInActiveLine =
                      isActiveLine &&
                      activeWordIndex >= 0 &&
                      wordIdx < activeWordIndex;

                    return (
                      <button
                        key={`${line.id}-w-${wordIdx}`}
                        type="button"
                        onClick={() => onWordTap(word, line)}
                        className={`rounded-lg px-1.5 py-0.5 text-base sm:text-lg font-medium transition-all duration-100 cursor-pointer active:scale-95 ${
                          isActiveWord
                            ? 'bg-amber-400 text-slate-950 font-bold shadow-sm shadow-amber-400/40 scale-[1.03]'
                            : isPastWordInActiveLine
                              ? 'text-amber-200/90 hover:bg-slate-800'
                              : isActiveLine
                                ? 'text-white hover:bg-slate-800'
                                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                        }`}
                      >
                        {word.text}
                      </button>
                    );
                  })}
                </div>
              )}

              {showPersian && (
                <p
                  dir="rtl"
                  className={`font-persian text-sm sm:text-base leading-relaxed ${
                    showEnglish ? 'mt-3 pt-2.5 border-t border-slate-800/80' : ''
                  } ${isActiveLine ? 'text-sky-200' : 'text-slate-400'}`}
                >
                  {line.persian}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
