import { useState } from 'react';
import { FileCode2, Trash2, CheckCircle2, Upload } from 'lucide-react';
import {
  SAMPLE_CUSTOM_LYRICS_JSON,
  parseLocalLyricsInput,
  type LocalLyricsPayload,
} from '../utils/localLyrics';

interface LocalLyricsPanelProps {
  hasCustomLoaded: boolean;
  onLoadLyrics: (payload: LocalLyricsPayload) => void;
  onClearLyrics: () => void;
}

export function LocalLyricsPanel({
  hasCustomLoaded,
  onLoadLyrics,
  onClearLyrics,
}: LocalLyricsPanelProps) {
  const [rawText, setRawText] = useState('');
  const [error, setError] = useState<string | null>(null);

  const applyInput = (text: string) => {
    try {
      const payload = parseLocalLyricsInput(text);
      setError(null);
      onLoadLyrics(payload);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid JSON or VTT/SRT format.');
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setRawText(text);
    applyInput(text);
  };

  return (
    <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-4 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <FileCode2 className="w-4 h-4 text-sky-300 shrink-0" />
          <h3 className="text-sm font-semibold text-white">
            Local-Only Lyrics Loader (JSON / VTT / SRT)
          </h3>
        </div>
        {hasCustomLoaded && (
          <span className="inline-flex items-center gap-1 text-[11px] text-emerald-300">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Loaded locally</span>
          </span>
        )}
      </div>

      <p className="text-xs text-slate-400 leading-relaxed">
        Paste JSON or a <code className="text-slate-200">.vtt</code> /{' '}
        <code className="text-slate-200">.srt</code> file below, or choose a
        file from your device. Data stays only in your browser&apos;s{' '}
        <code className="text-slate-200">localStorage</code>.
      </p>

      <textarea
        value={rawText}
        onChange={(e) => setRawText(e.target.value)}
        rows={5}
        placeholder="Paste JSON or WEBVTT subtitles here..."
        className="w-full rounded-xl bg-slate-950 border border-slate-800 focus:border-sky-400 focus:outline-none p-3 font-mono text-xs text-slate-200 placeholder:text-slate-600"
      />

      {error && <p className="text-xs text-rose-400">{error}</p>}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => applyInput(rawText)}
          className="rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 px-3.5 py-2 text-xs font-semibold transition cursor-pointer"
        >
          Load Lyrics
        </button>

        <label className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-2 text-xs font-medium transition cursor-pointer">
          <Upload className="w-3.5 h-3.5" />
          <span>Choose File</span>
          <input
            type="file"
            accept=".json,.vtt,.srt,text/vtt,application/json"
            onChange={handleFileChange}
            className="hidden"
          />
        </label>

        <button
          type="button"
          onClick={() => {
            setRawText(SAMPLE_CUSTOM_LYRICS_JSON);
            setError(null);
          }}
          className="rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-2 text-xs font-medium transition cursor-pointer"
        >
          Example JSON
        </button>

        {hasCustomLoaded && (
          <button
            type="button"
            onClick={() => {
              setRawText('');
              setError(null);
              onClearLyrics();
            }}
            className="inline-flex items-center gap-1 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 px-3 py-2 text-xs font-medium transition cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear</span>
          </button>
        )}
      </div>
    </div>
  );
}
