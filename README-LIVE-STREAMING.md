
# Sports World — integrated live video

This integration adds a multi-channel Live TV and operator control room to the existing React/Vite + Express/PostgreSQL application.

## Supported inputs
- Webcam / USB camera from an authorized operator's browser using WHIP/WebRTC.
- IP camera / CCTV using RTSP or RTSPS, pulled by MediaMTX and played to viewers over HLS.
- External HTTP/HTTPS HLS streams and supported YouTube/Vimeo embed URLs.
- Multiple channels, each optionally linked to an existing Sports World event.
- Public channel viewing; create/stop controls are restricted to `admin`, `administrator`, `editor`, or `operator` JWT roles.

## 1. Database migration

From `backend`:

```bash
npm install
npm run db:streams
```

Or run the existing `npm run db:init`; it now applies both the base schema and live-stream tables. The migration is additive and does not delete existing data. The backend also runs this idempotent migration automatically before it starts accepting requests, so `relation live_streams does not exist` is fixed after the PostgreSQL connection is configured.

## 2. Start MediaMTX

Install Docker Desktop, then from the project root:

```bash
docker compose -f docker-compose.live.yml up -d
```

The MediaMTX API is bound to `127.0.0.1:9997` only. Do not expose that port publicly.

## 3. Configure reachable addresses

Copy `backend/.env.live.example` settings into `backend/.env` and set:
- `MEDIAMTX_API_URL=http://127.0.0.1:9997`
- `MEDIAMTX_HLS_BASE_URL` to the MediaMTX HLS hostname/IP reachable by all viewers.
- `MEDIAMTX_WHIP_BASE_URL` to the MediaMTX WHIP hostname/IP reachable by camera operators.

The defaults are localhost for local development only. For LAN/internet deployments, use the server's reachable DNS name/IP and HTTPS. Configure `webrtcAdditionalHosts` in `mediamtx/mediamtx.yml` with the public/LAN hostname or IP. Keep API port 9997 private. For internet use, deploy a TLS reverse proxy and a TURN server for clients behind restrictive NAT/firewalls.

MediaMTX default ports:
- TCP 8888: HLS playback
- TCP 8889: WHIP/WebRTC signaling
- UDP 8189: WebRTC media
- TCP 8554: optional RTSP
- TCP 9997: private API (localhost only)

Ensure firewall/NAT rules permit the required viewer/operator traffic. Browser camera capture requires HTTPS, except on localhost.

## 4. Start the app

Start the backend and frontend as before:

```bash
cd backend
npm install
npm run dev
```

In another terminal:

```bash
cd frontend
npm install
npm run dev
```

The existing `Live` tab now contains Live TV and the broadcast control room. It also reads the existing `media` table and displays registered uploaded/replay videos under **Sports World uploads · Replay & highlights**. No media rows or file URLs are moved or deleted.

## 5. Operator authorization

A user can create and stop channels when their JWT `role` is one of:
`admin`, `administrator`, `editor`, `operator`.

To authorize a user as an operator, update that user's role through your trusted database administration process, for example:

```sql
UPDATE users SET role = 'operator' WHERE username = 'your_operator_username';
```

Then log out and log back in so a new JWT contains the updated role. Do not grant operator rights to public viewers.

## 6. Add channels

- **Webcam/USB:** create a channel with source `Webcam / USB camera`; press `Start camera broadcast` on that channel and approve browser camera/microphone permission.
- **IP/CCTV:** create an RTSP/RTSPS channel and enter its authorized RTSP URL. The URL is stored server-side and is never returned by the public channels endpoint.
- **External feed:** add an authorized HTTP/HTTPS stream URL. HLS `.m3u8` is recommended. DRM-protected feeds and providers that prohibit embedding will not play in this player.

## Deployment and safety notes
- Do not commit `.env` files, camera passwords, or stream credentials to source control. Rotate any credentials that have been exposed in a shared archive.
- Use only camera systems and sports broadcasts you are authorized to access and distribute.
- RTSP source URLs should point only to trusted cameras on networks you administer. Restrict who can create RTSP channels; do not expose the operator API to untrusted users.
- Production deployments should add HTTPS, TURN, rate limits, audit logging, and stricter network allowlists for RTSP destinations.
- A browser-based operator must keep the tab open while broadcasting. The stream stops when the operator stops it, the tab closes, or the network disconnects.


## Existing PostgreSQL password

Edit `backend/.env` and set `DB_PASSWORD` to the password configured for your local PostgreSQL `postgres` user. This project archive intentionally does not guess or include your real password. The stale `DATABASE_URL` override has been removed so `DB_PASSWORD` is the value used by the connection pool. If you change the frontend host/port, update `CORS_ORIGIN` in `backend/.env` to include that exact origin.

## About live sports video sources

The app already fetches online Premier League fixture/scoreboard information through its existing live-data service; that is not a licensed match-video feed. There is no universal, reliable, legal free URL for live Premier League or other commercial match broadcasts. Add a broadcaster stream URL only when your organization has permission to view/embed/distribute it. The app supports authorized HLS/HTTPS sources, your own webcam/USB broadcasts, and your own IP-camera feeds. Uploaded media already registered in the Sports World `media` table appears as replay/highlight content.


### Compatibility fix for existing user tables
The streams list joins `live_streams.created_by` to `users.id` using text casts, and resolves optional display-name columns (`full_name`, `display_name`, `name`, or `username`) without requiring a particular users-table schema. No existing users or uploads are modified.
