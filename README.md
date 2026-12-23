<div align="center">

<img src="icons/icon128.png" width="96" height="96" alt="Satwa icon: a pixel frog" />

# Satwa

**A living new tab page for Chrome.**
Pixel and ASCII animals drift behind a frosted-glass search bar. Feed the koi, startle the frogs, meet the red pandas.

[![Manifest V3](https://img.shields.io/badge/Manifest-V3-4285F4?logo=googlechrome&logoColor=white)](https://developer.chrome.com/docs/extensions/develop/migrate/what-is-mv3)
[![Version 2.0.0](https://img.shields.io/badge/version-2.0.0-5cd65c)](manifest.json)
[![License: MIT](https://img.shields.io/badge/License-MIT-22c55e.svg)](LICENSE)
[![Vanilla JS](https://img.shields.io/badge/Vanilla-JavaScript-F7DF1E?logo=javascript&logoColor=black)](newtab.js)
[![No tracking](https://img.shields.io/badge/tracking-none-0ea5e9)](#privacy)

<img src="docs/screenshots/clock.png" alt="Satwa in the Pixel clock layout" width="800" />

</div>

*Satwa* is Indonesian for wildlife. The project was called **ASCII Animals New Tab** up to version 1.1; settings and backup files from then carry over.

---

## Contents

- [Features](#features)
- [Gallery](#gallery)
- [Installation](#installation)
- [How to use](#how-to-use)
- [Settings](#settings)
- [Permissions](#permissions)
- [Privacy](#privacy)
- [Project structure](#project-structure)
- [Development](#development)
- [Troubleshooting](#troubleshooting)
- [Contributing](#contributing)
- [License](#license)

## Features

- 🦋 **Ten animated scenes** — butterflies, koi, jellyfish, dragonflies, frogs, cranes, axolotls, manta rays, red pandas and fireflies, each with its own movement and personality.
- 🖱️ **Interactive** — click empty space to feed the koi or startle the others. Some animals shy away from your cursor.
- 🌙 **Moods** — the animals come over to watch while you type, scatter when a keyword lands or a timer ends, and doze off late at night, z's and all.
- 🔍 **Glass search bar** — search with your browser's default engine, or with Google, Brave, DuckDuckGo or Bing, or type a web address and press Enter. As you type it suggests your open tabs (to switch to), shortcuts, bookmarks, history and the engine's completions, and completes sites in place like the address bar.
- ⚡ **Commands** — type `>` for things to do: open Downloads or Extensions, switch animal, close duplicate tabs, mute or pin a tab.
- 🎯 **Search one place** — `@tabs`, `@bookmarks` or `@history`, then what you're looking for.
- 🗂️ **Workspaces** — sites that open together, grouped in their own tabs: save the tabs you have open with `>save Work`, open them again with `>work`.
- 📋 **Link you copied** — copy a link, open a new tab, and it's the first suggestion.
- 🌅 **Sky, seasons and weather** — the background follows the time of day; snow falls in December and fireworks go up at New Year; and with your city set, the weather shows by the clock and in the scene (rain, snow, storms, fog).
- ⏱️ **Timer** — type `25m` and press Enter for a countdown above the clock on every new tab, and a notification when it's up.
- ⌨️ **Keywords** — type `yt` and press **Tab** to search YouTube, Arc-style, with a burst of the site's colour. Add your own keywords for any site in Settings.
- 🧮 **Quick answers** — sums like `12*8+5` and conversions like `5 km to mi` are answered under the search bar; **Enter** copies the answer.
- 💾 **Backup** — export your settings, shortcuts, keywords and icons to a file, and import them in another browser.
- 🧩 **Layouts** — six ways to arrange the page: Classic, Aligned, Dock, Pixel clock, Panel and Side. Pick one in **Settings → Look**, or with `>layout`.
- 💧 **Frosted glass** — the search bar, tiles, buttons and panels are frosted glass: the animals show through blurred and tinted, with a bright edge where the light catches it. Rim light, frost and tint are all adjustable.
- ⭐ **Shortcuts** — your own websites as icon tiles with a label underneath. Pick from nine tile shapes, place them anywhere on the page, and tune size, colour, glass, border, shadow and label. Each shortcut can use the site's icon, an emoji or text, or an image you upload. With none yet, your most visited sites are offered, one click each.
- 🏷️ **Your tab, your icon** — the browser tab can show the default icon, the animal on screen, an emoji or your own image, with a title of your choice.
- 👋 **Greeting and clock** — a time-of-day greeting with your name, plus date and time (12 h or 24 h).
- ⚙️ **Settings** — the gear in the bottom-right corner opens a large settings window with pages for General, Search, Animals, Look and Shortcuts, and a **Guide** to every feature (press `?`) with a *Try it* button on each. Changes show up live; hold **Hold to peek** to see the page behind it.
- 🎲 **Random animal mode** — a different animal on every new tab, never the same one twice in a row.
- ☁️ **Synced settings** — your choices follow you across Chrome on every device signed in to the same profile.
- ♿ **Accessible** — keyboard shortcuts for everything, and it slows down when your system's *reduce motion* setting is on.
- 🪶 **Lightweight** — plain HTML, CSS and JavaScript. No frameworks, no build step. The only network requests are for search suggestions, which you can turn off, and the weather, which is off until you turn it on.

Not sure where something is? Press `?` on the new tab, or open **Settings → Guide**.

## Gallery

### Animals

| Butterflies | Koi |
| :---: | :---: |
| <img src="docs/screenshots/butterflies.png" alt="Butterflies" width="420" /> | <img src="docs/screenshots/koi.png" alt="Koi" width="420" /> |
| **Jellyfish** | **Dragonflies** |
| <img src="docs/screenshots/jellyfish.png" alt="Jellyfish" width="420" /> | <img src="docs/screenshots/dragonflies.png" alt="Dragonflies" width="420" /> |
| **Frogs** | **Cranes** |
| <img src="docs/screenshots/frogs.png" alt="Frogs" width="420" /> | <img src="docs/screenshots/cranes.png" alt="Cranes" width="420" /> |
| **Axolotls** | **Red pandas** |
| <img src="docs/screenshots/axolotls.png" alt="Axolotls" width="420" /> | <img src="docs/screenshots/redpandas.png" alt="Red pandas" width="420" /> |

### Layouts

| Classic | Aligned |
| :---: | :---: |
| <img src="docs/screenshots/classic.png" alt="Classic" width="420" /> | <img src="docs/screenshots/aligned.png" alt="Aligned" width="420" /> |
| **Dock** | **Pixel clock** |
| <img src="docs/screenshots/dock.png" alt="Dock" width="420" /> | <img src="docs/screenshots/clock.png" alt="Pixel clock" width="420" /> |
| **Panel** | **Side** |
| <img src="docs/screenshots/panel.png" alt="Panel" width="420" /> | <img src="docs/screenshots/side.png" alt="Side" width="420" /> |

## Installation

The extension isn't on the Chrome Web Store yet, so you install it in **Developer mode**. It takes about a minute.

### Option 1: Download the ZIP (easiest)

1. Download the [**ZIP of the latest version**](https://github.com/ArtaHendraa/ascii-animals-extension/archive/refs/heads/main.zip).
2. Unzip it into a folder you'll keep (for example `Documents/satwa`).
   > ⚠️ Chrome loads the extension from that folder every time, so don't delete or move it afterwards.
3. Open **`chrome://extensions`** in Chrome.
4. Turn on **Developer mode** (toggle in the top-right corner).
5. Click **Load unpacked** and select the unzipped folder (the one that contains `manifest.json`).
6. Open a new tab. 🎉
   If Chrome asks *"Change back to Google?"* or whether to keep the new tab page, choose **Keep it**.

### Option 2: Clone with Git

```bash
git clone https://github.com/ArtaHendraa/ascii-animals-extension.git satwa
```

Then follow steps 3–6 above and select the cloned `satwa` folder.

### Other Chromium browsers

It also works in **Microsoft Edge** (`edge://extensions`), **Brave** (`brave://extensions`), **Opera**, **Vivaldi** and **Arc**. The steps are the same: enable Developer mode, then *Load unpacked*.

### Updating

- **ZIP install:** download the ZIP again, replace the files in your folder, then click the ↻ reload icon on the extension's card in `chrome://extensions`.
- **Git install:** run `git pull` in the folder, then click ↻ reload.

### Uninstalling

Open `chrome://extensions` and click **Remove** on *Satwa: Living New Tab*. Your normal new tab page comes back straight away.

## How to use

### Choosing an animal

Open **Settings** (the gear in the bottom-right corner), go to **Animals** and click an animal, or press its number key:

| Key | Animal | What a click does |
| :-: | --- | --- |
| `1` | 🦋 Butterflies | They scatter. They also flutter away from your cursor. |
| `2` | 🐟 Koi | Drops food pellets. Nearby koi rush over, distant ones drift in, and they gather to eat. |
| `3` | 🪼 Jellyfish | They pulse away from the spot. |
| `4` | 🪰 Dragonflies | They dart off. They also avoid your cursor. |
| `5` | 🐸 Frogs | They leap away. |
| `6` | 🕊️ Cranes | They veer off course. |
| `7` | 🌸 Axolotls | They dart off with a flick of the tail. Left alone, they come over to your cursor. |
| `8` | 🌊 Manta rays | They glide away. |
| `9` | 🐾 Red pandas | They run off, ringed tails behind them. Left alone, they amble over to your cursor. |
| `0` | ✨ Fireflies | They flare up and scatter. They also drift over to your cursor and circle it. |

In the animal grid you can also move with the arrow keys.

The animals also react to you on their own (**Settings → Animals → Moods**):

- **Watch you type** — while you type in the search bar, the animals nearby come over and slow down to watch, just off the bar.
- **Startle** — when a keyword lands in the search bar, or a timer runs out, the ones nearby scatter and the ground ripples in the site's colour.
- **Sleep at night** — from 10 pm they slow down and doze off, with z's rising from them, fast asleep from 11 pm to 5:30 and up again by 7. A click or typing wakes them for a while.
- **In the rain** (with the weather on) they take shelter under the glass of the search bar. Lightning in a storm makes them jump, and so do fireworks.

### Sky, seasons and weather

- **Sky** (*Settings → Look → Sky follows the time of day*): the background shifts through the day, with a rose glow along the bottom at dawn, a red one at sunset, violet at dusk, and deep blue at night.
- **Seasons** (*Settings → Look → Seasons*): ASCII snow falls from December 1 to January 6, and fireworks go up from New Year's Eve at 8 pm through New Year's Day. Any time, `>fireworks` puts on a show, and `>snow` or `>rain` switches snow or rain on or off in that tab.
- **Weather** (*Settings → General → Weather*, off to start with): type your city, and the temperature and sky there show after the clock (`27° Light rain`), in °C or °F. The scene follows it: rain and drizzle fall in slanting strokes, snow falls, a storm adds lightning, and cloud, rain and fog grey the sky. It's asked for at most every half hour, and the last answer is kept for when you're offline.

### Searching

- A new tab puts the cursor straight in the search box, so you can start typing (see the note below).
- Press **`/`** or **`⌘K`** (`Ctrl+K` on Windows and Linux) to jump into the search box, or just click it. `⌘K` works even while Settings is open, and shows your recent history.
- Type a search and press **Enter** — it uses your browser's default search engine, or the one picked in **Settings → Search → Search with** (Google, Brave, DuckDuckGo or Bing). The suggestions come from the same engine; with the browser's default, pick where they come from under **Suggestions from**.
- Type a web address like `github.com` or `localhost:3000` and press **Enter** to go straight there.
- Like the address bar, the search box completes a site as you type: `lo` becomes `localhost:3000`, with the added part selected, if you've visited it more than once, typed it into the address bar before, or have it as a shortcut. Press **Enter** to go there, keep typing to replace the added part, or press **Backspace** to remove it. A path completes too, such as `localhost:3000/d` to `localhost:3000/dashboard`.
- Your history matches from the first letter you type. The last 90 days are read once when a new tab opens; older pages match from the third letter.
- Suggestions appear under the search box as you type: open tabs first (**Switch to tab** brings that tab up and closes this new tab), then your shortcuts, bookmarks (with a star), your browser history (searches you made before, marked with a clock, and pages you visited), then the search engine's suggestions. Use `↑` `↓` to pick one and **Enter** to open it, or click it. `Esc` closes the list; press it again to leave the search box.
- Before you type anything, the list shows the tabs you closed last (**Reopen** brings one back) and your most recent searches and pages from the last 7 days.
- Type a sum such as `12*8+5`, `20% of 350`, `2^10` or `sqrt(2)`, or a conversion such as `5 km to mi`, `100 f in c`, `1 gb to mb` or `2 jam ke menit`: the answer is the first row, and **Enter** copies it. Lengths, weights, volumes, time, speed, data sizes and temperatures convert; English and Indonesian unit names both work.
- Each kind of suggestion can be turned off in **Settings → Search**.

### Keywords

- Type a keyword on its own, such as `yt`, and press **Tab**. The search bar takes the hit: the keyword flies into a chip that pops up with the site's icon, the bar dips and springs back while the site's colour sweeps across it, and rings in that colour run out from the bar and the chip. The suggestions then come in one after another, and the bar stays tinted with that colour. Leaving the keyword (Backspace or `Esc`) plays it back in reverse. With *reduce motion* on, only the icon and the tint change.
- A keyword whose address has `%s` in it searches its site: after **Tab** the box is empty and says *Search youtube.com*. Type what you're looking for and press **Enter** to search YouTube for it, or press **Enter** straight away to open YouTube. Google's suggestions still help as you type.
- A keyword without `%s` puts its address in the box, such as `mail.google.com/mail/u/0`. Press **Enter** to open it, or keep typing to add a path first.
- **Backspace** in the empty box (or right after **Tab**) gives you the keyword back; so does `Esc` once the suggestions are closed.
- While a keyword is typed, the first suggestion shows its site with a `Tab` key. Without **Tab**, a keyword is searched for like any other text.
- `yt` searches YouTube and `gh` searches GitHub to start with. Add, rename, re-address or remove keywords in **Settings → Search → Keywords**: up to 30, one word each, without spaces. For a search, put `%s` where the search goes, for example `en.wikipedia.org/wiki/Special:Search/%s` or `www.google.com/maps/search/%s`.

### Searching one place

- Type `@` to pick where to search: **@tabs**, **@bookmarks** or **@history**. **Tab** or **Enter** puts it in the box, and its icon takes the magnifier's place.
- Then type what you're looking for: only that place is searched, with up to 8 rows of it. With nothing after it, you get your open tabs (used last first), your newest bookmarks, or your recent history.
- **Enter** opens the first row; nothing typed in a scope is ever sent to the search engine.

### Link you copied

- Copy a link anywhere, then open a new tab or press `⌘K`: before you type, the first row is **Link you copied** with its address. **Enter** on it, or a click, opens it.
- The clipboard is read only at that moment, and only a web address is shown. Turn it off in **Settings → Search → Link you copied**.

### Workspaces

- A workspace is a few sites that open together, each in its own tab, grouped in a tab group named after the workspace.
- `>save Work` saves the sites open in this window as *Work* (saving to an existing name replaces its sites). `>work` then opens them all: this tab takes the first site.
- In **Settings → Shortcuts → Workspaces** you can rename a workspace, edit its sites (one address per line), open it, delete it, or start one from your open tabs or empty. Up to 12 workspaces of 20 sites each; they're synced with your settings.

### Commands

- Type `>` in the search bar: the magnifier turns into a chevron and the list shows things to do instead of suggestions. Keep typing to narrow it down (`>down`, `>koi`, `>dup`), then **Enter**.
- **Browser pages:** Downloads, History, Extensions, Bookmarks manager, Browser settings, Clear browsing data.
- **This page:** Settings (or one of its pages, such as `>sett search`), the Guide, any animal (`>panda`), random animal on or off, shortcuts shown or hidden, fireworks, snow and rain.
- **Workspaces:** `>save` and a name saves the open tabs; each workspace is listed by name to open.
- **Tabs:** *Close duplicate tabs* closes the tabs open on the same page as another (the one in view, or used last, stays; pinned tabs are never closed). Tabs playing sound can be muted (`>mute`), and muted ones unmuted. `>pin` and a tab's name pins it, or unpins it.
- **Timers:** 5, 25 or 50 min, and *Stop the timer* while one runs.
- With nothing after `>`, the likely ones are listed: a timer to stop, tabs playing sound, duplicates to close, Settings, the Guide, a 25-minute timer and the browser pages.
- Turn commands off in **Settings → Search → Commands with >**.

### Timer

- Type a duration on its own and press **Enter**: `25m`, `1h30m`, `1 h 30 min`, `90s`, `timer 10` (minutes) or `25 menit` all work. The first row says *Start a 25 min timer*.
- The countdown shows above the clock, with a ring that empties, on every new tab. The **×** on it stops it.
- When time's up, the pill turns gold and says so, the animals scatter from it, and a notification tells you, even with no new tab open; clicking it opens one. *Time's up* stays for 10 minutes, or until you close it.
- Starting a new timer replaces the one running. Turn timers off in **Settings → Search → Timers**.

### Backup

- **Settings → General → Backup → Export to a file** saves everything you've set up as a `.json` file in your downloads: settings, shortcuts, keywords and the icons you uploaded.
- **Import a file…** loads such a file, here or in another browser. It replaces what you have; **Undo** right after brings back what was there.

### Shortcuts

- Click the **+** tile, type an address like `github.com` and, if you like, a name, then press **Enter**. You can also add them in **Settings → Shortcuts**.
- Right-click a shortcut (or long-press it, or press the context-menu key on it) for a menu with **Edit** (opens it in Settings) and **Delete**. Shift + right-click gives the browser's own menu.
- In **Settings → Shortcuts** you can rename, re-address and reorder them (drag the ☰ handle, or focus it and use `↑` `↓`). Click a shortcut's tile there to pick its icon (site icon, emoji or text, or an uploaded image) and its own tile colour.
- Up to 24 shortcuts. They are saved with your settings and synced like them; uploaded images stay on this device.
- With no shortcuts yet, your most visited sites show as see-through tiles with a **+**: click one to add it (it doesn't open the site). The others stay until the next new tab, so you can take several. They're also listed under **Settings → Shortcuts → Your shortcuts**. Turn this off with **Offer your most visited sites**.

> 💡 Chrome and Brave always put the cursor in the address bar when you open a new tab, and a new tab page isn't allowed to take it away. To get it anyway, the page loads itself once more under its own address (`chrome-extension://…/newtab.html?focus`), and that page may take the focus. The catch: the address bar shows that address instead of staying empty. Turn off **Settings → Search → Cursor in the search bar** to keep the browser's behaviour. The number keys work once the search box has no cursor: press `Esc` or click the page.

### Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| `1` – `9`, `0` | Switch animal |
| `/` | Focus the search box |
| `?` | Open the Guide in Settings |
| `>` | In the search box: commands |
| `@` | In the search box: search only your tabs, bookmarks or history |
| `⌘K` / `Ctrl+K` | Focus the search box from anywhere, even Settings |
| `Tab` | After a keyword in the search box: search its site, or put its address there; after `@`, pick the place |
| `Backspace` | In an empty site search: back to the keyword |
| `↑` `↓` | Move through the search suggestions |
| `Enter` | Search / open the typed address / run the command / start the timer |
| `Esc` | Close Settings, the add-shortcut form or the search suggestions; press again to leave the search box |
| `↑` `↓` `←` `→` | Move between options in Settings (pages, animals, shapes, positions) |

## Settings

Click the gear in the bottom-right corner to open Settings. Changes apply instantly and are saved with Chrome sync. **Reset** puts the settings on the page you're looking at back to their defaults; your name, animal, shortcuts and keywords are kept.

| Page | Setting | What it does |
| --- | --- | --- |
| **General** | Your name | Adds your name to the greeting ("Good morning, Sam"). |
| | 24-hour clock | Switches the clock between `1:40 PM` and `13:40`. |
| | Tab icon | The icon in the browser tab: the default icon, the animal on screen, an emoji or text (with or without a coloured badge), or an image you upload. |
| | Tab title | The text in the browser tab (`New Tab` when empty). |
| | Show the weather, City, Temperature | The weather in your city by the clock and in the scene, from Open-Meteo, in °C or °F. Off to start with. |
| | Backup | Exports everything to a file, or imports one (with Undo). |
| **Search** | Cursor in the search bar | A new tab puts the cursor in the search box instead of the address bar. The address bar then shows the extension's address. |
| | Search with | Your browser's default search engine, Google, Brave, DuckDuckGo or Bing. |
| | Suggestions from | With the browser's default engine: whose suggestions show as you type. |
| | Browser history | Shows your past searches and visited pages under the search box, and completes sites as you type. Off, history isn't read at all. |
| | Open tabs | Shows matching open tabs, to switch to. |
| | Bookmarks | Shows matching bookmarks. |
| | Recently closed tabs | Shows the last tabs you closed before you type, to reopen. |
| | Calculator and units | Answers sums and unit conversions as the first suggestion. |
| | Link you copied | Before you type, offers the link on your clipboard. |
| | Search engine suggestions | Shows the search engine's suggestions under the search box as you type. Off, nothing you type leaves your device. |
| | Commands with > | `>` in the search box lists things to do. |
| | Timers | A duration such as `25m` in the search box starts a countdown. |
| | Keywords | Your keywords and the site each one leads to, or searches with `%s`. Type one in the search box and press **Tab**. |
| **Animals** | Animal | Picks the animal (the number keys do the same). |
| | Random animal each new tab | Picks a different animal on every new tab, never the same twice in a row. Turn it off to go back to your own pick. |
| | Density | How many animals are on screen. |
| | Speed | How fast they move. |
| | Direction | The main direction of travel (remembered per animal). |
| | Spread | How much individual animals stray from that direction (remembered per animal). |
| | Sway | How much they wobble and drift as they go. |
| | Watch you type | The animals come over to the search bar while you type. |
| | Startle | They scatter when a keyword lands or a timer runs out. |
| | Sleep at night | They doze off from 10 pm and are up by 7. |
| | Tap reach | How far a click reaches (and how far koi notice food). |
| | Startle strength | How strongly animals react to clicks. |
| **Look** | Layout | *Classic*: centred, with the shortcuts where you place them. *Aligned*: greeting, search bar and shortcuts share the same edges. *Dock*: shortcuts in a glass dock at the bottom. *Pixel clock*: the time in large digits made of the scene's cells. *Panel*: everything on one pane of glass. *Side*: a large greeting on the left. All but Classic place and size the shortcuts themselves; your own placement comes back with Classic. |
| | Size | How big the animals are. |
| | Depth | How much near and far animals differ in size and brightness. |
| | Cell size | The size of each pixel / ASCII cell. |
| | ASCII trails | Leaves fading ASCII characters behind moving animals. |
| | Foreground blur | Adds large, out-of-focus animals in front for a depth-of-field effect. |
| | Sky follows the time of day | Tints the background for dawn, day, sunset, dusk and night. |
| | Seasons | Snow in December, fireworks at New Year. |
| | Rim light | How bright the edge of the glass is where the light catches it. |
| | Frost, Tint | Blur and darkening behind the glass. The settings window, menus and the add form always use a little more, so their text stays readable. |
| **Shortcuts** | Show shortcuts, Show the + tile | Shows or hides the tiles, and the tile for adding one. |
| | Offer your most visited sites | With no shortcuts yet, shows your most visited sites as tiles to add with a click. |
| | Your shortcuts | Add, rename, re-address, reorder and remove shortcuts, and set each one's icon and tile colour. |
| | Workspaces | Sites that open together: rename, edit, open, delete, or save your open tabs as one. |
| | Position | Below or above the search bar, along the top, bottom, left or right edge, or in a corner. |
| | Nudge left / right, Nudge up / down | Moves the tiles from that spot by a few pixels. |
| | Tiles per row, Spacing | How many tiles sit in a row (1 makes a column) and the gap between them. |
| | Shape | Circle, squircle, rounded, square, hexagon, diamond, leaf, blob, or no tile at all. |
| | Tile size, Icon size | How big the tiles are, and the icon inside them. |
| | Tile colour, Tile tint, Frost, Shadow | The tile's colour and how tinted, frosted and raised its glass looks. |
| | Border width, Border opacity, Border colour | The tile's outline. |
| | Opacity until hovered | Fades the tiles until you point at them. |
| | Grey icons until hovered | Shows the icons in greyscale until you point at them. |
| | Grow on hover | How much a tile grows under the pointer. Off keeps it still. |
| | Label | Below the tile, beside it, or hidden. |
| | Font, Text size, Max width, Text colour, Backing behind the text | How the label looks. |
| **Guide** | | Every feature on a card, with the keys to press, a *Try it* button that puts an example in the search box, and a link to its settings; then all the keys. |

## Permissions

The extension asks for as little as possible:

| Permission | Why it's needed |
| --- | --- |
| `chrome_url_overrides.newtab` | Replaces the new tab page with this one. |
| `storage` | Saves your settings and shortcuts and syncs them across your devices. |
| `search` | Sends searches to **your** default search engine instead of a hard-coded one. |
| `favicon` | Shows each site's icon on its shortcut tile. |
| `history` | Shows your past searches and visited pages as search suggestions. History is never sent anywhere. The one change: the extension removes its own page (`newtab.html?focus`) from your history, so that page doesn't fill your history with "New Tab" entries. |
| `tabs` | Reads the titles and addresses of your open and recently closed tabs to suggest them. |
| `bookmarks` | Suggests your bookmarks as you type. They are only read. |
| `sessions` | Lists and reopens your recently closed tabs. |
| `topSites` | Offers your most visited sites as shortcuts while you have none. |
| `alarms`, `notifications` | Ends a timer on time and tells you so, even with no new tab open. |
| `tabGroups` | Names the tab group a workspace opens in. |
| `clipboardRead` | Offers the link you copied, read only as the suggestions open with nothing typed. |
| `https://geocoding-api.open-meteo.com/*`, `https://api.open-meteo.com/*` | Looks up your city and its weather, only with the weather turned on. |
| `https://suggestqueries.google.com/*`, `https://search.brave.com/*`, `https://duckduckgo.com/*`, `https://www.bing.com/*` | Fetches search suggestions as you type, from the engine you picked (only that one). |

## Privacy

- **No tracking, no analytics, no ads.**
- **Network requests only while you type in the search box (and for the weather, if you turn it on):** what you've typed is sent to the search engine you picked (Google by default) to fetch suggestions, without cookies. Turn off **Settings → Search → Search engine suggestions** to stop it. Commands and timers never leave your device. The fonts and all code ship inside the extension.
- Settings are stored with `chrome.storage.sync`, which lives in your own Google account. Nothing is sent anywhere else.
- Your shortcuts are stored with your settings and are never sent anywhere else.
- Images you upload (tab icon, shortcut icons) are shrunk to a small square and kept in `chrome.storage.local` on this device only.
- Your open tabs, recently closed tabs and bookmarks are read only to fill in search suggestions, on this device, and never sent anywhere. Bookmarks are never changed. Tabs are only closed, muted or pinned when you run that command.
- Your most visited sites (`topSites`) are read only to offer them as shortcuts, on this device.
- The clipboard is read only when the suggestions open with nothing typed, to offer a link you copied. It is never kept or sent anywhere.
- **Weather is off until you turn it on.** Then the city name you type goes to Open-Meteo's geocoding service, and the coordinates it returns go to Open-Meteo's forecast, without cookies, at most every half hour. Your location is never read.
- Your browser history is read only to fill in search suggestions, on this device. It is never stored by the extension or sent anywhere. The only change made to it: the extension's own `newtab.html?focus` page is removed, so it doesn't show up as "New Tab" entries. Turn off **Settings → Search → Browser history** to stop the history being read.

## Project structure

```
satwa/
├── manifest.json       # Extension manifest (Manifest V3)
├── newtab.html         # The new tab page markup
├── newtab.css          # Glass UI, layout and theming
├── newtab.js           # Animals, rendering, interaction, settings
├── focus.js            # Reloads a new tab once so the search box can take the cursor
├── answers.js          # Sums and unit conversions for the search bar
├── background.js       # Ends the timer with a notification
├── icons/              # Toolbar and store icons (16, 32, 48, 128 px)
├── fonts/              # Geist and Geist Mono (SIL Open Font License)
└── docs/screenshots/   # Images used in this README
```

### How it works

- Each animal is drawn procedurally onto a grid of cells on a `<canvas>`. Every cell is either a solid pixel or an ASCII character, which gives the mixed pixel / text look.
- A second canvas holds the blurred foreground animals (the *Foreground blur* option).
- The glass surfaces are plain CSS `backdrop-filter` (blur and saturate) over a translucent tint, with a gradient rim.
- Animation runs on `requestAnimationFrame` with frame-rate-independent movement, and respects `prefers-reduced-motion`.

## Development

There's no build step. Edit the files and reload:

1. Load the folder with **Load unpacked** (see [Installation](#installation)).
2. Make your changes to `newtab.html`, `newtab.css` or `newtab.js`.
3. Click ↻ **reload** on the extension's card in `chrome://extensions`, then open a new tab.

You can also open `newtab.html` directly in a browser for quick UI work. Chrome-only features (shortcut icons, default search engine, synced settings) are skipped and settings fall back to `localStorage`.

**Adding a new animal:** add an entry to the `ANIMALS` array in `newtab.js` with an `id`, `label`, colour palette, default `direction`/`spread` and its draw and behaviour functions. It shows up in the animal grid in Settings automatically (with a portrait drawn from its own sprite), and number keys are assigned in order. An optional `pose` sets the animation phase used for that portrait.

## Troubleshooting

<details>
<summary><b>My new tab still shows Google / the old page</b></summary>

Make sure the extension is turned on in `chrome://extensions`. Only one extension can control the new tab page at a time, so disable any other new-tab extension. If Chrome showed a "Change back?" prompt, choose **Keep it**.
</details>

<details>
<summary><b>"Manifest file is missing or unreadable"</b></summary>

You selected the wrong folder. Pick the folder that directly contains `manifest.json`, not its parent folder or the ZIP file itself.
</details>

<details>
<summary><b>The extension disappeared after I restarted Chrome / moved the folder</b></summary>

Unpacked extensions load from their folder on disk. If you moved, renamed or deleted it, load it again from its new location.
</details>

<details>
<summary><b>The search box isn't focused when I open a new tab</b></summary>

Check that **Settings → Search → Cursor in the search bar** is on. With it off, the address bar gets the focus first (a browser restriction): click the page and press `/` or `⌘K`, or click the search box.
</details>

<details>
<summary><b>Animations feel slow or choppy</b></summary>

Open **Settings** and lower *Density*, turn off *Foreground blur*, or raise *Cell size*. On **Look**, lowering *Frost* makes the glass cheaper to draw. If your system has *Reduce motion* turned on, animals deliberately move slower.
</details>

## Contributing

Ideas, bug reports and pull requests are welcome!

1. Fork the repository and create a branch: `git checkout -b my-feature`
2. Make your changes and test them with **Load unpacked**.
3. Commit, push and open a pull request describing what you changed (screenshots help!).

Found a bug or have an idea for a new animal? [Open an issue](https://github.com/ArtaHendraa/ascii-animals-extension/issues).

## License

The code is released under the [MIT License](LICENSE).

The bundled fonts, [Geist and Geist Mono](https://vercel.com/font), are © Vercel and licensed under the SIL Open Font License 1.1 — see [`fonts/OFL.txt`](fonts/OFL.txt).

---

<div align="center">

If you enjoy it, consider giving the repo a ⭐ — it helps others find it!

</div>
