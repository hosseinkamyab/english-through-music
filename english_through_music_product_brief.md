# English Through Music --- Product Brief

## 1. Product vision

Build a focused, mobile-first web application that helps
Persian-speaking learners improve their English through music videos.

The central idea is simple: learners watch a music video while following
synchronized English lyrics, seeing Persian translations, and exploring
the meanings of individual words.

The music video is the content; the application provides the learning
experience around it.

## 2. Core user experience

The intended first-use journey is:

1.  **Welcome screen** --- Introduce the product and invite the learner
    to start.
2.  **Song selection screen** --- Let the learner choose a song from an
    available collection. The initial concept also includes the
    possibility of entering or providing a YouTube link.
3.  **Learning screen** --- Play the selected music video and show
    synchronized lyrics and learning controls.

The experience should feel like an app, not simply a static webpage. It
should work especially well on mobile phones, while also supporting
desktop browsers.

## 3. Core learning features

### 3.1 YouTube music video playback

-   Play a music video using an official YouTube embedded player, where
    permitted.
-   The initial concept is to let a learner provide a YouTube link, or
    choose a song from the app's collection.
-   The application should be able to read the playback position from
    the embedded player so that the lyrics can stay synchronized.
-   Handle videos that cannot be embedded or played, and explain the
    problem clearly to the user.

### 3.2 Synchronized English lyrics

-   Display the English lyrics alongside or below the video.
-   Highlight the word currently being sung, not merely the entire line.
-   Keep the highlighted word synchronized with the video's playback
    position.
-   Automatically keep the current lyric line visible as playback
    progresses.
-   The learner should be able to follow the lyrics comfortably on a
    phone.

### 3.3 Persian translation

-   Show a Persian translation corresponding to the English lyrics.
-   Provide independent controls to show or hide the English lyrics and
    Persian translation.
-   Keep the presentation readable and make the relationship between
    each English line and its Persian translation clear.

### 3.4 Tap-to-translate dictionary

-   Make individual English words interactive.
-   When the learner taps or clicks a word, show its Persian meaning.
-   The initial version can show a straightforward Persian meaning.
-   More advanced information---such as pronunciation, part of speech,
    contextual meanings, and example sentences---can be considered
    later, but is not required for the first version.

## 4. Initial MVP scope

The first version should prove that the central learning experience is
useful and enjoyable.

Prioritize:

-   A welcome screen.
-   A song selection screen.
-   A learning screen with an embedded music video.
-   A small, curated collection of songs to begin with.
-   English lyrics with word-level timestamps.
-   Word-by-word highlighting synchronized to playback.
-   Persian line translations.
-   Controls to show or hide English and Persian text.
-   Tap-to-see Persian word meanings.
-   Responsive, mobile-first design.

The first version does **not** need:

-   User accounts or registration.
-   Cross-device synchronization.
-   Learning statistics or progress dashboards.
-   AI-generated exercises or quizzes.
-   Flashcards or spaced repetition.
-   Recommendation algorithms.
-   A native Android or iOS application.
-   Automatic support for every YouTube link.

These can be reconsidered after the core experience has been tested with
real users.

## 5. Content, lyrics, and copyright considerations

Copyright and platform rules are important product constraints and must
be investigated before implementation choices are finalized.

In particular:

-   Embedding a YouTube video does not automatically grant permission to
    reproduce its lyrics or publish translations of them.
-   The YouTube integration should use permitted, official embedding and
    player functionality.
-   The project must establish a lawful and practical way to obtain
    lyrics, Persian translations, and word-level timestamps.
-   Possible approaches to investigate include appropriately licensed
    lyrics sources, authorized user-provided content, and other sources
    for which the project has the necessary permissions.
-   Do not assume that extracting audio, downloading video/audio,
    scraping lyrics, or generating transcripts from arbitrary YouTube
    videos is permitted.
-   The MVP may use a small, curated set of songs for which the required
    content permissions and data are available.

The agent should explain relevant technical and legal/platform
constraints, but should not present legal assumptions as confirmed
facts.

## 6. Product and design principles

-   **Mobile-first:** Design for phone screens from the beginning, since
    mobile is expected to be a primary way people use the app.
-   **Focused:** Keep the product centered on learning English through
    music.
-   **Simple:** Avoid adding features that do not directly improve the
    initial learning experience.
-   **Clear synchronization:** The currently sung word should be easy to
    identify.
-   **Readable bilingual presentation:** English and Persian text should
    be easy to read together, with appropriate handling of right-to-left
    Persian text.
-   **Fast and responsive:** Avoid unnecessary loading and complicated
    interactions.
-   **Expandable:** Make sensible choices that allow the product to grow
    later without overengineering the MVP.

## 7. Development and testing expectations

-   Development should begin locally on the developer's Windows 10
    computer.
-   The application should be testable in a desktop browser during
    development.
-   It should also be possible to access the local development server
    from a phone connected to the same Wi-Fi network, so the mobile
    experience can be tested early.
-   Source code should be tracked with Git and stored in a GitHub
    repository.
-   A public deployment can be added when the prototype is ready.
-   GitHub Pages is one hosting possibility to evaluate, not a
    predetermined requirement. Other hosting options may be more
    appropriate depending on the selected architecture.

## 8. Technology selection: agent must recommend, explain, and ask for approval

**No technology stack or hosting platform has been selected yet.**

The coding agent is expected to investigate the requirements and
recommend an appropriate architecture and technology stack. It may
consider options such as React, Next.js, TypeScript, Tailwind CSS, other
frontend approaches, static hosting, full-stack hosting, and external
backend services---but these are examples to evaluate, not decisions
already made.

Before installing tools, creating the application scaffold, or writing
application code, the agent must:

1.  Review this product brief and identify the technical requirements.
2.  Recommend a technology stack and overall architecture.
3.  Explain what each recommended technology does in plain language.
4.  Explain **why** each choice fits this particular app and its MVP
    requirements.
5.  Explain the important trade-offs, limitations, costs, and relevant
    platform constraints.
6.  Compare reasonable alternatives where the choice has meaningful
    consequences---for example, static hosting versus a full-stack
    deployment, or a frontend-only prototype versus using an external
    backend.
7.  Identify any unresolved questions or risks, especially around
    YouTube embedding, lyrics rights, translations, and word-level
    timestamps.
8.  Present the recommendation and **ask the user to confirm it**.

**Approval gate:** Do not install dependencies, create the project
scaffold, choose services on the user's behalf, or begin implementation
until the user has reviewed the recommendation and explicitly approved
the technology and architecture. If the user does not approve, discuss
alternatives and revise the recommendation.

The agent should not treat technologies mentioned in this brief as
pre-approved choices.

## 9. Working style with the coding agent

-   Work in small, understandable milestones.
-   Explain important decisions before making them.
-   Do not generate the entire application in one large step.
-   After each milestone, explain what was created, how to run it, and
    how the user can test it.
-   Prefer maintainable, understandable solutions over unnecessary
    complexity.
-   Assume the user is learning software development and wants to
    understand the system, not merely receive code.
-   Ask before introducing paid services, subscriptions, or
    infrastructure costs.
-   Do not assume that Claude Pro or any other paid coding subscription
    has already been purchased.

## 10. First milestone after technology approval

Once the user approves the proposed stack, begin with environment
preparation and a minimal working prototype.

The first prototype should establish that the chosen approach can:

1.  Run locally on the user's Windows 10 computer.
2.  Be opened from a phone on the same Wi-Fi network.
3.  Display the basic welcome, song-selection, and learning screens.
4.  Embed a permitted YouTube video.
5.  Demonstrate synchronized word highlighting using a small, prepared
    and authorized lyrics sample.

Do not expand the scope until this basic path works.
