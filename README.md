# English Through Music

Mobile-first web app to help Persian-speaking learners improve English through music videos, word-by-word synchronized lyrics, Persian translations, and tap-to-translate word meanings.

## Local Development (Windows 10 + Phone on Same Wi-Fi)

1. Install dependencies (first time only):
   ```powershell
   npm install
   ```
2. Start the development server:
   ```powershell
   npm run dev
   ```
3. Open on your Windows 10 desktop browser:
   - `http://localhost:5173/`
4. Open on your phone (connected to the same Wi-Fi network):
   - Vite prints a `Network: http://192.168.x.x:5173/` address in the terminal.
   - Open that `http://192.168.x.x:5173/` URL in your phone's browser.
   - If your phone cannot connect, allow Node.js / port `5173` in **Windows Defender Firewall** for your **Private** Wi-Fi network.

## Scripts

- `npm run dev` — Start Vite dev server bound to local Wi-Fi (`--host`)
- `npm test` — Run unit tests (`vitest`)
- `npm run build` — Type-check and build production static files into `dist/` (ready for GitHub Pages)
- `npm run preview` — Preview the production build locally over LAN

## Copyright & Local Lyrics Separation

- Public curated songs in `src/data/songs.ts` use public-domain / authorized content.
- The **Shape of You** test slot (`JGwWNGJdvx8`) demonstrates official YouTube embed behavior (including Error 150 handling if embedding is disabled) without bundling copyrighted lyrics in Git.
- You can paste local-only JSON lyrics inside the **Local-Only Lyrics Loader** on the Learning Screen; that data stays strictly in your browser's `localStorage`.
