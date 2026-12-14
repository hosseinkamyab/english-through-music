import { useState } from 'react';
import {
  ArrowLeft,
  Play,
  Link2,
  ShieldCheck,
  FlaskConical,
  ChevronRight,
} from 'lucide-react';
import type { Song } from '../types/song';
import { extractYouTubeVideoId } from '../utils/youtube';

const SHOW_CUSTOM_YOUTUBE_LINK = false;

interface SongSelectionScreenProps {
  songs: Song[];
  onSelectSong: (songId: string) => void;
  onOpenCustomYouTube: (youtubeId: string) => void;
  onBack: () => void;
}

export function SongSelectionScreen({
  songs,
  onSelectSong,
  onOpenCustomYouTube,
  onBack,
}: SongSelectionScreenProps) {
  const [linkInput, setLinkInput] = useState('');
  const [linkError, setLinkError] = useState<string | null>(null);

  const handleOpenLink = (e: React.FormEvent) => {
    e.preventDefault();
    const id = extractYouTubeVideoId(linkInput);
    if (!id) {
      setLinkError(
        'Please enter a valid YouTube URL (youtube.com/watch?v=..., youtu.be/...) or 11-character video ID.'
      );
      return;
    }
    setLinkError(null);
    onOpenCustomYouTube(id);
  };

  return (
    <div className="h-dvh overflow-hidden px-4 py-3 max-w-md mx-auto space-y-3 flex flex-col">
      <header className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to welcome"
          className="rounded-xl bg-slate-900 border border-slate-800 p-2.5 text-slate-300 hover:text-white hover:border-slate-700 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div>
          <h1 className="text-xl font-bold text-white">Choose a Song</h1>
          <p dir="rtl" className="font-persian text-xs text-slate-400">
            یک آهنگ را برای یادگیری انتخاب کنید
          </p>
        </div>
      </header>

      <section className="flex min-h-0 flex-1 flex-col justify-center gap-6 w-full" aria-label="Curated songs">
        {songs.map((song) => (
          <button
            key={song.id}
            type="button"
            onClick={() => onSelectSong(song.id)}
            className="w-full text-left rounded-xl bg-slate-900/90 hover:bg-slate-900 border border-slate-800 hover:border-amber-400/50 transition p-3 space-y-2 cursor-pointer group"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                      song.isPublicDomainOrAuthorized
                        ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/25'
                        : 'bg-sky-500/15 text-sky-300 border border-sky-500/25'
                    }`}
                  >
                    {song.isPublicDomainOrAuthorized ? (
                      <>
                        <ShieldCheck className="w-3 h-3" />
                        <span>Synced Demo Ready</span>
                      </>
                    ) : (
                      <>
                        <FlaskConical className="w-3 h-3" />
                        <span>Embed Test + Local Lyrics</span>
                      </>
                    )}
                  </span>
                  <span className="text-[11px] text-slate-400 bg-slate-800 px-2 py-0.5 rounded-full">
                    {song.level}
                  </span>
                </div>
                <h2 className="text-base font-semibold text-white group-hover:text-amber-300 transition truncate">
                  {song.title}
                </h2>
                <p className="text-xs text-slate-400 truncate">{song.artist}</p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-amber-400/15 text-amber-300 flex items-center justify-center shrink-0 group-hover:bg-amber-400 group-hover:text-slate-950 transition">
                <Play className="w-4 h-4 fill-current" />
              </div>
            </div>

            <p className="text-[10px] text-slate-400 leading-snug line-clamp-1">{song.licenseNote}</p>
          </button>
        ))}
      </section>

      {SHOW_CUSTOM_YOUTUBE_LINK && (
        <section className="min-h-0 rounded-xl bg-slate-900/60 border border-slate-800/80 p-3 space-y-2">
          <div className="flex items-center gap-2">
            <Link2 className="w-4 h-4 text-amber-300" />
            <h2 className="text-sm font-semibold text-slate-100">
              Test Any YouTube Link
            </h2>
          </div>
          <p className="text-[11px] text-slate-400 leading-snug">
            Paste a YouTube link to test if its video allows embedding, and
            optionally load your own local lyrics JSON in the player.
          </p>
  
          <form onSubmit={handleOpenLink} className="space-y-2">
            <input
              type="text"
              value={linkInput}
              onChange={(e) => {
                setLinkInput(e.target.value);
                if (linkError) setLinkError(null);
              }}
              placeholder="https://www.youtube.com/watch?v=..."
              className="w-full rounded-xl bg-slate-950 border border-slate-800 focus:border-amber-400 focus:outline-none px-3 py-2 text-sm text-slate-100 placeholder:text-slate-600"
            />
            {linkError && (
              <p className="text-xs text-rose-400 leading-relaxed">{linkError}</p>
            )}
            <button
              type="submit"
              className="w-full flex items-center justify-center gap-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 px-4 py-2 text-sm font-medium transition cursor-pointer"
            >
              <span>Open Video in Learning Screen</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </form>
        </section>
      )}
    </div>
  );
}
