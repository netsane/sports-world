# Sports World — full source package

Production-oriented monorepo:
- **backend/** Express + PostgreSQL (routers, controllers, services, seeders)
- **frontend/** React + TypeScript (pages, components, context, hooks)

## Quick start

```bash
# PostgreSQL must be running

cd backend
npm install
# edit .env if needed (DB_PASSWORD etc.)
npm run db:init
npm run db:seed
npm start
# → http://localhost:4001/api

cd ../frontend
npm install
npm run dev
# → http://localhost:5175
```

Login: **admin** / **password** (also editor, viewer)

## Backend layout
```
backend/
  server.js                 # entry — mounts /api routes
  package.json
  .env
  config/db.js              # pg pool
  middleware/auth.js        # JWT optional/required
  routes/index.js           # all HTTP routes
  controllers/
    authController.js
    bootstrapController.js
    catalogController.js    # countries, sports, festivals, news, media
    eventsController.js     # events + live + CRUD
  services/timeSync.js
  sql/schema.sql
  seeders/initDb.js
  seeders/seed.js
```

## Frontend layout
```
frontend/
  index.html
  package.json
  vite.config.ts
  tsconfig.json
  .env                      # VITE_API_BASE_URL
  src/
    main.tsx
    App.tsx                 # shell + auth gate
    styles.css
    vite-env.d.ts
    types/index.ts
    lib/api.ts
    lib/format.ts
    hooks/useClock.ts
    context/DataContext.tsx # bootstrap state
    components/
      LoginForm.tsx Topbar.tsx DataTable.tsx
      KpiGrid.tsx StatusBadge.tsx PlayerFrame.tsx
      index.ts
    pages/
      DashboardPage.tsx LivePage.tsx CountriesPage.tsx
      SportsPage.tsx FestivalsPage.tsx NewsPage.tsx MediaPage.tsx
      index.ts
```

## Production notes
1. Change JWT_SECRET and DB credentials.
2. Set CORS_ORIGIN to your frontend origin.
3. Replace demo stream embeds with licensed media.
4. `cd frontend && npm run build` → deploy `dist/`.
