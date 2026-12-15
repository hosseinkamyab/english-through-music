# English Through Music — Product Brief and Current Implementation

_Last updated: 2026-12-15_

## Product vision

Help Persian-speaking learners study English while watching music videos. The app pairs synchronized lyrics with translations and tappable word meanings.

## Current architecture

The project is a mobile-first single-page application built with React 19, TypeScript, Vite 6, and Tailwind CSS 4. It uses hash-based routes for the welcome, song-selection, and learning screens.

The frontend and song data are static. GitHub Pages is the deployment target, and ArvanCloud hosts the video streams. There is no account system, database, or application backend today.

## Current user journey

1. The welcome screen introduces the app.
2. The song-selection screen lists the currently available songs.
3. The learning screen plays the selected video and presents synchronized lyrics, translation, dictionary meanings, and playback controls.

The picker currently hides Twinkle, Twinkle, Little Star and the Test Any YouTube Link panel. Twinkle and the custom YouTube input code remain in the project so they can be restored later. Shape of You retains its YouTube fallback.

## Songs and learning data

Song metadata and video URLs are registered in src/data/songs.ts. Timed lyric lines and dictionaries are stored in separate JSON files under src/data/.

- Shape of You: ArvanCloud video, local lyric and word-timing JSON, and retained YouTube fallback.
- The Fate of Ophelia: ArvanCloud video and local lyric and word-timing JSON.
- Behet Ghol Midam: ArvanCloud video, Latin transliteration of the Persian lyrics, English line translations, and English dictionary meanings. Its source and translation controls are labeled FA Latin and EN. Word pronunciation and Persian helper labels are disabled for this song.
- Twinkle, Twinkle, Little Star: source catalog entry retained, but not shown in the picker.

The Behet Ghol Midam timestamps are adjusted for sync at offset 0. Old browser-saved offsets of -6 and -12 are reset for this song. Sync adjustments made in the UI are stored in that browser's localStorage per song.

## Player and synchronization

ArvanCloud player and configuration URLs are used for hosted video playback; HLS URLs are also recorded in song metadata. The YouTube IFrame player remains available for the Shape of You fallback and optional custom-video flow.

Lyrics use line-level and word-level start and end times. The learning screen updates the active line and word from video playback time. Previous and Next sentence controls seek the video to the selected lyric line. The app also supports a local lyrics loader whose data is stored in the user's browser.

## Current interface decisions

- The song-selection page keeps its heading at the top and centers the song cards in the remaining screen space with larger gaps.
- The learning screen is responsive to desktop and portrait mobile layouts and is designed to fit within the viewport.
- The general YouTube-link panel is hidden with SHOW_CUSTOM_YOUTUBE_LINK in src/components/SongSelectionScreen.tsx.
- Twinkle is filtered from the visible picker in src/App.tsx without removing its catalog entry.
- Behet Ghol Midam has English word-tap and sentence-navigation text, while other songs retain their existing Persian helper labels.

## Current scope

The app currently focuses on the learning experience: selecting a song, watching an externally hosted video, following synchronized lyrics, viewing translations, and looking up word meanings.

Not implemented yet: user accounts, a backend, cross-device data sync, learner progress tracking, or a native Android application. These would require additional architecture beyond the current static GitHub Pages app.

## Deployment and repository

The repository is hosted on GitHub and has a GitHub Actions workflow for Pages deployment. The latest app changes were pushed to the main branch in commit 69ebd8c. The app build and browser playback should be checked when preparing the next release.
