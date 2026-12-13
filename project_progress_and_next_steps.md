# English Through Music — Progress Summary & Next Steps

_Last updated: 2026-12-10_

## 1. What We Have Done So Far

### Product Planning & Architecture Approval
- Reviewed [`english_through_music_product_brief.md`](./english_through_music_product_brief.md) and verified the local Windows 10 environment (`Node.js v26.13.0`, `npm 11.20.0`, `Git 2.48.1.windows.1`, `Python 3.12.9`).
- Agreed on a **mobile-first frontend-only Single-Page Application (SPA)** using **React 19 + TypeScript + Vite 6 + Tailwind CSS v4**, the official **YouTube IFrame Player API**, local structured song data, and **GitHub Pages** as the target static host.

### Project Setup & Git Tracking
- Initialized Git and created the Milestone 1 root commit (`dca69c7`).
- Configured [`vite.config.ts`](./vite.config.ts) with `host: true` (port `5173`) for local Wi-Fi testing and `base: './'` for GitHub Pages compatibility.
- Configured [`src/App.tsx`](./src/App.tsx) with hash-based navigation (`#/`, `#/songs`, `#/learn/...`) so browser Back/Forward works and GitHub Pages refreshes do not return 404 errors.
- Configured [`.gitignore`](./.gitignore) to exclude `node_modules/`, `dist/`, `*.tsbuildinfo`, and private local song files (`src/data/localSongs.json`, `src/data/localSongs.ts`).

### Implemented Screens & Core Features
1. **Welcome Screen ([`src/components/WelcomeScreen.tsx`](./src/components/WelcomeScreen.tsx))**
   - Introduces the app in English and Persian (`RTL`) with a clear path into song selection.
2. **Song Selection Screen ([`src/components/SongSelectionScreen.tsx`](./src/components/SongSelectionScreen.tsx))**
   - Includes two curated cards in [`src/data/songs.ts`](./src/data/songs.ts):
     - **Twinkle, Twinkle, Little Star** (`yCjJyiqpAuU`, public-domain 1806 lyrics) with word-level timestamps, Persian translations, and a word dictionary.
     - **Shape of You (Embed & Local Lyrics Test)** (`JGwWNGJdvx8`, Ed Sheeran) for testing official YouTube embed behavior without committing copyrighted lyrics to Git.
   - Includes a **Test Any YouTube Link** input powered by `extractYouTubeVideoId` in [`src/utils/youtube.ts`](./src/utils/youtube.ts).
3. **Learning Screen ([`src/components/LearningScreen.tsx`](./src/components/LearningScreen.tsx))**
   - **Centered layout:** Video player centered at the top (`max-w-lg`) with playback controls and lyrics directly underneath on both desktop and mobile.
   - **Official YouTube Player ([`src/components/YouTubePlayer.tsx`](./src/components/YouTubePlayer.tsx)):** Loads `https://www.youtube.com/iframe_api` (`playsinline: 1`), polls `getCurrentTime()` via `requestAnimationFrame`, includes a 350 ms post-seek anti-flicker guard, handles YouTube error codes (`150`/`101` embedding disabled, `100`, `2`, `5`, and network timeouts), and provides an offline **Demo Timer** fallback.
   - **Independent Toggles & Sync Controls:** Toggle English (`EN`) and Persian (`فا`) independently, plus `-0.5s` / `+0.5s` sync offset adjustments.
   - **Swipeable Lyric Card ([`src/components/LyricsView.tsx`](./src/components/LyricsView.tsx)):**
     - Word-by-word highlighting synced to playback (`findActivePosition` and `findDisplayLineIndex` in [`src/utils/lyricsSync.ts`](./src/utils/lyricsSync.ts), with clean handling of VTT boundary timestamps and gaps).
     - Paired `LTR` English words and `RTL` Persian line translation, plus an **Up next** preview.
     - **Swipe left** (or click **Previous** / press `←`) moves to the previous line **and rewinds the music** to that line's start time.
     - **Swipe right** (or click **Next** / press `→`) moves to the next line **and moves the music forward**.
   - **Tap-to-Translate Dictionary ([`src/components/WordDictionarySheet.tsx`](./src/components/WordDictionarySheet.tsx)):** Tapping any English word opens a bottom sheet/dialog with its Persian meaning.
   - **Local-Only Lyrics Loader ([`src/components/LocalLyricsPanel.tsx`](./src/components/LocalLyricsPanel.tsx), [`src/utils/localLyrics.ts`](./src/utils/localLyrics.ts)):** Lets you paste custom JSON lyrics and word timings stored only in your browser's `localStorage`.

### Automated Verification
- **Unit tests (`npm test`):** `3` test files passed (`11` tests passed) across [`src/utils/lyricsSync.test.ts`](./src/utils/lyricsSync.test.ts), [`src/utils/youtube.test.ts`](./src/utils/youtube.test.ts), and [`src/utils/localLyrics.test.ts`](./src/utils/localLyrics.test.ts).
- **Production build (`npm run build`):** Type-checked (`tsc -b`) and built cleanly into `dist/`.

---

## 2. Current Status & Open Items

- **Latest edits uncommitted in Git:** The centered layout + swipeable lyric card update is tested and built locally, and ready to commit after you test it.
- **Phone Wi-Fi access (Problem #3):** Windows currently classifies the `MIGA 2` Wi-Fi profile as `Public` with no Node.js inbound firewall rule, blocking phone access to `http://192.168.1.8:5173/`.
- **Twinkle sample timings (Problem #1):** The estimated timestamps for `yCjJyiqpAuU` still need calibration to match the video's actual intro and tempo.

---

## 3. Recommended Next Steps

1. **Test the New Centered Swipe Layout on Desktop**
   - Run `npm run dev` in `d:\English APP` and open `http://localhost:5173/`.
   - Confirm the video-above-lyrics layout, word highlighting, and swipe/button/arrow rewind behavior feel right (including whether left = rewind feels natural or if you prefer the opposite swipe direction).

2. **Connect Your Phone on `MIGA 2` Wi-Fi (Problem #3)**
   - In Windows 10: **Settings → Network & Internet → Wi-Fi → `MIGA 2` → Network profile** → switch from **Public** to **Private**.
   - While `npm run dev` is running, open `http://192.168.1.8:5173/` on your phone and allow Node.js (or port `5173`) on **Private** networks in Windows Defender Firewall.
   - Test touch swiping, mobile typography, RTL Persian display, and tap-to-translate on your phone screen.

3. **Improve Lyrics Timing & Import Workflow (Problem #1)**
   - Replace/calibrate the timestamps for *Twinkle, Twinkle, Little Star* (`yCjJyiqpAuU`).
   - Add direct **`.vtt` / `.srt` paste or file import** in the Local Lyrics Loader (so you don't have to convert VTT to JSON manually) and optionally a lightweight **Tap-to-Sync** timing helper.

4. **Commit Updates & Set Up GitHub + GitHub Pages**
   - Commit the latest changes to Git.
   - Push the repository to GitHub and configure GitHub Pages deployment (e.g., via a GitHub Actions workflow deploying `dist/`).

5. **Prepare Copyright-Safe Content for Public/Future Commercial Use**
   - Keep copyrighted lyrics out of the public Git repository (use only public-domain, Creative Commons, or creator-authorized songs in `src/data/songs.ts`).
   - If you ever commercialize the app later, plan to integrate an officially licensed lyrics provider (such as Musixmatch or LyricFind) and verified dictionary data.
