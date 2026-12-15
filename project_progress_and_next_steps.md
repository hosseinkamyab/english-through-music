# English Through Music — Progress and Next Steps

_Last updated: 2026-12-15_

## Current status

The app is a local React, TypeScript, and Vite project published in the GitHub repository. The latest app changes were pushed to main in commit 69ebd8c (Add Behet and Ophelia song support). The Git working tree was clean after the push.

The project uses GitHub Pages for the static frontend and ArvanCloud for video hosting. It does not have a backend or user accounts.

## Completed

### App structure

- Welcome, song-selection, and learning screens are implemented.
- Hash-based routes support the browser Back and Forward buttons.
- The layout supports desktop and portrait phone screens and is designed not to require page scrolling.

### Songs and video

- Shape of You uses an ArvanCloud-hosted video and local timed lyric data. Its YouTube ID and fallback path remain available in the code.
- The Fate of Ophelia has an ArvanCloud video entry and local timed lyrics and dictionary data.
- Behet Ghol Midam has an ArvanCloud video entry and local timed lyrics and dictionary data.
- ArvanCloud player, configuration, and HLS URLs are stored in src/data/songs.ts. Video files are streamed from the host rather than bundled with the app.

### Lyrics and learning controls

- Lyric lines and word timings are stored in JSON files in src/data/.
- Shape of You and The Fate of Ophelia have English source lyrics and Persian line translations.
- Behet Ghol Midam keeps the Latin transliteration as the source lyric text and displays English line translations and English word meanings.
- Behet Ghol Midam has English helper and Previous/Next sentence labels. Word pronunciation is disabled for that song only.
- Previous and Next sentence controls seek the video to the chosen line. A per-song sync control is saved in browser localStorage.
- Behet Ghol Midam's timings are adjusted for sync at offset 0. Legacy saved -6 and -12 offsets are reset to 0 when that song loads.
- A local-only lyrics loader is available on the learning screen.

### Song-selection screen

- Twinkle, Twinkle, Little Star remains in the catalog but is hidden from the picker.
- The Test Any YouTube Link panel is hidden with a switch in src/components/SongSelectionScreen.tsx and can be shown again by setting SHOW_CUSTOM_YOUTUBE_LINK to true.
- The song title remains at the top; the visible song cards are centered below it with increased spacing.

### GitHub

- The repository is connected to GitHub and includes a GitHub Actions workflow for Pages deployment.
- Latest app commit: 69ebd8c on main.

## Important files

- src/App.tsx — hash routing and visible song list
- src/data/songs.ts — song metadata and ArvanCloud URLs
- src/data/shape-of-you-timings.json — Shape of You lyrics, timings, and dictionary
- src/data/fate-of-ophelia-timings.json — The Fate of Ophelia lyrics, timings, and dictionary
- src/data/behet-ghol-midam-timings.json — Behet Ghol Midam transliteration, English translations, timings, and dictionary
- src/components/ArvanPlayer.tsx — ArvanCloud playback integration
- src/components/YouTubePlayer.tsx — YouTube fallback player
- src/components/LyricsView.tsx — lyric display, word interaction, and sentence controls
- src/components/LearningScreen.tsx — learning screen, sync state, and player coordination
- src/components/SongSelectionScreen.tsx — song picker and hidden custom YouTube panel
- src/utils/localLyrics.ts — browser storage for local lyrics and sync settings

## Run the app locally

From the project directory in PowerShell:

1. npm install (first time only)
2. npm run dev
3. Open the local address printed by Vite, usually http://localhost:5173/.

For a phone on the same Wi-Fi, open the Network address printed by Vite. Run npm run build to make a production build, and npm run preview to preview that build.

## Suggested next steps

1. Open the GitHub Pages site and confirm the latest workflow deployment completed successfully.
2. In Firefox, test playback and lyric synchronization for all three visible songs, including previous/next sentence seeking and portrait fullscreen behavior.
3. Confirm the Behet Ghol Midam screen displays Sync 0s and that its English translations and dictionary meanings work as intended.
4. Test the app from a phone on the same Wi-Fi and confirm the no-scroll layout at portrait sizes.
5. Add another song only after its video host URLs, lyric translations, word meanings, and timings are ready.
6. Consider accounts or an Android app only after deciding whether server-side accounts, persistent user data, and streaming costs are needed.

## Validation note

No build or browser test was run during the documentation update. The latest code push was verified to reach GitHub, but deployment success should be confirmed in the repository's Actions and Pages settings.
