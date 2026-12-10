# Sports World Full Project — Premier League Matchweek 14 (Dec 5–6, 2026)

This archive packages the full project structure with **real** Matchweek 14 (Dec 5–6, 2026) Premier League fixtures, results, goalscorers, streaming keys/endpoints, and **playable official club / review YouTube highlights**.

## What was fixed for sporting reality
- Accurate final scores matching the actual 2026-27 Matchweek 14 results.
- Real goalscorers and match context in every summary (Caicedo/Emegha/Estêvão, Villa 0-3→3-3 comeback, Tyne-Wear derby penalty + red card, North London derby Kudus/Gabriel, etc.).
- Replaced non-functional SuperSport placeholder highlight URLs with real YouTube links (official club channels where available, plus the NBC Sports Matchweek 14 review for the rest).
- Stream paths remain MediaMTX-compatible for the live operator/demo architecture; finished matches surface the YouTube highlight via `highlight_url` / `video_url`.
- Team names cleaned for consistency (no unnecessary “F.C.” noise).

## Updated Data & Backend Files
- `backend/seeders/seed.js`: All 10 Premier League Matchweek 14 results (`weekendFixtures`), stream definitions (`weekendStreams`), and match highlights (`weekendHighlights`).
- `backend/sql/live_streaming.sql`: PostgreSQL table and seed inserts for all 10 Matchweek 14 stream keys.
- `frontend/src/data/weekendSoccerData.ts`: Typed frontend constants (`WEEKEND_FIXTURES`, `WEEKEND_STREAMS`, `WEEKEND_HIGHLIGHTS`).
- `mediamtx/mediamtx.yml`: Stream paths configured for all 10 Matchweek 14 feeds (unchanged keys).

## Highlight video sources used
- Chelsea 3-0 Liverpool → official Chelsea FC YouTube
- Manchester United 3-1 Coventry → official Manchester United YouTube
- Newcastle 0-1 Sunderland → official Sunderland AFC YouTube (“Derby Day Delight”)
- Remaining fixtures → NBC Sports Premier League Review: Matchweek 14 (covers the full round)

Re-seed the database after pulling these changes (`npm run db:seed` or re-run the live_streaming migration) so the new titles and highlight URLs appear in the app.
