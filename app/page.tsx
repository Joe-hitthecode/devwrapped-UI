'use client';

// ---------------------------------------------------------------------------
// Dev Wrapped 2026 — prototype shell.
//
// Flow: landing -> trailer -> story cards (12) -> Top 5s -> share card.
// Reels are a separate full-screen mode reachable from the landing feed.
// The landing has its own music control. The trailer score and the lofi vibe
// for cards and reels share a mute setting.
//
// No backend, no auth, no real GitHub fetching. All data is sample data in
// lib/sample-data.ts. The backend (GitHub API + Netlify AI Gateway +
// Netlify Database) gets wired up later.
// ---------------------------------------------------------------------------

import { type CSSProperties, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Landing from '@/components/Landing';
import LandingBackground from '@/components/LandingBackground';
import LandingMusic, { type ThemeSong } from '@/components/LandingMusic';
import Trailer from '@/components/Trailer';
import StoryCards from '@/components/StoryCards';
import TopFives from '@/components/TopFives';
import Reels from '@/components/Reels';
import Podcast from '@/components/Podcast';
import ShareCard from '@/components/ShareCard';
import { type GlobeEntry, loadGlobeEntry, saveGlobeEntry } from '@/lib/globe-data';

const GlobeView = dynamic(() => import('@/components/GlobeView'), { ssr: false });
import wrapStyles from '@/components/WrapExperience.module.css';
import {
  FEED_PEOPLE,
  resolveProfile,
  type FeedPerson,
  type RoastIntensity,
} from '@/lib/sample-data';
import { music, vibeForPersona } from '@/lib/music';
import { stopSpeak } from '@/lib/speech';

type View = 'landing' | 'trailer' | 'cards' | 'top5' | 'share' | 'reels' | 'podcast' | 'globe';
type LandingTheme = 'system' | 'light' | 'dark';

type FeedItem = FeedPerson & { you?: boolean };
const LANDING_THEME_KEY = 'dev-wrapped-landing-theme';

export default function Home() {
  const [view, setView] = useState<View>('landing');
  const [profileKey, setProfileKey] = useState('you');
  const [customName, setCustomName] = useState('');
  const [profileAccent, setProfileAccent] = useState<string>();
  const [cardIndex, setCardIndex] = useState(0);
  const [intensity, setIntensity] = useState<RoastIntensity>('honest');
  const [muted, setMuted] = useState(false);
  const [landingMusicMuted, setLandingMusicMuted] = useState(false);
  const [landingSong, setLandingSong] = useState<ThemeSong>('slow-experience');
  const [landingTheme, setLandingTheme] = useState<LandingTheme>('system');
  const [published, setPublished] = useState(false);
  const [reelIdx, setReelIdx] = useState(0);
  const [globeEntry, setGlobeEntry] = useState<GlobeEntry | null>(null);
  const [focusYou, setFocusYou] = useState(false);
  const returnToPodcastButton = useRef(false);
  const returnToGlobeButton = useRef(false);

  useEffect(() => {
    setGlobeEntry(loadGlobeEntry());
  }, []);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(LANDING_THEME_KEY);
      if (saved === 'light' || saved === 'dark') setLandingTheme(saved);
    } catch {
      // The theme still follows the device preference when storage is unavailable.
    }
  }, []);

  const profile = useMemo(() => {
    const resolved = resolveProfile(profileKey, customName);
    return profileAccent ? { ...resolved, color: profileAccent } : resolved;
  }, [profileKey, customName, profileAccent]);

  const feed: FeedItem[] = useMemo(() => {
    if (!published) return FEED_PEOPLE;
    return [
      {
        name: profile.name,
        initials: profile.initials,
        color: profile.color,
        commits: profile.commits,
        persona: profile.persona,
        topRepo: profile.topRepo,
        topLang: profile.topLang,
        line: profile.personaLine,
        you: true,
      },
      ...FEED_PEOPLE,
    ];
  }, [published, profile]);

  // Music orchestration. Browsers need one tap before audio can start; every
  // entry into these views follows a tap, so playback starts right away.
  useEffect(() => {
    if (muted) {
      music.stop();
      return;
    }
    if (view === 'trailer') {
      music.startTrailer();
    } else if (view === 'cards') {
      music.startLofi(vibeForPersona(profile.persona));
    } else if (view === 'reels') {
      const person = feed[reelIdx % feed.length];
      music.startLofi(vibeForPersona(person.persona));
    } else {
      music.stop();
    }
  }, [view, muted, profile.persona, reelIdx, feed]);

  // Never let a voice read leak across screens.
  useEffect(() => {
    stopSpeak();
  }, [view, cardIndex]);

  useEffect(() => {
    if (view === 'trailer' || view === 'cards' || view === 'top5' || view === 'share') {
      window.scrollTo(0, 0);
    }
  }, [view]);

  useEffect(() => {
    if (view === 'landing' && returnToPodcastButton.current) {
      returnToPodcastButton.current = false;
      document.getElementById('open-ai-podcast')?.focus();
    }
  }, [view]);

  useEffect(() => {
    if (view === 'landing' && returnToGlobeButton.current) {
      returnToGlobeButton.current = false;
      document.getElementById('open-dev-globe')?.focus();
    }
  }, [view]);

  const addToGlobe = (country: string) => {
    const entry: GlobeEntry = {
      country,
      name: profile.name,
      handle: profile.handle,
      initials: profile.initials,
      color: profile.color,
      commits: profile.commits,
      repos: profile.repos,
    };
    setGlobeEntry(entry);
    saveGlobeEntry(entry);
    setFocusYou(true);
    setView('globe');
  };

  const removeFromGlobe = () => {
    setGlobeEntry(null);
    saveGlobeEntry(null);
    setFocusYou(false);
  };

  const startWrap = (key: string, name?: string, accent?: string) => {
    setProfileKey(key);
    setCustomName(name ?? '');
    setProfileAccent(accent);
    setCardIndex(0);
    setView('trailer');
  };

  const openReels = (idx: number) => {
    setReelIdx(idx);
    setView('reels');
  };

  const goHome = () => {
    setView('landing');
    setCardIndex(0);
  };

  const toggleLandingTheme = () => {
    const isDark = landingTheme === 'system'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : landingTheme === 'dark';
    const nextTheme = isDark ? 'light' : 'dark';
    setLandingTheme(nextTheme);
    try {
      localStorage.setItem(LANDING_THEME_KEY, nextTheme);
    } catch {
      // The selected theme still applies for this visit.
    }
  };

  if (view === 'landing') {
    return (
      <LandingMusic
        theme={landingTheme}
        muted={landingMusicMuted}
        onMuteChange={setLandingMusicMuted}
        song={landingSong}
        onSongChange={setLandingSong}
      >
        <LandingBackground />
        <div className="landing-frame relative mx-auto w-full max-w-[var(--landing-width)] md:border-x md:border-[var(--landing-divider)]">
          <Landing
            feed={feed}
            onWrap={startWrap}
            onOpenReels={openReels}
            onOpenPodcast={() => setView('podcast')}
            onOpenGlobe={() => {
              setFocusYou(false);
              setView('globe');
            }}
            onToggleTheme={toggleLandingTheme}
          />
        </div>
      </LandingMusic>
    );
  }

  if (view === 'globe') {
    return (
      <GlobeView
        entry={globeEntry}
        focusYou={focusYou}
        onBack={() => {
          returnToGlobeButton.current = true;
          goHome();
        }}
        onWrap={() => startWrap('you')}
        onRemove={removeFromGlobe}
      />
    );
  }

  if (view === 'podcast') {
    return (
      <Podcast onClose={() => {
        returnToPodcastButton.current = true;
        goHome();
      }} />
    );
  }

  if (view === 'reels') {
    return (
      <Reels
        feed={feed}
        index={reelIdx}
        onIndexChange={setReelIdx}
        muted={muted}
        onToggleMute={() => setMuted((m) => !m)}
        onClose={goHome}
        onFullWrap={(person) => startWrap('you', person.name, person.color)}
      />
    );
  }

  return (
    <div className="app-bg min-h-dvh" style={{ '--wrap-accent': profile.color } as CSSProperties}>
      <div className={wrapStyles.frame}>
        {view === 'trailer' && (
          <Trailer
            profile={profile}
            muted={muted}
            onToggleMute={() => setMuted((m) => !m)}
            onDone={() => setView('cards')}
          />
        )}
        {view === 'cards' && (
          <StoryCards
            profile={profile}
            index={cardIndex}
            onIndexChange={setCardIndex}
            intensity={intensity}
            onIntensityChange={setIntensity}
            muted={muted}
            onToggleMute={() => setMuted((m) => !m)}
            onFinish={() => setView('top5')}
            onBackToTrailer={() => setView('trailer')}
            onHome={goHome}
          />
        )}
        {view === 'top5' && (
          <TopFives
            profile={profile}
            published={published}
            onPublish={() => setPublished(true)}
            globeCountry={globeEntry?.country}
            onAddToGlobe={addToGlobe}
            onOpenGlobe={() => {
              setFocusYou(true);
              setView('globe');
            }}
            onReplay={() => {
              setCardIndex(0);
              setView('trailer');
            }}
            onShareCard={() => setView('share')}
            onHome={goHome}
          />
        )}
        {view === 'share' && (
          <ShareCard
            profile={profile}
            intensity={intensity}
            onBack={() => setView('top5')}
          />
        )}
      </div>
    </div>
  );
}
