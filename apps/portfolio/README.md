# Portfolio app

The browser app of the [portfolio](../../README.md) monorepo: a Vite + React 19
shell (`src/app/` — routing, root store, layouts, bootstrap) around independent
feature slices (`src/features/<name>/`, each layered `domain` · `application` ·
`infrastructure` · `presentation`) and a shared kernel (`src/shared/` — UI
primitives, the OIDC and signaling stack, hooks, i18n). Every feature has its
own `README.md` with what it does and how.

## Engineering

Every check is a Moon task, and every package runs its own (`.moon/tasks/`): oxlint and oxfmt
for lint and format, TypeScript 7, dependency-cruiser for layer boundaries and cycles
(`libs/tooling/dependency-cruiser.cjs`), Vitest (`vitest.config.ts` per package), Playwright
smoke tests (`apps/portfolio/e2e`); knip for dead code runs once over the workspace. A change
re-checks its package and the packages that import it, nothing else. Dependency versions live once in
`pnpm-workspace.yaml` (`catalog:`); git hooks are `lefthook.yml`. CI runs `moon ci` in three
parallel jobs, each over its slice of the workspace (a Moon query in `.github/actions/moon-ci`):
the portfolio's checks and unit tests, its build and e2e (which Lighthouse waits for), and
everything else; browsers are installed only for e2e suites the change reaches. A change inside
`apps/portfolio` leaves the third job with nothing but knip. It deploys to GitHub Pages from `main`.

**Colours** come from one source, `libs/components/src/tokens/color-roles.ts`: semantic
roles (`bg`, `fg`, `accent`, `danger`, `line`, …) with a light and a dark value each. A
generator writes them as a Tailwind theme of `light-dark()` values
(`libs/components/src/tokens/theme.css`, kept current by the `theme-fresh` task), and a
test checks the WCAG contrast of every text and focus pair in both schemes. The portfolio is
dark (`color-scheme: dark` on `<html>`); an element with `data-theme="light" | "dark" |
"system"` repaints everything inside it, `landing-*` classes included (they are aliases of
the roles).

## Agent tools (WebMCP)

Pages expose typed tools to browser agents through
[WebMCP](https://developer.chrome.com/docs/ai/webmcp) (`document.modelContext`,
Chrome's origin trial 149–156 or `chrome://flags/#enable-webmcp-testing`), so an
agent calls a function instead of guessing at the DOM. Every page offers
`portfolio_list_demos` and `portfolio_open_demo`; a demo adds its own tools while
it is open — sudoku, the charts (`@frozik/charts/agent`), the table
(`@frozik/table/agent`) and the controls (the component library's
`editor-agent-tools`). The kernel (`defineAgentTool`, `refuse`,
`registerAgentTools`) lives in `@frozik/utils/webmcp/`, so libraries ship their
own tool factories; the app only registers them.

- **One adapter owns the draft API** (`@frozik/utils/webmcp/modelContext.ts`).
  It has already moved once (`navigator` → `document`, `provideContext` →
  `registerTool`), so nothing else touches it. `useAgentTools`
  (`src/shared/webmcp/`) registers on mount and withdraws on
  unmount by aborting the registration signal, as the spec unregisters.
- **The top bar shows a WebMCP badge on demos with their own tools**
  (`useFeatureAgentTools` announces them, `WebMcpBadge` links to the `/webmcp`
  page, which lists every tool per demo).
  It glows with a live dot and the tool count when this browser registered
  them; without WebMCP it stays dim and says so.
- **Visitors without WebMCP pay nothing.** Tool modules and zod sit behind a
  dynamic import that runs only when `document.modelContext` exists.
- **Input is parsed, not trusted.** A tool declares a zod schema; the agent sees
  it as JSON Schema. Chrome 154 does not validate arguments itself, so ones
  that break the schema are answered with the reason before the tool body runs.
- **Mistakes come back as results, not exceptions.** Chrome hands the agent a
  bare "invocation failed" for a thrown error, so anything the agent can fix
  (a given cell, an unknown demo, a bad argument) returns `{ error }` with the
  reason; throwing is left for bugs.
- **Agent moves go through the same store actions** as the player's clicks, so
  undo, validation and the rendered board stay one source of truth.

## Content Security Policy

The built page carries a `<meta>` CSP (GitHub Pages sets no headers), added last in the build by `vite-plugins/content-security-policy.ts`: scripts only from the site itself, by the SHA-256 of each inline script, and from three exact paths (Google sign-in, Cloudflare's beacon, MediaPipe's npm folder on jsDelivr); `object-src 'none'`, `base-uri 'none'`; network access only to the signalling server, Binance, the map tiles, the sign-in services, MediaPipe's model, and the paths the vault uses: the Drive API, Have I Been Pwned's range API, 2FA Directory's list and the two site-icon services (icon.horse, favicone.com). **Trusted Types** are enforced: a `default` policy lets script URLs through only from the build's assets, the service worker, `blob:` URLs the page made, and those paths, and every markup string is refused — the two places that wrote HTML now build nodes (the update banner) or hand over DOMPurify's trusted value (retro's export). `e2e/csp.spec.ts` checks that an injected script does not run; the route walk fails on any violation while a page loads. Two looseners, on purpose: `style-src 'unsafe-inline'`, because the prerendered landing and React write `style` attributes that only a per-response nonce could allow and a static GitHub Pages site has none; and `img-src https:`, because sign-in avatars come from whatever host the identity provider serves them from.

## Performance & PWA

The landing page is tuned for Lighthouse on a throttled mobile profile
(measure only against `vite build` + `vite preview` or the live site — the
dev server serves unminified pre-bundled dependencies and is not
representative):

- **Critical path is one level deep.** The landing (`welcome`) is imported
  statically, so its code ships in the entry; the React runtime and the
  shared vendor code are separate `modulepreload`ed chunks that stay cached
  across deploys. Everything else — every demo, the auth/signaling stack
  (Google Identity, MobX session), the QR / menu / contact dialogs, the PDF
  export — loads on navigation or on click. MobX and zod stay off it too: the offline-pack
  store that starts with the page is a plain external store (`useSyncExternalStore`), and zod's
  `jitless` switch (`src/app/zod-jitless.ts`) is imported by the lazy roots that reach zod.
- **Ambient canvases have a CPU budget.** `useAmbientCanvas` sizes canvases
  from `ResizeObserver` (no forced layout after React commits), caps the
  device-pixel ratio and frame rate per surface, pauses off-screen and
  hidden canvases, and allocates below-the-fold canvases only when they
  first scroll into view. The full-screen glow is painted at 1/8 resolution
  and upscaled.
- **Service worker precaches the app shell** (`index.html`, its scripts and
  CSS, icons) **plus the CV download** (the react-pdf chunk and its fonts, the
  one lazy asset most visitors click); other hashed feature chunks are cached
  on first use with a cache-first strategy. A first-time install never reloads the page —
  only a real update of an already-controlled page does. The worker is our
  own (`src/sw/sw.ts`, built by vite-plugin-pwa in `injectManifest` mode);
  the asset list of the deployment is baked into it at build time
  (`vite-plugins/build-assets.ts`), so on activation it drops cached assets
  of previous builds instead of relying on age or entry limits.
- **The same worker streams downloads.** Where the native save dialog is
  missing (Firefox), the bug reporter's zip and the transport echo are
  written to disk as they arrive through `DownloadStreams`
  (`@frozik/utils/file-sink/download-streams`): the page hands the worker a
  `MessagePort`, the worker answers one fetch of a one-time
  `/portfolio/file-sink-download/<id>` URL with a response fed from that
  port, one chunk per pull, and a hidden frame navigates to it. The route is
  registered before the navigation route, so the shell never answers a
  download. It replaces StreamSaver.js (unmaintained), its `mitm.html` iframe
  and its second worker scope. Only a page the worker already controls
  streams this way; WebKit is left to the buffered download, where
  StreamSaver silently buffered too.
- **The offline pack makes every route work without a network.** Every hashed
  asset outside the precached shell (about 2.4 MB compressed for the whole
  site) can be downloaded into the asset cache in one go. The installed app
  (standalone display mode, or `appinstalled` the moment the visitor accepts
  the install prompt) downloads it by itself and tops it up on every launch;
  a browser tab is never charged for it unasked — the menu shows the state
  and offers the download (`src/app/offline/`, the "offline" section of the
  menu). Once asked for, the pack keeps itself current: the request leaves a
  marker in a cache, and the next build's worker downloads its own pack while
  installing, before activation drops the previous build's assets — so a
  deployment never leaves a route uncached, not even for the tab that is open
  when it happens. Downloads resume where they stopped, and the page requests
  persistent storage before each download so the pack survives storage
  pressure. Cached assets are matched with
  `ignoreVary`: hosts answer with `Vary: Origin`, and a module `import()`
  sends an `Origin` header the pack download did not, which would otherwise
  turn every stored entry into a miss. `e2e/offline.spec.ts` downloads the
  pack through the menu and opens the games with the network cut.
- **Updates can never get stuck.** The browser refetches `sw.js` on every
  navigation (`updateViaCache` keeps it out of the HTTP cache beyond the
  24-hour cap), the page checks for an update every minute and when it
  resurfaces, and a new worker claims open pages at once; every page reloads
  on that claim except for the first claim of a first visit, which installs
  rather than updates. The two mechanisms
  that could trap users in an old build are pinned by `e2e/update.spec.ts`:
  the worker script is in no cache (the asset route matches `assets/` only),
  and the shell is precached with a content revision so a new build replaces
  it; the same test rewrites `dist/sw.js` under a running page and expects
  the page to reload under the new worker, and a downloaded pack to be
  completed again by the worker that installs.
- **A page left on a removed build recovers instead of going blank.** A
  deployment replaces every hashed file on the server, so a tab still running
  the previous build — without the pack, its lazy chunks were never cached —
  gets a 404 for the next route it opens. Vite reports it as
  `vite:preloadError`; the page shows the "Updating…" banner, asks the
  registration for an update and waits for the worker that brings the new
  build, or reloads once if that worker already took over before the page's
  listener existed (the entry runs only after the first paint). A failure the
  reload does not cure — offline, a chunk that is gone for good — takes the
  banner down and stays on the error page rather than reloading in a loop.
  `e2e/update.spec.ts` answers the scripts with 404 under a running page and
  expects both outcomes.
- **The landing is prerendered at build time** by the `prerendered-landing`
  Vite plugin (`apps/portfolio/vite-plugins/`): it runs an SSR build of the
  render entry, renders the route to static HTML in a worker thread per
  language, puts both fragments into `index.html` where an inline script
  picks the visitor's language before the first paint, and React hydrates
  the survivor. The entry script
  and its module preloads start only once the first paint is reported, so
  the HTML and CSS never share bandwidth with JavaScript. Deep links served
  through `404.html` or the service-worker fallback render from scratch.
- **Releases are automatic**: after a green CI run on `main`, semantic-release
  reads the Conventional Commits since the last tag (`feat` → minor, `fix` /
  `perf` / `refactor` → patch, `!` → major), tags the commit and publishes a
  GitHub Release with the notes; other commit types release nothing. Nothing
  is written back to the branch — the tag is the version. CI predicts it
  with the same rules (`predict-version` from `libs/tooling`) before building,
  the build is stamped with it and the version is part of the build's cache
  hash, and the deploy publishes that very artifact instead of building
  again; the GitHub button's tooltip shows it. A push that releases nothing
  keeps the last version. Locally the stamp is `git describe --tags`.
- **The phone apps have their own pipeline.** The Android apps (Moon tag `android`) build, run
  their emulator flows and audit their dependencies in «Android CI»; «CI» covers everything else,
  and only it gates the site, the server and the release tag. A red phone build therefore holds
  back only Calls Filter's APK, which is published once its release is tagged *and* «Android CI»
  has passed on that commit. `audit-production` (`libs/tooling`) splits `pnpm audit --prod` the
  same way: an advisory fails the pipeline of the projects that reach the vulnerable package.
- **The landing waits only for its own CSS.** `src/styles/landing.css` is the one
  render-blocking stylesheet: Tailwind scans just the modules the entry imports statically, so it
  holds the landing's utilities, its print variants and the document rules (`document.css`) —
  about 9 KiB gzip. Everything loaded later (the inner layout of every demo, the landing's
  dialogs and sky panel, the error pages) imports `src/styles/app.css`, which scans the whole app
  and arrives with the first lazy chunk that needs it. It is a superset of the landing's sheet, so
  loading it second never reorders two utilities. Both build on `design-system.css` (tokens,
  variants, `@utility` rules). `src/styles/stylesheets.test.ts` walks the import graph from
  `main.tsx`: a landing module the sheet does not scan, or a lazy interface without `app.css`,
  fails the test.
- **Budgets are enforced** by `pnpm lighthouse` (`apps/portfolio/lighthouserc.json`):
  Performance ≥ 95 on mobile (the best of five runs: one build scores 0.74–0.93 across runs on a
  shared runner), the other categories at 100, and transfer-size caps for scripts, CSS and
  third-party code. What the landing loads before it paints is also
  pinned by name: `src/app/landing-modules.test.ts` lists the npm packages and shared folders its
  static import graph may reach, so a new one fails the tests until it is made lazy or added on
  purpose.
