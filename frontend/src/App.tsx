/**
 * Sports World — live transmission media shell with dynamic club & sport pic/video backdrops
 */
import React, { useEffect, useMemo, useState } from 'react';
import { LoginForm } from './components/LoginForm';
import { LiveBroadcastRibbon } from './components/LiveBroadcastRibbon';
import { ResourceBackdrop } from './components/ResourceBackdrop';
import { Topbar } from './components/Topbar';
import { DataProvider, useData } from './context/DataContext';
import { api, currentUser, fetchFootballLeagues, logout, type PlFixture } from './lib/api';
import { useClock } from './hooks/useClock';
import { useBackgroundStreams } from './hooks/useBackgroundStreams';
import { isDirectVideoUrl, resolveFixtureVisual, resolveSportVisual } from './lib/sportResources';
import { ClubsPage } from './pages/ClubsPage';
import { CountriesPage } from './pages/CountriesPage';
import { DashboardPage } from './pages/DashboardPage';
import { FestivalsPage } from './pages/FestivalsPage';
import { LivePage } from './pages/LivePage';
import { MediaPage } from './pages/MediaPage';
import { NewsPage } from './pages/NewsPage';
import { SportsPage } from './pages/SportsPage';
import type { SportEvent, Tab, User } from './types';

function AuthenticatedApp({
  user,
  onLogout,
}: {
  user: User;
  onLogout: () => void;
}) {
  const { loading, error, reload, events, media, news } = useData();
  const [tab, setTab] = useState<Tab>('dashboard');
  const [activeEvent, setActiveEvent] = useState<SportEvent | null>(null);
  const [featuredFixture, setFeaturedFixture] = useState<PlFixture | null>(null);
  const [activeStreamUrl, setActiveStreamUrl] = useState<string>('');
  const [slideIdx, setSlideIdx] = useState(0);
  const now = useClock();
  const { streams: bgStreams } = useBackgroundStreams(true);

  useEffect(() => {
    if (!activeEvent && events.length) {
      const live = events.find((e) => e.status === 'Live');
      setActiveEvent(live || events[0]);
    }
  }, [events, activeEvent]);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const pl = await fetchFootballLeagues('ALL');
        if (!alive) return;
        const pick = pl.live?.[0] || pl.fixtures?.[0] || null;
        if (pick) setFeaturedFixture(pick);
      } catch {}
      try {
        const st = await api<{ streams: { playback_url?: string }[] }>('/streams');
        if (!alive) return;
        const vid = (st.streams || bgStreams || []).find((s) => isDirectVideoUrl(s.playback_url));
        if (vid?.playback_url) setActiveStreamUrl(vid.playback_url);
      } catch {}
    })();
    return () => {
      alive = false;
    };
  }, []);

  // Build playlist of recent club/sport photos & videos from live matches, uploaded media, and news
  const backdropPool = useMemo(() => {
    const pool: {
      image?: string;
      video?: string;
      crestLeft?: string | null;
      crestRight?: string | null;
      primaryColor?: string;
      secondaryColor?: string;
    }[] = [];

    if (featuredFixture) {
      const vis = resolveFixtureVisual(featuredFixture);
      pool.push({
        image: vis.image,
        video: activeStreamUrl || vis.video,
        crestLeft: featuredFixture.home_logo,
        crestRight: featuredFixture.away_logo,
        primaryColor: vis.primaryColor,
        secondaryColor: vis.secondaryColor,
      });
    }

    for (const m of media) {
      const vis = resolveSportVisual(m.sport_name, m.title);
      pool.push({
        image: m.thumbnail || vis.image,
        video: isDirectVideoUrl(m.url) ? m.url : vis.video,
        primaryColor: vis.primaryColor,
        secondaryColor: vis.secondaryColor,
      });
    }

    for (const n of news) {
      if (n.cover_image) {
        const vis = resolveSportVisual(n.sport_name, n.title);
        pool.push({
          image: n.cover_image,
          video: vis.video,
          primaryColor: vis.primaryColor,
          secondaryColor: vis.secondaryColor,
        });
      }
    }

    if (!pool.length) {
      const def = resolveSportVisual(activeEvent?.sport_name || 'football', tab);
      pool.push({
        image: def.image,
        video: activeStreamUrl || def.video,
        primaryColor: def.primaryColor,
        secondaryColor: def.secondaryColor,
      });
    }
    return pool;
  }, [featuredFixture, activeStreamUrl, media, news, activeEvent, tab]);

  useEffect(() => {
    if (backdropPool.length <= 1) return;
    const t = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % backdropPool.length);
    }, 18_000);
    return () => window.clearInterval(t);
  }, [backdropPool.length]);

  const currentBackdrop = backdropPool[slideIdx % backdropPool.length] || backdropPool[0];

  function openEvent(event: SportEvent) {
    setActiveEvent(event);
    setTab('live');
  }

  function openLive() {
    setTab('live');
  }

  return (
    <div className="app-shell">
      <ResourceBackdrop
        variant="global"
        image={currentBackdrop?.image}
        video={currentBackdrop?.video}
        crestLeft={currentBackdrop?.crestLeft}
        crestRight={currentBackdrop?.crestRight}
        primaryColor={currentBackdrop?.primaryColor}
        secondaryColor={currentBackdrop?.secondaryColor}
      />

      <Topbar user={user} tab={tab} now={now} onTab={setTab} onLogout={onLogout} />
      <LiveBroadcastRibbon onOpenLive={openLive} />

      <main className="main">
        {error ? (
          <div className="panel">
            <div className="panel-body">
              <div className="error">{error}</div>
              <button type="button" style={{ marginTop: 10 }} onClick={() => void reload()}>
                Retry bootstrap
              </button>
            </div>
          </div>
        ) : null}

        {loading ? <p className="muted">Loading global transmission feed…</p> : null}

        {!loading && tab === 'dashboard' && (
          <DashboardPage
            onOpenEvent={openEvent}
            onOpenLive={openLive}
            onOpenCountries={() => setTab('countries')}
            onFocusFixture={setFeaturedFixture}
          />
        )}
        {tab === 'live' && (
          <LivePage
            activeEvent={activeEvent}
            onSelect={(e) => setActiveEvent(e)}
            onFocusFixture={setFeaturedFixture}
          />
        )}
        {tab === 'countries' && <CountriesPage onOpenLive={openLive} />}
        {tab === 'sports' && <SportsPage onOpenLive={openLive} />}
        {tab === 'clubs' && <ClubsPage onOpenLive={openLive} />}
        {tab === 'festivals' && <FestivalsPage onOpenLive={openLive} />}
        {tab === 'news' && <NewsPage onOpenLive={openLive} />}
        {tab === 'media' && <MediaPage onOpenLive={openLive} />}
      </main>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState<User | null>(() => currentUser());

  function handleLogout() {
    logout();
    setUser(null);
  }

  if (!user) {
    return (
      <div className="app-shell">
        <ResourceBackdrop
          variant="global"
          image="https://images.unsplash.com/photo-1522778119026-d647f0596c20?auto=format&fit=crop&w=1600&q=80"
          video="https://www.youtube.com/watch?v=NQlZ2ADavLQ"
        />
        <LoginForm onSuccess={setUser} />
      </div>
    );
  }

  return (
    <DataProvider enabled={Boolean(user)}>
      <AuthenticatedApp user={user} onLogout={handleLogout} />
    </DataProvider>
  );
}
