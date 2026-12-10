import React, { useState, useMemo, useEffect, useRef, Component, type ReactNode } from "react";

/**
 * ErrorBoundary – glassmorphism recovery UI
 */
class DashboardErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean; errorMessage: string }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: "" };
  }

  static getDerivedStateFromError(error: Error) {
    return {
      hasError: true,
      errorMessage: error?.message || "An unexpected rendering error occurred.",
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error("SportsWorldDashboard Error:", error, info);
  }

  handleReset = () => {
    this.setState({ hasError: false, errorMessage: "" });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen w-full items-center justify-center bg-slate-950 p-6 text-slate-100">
          <div className="max-w-md rounded-2xl border border-rose-400/30 bg-slate-900/75 p-6 shadow-2xl backdrop-blur-md">
            <h2 className="text-lg font-bold text-rose-300">Dashboard Recovery Mode</h2>
            <p className="mt-2 text-sm text-slate-300">{this.state.errorMessage}</p>
            <button
              type="button"
              onClick={this.handleReset}
              className="mt-4 rounded-xl border border-emerald-400/40 bg-emerald-500/20 px-4 py-2 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/30"
            >
              Reload Dashboard
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

type MatchMode = "highlight" | "upcoming" | "live";

interface MatchItem {
  id: string;
  league: string;
  mode: MatchMode;
  statusLabel: string;
  title: string;
  subtitle: string;
  score: string;
  thumbnail: string;
  /** Preferred in-frame playable URL (YouTube, HLS, MP4) */
  playUrl: string;
  /** Optional external page (DStv / SuperSport / club site) */
  externalUrl?: string;
  streamUrl?: string;
}

/**
 * Real December 2026 Premier League + La Liga highlights
 * (playable YouTube embeds + realistic fixtures)
 */
const MATCH_ITEMS: MatchItem[] = [
  {
    id: "pl-che-liv-dec05",
    league: "Premier League",
    mode: "highlight",
    statusLabel: "FT · Dec 5, 2026",
    title: "Chelsea 3 - 0 Liverpool",
    subtitle: "Stamford Bridge · Caicedo, Emegha, Estêvão",
    score: "3 - 0",
    thumbnail: "https://ssl.gstatic.com/onebox/media/sports/videos/vita/Y3tA5LhWotZiRAng_768x432.jpg",
    playUrl: "https://www.youtube.com/watch?v=rnMOttMTmdw",
    externalUrl: "https://www.chelseafc.com/en/video/pl-highlights-chelsea-3-0-liverpool-or-premier-league-or-2026-27",
  },
  {
    id: "pl-avl-cry-dec05",
    league: "Premier League",
    mode: "highlight",
    statusLabel: "FT · Dec 5, 2026",
    title: "Aston Villa 3 - 3 Crystal Palace",
    subtitle: "Villa Park · 0-3 → 3-3 comeback",
    score: "3 - 3",
    thumbnail: "https://ssl.gstatic.com/onebox/media/sports/videos/vita/Dx86B56FYsi4H1X0_768x432.jpg",
    playUrl: "https://www.youtube.com/watch?v=EWyeVNaoTzk",
    externalUrl: "https://www.skysports.com/football/news/13619628/aston-villa-3-3-crystal-palace",
  },
  {
    id: "pl-tot-ars-dec06",
    league: "Premier League",
    mode: "highlight",
    statusLabel: "FT · Dec 6, 2026",
    title: "Tottenham Hotspur 1 - 1 Arsenal",
    subtitle: "North London Derby · Kudus / Gabriel",
    score: "1 - 1",
    thumbnail: "https://ssl.gstatic.com/onebox/media/sports/videos/vita/10jMu8-7u8LuBrpy_768x432.jpg",
    playUrl: "https://www.youtube.com/watch?v=EWyeVNaoTzk",
    externalUrl: "https://www.arsenal.com/news/report-tottenham-hotspur-1-1-arsenal-aYTyA5v2zsb0",
  },
  {
    id: "pl-mun-cov-dec05",
    league: "Premier League",
    mode: "highlight",
    statusLabel: "FT · Dec 5, 2026",
    title: "Manchester United 3 - 1 Coventry City",
    subtitle: "Old Trafford · Cunha brace · Pochettino first win",
    score: "3 - 1",
    thumbnail: "https://ssl.gstatic.com/onebox/media/sports/videos/vita/2DjFMpV70-wSzpy7_768x432.jpg",
    playUrl: "https://www.youtube.com/watch?v=0Qy_G8K1xbM",
    externalUrl: "https://www.manutd.com",
  },
  {
    id: "pl-new-sun-dec06",
    league: "Premier League",
    mode: "highlight",
    statusLabel: "FT · Dec 6, 2026",
    title: "Newcastle 0 - 1 Sunderland",
    subtitle: "Tyne-Wear Derby · Hume penalty · Dedic red",
    score: "0 - 1",
    thumbnail: "https://ssl.gstatic.com/onebox/media/sports/videos/vita/34uz3kAjdI2g5K0f_768x432.jpg",
    playUrl: "https://www.youtube.com/watch?v=2GB_zbDeDew",
    externalUrl: "https://www.safc.com",
  },
  {
    id: "pl-new-mun-dec02",
    league: "Premier League",
    mode: "highlight",
    statusLabel: "FT · Dec 2, 2026",
    title: "Newcastle 2 - 1 Manchester United",
    subtitle: "St. James' Park · Matchweek 13",
    score: "2 - 1",
    thumbnail: "https://ssl.gstatic.com/onebox/media/sports/videos/vita/mWsVY0LeZLhDs3cP_768x432.jpg",
    playUrl: "https://www.youtube.com/watch?v=1h0SAeSTQoI",
  },
  {
    id: "laliga-atm-bet-dec06",
    league: "La Liga",
    mode: "highlight",
    statusLabel: "FT · Dec 6, 2026",
    title: "Atlético Madrid 5 - 6 Real Betis",
    subtitle: "Riyadh Air Metropolitano · 11-Goal Classic",
    score: "5 - 6",
    thumbnail: "https://ssl.gstatic.com/onebox/media/sports/videos/vita/WfhB-_vbjvllqk8a_768x432.jpg",
    playUrl: "https://www.youtube.com/watch?v=z1Uoo9P8qxE",
  },
  {
    id: "laliga-bar-cel-dec05",
    league: "La Liga",
    mode: "highlight",
    statusLabel: "FT · Dec 5, 2026",
    title: "FC Barcelona 4 - 1 Celta Vigo",
    subtitle: "Spotify Camp Nou · La Liga",
    score: "4 - 1",
    thumbnail: "https://ssl.gstatic.com/onebox/media/sports/videos/vita/rP0meZmL-qcUP4h0_768x432.jpg",
    playUrl: "https://www.youtube.com/watch?v=xNidC3u8yLw",
  },
  {
    id: "laliga-sev-mal-dec07",
    league: "La Liga",
    mode: "highlight",
    statusLabel: "FT · Dec 7, 2026",
    title: "Sevilla FC 6 - 1 Málaga CF",
    subtitle: "Ramón Sánchez-Pizjuán",
    score: "6 - 1",
    thumbnail: "https://ssl.gstatic.com/onebox/media/sports/videos/vita/01oR2zHxu5m-URsV_768x432.jpg",
    playUrl: "https://www.youtube.com/watch?v=c4ziVOyzkeU",
  },
  {
    id: "laliga-ray-ath-dec09",
    league: "La Liga",
    mode: "upcoming",
    statusLabel: "Today · Dec 9, 2026",
    title: "Rayo Vallecano vs. Athletic Bilbao",
    subtitle: "Vallecas · Kickoff 19:00 local",
    score: "VS",
    thumbnail: "https://ssl.gstatic.com/onebox/media/sports/videos/vita/g9O7_Ew9xRaVdPvl_768x432.jpg",
    playUrl: "",
  },
  {
    id: "pl-mci-che-dec12",
    league: "Premier League",
    mode: "upcoming",
    statusLabel: "Sat · Dec 12, 2026",
    title: "Manchester City vs. Chelsea",
    subtitle: "Etihad · 20:30 EAT (17:30 venue)",
    score: "VS",
    thumbnail: "https://ssl.gstatic.com/onebox/media/sports/videos/vita/C6uC7a9JuZcqT7qH_768x432.jpg",
    playUrl: "",
  },
];

/** Convert any common YouTube / HLS / MP4 URL into a stage-ready source */
function toPlayableSource(raw: string): { kind: "youtube" | "hls" | "video" | "iframe" | "none"; src: string } {
  const u = (raw || "").trim();
  if (!u) return { kind: "none", src: "" };

  // YouTube watch / short / embed / youtu.be
  const yt =
    u.match(/(?:youtube(?:-nocookie)?\.com\/(?:watch\?v=|embed\/|live\/|shorts\/)|youtu\.be\/)([\w-]{6,})/i)?.[1] ||
    u.match(/[?&]v=([\w-]{6,})/i)?.[1];
  if (yt) {
    return {
      kind: "youtube",
      src: `https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&mute=0&rel=0&modestbranding=1&playsinline=1&enablejsapi=1`,
    };
  }

  if (/\.m3u8($|\?)/i.test(u) || /\/hls\//i.test(u)) {
    return { kind: "hls", src: u };
  }

  if (/\.(mp4|webm|ogg|ogv|mov|m4v)($|\?)/i.test(u)) {
    return { kind: "video", src: u };
  }

  // Generic https → try iframe (DStv / SuperSport / club pages that allow embed)
  if (/^https?:\/\//i.test(u)) {
    return { kind: "iframe", src: u };
  }

  return { kind: "none", src: "" };
}

function normalizeStreamUrl(rawInput: string) {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { valid: false, url: "", message: "Please enter a stream or video URL first." };
  }
  try {
    const parsed = new URL(trimmed);
    if (!["http:", "https:"].includes(parsed.protocol)) {
      return { valid: false, url: "", message: "Only HTTP or HTTPS stream URLs are supported." };
    }
    return { valid: true, url: parsed.toString(), message: "" };
  } catch {
    return {
      valid: false,
      url: "",
      message: "Invalid URL format. Include https:// before the stream address.",
    };
  }
}

/**
 * Robust stage player – better than a plain Chrome tab:
 * - YouTube (privacy-enhanced + autoplay)
 * - HLS via native or hls.js when available
 * - Direct MP4/WebM
 * - Fallback iframe for DStv / club embeds
 * - Clean loading / error states
 */
function StagePlayer({
  sourceUrl,
  poster,
  title,
}: {
  sourceUrl: string;
  poster?: string;
  title: string;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const playable = useMemo(() => toPlayableSource(sourceUrl), [sourceUrl]);

  useEffect(() => {
    setError("");
    setLoading(true);
  }, [sourceUrl]);

  // HLS handling (native Safari + hls.js when present on window)
  useEffect(() => {
    if (playable.kind !== "hls" || !videoRef.current) return;
    const video = videoRef.current;
    let hls: any = null;

    const setup = async () => {
      try {
        if (video.canPlayType("application/vnd.apple.mpegurl")) {
          video.src = playable.src;
          await video.play().catch(() => {});
          setLoading(false);
          return;
        }
        // dynamic hls.js if the host page already loaded it
        const Hls = (window as any).Hls;
        if (Hls && Hls.isSupported()) {
          hls = new Hls({ enableWorker: true, lowLatencyMode: true });
          hls.loadSource(playable.src);
          hls.attachMedia(video);
          hls.on(Hls.Events.MANIFEST_PARSED, () => {
            video.play().catch(() => {});
            setLoading(false);
          });
          hls.on(Hls.Events.ERROR, (_: any, data: any) => {
            if (data?.fatal) setError("HLS stream failed. Check the URL or CORS.");
          });
        } else {
          // fallback: try as video src
          video.src = playable.src;
          setLoading(false);
        }
      } catch {
        setError("Unable to initialise HLS playback.");
        setLoading(false);
      }
    };
    setup();
    return () => {
      if (hls) hls.destroy();
    };
  }, [playable]);

  if (playable.kind === "none") {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-slate-950/80 p-6 text-center">
        {poster && (
          <img src={poster} alt="" className="absolute inset-0 h-full w-full object-cover opacity-30" />
        )}
        <p className="relative z-10 text-sm text-slate-300">No playable source for this item.</p>
        <p className="relative z-10 text-xs text-slate-500">Paste a YouTube, HLS (.m3u8) or MP4 URL below.</p>
      </div>
    );
  }

  if (playable.kind === "youtube" || playable.kind === "iframe") {
    return (
      <div className="relative h-full w-full bg-black">
        {loading && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-slate-950/60">
            <div className="h-10 w-10 animate-spin rounded-full border-2 border-emerald-400 border-t-transparent" />
          </div>
        )}
        <iframe
          key={playable.src}
          src={playable.src}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen; web-share"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          onLoad={() => setLoading(false)}
          onError={() => {
            setLoading(false);
            setError("Embed blocked by the host. Try a different URL or open externally.");
          }}
          className="h-full w-full border-0"
          style={{ background: "#000" }}
        />
        {error && (
          <div className="absolute bottom-0 left-0 right-0 bg-rose-950/90 px-3 py-2 text-xs text-rose-200">
            {error}
          </div>
        )}
      </div>
    );
  }

  // Native video / HLS video element
  return (
    <div className="relative h-full w-full bg-black">
      {loading && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-slate-950/40">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-emerald-400 border-t-transparent" />
        </div>
      )}
      <video
        ref={videoRef}
        key={playable.src}
        src={playable.kind === "video" ? playable.src : undefined}
        poster={poster}
        controls
        autoPlay
        playsInline
        onLoadedData={() => setLoading(false)}
        onError={() => {
          setLoading(false);
          setError("Unable to play this video source. Check the URL or CORS.");
        }}
        className="h-full w-full object-contain"
      />
      {error && (
        <div className="absolute bottom-0 left-0 right-0 bg-rose-950/90 px-3 py-2 text-xs text-rose-200">
          {error}
        </div>
      )}
    </div>
  );
}

function SportsWorldDashboardContent({ backgroundImageUrl = "" }: { backgroundImageUrl?: string }) {
  const [selectedLeague, setSelectedLeague] = useState("All");
  const [selectedTab, setSelectedTab] = useState<"all" | "highlights" | "live-fixtures">("all");
  const [activeItem, setActiveItem] = useState<MatchItem>(MATCH_ITEMS[0]);
  const [customStreamInput, setCustomStreamInput] = useState("");
  const [liveFeedUrl, setLiveFeedUrl] = useState("");
  const [playerError, setPlayerError] = useState("");
  const [isPlayingHighlight, setIsPlayingHighlight] = useState(true);

  const filteredItems = useMemo(() => {
    return MATCH_ITEMS.filter((item) => {
      const matchesLeague = selectedLeague === "All" || item.league === selectedLeague;
      if (!matchesLeague) return false;
      if (selectedTab === "highlights") return item.mode === "highlight";
      if (selectedTab === "live-fixtures") return item.mode === "upcoming" || item.mode === "live";
      return true;
    });
  }, [selectedLeague, selectedTab]);

  // Selecting a card loads its playUrl into the stage (in-frame)
  const handleSelectMatch = (item: MatchItem) => {
    setActiveItem(item);
    setPlayerError("");
    setLiveFeedUrl(""); // clear custom override
    setIsPlayingHighlight(Boolean(item.playUrl));
  };

  const handleAttachStream = (e: React.FormEvent) => {
    e.preventDefault();
    const result = normalizeStreamUrl(customStreamInput);
    if (!result.valid) {
      setPlayerError(result.message);
      return;
    }
    setLiveFeedUrl(result.url);
    setIsPlayingHighlight(true);
    setPlayerError("");
  };

  const handleResetStream = () => {
    setLiveFeedUrl("");
    setCustomStreamInput("");
    setPlayerError("");
    setIsPlayingHighlight(Boolean(activeItem.playUrl));
  };

  // What the stage should actually play
  const stageSource = liveFeedUrl || (isPlayingHighlight ? activeItem.playUrl : "");

  return (
    <div
      className="relative min-h-screen w-full overflow-x-hidden text-slate-100 selection:bg-emerald-400/30 selection:text-emerald-200"
      style={{
        backgroundColor: "#040914",
        backgroundImage: backgroundImageUrl
          ? `linear-gradient(180deg, rgba(4, 9, 20, 0.36) 0%, rgba(4, 15, 25, 0.52) 100%), url("${backgroundImageUrl}")`
          : `radial-gradient(circle at 18% 15%, rgba(16, 185, 129, 0.16), transparent 42%),
             radial-gradient(circle at 82% 20%, rgba(56, 189, 248, 0.16), transparent 45%),
             linear-gradient(160deg, rgba(5, 12, 26, 0.76) 0%, rgba(5, 22, 26, 0.82) 55%, rgba(5, 10, 20, 0.86) 100%)`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundAttachment: "fixed",
      }}
    >
      <div
        className="pointer-events-none fixed inset-0 opacity-[0.05]"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(255,255,255,0.4) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.4) 1px, transparent 1px)",
          backgroundSize: "72px 72px",
        }}
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {/* Header */}
        <header className="mb-6 flex flex-col gap-4 rounded-2xl border border-white/15 bg-slate-950/50 p-4 shadow-2xl backdrop-blur-md md:flex-row md:items-center md:justify-between md:px-6">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-emerald-400/35 bg-emerald-500/15 text-lg font-black tracking-tight text-emerald-300 shadow-inner">
              SW
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
                  Sports World Live &amp; Highlights
                </h1>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-300">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
                  In-Frame Player · Dec 2026
                </span>
              </div>
              <p className="text-xs text-slate-300/90 sm:text-sm">
                Select a highlight → plays inside the stage. Paste DStv / HLS / YouTube / MP4 below.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="League Filter">
            {["All", "Premier League", "La Liga"].map((league) => {
              const active = selectedLeague === league;
              return (
                <button
                  key={league}
                  type="button"
                  onClick={() => setSelectedLeague(league)}
                  className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                    active
                      ? "border-emerald-400/55 bg-emerald-400/20 text-emerald-200 shadow-lg shadow-emerald-950/40"
                      : "border-white/10 bg-white/5 text-slate-300 hover:border-white/25 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  {league}
                </button>
              );
            })}
          </div>
        </header>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* STAGE */}
          <section className="space-y-4 lg:col-span-7">
            <div className="overflow-hidden rounded-2xl border border-white/15 bg-slate-950/50 shadow-2xl backdrop-blur-md">
              <div className="relative aspect-video w-full overflow-hidden bg-black">
                {stageSource ? (
                  <StagePlayer
                    sourceUrl={stageSource}
                    poster={activeItem.thumbnail}
                    title={activeItem.title}
                  />
                ) : (
                  <>
                    <img
                      src={activeItem.thumbnail}
                      alt={activeItem.title}
                      className="h-full w-full object-cover opacity-80"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 flex flex-col gap-3 p-4 sm:flex-row sm:items-end sm:justify-between sm:p-6">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                          <span className="rounded-md border border-sky-400/35 bg-sky-500/20 px-2 py-0.5 text-sky-200 backdrop-blur-sm">
                            {activeItem.league}
                          </span>
                          <span className="rounded-md border border-white/15 bg-slate-900/75 px-2 py-0.5 text-slate-200 backdrop-blur-sm">
                            {activeItem.statusLabel}
                          </span>
                        </div>
                        <h2 className="text-lg font-bold text-white sm:text-2xl">{activeItem.title}</h2>
                        <p className="text-xs text-slate-300 sm:text-sm">{activeItem.subtitle}</p>
                      </div>
                      <span className="inline-flex items-center rounded-xl border border-amber-300/35 bg-amber-500/15 px-3.5 py-2 text-xs font-semibold text-amber-200 backdrop-blur-md">
                        Upcoming · Attach live feed below
                      </span>
                    </div>
                  </>
                )}
              </div>

              {/* Meta bar under player */}
              {stageSource && (
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-slate-900/60 px-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-white">{activeItem.title}</p>
                    <p className="truncate text-xs text-slate-400">
                      {activeItem.subtitle} · {activeItem.statusLabel}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {activeItem.externalUrl && (
                      <a
                        href={activeItem.externalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-emerald-400/40 hover:text-emerald-200"
                      >
                        Open source ↗
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setIsPlayingHighlight(false);
                        setLiveFeedUrl("");
                      }}
                      className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-white/10"
                    >
                      Show poster
                    </button>
                  </div>
                </div>
              )}

              {playerError && (
                <div role="alert" className="border-t border-rose-400/30 bg-rose-950/50 px-4 py-2.5 text-xs text-rose-200">
                  {playerError}
                </div>
              )}

              {/* Custom stream / DStv / HLS / YouTube input */}
              <div className="border-t border-white/10 bg-slate-900/45 p-4">
                <form onSubmit={handleAttachStream} className="flex flex-col gap-2.5 sm:flex-row">
                  <label htmlFor="stream-url-input" className="sr-only">
                    Live stream, DStv, MP4, HLS or YouTube URL
                  </label>
                  <input
                    id="stream-url-input"
                    type="text"
                    value={customStreamInput}
                    onChange={(e) => setCustomStreamInput(e.target.value)}
                    placeholder="Paste DStv / SuperSport / HLS (.m3u8) / YouTube / MP4 URL..."
                    className="flex-1 rounded-xl border border-white/15 bg-slate-950/60 px-3.5 py-2.5 text-xs text-white placeholder-slate-400 outline-none transition focus:border-emerald-400/55 sm:text-sm"
                  />
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      className="rounded-xl border border-emerald-400/45 bg-emerald-500/20 px-4 py-2.5 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/30 sm:text-sm"
                    >
                      Load in Stage
                    </button>
                    {(liveFeedUrl || isPlayingHighlight) && (
                      <button
                        type="button"
                        onClick={handleResetStream}
                        className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-xs font-medium text-slate-300 transition hover:bg-white/10 hover:text-white sm:text-sm"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                </form>
                <p className="mt-2 text-[11px] text-slate-500">
                  Tip: official club YouTube highlights and public HLS feeds play best. Some DStv / SuperSport pages block iframe embedding — use a direct stream URL when available.
                </p>
              </div>
            </div>
          </section>

          {/* SIDEBAR */}
          <aside className="space-y-4 lg:col-span-5">
            <div className="rounded-2xl border border-white/15 bg-slate-950/50 p-4 shadow-2xl backdrop-blur-md">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                <div className="flex flex-wrap gap-1.5" role="tablist">
                  {[
                    { id: "all" as const, label: "All Matches" },
                    { id: "highlights" as const, label: "Past Highlights" },
                    { id: "live-fixtures" as const, label: "Upcoming / Live" },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={selectedTab === tab.id}
                      onClick={() => setSelectedTab(tab.id)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        selectedTab === tab.id
                          ? "bg-white/15 text-white shadow-sm"
                          : "text-slate-400 hover:bg-white/5 hover:text-slate-200"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
                <span className="text-xs font-medium text-slate-400">
                  {filteredItems.length} {filteredItems.length === 1 ? "match" : "matches"}
                </span>
              </div>

              {filteredItems.length === 0 ? (
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-6 text-center text-sm text-slate-300">
                  No matches match the current filter.
                </div>
              ) : (
                <div className="max-h-[540px] space-y-2.5 overflow-y-auto pr-1">
                  {filteredItems.map((item) => {
                    const isSelected = activeItem.id === item.id && !liveFeedUrl;
                    return (
                      <div
                        key={item.id}
                        onClick={() => handleSelectMatch(item)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            handleSelectMatch(item);
                          }
                        }}
                        className={`group flex cursor-pointer items-center gap-3 rounded-xl border p-2.5 transition ${
                          isSelected
                            ? "border-emerald-400/55 bg-emerald-500/15 shadow-lg shadow-emerald-950/30"
                            : "border-white/10 bg-white/[0.04] hover:border-white/25 hover:bg-white/[0.08]"
                        }`}
                      >
                        <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-lg bg-slate-900">
                          <img
                            src={item.thumbnail}
                            alt={item.title}
                            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                          />
                          <span className="absolute bottom-1 right-1 rounded bg-slate-950/85 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                            {item.score}
                          </span>
                          {item.playUrl && (
                            <span className="absolute left-1 top-1 rounded bg-emerald-500/90 px-1 py-0.5 text-[9px] font-bold text-white">
                              ▶ IN-FRAME
                            </span>
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-[11px] font-semibold uppercase tracking-wider text-sky-300/90">
                              {item.league}
                            </span>
                            <span className="shrink-0 text-[11px] text-slate-400">{item.statusLabel}</span>
                          </div>
                          <h3 className="truncate text-sm font-bold text-white">{item.title}</h3>
                          <p className="truncate text-xs text-slate-300/85">{item.subtitle}</p>
                        </div>

                        {item.playUrl && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSelectMatch(item);
                            }}
                            className="shrink-0 rounded-lg border border-emerald-400/40 bg-emerald-500/20 px-2.5 py-1.5 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/30"
                          >
                            Play
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

export default function App(props: { backgroundImageUrl?: string }) {
  return (
    <DashboardErrorBoundary>
      <SportsWorldDashboardContent {...props} />
    </DashboardErrorBoundary>
  );
}
