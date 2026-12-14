import { useEffect, useState } from 'react';
import { CURATED_SONGS } from './data/songs';
import type { ScreenRoute, Song } from './types/song';
import { WelcomeScreen } from './components/WelcomeScreen';
import { SongSelectionScreen } from './components/SongSelectionScreen';
import { LearningScreen } from './components/LearningScreen';

function parseRouteFromHash(hash: string): ScreenRoute {
  const cleaned = hash.replace(/^#/, '');
  if (cleaned === '/songs') {
    return { name: 'songs' };
  }
  if (cleaned.startsWith('/learn/')) {
    const rawParam = cleaned.slice('/learn/'.length);
    if (rawParam.startsWith('yt:')) {
      return {
        name: 'learn',
        songId: 'custom',
        customYoutubeId: rawParam.slice(3),
      };
    }
    return { name: 'learn', songId: decodeURIComponent(rawParam) };
  }
  return { name: 'welcome' };
}

function toHash(route: ScreenRoute): string {
  switch (route.name) {
    case 'welcome':
      return '#/';
    case 'songs':
      return '#/songs';
    case 'learn':
      if (route.customYoutubeId) {
        return `#/learn/yt:${route.customYoutubeId}`;
      }
      return `#/learn/${encodeURIComponent(route.songId)}`;
  }
}

export function App() {
  const [route, setRoute] = useState<ScreenRoute>(() =>
    parseRouteFromHash(window.location.hash)
  );

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseRouteFromHash(window.location.hash));
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = (next: ScreenRoute) => {
    const nextHash = toHash(next);
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    }
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  if (route.name === 'welcome') {
    return <WelcomeScreen onStart={() => navigate({ name: 'songs' })} />;
  }

  if (route.name === 'songs') {
    return (
      <SongSelectionScreen
        songs={CURATED_SONGS.filter((song) => song.id !== 'twinkle-twinkle')}
        onSelectSong={(songId) => navigate({ name: 'learn', songId })}
        onOpenCustomYouTube={(youtubeId) =>
          navigate({ name: 'learn', songId: 'custom', customYoutubeId: youtubeId })
        }
        onBack={() => navigate({ name: 'welcome' })}
      />
    );
  }

  const activeSong: Song = route.customYoutubeId
    ? {
        id: `custom-${route.customYoutubeId}`,
        title: `Custom YouTube Video (${route.customYoutubeId})`,
        artist: 'User-provided link',
        youtubeId: route.customYoutubeId,
        level: 'Intermediate',
        isPublicDomainOrAuthorized: false,
        licenseNote: 'Custom YouTube video test slot.',
        lines: [],
        dictionary: {},
      }
    : (CURATED_SONGS.find((s) => s.id === route.songId) ?? CURATED_SONGS[0]);

  return (
    <LearningScreen
      song={activeSong}
      onBack={() => navigate({ name: 'songs' })}
    />
  );
}
export default App;
