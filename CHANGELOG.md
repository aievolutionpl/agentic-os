# Changelog

## Unreleased

- **Search all chats** (`Ctrl+Shift+F`, the palette or the search button in the sidebar): one box finds text in every conversation's title and messages. Case and Polish diacritics are ignored ("pamieci" finds "pamięci"), every word must appear in the same message, results show the matching excerpt highlighted, and opening one scrolls the chat to that message and flashes it.
- **Focus mode** (`Ctrl+.` or the palette): hides the sidebar and header so only the current screen stays; a quiet pill in the corner leaves it. The choice is remembered.
- **Memory lifecycle in the UI**: a new note can expire (never, 7/30/90 days or a date). Each note shows its state ("Expires soon", "Expired · out of context", "Replaced by a newer version"). The list filters Current / Out of date / All, and "Correct" replaces a note with a fixed version in one step, keeping the old one in history.
- **ScheduleJob fixes**: deleting a schedule asks for confirmation; weekly schedules need at least one day and one-off schedules a date before saving; the calendar, weekday labels, status names and recurrence options are translated to English; a schedule whose project lost its folder falls back to a valid project instead of failing on save; agents are listed by name.
- **Model picker**: a curated suggestion is never auto-selected before the live model list arrives (the fix missed the previous merge).
- **Current model catalog** (`src/model-catalog.ts`, reviewed 2026-12): Claude now offers the family aliases `opus`/`sonnet`/`haiku` (the Claude Code CLI resolves them to the newest model) plus pinned `claude-fable-5-2`, `claude-opus-5-5`, `claude-sonnet-5-5` and `claude-haiku-5-5`. Live catalogs read from a connection (Codex `model/list`, Antigravity, ACP, local servers) always come first; curated models fill the list when discovery is slow or fails, grouped as "From connection" / "Recommended". Suggestions are offered, never auto-selected, so a live catalog always decides.
- **Default model per agent** in Connections & models now also covers Claude Code and Codex, not only Gemini/Hermes/Antigravity.
- **Model picker**: an empty choice now reads "Provider default model" (only Hermes requires an explicit model); the select uses the free width instead of clipping names on phones; the OpenRouter field suggests `openrouter/auto`.
- **Sidebar menu**: Home and Models (Connections) are first-class entries; Plugins has its own icon; Alt+digit shortcuts show on hover. Project chats are sorted pinned-first then by recency, capped at eight with "Show all", mark the open chat and pulse while an agent is running.
- **Crash containment**: a screen that fails to render shows a retry/back notice inside the workspace instead of blanking the whole app (`ViewBoundary`).
- **CI dependency audit** checks production dependencies only (`npm audit --omit=dev`). New advisories hit the electron-builder 26 toolchain, and their fixes exist only in the 27 prereleases. `ws` 8.23.1, `cross-spawn` and `minimatch` were patched in the lockfile.
- **Fixes**: Connections crashed when executable detection returned nothing; the "First task" button overlapped the next card and used a missing icon; the task board used a missing `board` icon; two unused declarations removed.

- **Project screen moved out of `main.tsx`** into a typed `ProjectView` component (main.tsx 1577 → 1001 lines). Behaviour is unchanged.
- **Stable lifecycle UI test**: `tests/lifecycle-ui.test.mjs` picked the first dependency checkbox, but tasks created in the same millisecond are listed in id order, so on fast CI runners it sometimes linked "Loose" instead of "Parent" and timed out. It now selects the prerequisite by its label (reproduced 7/12 failures with a frozen clock, 0/12 after the fix).
- **`npm run qa:contrast` works again** and covers the current UI: all seven palettes, chat, conversation, skills, memory, plugins, schedule and settings at 1440 and 390 px (105 screens). Text over gradients or glass is estimated and fails only below the WCAG threshold. It found one real issue, the timestamp in your message bubble in Pure White (4.41:1), now fixed.

- **Visual polish** (design critique, `polish.css`, all seven palettes): your messages are compact accent-tinted bubbles on the right, the agent's answers keep the full width. The composer is one writing surface with no inner frame or resize grip. With no subscription connected, "Connect subscriptions" joins the header row instead of taking a second one. Settings checkboxes are square and section titles read as headings. The project tree no longer sits in an empty framed box. On phones the conversation gets about six times more room (secondary metadata and the shortcut hint are hidden, the composer starts smaller). Measured text contrast of the changed elements is at least 5.2:1 in every palette. [Before/after](docs/images/polish-v5).

- **Faster long conversations** (Roadmap v5, sprint S1): each message is a memoized component compared field by field, so typing in the composer or a chat refresh no longer re-parses Markdown for the whole history. Messages far from the viewport use `content-visibility: auto`; the newest six stay fully rendered.
- **Smaller app shell**: the header (`TopBar`), the settings dialog (`SettingsDialog`) and the command palette builder (`app-commands.ts`) moved out of `main.tsx` (1826 → 1577 lines). Behaviour is unchanged.

- **Memory lifecycle** (schema v19): a note can expire (`expiresAt`) and can be replaced by a corrected one (`supersedeMemory`). Expired and superseded notes stay in the Memory screen and in backups, but are left out of search, recall, pinned context, explicit context selection and `AGENTS.md` export, so stale facts stop steering agents. Replacing a note is one transaction: the replacement inherits scope and pin, the old note is unpinned and linked to it.

- **Liquid glass chrome**: menus, the command palette, toasts, header controls and the composer use a translucent, blurred material with a light rim and soft press feedback. Content panels stay solid. "Reduce glass" and the system "reduce transparency" setting switch to solid surfaces.
- **Theme gallery** in Settings: every palette as a preview card, selectable with the keyboard.
- The header theme menu shows all seven palettes without scrolling.
- Settings selects (voice, Whisper model, shortcut) follow the active theme instead of the system grey. Voice settings are translated to English, and the language name stays visible in narrow Settings.

- **Matrix Terminal** palette: phosphor green on black, monospace UI, CRT scanlines, a green-tinted logo, a matching xterm palette and a quiet digital rain that freezes for reduced motion and "Reduce motion"; "Plain background" removes rain and scanlines, "Reduce glass" removes scanlines. All text tokens meet WCAG AA.
- Navigation audit: one shared screen registry for the breadcrumb, window title, command palette and `Alt` shortcuts; Plugins (`Alt+9`) and ScheduleJob (`Alt+0`) are now reachable from the palette and keyboard.
- Back navigation with `Alt+←`, the mouse back button, a header arrow and a palette entry.
- The sidebar "More" group opens while Terminal, Harness or Work & questions is active, and marks it with `aria-current`.
- Fixed a dangling `·` in the Harness palette hint; workspace layout settings are now translated to English.

## 0.5.0-rc.3 — 2026-10-24

- White-letter logo for dark themes, preserving the original logo in light palettes.
- Fixed theme-menu stacking above the conversation surface.
- Refreshed Polish/English README and real Electron gallery with six themes.

- Pure White theme, wrapping quota header without horizontal scrolling, wider composer and visible model/workspace selection.
- Polish-first Whisper settings and hold-to-talk controls; additional daily-work integrations.
- Explicit official CLI installers for Codex, Claude and Antigravity with dependency checks, PTY output, cancellation and exit/version verification.
- Official CLI login terminals and a first-project task entry point after connection verification.
- Task-aware routing with checked subscription agents; optional Jev decision-model role, bounded structured choices, rule fallback and local decision history. Jev cannot grant execution permissions.
- Electron 43.8.3, undici 8.12.3 and fast-uri 3.1.9 security updates.

Unsigned Windows preview; no automatic updater. Live provider accounts and clean-machine installer lifecycle remain separate manual checks.

## 0.5.0-rc.2 — 2026-10-23

- Pięć palet, kompaktowy czat, szerszy obszar odpowiedzi i uproszczona nawigacja projektów.
- Aktywni agenci i wspólne źródła limitów bez duplikatów; przełączniki połączeń.
- 33 pakiety skili, w tym 10 marketingowych, z zachowaniem plików przy wyłączaniu.
- Panel pluginów Google Drive, Canva, Notion i Firecrawl z szyfrowaniem danych logowania. Narzędzia uruchamiane ręcznie, wyniki przekazywane do pamięci.
- Rozbudowane ustawienia i instrukcja harness, odświeżona dokumentacja PL/EN oraz galeria.
- Nadal preview: bez podpisanego instalatora, automatycznych aktualizacji ani bezpośredniej edycji folderu / Auto accept w czacie. Logowanie do usług wymaga własnego konta.


## 0.5.0-rc.1 — opublikowany podgląd

- Workspace premium: motywy Grafit/Jasny/Classic · Terra, klasyczny nagłówek, kompaktowe opcje w polu rozmowy i rzeczywiste logotypy dostawców.
- Model wybierany osobno dla rozmowy i przekazywany do właściwego adaptera. Antigravity pozostaje; Gemini CLI znika z aktywnego interfejsu.
- Automatyczny lokalny graf pamięci MCP, dwukierunkowe notatki Markdown, jawne relacje i dobór kontekstu w granicach projektu.
- Osiem pełnych, przypiętych pakietów Anthropic/Superpowers instalowanych jednym przyciskiem z dokumentacją, licencją i zapisem w pamięci.
- Kanban „Praca i pytania”, rzeczywiste zdarzenia pracy agentów i pełne karty wszystkich skonfigurowanych subskrypcji.
- Nieblokujące wczytywanie projektów podczas odczytów CLI i poprawka wycieku workera ConPTY po zamknięciu terminala. [Opis, źródła i ograniczenia](docs/PREMIUM_WORKSPACE.md).

- Wbudowany terminal PTY: sześć kart, katalog projektu, PowerShell/Bash/sh, zachowanie sesji podczas nawigacji, potwierdzenie zamknięcia i ograniczony bufor wyjścia.
- Czat: bezpieczne renderowanie Markdown/GFM, kopiowanie kodu i całej rozmowy, wyszukiwanie historii, zmiana nazwy i osobne szkice z załącznikami. Przewijanie za odpowiedzią tylko przy końcu rozmowy.
- Poprawione wykorzystanie miejsca w małych oknach, oba motywy, stany pracy i krótkie animacje respektujące ograniczenie ruchu.
- Podgląd zespołu przed startem kolejki: role, zapisany model/CLI, daty testów i brakujące połączenia. Inspirowany analizą Claudex Loop i CC Switch; bez kopiowania ich kodu.
- Naprawione kopiowanie w sesji Electron odrzucającej ogólne uprawnienia schowka; współdzielony mechanizm kopiowania w geście użytkownika.
- Poprawiona zgodność `env-paths` z `node-gyp`, jawne rozpakowanie natywnych plików terminala w pakiecie i test PTY w wypakowanej aplikacji Windows.
- Błąd ładowania natywnego terminala nie blokuje startu całej aplikacji; nieudane otwarcie nie zostawia pozornej sesji.
- Testy prawdziwego terminala, nowy scenariusz Electron `qa:workbench`, aktualne artefakty QA w CI, audyt dokumentacji i odświeżone notices zależności.
- README po polsku, dodatkowy angielski, nowe rzeczywiste zrzuty interfejsu, porównanie projektów i opis granic wydania.

Status i ograniczenia: [RELEASE_STATUS.md](docs/RELEASE_STATUS.md). Zmiana nie publikuje instalatora i nie dodaje podpisywania ani automatycznych aktualizacji.

## 0.4.x i wcześniejsze

Historia etapów: [STATUS.md](docs/STATUS.md), [audyt workspace](docs/WORKSPACE_AUDIT.md), [audyt harnessu](docs/HARNESS_AUDIT.md). Te materiały opisują datowane wyniki wcześniejszych zmian; nie zastępują bieżącego statusu.
