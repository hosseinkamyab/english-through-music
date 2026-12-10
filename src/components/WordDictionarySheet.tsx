import { BookOpen, X } from 'lucide-react';
import type { LyricLine, WordTiming } from '../types/song';
import { normalizeWordKey } from '../utils/lyricsSync';

interface WordDictionarySheetProps {
  word: WordTiming | null;
  line: LyricLine | null;
  meaningFa: string | null;
  onClose: () => void;
}

export function WordDictionarySheet({
  word,
  line,
  meaningFa,
  onClose,
}: WordDictionarySheetProps) {
  if (!word) {
    return null;
  }

  const cleanWord = normalizeWordKey(word.text) || word.text;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/70 backdrop-blur-xs p-3 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Persian meaning for ${cleanWord}`}
    >
      <div
        className="w-full max-w-md rounded-3xl bg-slate-900 border border-slate-700/80 p-5 shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="rounded-xl bg-amber-400/15 p-2 text-amber-300">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wider text-slate-400">
                Word Meaning
              </p>
              <h2 className="text-xl font-bold text-white">{cleanWord}</h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close dictionary popup"
            className="rounded-xl bg-slate-800 hover:bg-slate-700 p-2 text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="rounded-2xl bg-slate-950/80 border border-slate-800 p-4">
          {meaningFa ? (
            <p
              dir="rtl"
              className="font-persian text-lg font-semibold text-amber-300 leading-relaxed"
            >
              {meaningFa}
            </p>
          ) : (
            <p dir="rtl" className="font-persian text-sm text-slate-400">
              معنی این واژه هنوز به واژه‌نامه این آهنگ اضافه نشده است.
            </p>
          )}
        </div>

        {line && (
          <div className="space-y-1 text-xs text-slate-400">
            <p className="text-slate-300">{line.english}</p>
            <p dir="rtl" className="font-persian text-slate-400">
              {line.persian}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
