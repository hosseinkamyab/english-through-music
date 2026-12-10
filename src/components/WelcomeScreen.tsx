import { Music2, Sparkles, Languages, MousePointerClick, ArrowRight } from 'lucide-react';

interface WelcomeScreenProps {
  onStart: () => void;
}

export function WelcomeScreen({ onStart }: WelcomeScreenProps) {
  return (
    <div className="min-h-dvh flex flex-col justify-between px-5 py-8 max-w-md mx-auto">
      <div className="space-y-6 pt-4">
        <div className="inline-flex items-center gap-2 rounded-full bg-amber-400/10 border border-amber-400/25 px-3.5 py-1.5 text-xs font-medium text-amber-300">
          <Sparkles className="w-3.5 h-3.5" />
          <span>MVP Prototype · Milestone 1</span>
        </div>

        <div className="space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-lg shadow-amber-500/20">
            <Music2 className="w-7 h-7 text-slate-950" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-white">
            English Through Music
          </h1>
          <p
            dir="rtl"
            className="font-persian text-lg text-amber-300/95 font-medium leading-relaxed"
          >
            یادگیری زبان انگلیسی با تماشای موزیک ویدیو
          </p>
          <p className="text-sm text-slate-300 leading-relaxed">
            Watch official music videos, follow English lyrics highlighted word
            by word in real time, read Persian translations, and tap any word to
            see its meaning.
          </p>
        </div>

        <div className="space-y-3 pt-2">
          <FeatureCard
            icon={<Music2 className="w-4 h-4 text-amber-300" />}
            title="Word-by-Word Sync"
            description="Every sung word lights up in sync with the embedded YouTube player."
          />
          <FeatureCard
            icon={<Languages className="w-4 h-4 text-sky-300" />}
            title="Bilingual Toggle"
            description="Show or hide English lyrics and Persian translations independently."
          />
          <FeatureCard
            icon={<MousePointerClick className="w-4 h-4 text-emerald-300" />}
            title="Tap-to-Translate"
            description="Tap any English word to view its Persian meaning without leaving the song."
          />
        </div>
      </div>

      <div className="pt-8 space-y-3">
        <button
          type="button"
          onClick={onStart}
          className="w-full flex items-center justify-center gap-2 rounded-2xl bg-amber-400 hover:bg-amber-300 active:scale-[0.99] transition px-5 py-4 font-semibold text-slate-950 shadow-lg shadow-amber-500/20 cursor-pointer"
        >
          <span>Choose a Song</span>
          <span dir="rtl" className="font-persian text-sm opacity-80">
            (انتخاب آهنگ)
          </span>
          <ArrowRight className="w-4 h-4" />
        </button>
        <p className="text-center text-xs text-slate-500">
          Mobile-first learning experience · No account needed
        </p>
      </div>
    </div>
  );
}

interface FeatureCardProps {
  icon: React.ReactNode;
  title: string;
  description: string;
}

function FeatureCard({ icon, title, description }: FeatureCardProps) {
  return (
    <div className="flex items-start gap-3.5 rounded-2xl bg-slate-900/80 border border-slate-800/90 p-4">
      <div className="mt-0.5 rounded-xl bg-slate-800 p-2 shrink-0">{icon}</div>
      <div>
        <h2 className="text-sm font-semibold text-slate-100">{title}</h2>
        <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
          {description}
        </p>
      </div>
    </div>
  );
}
