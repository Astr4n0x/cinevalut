<p align="center">
  <img src="./webos/icon.png" alt="CineVault Icon" width="84" />
</p>

<h1 align="center">CineVault</h1>

<p align="center">
  A cross-platform movie, TV series, and anime discovery and streaming application for <strong>Web</strong>, <strong>Mobile (iOS &amp; Android)</strong>, and <strong>LG webOS TV</strong>.
</p>

<p align="center">
  <a href="https://cinevalut-ashy.vercel.app/">Live Web App</a>
</p>

---

## Features

- **Movies & Series Discovery:** Trending hero carousel, categorized genre rows, cast profiles, trailers, watch providers, and paginated browse grids powered by TMDB.
- **Anime Catalog & Streaming:** Dedicated anime section powered by AniList with `SUB`/`DUB` audio switching, episode lists, and multi-mirror playback.
- **Multi-Server Player with Ad-Shield:** Switch seamlessly between `VidCore`, `VidNest`, `Videasy`, `2Embed`, `ScreenScape`, and `BingeAPI` with a sandboxed Ad-Shield toggle to block popups and redirects.
- **VidVault Download Integration:** Direct external download buttons on movie/series details and player pages (`vidvault.to`).
- **Cross-Device Sync (Supabase):** Email/password and Google OAuth authentication with synced **Watchlist** and **Continue Watching** history across web, mobile, and TV.
- **LG webOS TV Mode:** Dedicated D-pad and remote-friendly `/tv` interface with packaging support.

> [!NOTE]
> When using Ad-Shield on third-party embed servers, multiple taps/clicks may occasionally be needed to interact with player controls. If a stream fails to start or prompts for verification, toggle Ad-Shield off temporarily, start playback, then turn it back on.

---

## Tech Stack

| Surface | Stack |
| :--- | :--- |
| **Web & TV** | TanStack Start, TanStack Router, TanStack Query, React 19, Tailwind CSS v4, Radix UI |
| **Mobile** | Expo (SDK 58), Expo Router, React Native, `react-native-webview`, `expo-auth-session` |
| **Backend & Data** | Supabase (Auth + PostgreSQL RLS), TMDB API, AniList GraphQL |

---

## Project Structure

```text
cinevalut/
├── src/                # TanStack Start web app & /tv webOS routes
│   ├── components/     # Shared UI & media carousels
│   ├── lib/            # Auth, Supabase, TMDB, Anime, servers, watchlist, history
│   ├── routes/         # File-based routes (web + /tv)
│   └── tv/             # Remote navigation & TV components
├── mobile/             # Expo React Native mobile app (iOS & Android)
│   ├── app/            # Expo Router tabs, detail, and player screens
│   ├── components/     # PosterCard, HeroCarousel, EmbedPlayer, CatalogBrowseScreen
│   └── lib/            # Mobile Supabase auth, TMDB, Anime, servers, storage hooks
├── supabase/           # SQL schema & RLS policies (watch_history, watchlist)
├── webos/              # LG webOS TV app metadata & icons
└── scripts/            # webOS packaging script
```

---

## Getting Started

### Prerequisites

- Node.js 20+ and npm
- A [TMDB API key](https://www.themoviedb.org/settings/api) (v3 key or v4 bearer token)
- A [Supabase](https://supabase.com/) project with `supabase/schema.sql` applied

### 1. Database Setup (Supabase)

1. Open your Supabase SQL Editor and run [`supabase/schema.sql`](./supabase/schema.sql) to create `watch_history` and `watchlist` tables with Row Level Security policies.
2. Under **Authentication -> URL Configuration -> Redirect URLs**, add:
   - Your web origin (e.g., `http://localhost:3000` and production URL)
   - `cinevault://auth/callback` (for mobile Google OAuth)

### 2. Web App

1. Copy `.env.example` to `.env` and fill in your credentials:

   ```env
   TMDB_API_KEY=your_tmdb_api_key_here
   VITE_SUPABASE_URL=your_supabase_project_url
   VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```

2. Install dependencies and start the dev server:

   ```sh
   npm install
   npm run dev
   ```

> [!TIP]
> You can also build the LG webOS TV package with `npm run package:webos`.

### 3. Mobile App (Expo)

1. Navigate to `mobile/`, copy `mobile/.env.example` to `mobile/.env`, and set your keys:

   ```env
   EXPO_PUBLIC_TMDB_API_KEY=your_tmdb_api_key_here
   EXPO_PUBLIC_SUPABASE_URL=your_supabase_project_url
   EXPO_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```

2. Install dependencies and start Expo:

   ```sh
   cd mobile
   npm install
   npx expo start
   ```

3. Scan the QR code with **Expo Go** (Android) or the Camera app (iOS).

> [!IMPORTANT]
> Never commit `.env` or `mobile/.env` files containing real API keys. Both are ignored by `.gitignore`.
