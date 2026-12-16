export interface WeekendFixture {
  id: string;
  match_day: string;
  event_week: string;
  league: string;
  season: string;
  home_team: string;
  away_team: string;
  home_score: number;
  away_score: number;
  outcome: 'home won' | 'away won' | 'tie';
  summary: string;
  venue: string;
  kickoff_eat: string;
  status: 'done' | 'scheduled' | 'live';
  stream_key: string;
  window?: 'last_week' | 'this_weekend';
}

export interface WeekendStream {
  stream_key: string;
  fixture_id: string;
  title: string;
  fixture_label: string;
  match_day: string;
  competition: string;
  stream_url: string;
  fallback_url: string;
  highlight_url: string;
  poster_url: string;
  status: 'replay' | 'live';
}

export interface WeekendHighlight {
  id: string;
  fixture_id: string;
  title: string;
  match_date: string;
  tag: 'Derby' | 'Big Win' | 'Away Win' | 'Goal Fest' | 'Recap';
  video_url: string;
  thumbnail_url: string;
  summary: string;
}

export const WEEKEND_FIXTURES: WeekendFixture[] = [
  {
    id: "pl-mw14-01",
    match_day: "Saturday, Dec 5, 2026",
    event_week: "14 of 38",
    league: "Premier League",
    season: "2026–27 Premier League",
    home_team: "Chelsea",
    away_team: "Liverpool",
    home_score: 3,
    away_score: 0,
    outcome: "home won",
    summary: "Caicedo 17', Emegha 82', Estêvão 87'. Chelsea's biggest league win over Liverpool since 2005. Barcola sent off for Liverpool.",
    venue: "Stamford Bridge, London",
    kickoff_eat: "2026-12-05T15:30:00+03:00",
    status: "done",
    stream_key: "pl-mw14-che-liv"
  },
  {
    id: "pl-mw14-02",
    match_day: "Saturday, Dec 5, 2026",
    event_week: "14 of 38",
    league: "Premier League",
    season: "2026–27 Premier League",
    home_team: "AFC Bournemouth",
    away_team: "Hull City",
    home_score: 0,
    away_score: 2,
    outcome: "away won",
    summary: "Gourna-Douath 28', Belloumi 66'. Hull's first back-to-back Premier League away wins since 2014.",
    venue: "Vitality Stadium, Bournemouth",
    kickoff_eat: "2026-12-05T18:00:00+03:00",
    status: "done",
    stream_key: "pl-mw14-bou-hul"
  },
  {
    id: "pl-mw14-03",
    match_day: "Saturday, Dec 5, 2026",
    event_week: "14 of 38",
    league: "Premier League",
    season: "2026–27 Premier League",
    home_team: "Aston Villa",
    away_team: "Crystal Palace",
    home_score: 3,
    away_score: 3,
    outcome: "tie",
    summary: "Mateta 13' 42', Pino 35' (Palace); Alysson 79', Madjo 84', Mbaye 90+5' (Villa). Villa recovered from 0-3 down in the final 16 minutes.",
    venue: "Villa Park, Birmingham",
    kickoff_eat: "2026-12-05T18:00:00+03:00",
    status: "done",
    stream_key: "pl-mw14-avl-cry"
  },
  {
    id: "pl-mw14-04",
    match_day: "Saturday, Dec 5, 2026",
    event_week: "14 of 38",
    league: "Premier League",
    season: "2026–27 Premier League",
    home_team: "Leeds United",
    away_team: "Ipswich Town",
    home_score: 2,
    away_score: 1,
    outcome: "home won",
    summary: "Calvert-Lewin 3' 90', Florentino 67' (Ipswich). Leeds hold on for a hard-fought home win.",
    venue: "Elland Road, Leeds",
    kickoff_eat: "2026-12-05T18:00:00+03:00",
    status: "done",
    stream_key: "pl-mw14-lee-ips"
  },
  {
    id: "pl-mw14-05",
    match_day: "Saturday, Dec 5, 2026",
    event_week: "14 of 38",
    league: "Premier League",
    season: "2026–27 Premier League",
    home_team: "Manchester United",
    away_team: "Coventry City",
    home_score: 3,
    away_score: 1,
    outcome: "home won",
    summary: "Cunha 7' 9', Fernandes; Coventry reply. Pochettino's first Premier League win as United manager ends an 11-game winless run.",
    venue: "Old Trafford, Manchester",
    kickoff_eat: "2026-12-05T19:35:00+03:00",
    status: "done",
    stream_key: "pl-mw14-mun-cov"
  },
  {
    id: "pl-mw14-06",
    match_day: "Saturday, Dec 5, 2026",
    event_week: "14 of 38",
    league: "Premier League",
    season: "2026–27 Premier League",
    home_team: "Nottingham Forest",
    away_team: "Brighton & Hove Albion",
    home_score: 0,
    away_score: 0,
    outcome: "tie",
    summary: "Goalless at the City Ground. Both sides cancel each other out in a tight mid-table clash.",
    venue: "City Ground, Nottingham",
    kickoff_eat: "2026-12-05T20:30:00+03:00",
    status: "done",
    stream_key: "pl-mw14-nfo-bha"
  },
  {
    id: "pl-mw14-07",
    match_day: "Saturday, Dec 5, 2026",
    event_week: "14 of 38",
    league: "Premier League",
    season: "2026–27 Premier League",
    home_team: "Brentford",
    away_team: "Manchester City",
    home_score: 1,
    away_score: 1,
    outcome: "tie",
    summary: "Haaland 45' (pen), Igor Thiago 88'. Late equaliser denies City a full three points at the Gtech.",
    venue: "Gtech Community Stadium, Brentford",
    kickoff_eat: "2026-12-05T23:00:00+03:00",
    status: "done",
    stream_key: "pl-mw14-bre-mci"
  },
  {
    id: "pl-mw14-08",
    match_day: "Sunday, Dec 6, 2026",
    event_week: "14 of 38",
    league: "Premier League",
    season: "2026–27 Premier League",
    home_team: "Everton",
    away_team: "Fulham",
    home_score: 2,
    away_score: 2,
    outcome: "tie",
    summary: "Barry 19', Dewsbury-Hall 68' (Everton); Larsson 22', Tete 82' (Fulham). Entertaining 2-2 draw.",
    venue: "Hill Dickinson Stadium, Liverpool",
    kickoff_eat: "2026-12-06T17:00:00+03:00",
    status: "done",
    stream_key: "pl-mw14-eve-ful"
  },
  {
    id: "pl-mw14-09",
    match_day: "Sunday, Dec 6, 2026",
    event_week: "14 of 38",
    league: "Premier League",
    season: "2026–27 Premier League",
    home_team: "Newcastle United",
    away_team: "Sunderland",
    home_score: 0,
    away_score: 1,
    outcome: "away won",
    summary: "Hume 45+5' (pen). Tyne-Wear derby: 10-man Newcastle fall to Sunderland. Dedic sent off.",
    venue: "St. James' Park, Newcastle",
    kickoff_eat: "2026-12-06T17:00:00+03:00",
    status: "done",
    stream_key: "pl-mw14-new-sun"
  },
  {
    id: "pl-mw14-10",
    match_day: "Sunday, Dec 6, 2026",
    event_week: "14 of 38",
    league: "Premier League",
    season: "2026–27 Premier League",
    home_team: "Tottenham Hotspur",
    away_team: "Arsenal",
    home_score: 1,
    away_score: 1,
    outcome: "tie",
    summary: "Kudus 37', Gabriel 74'. North London derby ends level; Arsenal stay top of the table.",
    venue: "Tottenham Hotspur Stadium, London",
    kickoff_eat: "2026-12-06T19:30:00+03:00",
    status: "done",
    stream_key: "pl-mw14-tot-ars",
    window: "last_week"
  }
  ,
  // —— This weekend / MW15 (12–14 Dec 2026) · real slate · times EAT (= GMT+3) ——
  {
    id: "pl-mw15-01",
    match_day: "Saturday, Dec 12, 2026",
    event_week: "15 of 38",
    league: "Premier League",
    season: "2026–27 Premier League",
    home_team: "Fulham",
    away_team: "Brentford",
    home_score: 0,
    away_score: 2,
    outcome: "away won",
    summary: "Brentford win 2-0 at Craven Cottage.",
    venue: "Craven Cottage, London",
    kickoff_eat: "2026-12-12T18:00:00+03:00",
    status: "done",
    stream_key: "pl-mw15-ful-bre",
    window: "last_week"
  },
  {
    id: "pl-mw15-02",
    match_day: "Saturday, Dec 12, 2026",
    event_week: "15 of 38",
    league: "Premier League",
    season: "2026–27 Premier League",
    home_team: "Ipswich Town",
    away_team: "Newcastle United",
    home_score: 0,
    away_score: 3,
    outcome: "away won",
    summary: "Newcastle 3-0 away at Portman Road.",
    venue: "Portman Road, Ipswich",
    kickoff_eat: "2026-12-12T18:00:00+03:00",
    status: "done",
    stream_key: "pl-mw15-ips-new",
    window: "last_week"
  },
  {
    id: "pl-mw15-03",
    match_day: "Saturday, Dec 12, 2026",
    event_week: "15 of 38",
    league: "Premier League",
    season: "2026–27 Premier League",
    home_team: "Liverpool",
    away_team: "Leeds United",
    home_score: 0,
    away_score: 0,
    outcome: "tie",
    summary: "Goalless at Anfield.",
    venue: "Anfield, Liverpool",
    kickoff_eat: "2026-12-12T18:00:00+03:00",
    status: "done",
    stream_key: "pl-mw15-liv-lee",
    window: "last_week"
  },
  {
    id: "pl-mw15-04",
    match_day: "Saturday, Dec 12, 2026",
    event_week: "15 of 38",
    league: "Premier League",
    season: "2026–27 Premier League",
    home_team: "Manchester City",
    away_team: "Chelsea",
    home_score: 3,
    away_score: 3,
    outcome: "tie",
    summary: "Six-goal thriller at the Etihad ends 3-3.",
    venue: "Etihad Stadium, Manchester",
    kickoff_eat: "2026-12-12T20:30:00+03:00",
    status: "done",
    stream_key: "pl-mw15-mci-che",
    window: "last_week"
  },
  {
    id: "pl-mw15-05",
    match_day: "Sunday, Dec 13, 2026",
    event_week: "15 of 38",
    league: "Premier League",
    season: "2026–27 Premier League",
    home_team: "Arsenal",
    away_team: "AFC Bournemouth",
    home_score: 4,
    away_score: 1,
    outcome: "home won",
    summary: "Arsenal 4-1 Bournemouth at the Emirates.",
    venue: "Emirates Stadium, London",
    kickoff_eat: "2026-12-13T17:00:00+03:00",
    status: "done",
    stream_key: "pl-mw15-ars-bou",
    window: "last_week"
  },
  {
    id: "pl-mw15-06",
    match_day: "Sunday, Dec 13, 2026",
    event_week: "15 of 38",
    league: "Premier League",
    season: "2026–27 Premier League",
    home_team: "Brighton & Hove Albion",
    away_team: "Everton",
    home_score: 2,
    away_score: 1,
    outcome: "home won",
    summary: "Brighton 2-1 Everton.",
    venue: "American Express Stadium, Falmer",
    kickoff_eat: "2026-12-13T17:00:00+03:00",
    status: "done",
    stream_key: "pl-mw15-bha-eve",
    window: "last_week"
  },
  {
    id: "pl-mw15-07",
    match_day: "Sunday, Dec 13, 2026",
    event_week: "15 of 38",
    league: "Premier League",
    season: "2026–27 Premier League",
    home_team: "Sunderland",
    away_team: "Nottingham Forest",
    home_score: 2,
    away_score: 2,
    outcome: "tie",
    summary: "Sunderland 2-2 Nottingham Forest.",
    venue: "Stadium of Light, Sunderland",
    kickoff_eat: "2026-12-13T17:00:00+03:00",
    status: "done",
    stream_key: "pl-mw15-sun-for",
    window: "last_week"
  },
  {
    id: "pl-mw15-08",
    match_day: "Sunday, Dec 13, 2026",
    event_week: "15 of 38",
    league: "Premier League",
    season: "2026–27 Premier League",
    home_team: "Coventry City",
    away_team: "Aston Villa",
    home_score: 0,
    away_score: 6,
    outcome: "away won",
    summary: "Aston Villa 6-0 away at Coventry.",
    venue: "Coventry Building Society Arena",
    kickoff_eat: "2026-12-13T19:30:00+03:00",
    status: "done",
    stream_key: "pl-mw15-cov-avl",
    window: "last_week"
  },
  {
    id: "pl-mw15-09",
    match_day: "Sunday, Dec 13, 2026",
    event_week: "15 of 38",
    league: "Premier League",
    season: "2026–27 Premier League",
    home_team: "Crystal Palace",
    away_team: "Manchester United",
    home_score: 2,
    away_score: 1,
    outcome: "home won",
    summary: "Mateta brace · Palace 2-1 Man United at Selhurst Park.",
    venue: "Selhurst Park, London",
    kickoff_eat: "2026-12-13T22:00:00+03:00",
    status: "done",
    stream_key: "pl-mw15-cry-mun",
    window: "last_week"
  },
  {
    id: "pl-mw15-10",
    match_day: "Monday, Dec 14, 2026",
    event_week: "15 of 38",
    league: "Premier League",
    season: "2026–27 Premier League",
    home_team: "Hull City",
    away_team: "Tottenham Hotspur",
    home_score: 2,
    away_score: 0,
    outcome: "home won",
    summary: "Hull 2-0 Tottenham · Kinsky OG, McBurnie pen.",
    venue: "MKM Stadium, Hull",
    kickoff_eat: "2026-12-14T23:00:00+03:00",
    status: "done",
    stream_key: "pl-mw15-hul-tot",
    window: "last_week"
  }
  ,
  // —— THIS WEEKEND MW16 · 19–20 Dec 2026 EAT ——
  {
    id: "pl-mw16-01",
    match_day: "Saturday, Dec 19, 2026",
    event_week: "16 of 38",
    league: "Premier League",
    season: "2026–27 Premier League",
    home_team: "Brentford",
    away_team: "Newcastle United",
    home_score: 0,
    away_score: 0,
    outcome: "tie",
    summary: "Early kickoff · Gtech Community Stadium.",
    venue: "Gtech Community Stadium, Brentford",
    kickoff_eat: "2026-12-19T15:30:00+03:00",
    status: "scheduled",
    stream_key: "pl-mw16-bre-new",
    window: "this_weekend"
  },
  {
    id: "pl-mw16-02",
    match_day: "Saturday, Dec 19, 2026",
    event_week: "16 of 38",
    league: "Premier League",
    season: "2026–27 Premier League",
    home_team: "Leeds United",
    away_team: "Fulham",
    home_score: 0,
    away_score: 0,
    outcome: "tie",
    summary: "Elland Road · 15:00 GMT.",
    venue: "Elland Road, Leeds",
    kickoff_eat: "2026-12-19T18:00:00+03:00",
    status: "scheduled",
    stream_key: "pl-mw16-lee-ful",
    window: "this_weekend"
  },
  {
    id: "pl-mw16-03",
    match_day: "Saturday, Dec 19, 2026",
    event_week: "16 of 38",
    league: "Premier League",
    season: "2026–27 Premier League",
    home_team: "Manchester City",
    away_team: "Hull City",
    home_score: 0,
    away_score: 0,
    outcome: "tie",
    summary: "Etihad Stadium.",
    venue: "Etihad Stadium, Manchester",
    kickoff_eat: "2026-12-19T18:00:00+03:00",
    status: "scheduled",
    stream_key: "pl-mw16-mci-hul",
    window: "this_weekend"
  },
  {
    id: "pl-mw16-04",
    match_day: "Saturday, Dec 19, 2026",
    event_week: "16 of 38",
    league: "Premier League",
    season: "2026–27 Premier League",
    home_team: "AFC Bournemouth",
    away_team: "Coventry City",
    home_score: 0,
    away_score: 0,
    outcome: "tie",
    summary: "Vitality Stadium.",
    venue: "Vitality Stadium, Bournemouth",
    kickoff_eat: "2026-12-19T18:00:00+03:00",
    status: "scheduled",
    stream_key: "pl-mw16-bou-cov",
    window: "this_weekend"
  },
  {
    id: "pl-mw16-05",
    match_day: "Saturday, Dec 19, 2026",
    event_week: "16 of 38",
    league: "Premier League",
    season: "2026–27 Premier League",
    home_team: "Liverpool",
    away_team: "Tottenham Hotspur",
    home_score: 0,
    away_score: 0,
    outcome: "tie",
    summary: "Anfield · late Saturday kickoff.",
    venue: "Anfield, Liverpool",
    kickoff_eat: "2026-12-19T20:30:00+03:00",
    status: "scheduled",
    stream_key: "pl-mw16-liv-tot",
    window: "this_weekend"
  },
  {
    id: "pl-mw16-06",
    match_day: "Sunday, Dec 20, 2026",
    event_week: "16 of 38",
    league: "Premier League",
    season: "2026–27 Premier League",
    home_team: "Brighton & Hove Albion",
    away_team: "Ipswich Town",
    home_score: 0,
    away_score: 0,
    outcome: "tie",
    summary: "Amex Stadium.",
    venue: "American Express Stadium, Falmer",
    kickoff_eat: "2026-12-20T17:00:00+03:00",
    status: "scheduled",
    stream_key: "pl-mw16-bha-ips",
    window: "this_weekend"
  },
  {
    id: "pl-mw16-07",
    match_day: "Sunday, Dec 20, 2026",
    event_week: "16 of 38",
    league: "Premier League",
    season: "2026–27 Premier League",
    home_team: "Nottingham Forest",
    away_team: "Everton",
    home_score: 0,
    away_score: 0,
    outcome: "tie",
    summary: "City Ground.",
    venue: "City Ground, Nottingham",
    kickoff_eat: "2026-12-20T17:00:00+03:00",
    status: "scheduled",
    stream_key: "pl-mw16-for-eve",
    window: "this_weekend"
  },
  {
    id: "pl-mw16-08",
    match_day: "Sunday, Dec 20, 2026",
    event_week: "16 of 38",
    league: "Premier League",
    season: "2026–27 Premier League",
    home_team: "Sunderland",
    away_team: "Crystal Palace",
    home_score: 0,
    away_score: 0,
    outcome: "tie",
    summary: "Stadium of Light.",
    venue: "Stadium of Light, Sunderland",
    kickoff_eat: "2026-12-20T17:00:00+03:00",
    status: "scheduled",
    stream_key: "pl-mw16-sun-cry",
    window: "this_weekend"
  },
  {
    id: "pl-mw16-09",
    match_day: "Sunday, Dec 20, 2026",
    event_week: "16 of 38",
    league: "Premier League",
    season: "2026–27 Premier League",
    home_team: "Arsenal",
    away_team: "Manchester United",
    home_score: 0,
    away_score: 0,
    outcome: "tie",
    summary: "Emirates · North London vs United.",
    venue: "Emirates Stadium, London",
    kickoff_eat: "2026-12-20T19:30:00+03:00",
    status: "scheduled",
    stream_key: "pl-mw16-ars-mun",
    window: "this_weekend"
  }

];

export const WEEKEND_STREAMSexport const WEEKEND_STREAMS: WeekendStream[] = [
  {
    stream_key: "pl-mw14-che-liv",
    fixture_id: "pl-mw14-01",
    title: "Chelsea 3-0 Liverpool — Stamford Bridge",
    fixture_label: "Chelsea 3 - 0 Liverpool",
    match_day: "Saturday, Dec 5, 2026",
    competition: "Premier League",
    stream_url: "http://localhost:8888/pl-mw14-che-liv/index.m3u8",
    fallback_url: "rtsp://localhost:8554/pl-mw14-che-liv",
    highlight_url: "https://www.youtube.com/watch?v=rnMOttMTmdw",
    poster_url: "https://ssl.gstatic.com/onebox/media/sports/videos/vita/Y3tA5LhWotZiRAng_768x432.jpg",
    status: "replay"
  },
  {
    stream_key: "pl-mw14-bou-hul",
    fixture_id: "pl-mw14-02",
    title: "Bournemouth 0-2 Hull City — Vitality Stadium",
    fixture_label: "Bournemouth 0 - 2 Hull City",
    match_day: "Saturday, Dec 5, 2026",
    competition: "Premier League",
    stream_url: "http://localhost:8888/pl-mw14-bou-hul/index.m3u8",
    fallback_url: "rtsp://localhost:8554/pl-mw14-bou-hul",
    highlight_url: "https://www.youtube.com/watch?v=AxuvzuP3k_E",
    poster_url: "https://ssl.gstatic.com/onebox/media/sports/videos/vita/EQ1Z2q5ASk93kGtd_768x432.jpg",
    status: "replay"
  },
  {
    stream_key: "pl-mw14-avl-cry",
    fixture_id: "pl-mw14-03",
    title: "Aston Villa 3-3 Crystal Palace — Villa Park",
    fixture_label: "Aston Villa 3 - 3 Crystal Palace",
    match_day: "Saturday, Dec 5, 2026",
    competition: "Premier League",
    stream_url: "http://localhost:8888/pl-mw14-avl-cry/index.m3u8",
    fallback_url: "rtsp://localhost:8554/pl-mw14-avl-cry",
    highlight_url: "https://www.youtube.com/watch?v=TcUFYtRaqjU",
    poster_url: "https://ssl.gstatic.com/onebox/media/sports/videos/vita/Dx86B56FYsi4H1X0_768x432.jpg",
    status: "replay"
  },
  {
    stream_key: "pl-mw14-lee-ips",
    fixture_id: "pl-mw14-04",
    title: "Leeds United 2-1 Ipswich Town — Elland Road",
    fixture_label: "Leeds United 2 - 1 Ipswich Town",
    match_day: "Saturday, Dec 5, 2026",
    competition: "Premier League",
    stream_url: "http://localhost:8888/pl-mw14-lee-ips/index.m3u8",
    fallback_url: "rtsp://localhost:8554/pl-mw14-lee-ips",
    highlight_url: "https://www.youtube.com/watch?v=lhodVnPYiNM",
    poster_url: "https://ssl.gstatic.com/onebox/media/sports/videos/vita/fjMBgD3DxLNmL_2u_768x432.jpg",
    status: "replay"
  },
  {
    stream_key: "pl-mw14-mun-cov",
    fixture_id: "pl-mw14-05",
    title: "Manchester United 3-1 Coventry City — Old Trafford",
    fixture_label: "Manchester United 3 - 1 Coventry City",
    match_day: "Saturday, Dec 5, 2026",
    competition: "Premier League",
    stream_url: "http://localhost:8888/pl-mw14-mun-cov/index.m3u8",
    fallback_url: "rtsp://localhost:8554/pl-mw14-mun-cov",
    highlight_url: "https://www.youtube.com/watch?v=iQ2QuljtRi8",
    poster_url: "https://ssl.gstatic.com/onebox/media/sports/videos/vita/2DjFMpV70-wSzpy7_768x432.jpg",
    status: "replay"
  },
  {
    stream_key: "pl-mw14-nfo-bha",
    fixture_id: "pl-mw14-06",
    title: "Nottingham Forest 0-0 Brighton — City Ground",
    fixture_label: "Nottingham Forest 0 - 0 Brighton",
    match_day: "Saturday, Dec 5, 2026",
    competition: "Premier League",
    stream_url: "http://localhost:8888/pl-mw14-nfo-bha/index.m3u8",
    fallback_url: "rtsp://localhost:8554/pl-mw14-nfo-bha",
    highlight_url: "https://www.youtube.com/watch?v=NQlZ2ADavLQ",
    poster_url: "https://ssl.gstatic.com/onebox/media/sports/videos/vita/k1mQ3-JIoCkkM_9n_768x432.jpg",
    status: "replay"
  },
  {
    stream_key: "pl-mw14-bre-mci",
    fixture_id: "pl-mw14-07",
    title: "Brentford 1-1 Manchester City — Gtech Community Stadium",
    fixture_label: "Brentford 1 - 1 Manchester City",
    match_day: "Saturday, Dec 5, 2026",
    competition: "Premier League",
    stream_url: "http://localhost:8888/pl-mw14-bre-mci/index.m3u8",
    fallback_url: "rtsp://localhost:8554/pl-mw14-bre-mci",
    highlight_url: "https://www.youtube.com/watch?v=NQlZ2ADavLQ",
    poster_url: "https://ssl.gstatic.com/onebox/media/sports/videos/vita/Xk2o3U4eWb387CmD_768x432.jpg",
    status: "replay"
  },
  {
    stream_key: "pl-mw14-eve-ful",
    fixture_id: "pl-mw14-08",
    title: "Everton 2-2 Fulham — Hill Dickinson Stadium",
    fixture_label: "Everton 2 - 2 Fulham",
    match_day: "Sunday, Dec 6, 2026",
    competition: "Premier League",
    stream_url: "http://localhost:8888/pl-mw14-eve-ful/index.m3u8",
    fallback_url: "rtsp://localhost:8554/pl-mw14-eve-ful",
    highlight_url: "https://www.youtube.com/watch?v=7YsiJuINmYc",
    poster_url: "https://ssl.gstatic.com/onebox/media/sports/videos/vita/4-GJHsElnAm0VEE9_768x432.jpg",
    status: "replay"
  },
  {
    stream_key: "pl-mw14-new-sun",
    fixture_id: "pl-mw14-09",
    title: "Newcastle 0-1 Sunderland — St. James' Park",
    fixture_label: "Newcastle 0 - 1 Sunderland",
    match_day: "Sunday, Dec 6, 2026",
    competition: "Premier League",
    stream_url: "http://localhost:8888/pl-mw14-new-sun/index.m3u8",
    fallback_url: "rtsp://localhost:8554/pl-mw14-new-sun",
    highlight_url: "https://www.youtube.com/watch?v=2GB_zbDeDew",
    poster_url: "https://ssl.gstatic.com/onebox/media/sports/videos/vita/34uz3kAjdI2g5K0f_768x432.jpg",
    status: "replay"
  },
  {
    stream_key: "pl-mw14-tot-ars",
    fixture_id: "pl-mw14-10",
    title: "Tottenham 1-1 Arsenal — Tottenham Hotspur Stadium",
    fixture_label: "Tottenham 1 - 1 Arsenal",
    match_day: "Sunday, Dec 6, 2026",
    competition: "Premier League",
    stream_url: "http://localhost:8888/pl-mw14-tot-ars/index.m3u8",
    fallback_url: "rtsp://localhost:8554/pl-mw14-tot-ars",
    highlight_url: "https://www.youtube.com/watch?v=15EVGqfmdN0",
    poster_url: "https://ssl.gstatic.com/onebox/media/sports/videos/vita/10jMu8-7u8LuBrpy_768x432.jpg",
    status: "replay"
  }
  

  ,
  {
    stream_key: "pl-mw15-cry-mun",
    fixture_id: "pl-mw15-09",
    title: "Crystal Palace vs Manchester United — LIVE",
    fixture_label: "Crystal Palace vs Manchester United",
    match_day: "Sunday, Dec 13, 2026",
    competition: "Premier League",
    stream_url: "https://stream.mux.com/v69RSHhFelSm4701snP22dYz2jICy4E4FUyk02rW4gxRM.m3u8",
    fallback_url: "",
    highlight_url: "https://stream.mux.com/v69RSHhFelSm4701snP22dYz2jICy4E4FUyk02rW4gxRM.m3u8",
    poster_url: "",
    status: "live"
  },
  {
    stream_key: "pl-mw15-hul-tot",
    fixture_id: "pl-mw15-10",
    title: "Hull City vs Tottenham — scheduled",
    fixture_label: "Hull City vs Tottenham",
    match_day: "Monday, Dec 14, 2026",
    competition: "Premier League",
    stream_url: "https://stream.mux.com/v69RSHhFelSm4701snP22dYz2jICy4E4FUyk02rW4gxRM.m3u8",
    fallback_url: "",
    highlight_url: "https://stream.mux.com/v69RSHhFelSm4701snP22dYz2jICy4E4FUyk02rW4gxRM.m3u8",
    poster_url: "",
    status: "live"
  },
  {
    stream_key: "pl-mw15-ars-bou",
    fixture_id: "pl-mw15-05",
    title: "Arsenal 4-1 Bournemouth — highlights",
    fixture_label: "Arsenal 4 - 1 Bournemouth",
    match_day: "Sunday, Dec 13, 2026",
    competition: "Premier League",
    stream_url: "https://www.youtube.com/watch?v=rnMOttMTmdw",
    fallback_url: "",
    highlight_url: "https://www.youtube.com/watch?v=rnMOttMTmdw",
    poster_url: "",
    status: "replay"
  },
  {
    stream_key: "pl-mw15-bha-eve",
    fixture_id: "pl-mw15-06",
    title: "Brighton 2-1 Everton — highlights",
    fixture_label: "Brighton 2 - 1 Everton",
    match_day: "Sunday, Dec 13, 2026",
    competition: "Premier League",
    stream_url: "https://www.youtube.com/watch?v=AxuvzuP3k_E",
    fallback_url: "",
    highlight_url: "https://www.youtube.com/watch?v=AxuvzuP3k_E",
    poster_url: "",
    status: "replay"
  },
  {
    stream_key: "pl-mw15-cov-avl",
    fixture_id: "pl-mw15-08",
    title: "Coventry 0-6 Aston Villa — highlights",
    fixture_label: "Coventry 0 - 6 Aston Villa",
    match_day: "Sunday, Dec 13, 2026",
    competition: "Premier League",
    stream_url: "https://www.youtube.com/watch?v=TcUFYtRaqjU",
    fallback_url: "",
    highlight_url: "https://www.youtube.com/watch?v=TcUFYtRaqjU",
    poster_url: "",
    status: "replay"
  }

];

export const WEEKEND_HIGHLIGHTS: WeekendHighlight[] = [
  {
    id: "hl-mw14-01",
    fixture_id: "pl-mw14-01",
    title: "Chelsea 3-0 Liverpool | Match Highlights | Premier League",
    match_date: "2026-12-05",
    tag: "Big Win",
    video_url: "https://www.youtube.com/watch?v=rnMOttMTmdw",
    thumbnail_url: "https://ssl.gstatic.com/onebox/media/sports/videos/vita/Y3tA5LhWotZiRAng_768x432.jpg",
    summary: "Caicedo, Emegha and Estêvão on target as Chelsea thrash Liverpool 3-0 at Stamford Bridge. Barcola sent off."
  },
  {
    id: "hl-mw14-02",
    fixture_id: "pl-mw14-02",
    title: "Bournemouth 0-2 Hull City | Match Highlights | Premier League",
    match_date: "2026-12-05",
    tag: "Away Win",
    video_url: "https://www.youtube.com/watch?v=AxuvzuP3k_E",
    thumbnail_url: "https://ssl.gstatic.com/onebox/media/sports/videos/vita/EQ1Z2q5ASk93kGtd_768x432.jpg",
    summary: "Hull City take all three points on the south coast with goals from Gourna-Douath and Belloumi."
  },
  {
    id: "hl-mw14-03",
    fixture_id: "pl-mw14-03",
    title: "Aston Villa 3-3 Crystal Palace | Match Highlights | Premier League",
    match_date: "2026-12-05",
    tag: "Goal Fest",
    video_url: "https://www.youtube.com/watch?v=TcUFYtRaqjU",
    thumbnail_url: "https://ssl.gstatic.com/onebox/media/sports/videos/vita/Dx86B56FYsi4H1X0_768x432.jpg",
    summary: "Incredible comeback: Villa score three times after the 79th minute to rescue a point from 0-3 down."
  },
  {
    id: "hl-mw14-04",
    fixture_id: "pl-mw14-04",
    title: "Leeds United 2-1 Ipswich Town | Match Highlights | Premier League",
    match_date: "2026-12-05",
    tag: "Recap",
    video_url: "https://www.youtube.com/watch?v=lhodVnPYiNM",
    thumbnail_url: "https://ssl.gstatic.com/onebox/media/sports/videos/vita/fjMBgD3DxLNmL_2u_768x432.jpg",
    summary: "Calvert-Lewin brace seals the win for Leeds after Ipswich had equalised through Florentino."
  },
  {
    id: "hl-mw14-05",
    fixture_id: "pl-mw14-05",
    title: "Manchester United 3-1 Coventry City | Match Highlights | Premier League",
    match_date: "2026-12-05",
    tag: "Recap",
    video_url: "https://www.youtube.com/watch?v=iQ2QuljtRi8",
    thumbnail_url: "https://ssl.gstatic.com/onebox/media/sports/videos/vita/2DjFMpV70-wSzpy7_768x432.jpg",
    summary: "Cunha scores twice early, Fernandes adds a third. Pochettino's first league win as United manager."
  },
  {
    id: "hl-mw14-06",
    fixture_id: "pl-mw14-06",
    title: "Nottingham Forest 0-0 Brighton | Match Highlights | Premier League",
    match_date: "2026-12-05",
    tag: "Recap",
    video_url: "https://www.youtube.com/watch?v=NQlZ2ADavLQ",
    thumbnail_url: "https://ssl.gstatic.com/onebox/media/sports/videos/vita/k1mQ3-JIoCkkM_9n_768x432.jpg",
    summary: "Stalemate at the City Ground. Clean sheets for both sides in a low-scoring mid-table battle."
  },
  {
    id: "hl-mw14-07",
    fixture_id: "pl-mw14-07",
    title: "Brentford 1-1 Manchester City | Match Highlights | Premier League",
    match_date: "2026-12-05",
    tag: "Recap",
    video_url: "https://www.youtube.com/watch?v=NQlZ2ADavLQ",
    thumbnail_url: "https://ssl.gstatic.com/onebox/media/sports/videos/vita/Xk2o3U4eWb387CmD_768x432.jpg",
    summary: "Haaland penalty cancelled out late by Igor Thiago as Brentford snatch a point against the champions."
  },
  {
    id: "hl-mw14-08",
    fixture_id: "pl-mw14-08",
    title: "Everton 2-2 Fulham | Match Highlights | Premier League",
    match_date: "2026-12-06",
    tag: "Goal Fest",
    video_url: "https://www.youtube.com/watch?v=7YsiJuINmYc",
    thumbnail_url: "https://ssl.gstatic.com/onebox/media/sports/videos/vita/4-GJHsElnAm0VEE9_768x432.jpg",
    summary: "Barry and Dewsbury-Hall for Everton; Larsson and Tete for Fulham in an open 2-2 draw."
  },
  {
    id: "hl-mw14-09",
    fixture_id: "pl-mw14-09",
    title: "Newcastle 0-1 Sunderland | Match Highlights | Premier League",
    match_date: "2026-12-06",
    tag: "Derby",
    video_url: "https://www.youtube.com/watch?v=2GB_zbDeDew",
    thumbnail_url: "https://ssl.gstatic.com/onebox/media/sports/videos/vita/34uz3kAjdI2g5K0f_768x432.jpg",
    summary: "Trai Hume penalty and a Dedic red card decide the Tyne-Wear derby in Sunderland's favour."
  },
  {
    id: "hl-mw14-10",
    fixture_id: "pl-mw14-10",
    title: "Tottenham 1-1 Arsenal | Match Highlights | Premier League",
    match_date: "2026-12-06",
    tag: "Derby",
    video_url: "https://www.youtube.com/watch?v=15EVGqfmdN0",
    thumbnail_url: "https://ssl.gstatic.com/onebox/media/sports/videos/vita/10jMu8-7u8LuBrpy_768x432.jpg",
    summary: "Kudus scissor-kick opener cancelled out by Gabriel header. Arsenal remain top after the North London derby."
  }
];


/** Last week results (MW14) + this weekend (MW15) helpers */
export const LAST_WEEK_FIXTURES = WEEKEND_FIXTURES.filter(
  (f) => f.window === 'last_week' || String(f.event_week || '').startsWith('14') || String(f.event_week || '').startsWith('15')
);
export const THIS_WEEKEND_FIXTURES = WEEKEND_FIXTURES.filter(
  (f) => f.window === 'this_weekend' || String(f.event_week || '').startsWith('16')
);
export const SCHEDULE_BOARD_FIXTURES = WEEKEND_FIXTURES;
