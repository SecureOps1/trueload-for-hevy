# TrueLoad for Hevy

**See what you really lifted, and what is left this week.**

Live app: https://trueload-for-hevy.vercel.app

TrueLoad is an independent add-on for Hevy. It is not sponsored or endorsed by Hevy. It only reads from Hevy and never writes. It is not medical advice.

## Launch video
[![Watch the 2-minute launch video](video/poster.jpg)](video/trueload-launch.mp4)

Uses real app screens with made-up sample data.

## What it does
- **True load:** adds the empty bar or sled weight you set, and counts both dumbbells (you can switch this per exercise)
- **This week:** a seven-day chart of logged weight and true load, without warm-up sets
- **Personal progress:** lifts that beat your previous four weeks, where less help on an assisted exercise counts as progress
- **Sets left per muscle:** targets start from your recent average and can be edited. A helper muscle counts as half a set
- kg or lb, light or dark

Chest and shoulder splits are estimated from exercise names.

## Run it
Needs Node.js 22.18 or later.

    npm install
    cp .env.example .env.local
    npm run dev
    npm test

Without Hevy credentials the app shows made-up sample data.

## Hevy app settings
- Redirect URL: `<APP_URL>/api/oauth/callback`
- Scopes: `read-workout`, `read-exercise`
- Logo: `<APP_URL>/logo.png`
- Webhook URL: leave empty

Built with Next.js, React, TypeScript and iron-session.

See [TESTING.md](TESTING.md) and [PRIVACY.md](PRIVACY.md).

## Screenshots
Taken with the built-in sample data.

| This week | Muscles | Setup |
| --- | --- | --- |
| ![This week](screenshots/1-this-week.png) | ![Muscles](screenshots/2-muscles.png) | ![Setup](screenshots/3-setup.png) |
