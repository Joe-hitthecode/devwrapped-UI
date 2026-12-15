'use client';

// ---------------------------------------------------------------------------
// Dev Wrapped 2026 — prototype shell.
//
// Flow: landing -> trailer -> story cards (12) -> Top 5s -> share card.
// Reels are a separate full-screen mode reachable from the landing feed.
// Landing music, the wrap song, lofi, and narration have separate mute settings.
//
// ---------------------------------------------------------------------------

import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Landing from '@/components/Landing';
import LandingBackground from '@/components/LandingBackground';
import LandingMusic, { type ThemeSong } from '@/components/LandingMusic';
import Trailer from '@/components/Trailer';
import StoryCards from '@/components/StoryCards';
import TopFives from '@/components/TopFives';
import Reels from '@/components/Reels';
import ShareCard from '@/components/ShareCard';

const GlobeView = dynamic(() => import('@/components/GlobeView'), { ssr: false });
import wrapStyles from '@/components/WrapExperience.module.css';
import {
  resolveProfile,
  type DevProfile,
  type FeedPerson,
  type RoastIntensity,
} from '@/lib/sample-data';
import { music, vibeForPersona } from '@/lib/music';
import {
  ApiError,
  apiMessage,
  deleteGlobeEntry,
  fetchFeed,
  fetchGlobe,
  fetchNarration,
  fetchProfile,
  loadOwnerToken,
  publishWrap,
  putGlobeEntry,
  storeOwnerToken,
  type GlobeResponse,
} from '@/lib/devwrapped-api';

type View = 'landing' | 'trailer' | 'cards' | 'top5' | 'share' | 'reels' | 'globe';
type LandingTheme = 'system' | 'light' | 'dark';

type FeedItem = FeedPerson & { you?: boolean };
const LANDING_THEME_KEY = 'dev-wrapped-landing-theme';

export default function Home() {
  const [view, setView] = useState<View>('landing');
  const [profileKey, setProfileKey] = useState('you');
  const [customName, setCustomName] = useState('');
  const [profileAccent, setProfileAccent] = useState<string>();
  const [liveProfile, setLiveProfile] = useState<DevProfile | null>(null);
  const [githubLoading, setGitHubLoading] = useState(false);
  const [githubError, setGitHubError] = useState('');
  const githubRequest = useRef<AbortController | null>(null);
  const [cardIndex, setCardIndex] = useState(0);
  const [intensity, setIntensity] = useState<RoastIntensity>('honest');
  const [muted, setMuted] = useState(false);
  const wrapSong = useRef<HTMLAudioElement>(null);
  const [songMuted, setSongMuted] = useState(false);
  const [landingMusicMuted, setLandingMusicMuted] = useState(false);
  const [landingSong, setLandingSong] = useState<ThemeSong>('slow-experience');
  const [landingTheme, setLandingTheme] = useState<LandingTheme>('system');
  const [publishedWrap, setPublishedWrap] = useState<{ profile: DevProfile; defaultLine: string } | null>(null);
  const defaultLine = useRef('');
  const [feed, setFeed] = useState<FeedItem[]>([]);
  const [feedLoading, setFeedLoading] = useState(true);
  const [feedError, setFeedError] = useState('');
  const feedRequest = useRef<AbortController | null>(null);
  const [reelIdx, setReelIdx] = useState(0);
  const [reelFeed, setReelFeed] = useState<FeedItem[]>([]);
  const [globe, setGlobe] = useState<GlobeResponse | null>(null);
  const [globeLoading, setGlobeLoading] = useState(true);
  const [globeError, setGlobeError] = useState('');
  const globeRequest = useRef<AbortController | null>(null);
  const [focusHandle, setFocusHandle] = useState<string>();
  const [sessionTokens, setSessionTokens] = useState<Record<string, string | null>>({});
  const [publishing, setPublishing] = useState(false);
  const [publishError, setPublishError] = useState('');
  const [pinBusy, setPinBusy] = useState(false);
  const [pinError, setPinError] = useState('');
  const returnToGlobeButton = useRef(false);

  const refreshFeed = useCallback(async () => {
    feedRequest.current?.abort();
    const request = new AbortController();
    feedRequest.current = request;
    setFeedLoading(true);
    setFeedError('');
    try {
      const data = await fetchFeed(AbortSignal.any([request.signal, AbortSignal.timeout(25000)]));
      if (!request.signal.aborted) setFeed(data);
    } catch (error) {
      if (!request.signal.aborted) setFeedError(apiMessage(error, 'Could not load the wrap feed.'));
    } finally {
      if (feedRequest.current === request) setFeedLoading(false);
    }
  }, []);

  const refreshGlobe = useCallback(async () => {
    globeRequest.current?.abort();
    const request = new AbortController();
    globeRequest.current = request;
    setGlobeLoading(true);
    setGlobeError('');
    try {
      const data = await fetchGlobe(AbortSignal.any([request.signal, AbortSignal.timeout(25000)]));
      if (!request.signal.aborted) setGlobe(data);
    } catch (error) {
      if (!request.signal.aborted) setGlobeError(apiMessage(error, 'Could not load the globe.'));
    } finally {
      if (globeRequest.current === request) {
        globeRequest.current = null;
        setGlobeLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void refreshFeed();
    return () => {
      feedRequest.current?.abort();
      globeRequest.current?.abort();
      githubRequest.current?.abort();
    };
  }, [refreshFeed]);

  const tokenFor = useCallback((handle: string) => {
    const key = handle.toLowerCase();
    return Object.hasOwn(sessionTokens, key) ? sessionTokens[key] : loadOwnerToken(key);
  }, [sessionTokens]);

  const rememberToken = (handle: string, token: string | null) => {
    const key = handle.toLowerCase();
    const stored = storeOwnerToken(key, token);
    setSessionTokens((current) => {
      const next = { ...current };
      if (stored) delete next[key];
      else next[key] = token;
      return next;
    });
  };

  useEffect(() => {
    try {
      const saved = localStorage.getItem(LANDING_THEME_KEY);
      if (saved === 'light' || saved === 'dark') setLandingTheme(saved);
    } catch {
      // The theme still follows the device preference when storage is unavailable.
    }
  }, []);

  const profile = useMemo(() => {
    if (liveProfile) return liveProfile;
    const resolved = resolveProfile(profileKey, customName);
    return profileAccent ? { ...resolved, color: profileAccent } : resolved;
  }, [profileKey, customName, profileAccent, liveProfile]);

  const visibleFeed = useMemo(() => {
    if (!publishedWrap) return feed;
    const { profile: published, defaultLine: line } = publishedWrap;
    const matches = feed.filter((item) => item.name === published.name && item.initials === published.initials &&
      item.commits === published.commits && item.color === published.color &&
      item.persona === published.persona && item.topRepo === published.topRepo &&
      item.topLang === published.topLang && item.line === line);
    if (matches.length !== 1) return feed;
    return feed.map((item) => item === matches[0] ? { ...item, you: true } : item);
  }, [feed, publishedWrap]);

  const liveHandle = liveProfile?.handle;
  const globeCountry = liveHandle ? globe?.devs.find((dev) => dev.handle === liveHandle)?.country : undefined;
  const hasToken = !!liveHandle && !!tokenFor(liveHandle);
  const published = hasToken || (!!liveHandle && publishedWrap?.profile.handle === liveHandle);

  useEffect(() => {
    if (view === 'top5' && liveHandle && !globeRequest.current) void refreshGlobe();
  }, [view, liveHandle, refreshGlobe]);

  // Keep the same element mounted through the cards so Top 5s resumes at the pause point.
  useEffect(() => {
    const song = wrapSong.current;
    if (!song || songMuted || (view !== 'trailer' && view !== 'top5')) return;
    let active = true;
    song.volume = view === 'trailer' ? 0.28 : 0.55;
    void song.play().catch(() => {
      // A browser may require another tap after an asynchronous GitHub lookup.
      if (active) setSongMuted(true);
    });
    return () => {
      active = false;
      song.pause();
    };
  }, [view, songMuted]);

  useEffect(() => {
    if (muted) {
      music.stop();
    } else if (view === 'cards') {
      music.startLofi(vibeForPersona(profile.persona));
    } else if (view === 'reels' && reelFeed.length) {
      const person = reelFeed[reelIdx % reelFeed.length];
      music.startLofi(vibeForPersona(person.persona));
    } else {
      music.stop();
    }
  }, [view, muted, profile.persona, reelIdx, reelFeed]);

  useEffect(() => {
    if (view === 'trailer' || view === 'cards' || view === 'top5' || view === 'share') {
      window.scrollTo(0, 0);
    }
  }, [view]);

  useEffect(() => {
    if (view === 'landing' && returnToGlobeButton.current) {
      returnToGlobeButton.current = false;
      document.getElementById('open-dev-globe')?.focus();
    }
  }, [view]);

  const openGlobe = (handle?: string) => {
    setFocusHandle(handle);
    setPinError('');
    setView('globe');
    void refreshGlobe();
  };

  const publish = async () => {
    if (!liveProfile || publishing || pinBusy) return;
    const current = liveProfile;
    const line = defaultLine.current;
    setPublishing(true);
    setPublishError('');
    try {
      const { ownerToken } = await publishWrap(current.handle);
      rememberToken(current.handle, ownerToken);
      setPublishedWrap({ profile: current, defaultLine: line });
      setPinError('');
      void refreshFeed();
      void refreshGlobe();
    } catch (error) {
      setPublishError(apiMessage(error, 'Could not publish your wrap. Try again.'));
    } finally {
      setPublishing(false);
    }
  };

  const pinFailure = (handle: string, token: string, error: unknown) => {
    if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
      if (tokenFor(handle) === token) {
        rememberToken(handle, null);
        setPinError('Your pin access has expired. Open this wrap and publish it again to manage its pin.');
      } else {
        setPinError('Your pin access changed. Try again.');
      }
    } else {
      setPinError(apiMessage(error, 'Could not update your pin. Try again.'));
    }
  };

  const addToGlobe = async (country: string) => {
    if (!liveHandle || pinBusy || publishing) return;
    const token = tokenFor(liveHandle);
    if (!token) {
      setPinError('Publish your wrap to manage its globe pin.');
      return;
    }
    setPinBusy(true);
    setPinError('');
    try {
      const pin = await putGlobeEntry(liveHandle, country, token);
      setFocusHandle(pin.handle);
      setView('globe');
      void refreshGlobe();
    } catch (error) {
      pinFailure(liveHandle, token, error);
    } finally {
      setPinBusy(false);
    }
  };

  const removeFromGlobe = async (handle: string) => {
    if (pinBusy || publishing) return;
    const token = tokenFor(handle);
    if (!token) {
      setPinError('Publish this wrap to manage its globe pin.');
      return;
    }
    setPinBusy(true);
    setPinError('');
    try {
      await deleteGlobeEntry(handle, token);
      setFocusHandle(undefined);
      void refreshGlobe();
    } catch (error) {
      pinFailure(handle, token, error);
    } finally {
      setPinBusy(false);
    }
  };

  const cancelProfileRequest = () => {
    githubRequest.current?.abort();
    githubRequest.current = null;
    setGitHubLoading(false);
    setGitHubError('');
  };

  const startWrap = (key: string, name?: string, accent?: string) => {
    cancelProfileRequest();
    setLiveProfile(null);
    setProfileKey(key);
    setCustomName(name ?? '');
    setProfileAccent(accent);
    setCardIndex(0);
    setView('trailer');
  };

  const startGitHubWrap = async (username: string) => {
    cancelProfileRequest();
    const request = new AbortController();
    githubRequest.current = request;
    setGitHubLoading(true);
    setPublishError('');
    setPinError('');
    try {
      const data = await fetchProfile(username, AbortSignal.any([request.signal, AbortSignal.timeout(30000)]));
      if (request.signal.aborted) return;
      defaultLine.current = data.personaLine;
      setLiveProfile({ ...data, source: 'github' });
      setGitHubLoading(false);
      setCardIndex(0);
      setView('trailer');

      try {
        const narration = await fetchNarration(data.handle, AbortSignal.any([request.signal, AbortSignal.timeout(25000)]));
        if (!request.signal.aborted) {
          setLiveProfile((current) => current?.handle === data.handle ? { ...current, ...narration } : current);
        }
      } catch {
        // The profile already contains default narration.
      }
    } catch (error) {
      if (!request.signal.aborted) {
        const missing = error instanceof ApiError && (error.status === 404 ||
          (error.status === 502 && /could not resolve to a user/i.test(error.message)));
        setGitHubError(missing ? 'That GitHub profile could not be found. Check the username and try again.'
          : apiMessage(error, 'Could not load the GitHub wrap. Try again.'));
      }
    } finally {
      if (githubRequest.current === request) {
        githubRequest.current = null;
        setGitHubLoading(false);
      }
    }
  };

  const openReels = (idx: number) => {
    if (!visibleFeed.length) return;
    cancelProfileRequest();
    setReelFeed(visibleFeed);
    setReelIdx(idx);
    setView('reels');
  };

  const goHome = () => {
    cancelProfileRequest();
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
            feed={visibleFeed}
            feedLoading={feedLoading}
            feedError={feedError}
            onRetryFeed={refreshFeed}
            onWrap={startWrap}
            onGitHubWrap={startGitHubWrap}
            githubLoading={githubLoading}
            githubError={githubError}
            onOpenReels={openReels}
            onOpenGlobe={() => {
              cancelProfileRequest();
              openGlobe();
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
        data={globe}
        loading={globeLoading}
        error={globeError}
        onRetry={() => refreshGlobe()}
        focusHandle={focusHandle}
        tokenFor={tokenFor}
        pinBusy={pinBusy || publishing}
        pinError={pinError}
        onBack={() => {
          returnToGlobeButton.current = true;
          goHome();
        }}
        onWrap={goHome}
        onRemove={removeFromGlobe}
      />
    );
  }

  if (view === 'reels') {
    return (
      <Reels
        feed={reelFeed}
        index={reelIdx}
        onIndexChange={setReelIdx}
        muted={muted}
        onToggleMute={() => setMuted((m) => !m)}
        onClose={goHome}
        onFullWrap={(person) => {
          if (person.you && publishedWrap) {
            setLiveProfile(publishedWrap.profile);
            defaultLine.current = publishedWrap.defaultLine;
            setCardIndex(0);
            setView('trailer');
          } else {
            goHome();
          }
        }}
      />
    );
  }

  const songControl = (
    <button
      type="button"
      onClick={() => setSongMuted((current) => !current)}
      aria-label={songMuted ? 'Unmute In This Shirt' : 'Mute In This Shirt'}
      className="rounded-full border border-neutral-700 bg-[#16161E] px-3 py-2 text-[13px] font-bold text-white"
    >
      {songMuted ? 'Unmute music' : 'Mute music'}
    </button>
  );

  return (
    <div className="app-bg min-h-dvh" style={{ '--wrap-accent': profile.color } as CSSProperties}>
      <audio ref={wrapSong} src="/landing-in-this-shirt.mp3" loop preload="auto" />
      <div className={wrapStyles.frame}>
        {view === 'trailer' && (
          <Trailer
            profile={profile}
            songControl={songControl}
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
            songControl={songControl}
            profile={profile}
            published={published}
            publishing={publishing}
            publishError={publishError}
            onPublish={publish}
            globeCountry={globeCountry}
            hasToken={hasToken}
            pinBusy={pinBusy}
            pinError={pinError}
            onAddToGlobe={addToGlobe}
            onOpenGlobe={() => openGlobe(liveHandle)}
            onReplay={() => {
              if (wrapSong.current) wrapSong.current.currentTime = 0;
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
