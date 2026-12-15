# English Through Music

A mobile-first learning app for following synchronized song lyrics while watching music videos. The app is a React and TypeScript single-page application built with Vite and Tailwind CSS.

## Current experience

The app has three screens:

1. Welcome screen
2. Song selection screen
3. Learning screen with video, synchronized lyrics, translation, and playback controls

The song picker currently shows Shape of You, The Fate of Ophelia, and Behet Ghol Midam. Twinkle, Twinkle, Little Star remains in the source catalog but is hidden from the picker. The custom Test Any YouTube Link panel is also hidden for now; its visibility is controlled by SHOW_CUSTOM_YOUTUBE_LINK in src/components/SongSelectionScreen.tsx.

## Songs and video sources

- Shape of You — video hosted through ArvanCloud. Its official YouTube ID and fallback code are retained. The lyrics and word timings are in src/data/shape-of-you-timings.json.
- The Fate of Ophelia — video hosted through ArvanCloud, with local timed lyrics and dictionary data in src/data/fate-of-ophelia-timings.json.
- Behet Ghol Midam — video hosted through ArvanCloud, with Latin-transliterated Persian lyrics, English line translations, and English word meanings in src/data/behet-ghol-midam-timings.json.

ArvanCloud player, configuration, and HLS URLs are stored with each song in src/data/songs.ts. The app uses ArvanCloud for these video streams; video files are not bundled in the repository.

## Learning controls

- Lyrics highlight word by word as the video plays.
- Tapping a word shows its dictionary meaning. Word pronunciation is disabled for Behet Ghol Midam and remains enabled by default for other songs.
- Previous and Next sentence controls seek the video to the selected lyric line.
- English and translation visibility can be toggled. Behet Ghol Midam labels its source lyrics FA Latin, its translation EN, and uses English helper and sentence-control text.
- The sync control is adjustable and saved in the current browser for each song. Behet Ghol Midam's lyric timestamps are prepared for a displayed sync value of 0; legacy saved -6 and -12 values are reset to 0.
- The learning layout adapts to desktop and portrait phone screens and keeps the page within the viewport.

## Local development

On Windows, open PowerShell in the project folder and run:

1. npm install
2. npm run dev
3. Open the local URL printed by Vite, usually http://localhost:5173/.

Vite is configured for local network access, so a phone on the same Wi-Fi can use the Network URL printed in the terminal.

Useful scripts:

- npm run dev — start the development server
- npm run build — type-check and create the static production build in dist/
- npm run preview — preview the production build
- npm test — run the Vitest suite

## Deployment

The repository includes a GitHub Actions workflow for GitHub Pages deployment. The app itself is static; music videos stream from ArvanCloud. It does not currently have user accounts, a database, or a backend server.

The YouTube fallback for Shape of You remains in the code. The general-purpose YouTube URL entry panel is hidden from the song picker for now.
