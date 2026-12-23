<div align="center">

<img src="icons/icon128.png" width="96" height="96" alt="Satwa icon: a pixel frog" />

# Satwa

**Open a new tab. Something is swimming in it.**

[![Version 2.0.0](https://img.shields.io/badge/version-2.0.0-5cd65c)](manifest.json)
[![Manifest V3](https://img.shields.io/badge/Manifest-V3-4285F4?logo=googlechrome&logoColor=white)](https://developer.chrome.com/docs/extensions/develop/migrate/what-is-mv3)
[![License: MIT](https://img.shields.io/badge/License-MIT-22c55e.svg)](LICENSE)

<img src="docs/screenshots/clock.png" alt="Satwa in the Pixel clock layout, with frogs around the time" width="800" />

[Install](#install) · [Meet the animals](#meet-the-animals) · [The search bar](#the-search-bar) · [Make it yours](#make-it-yours) · [Privacy](#privacy) · [Hack on it](#hack-on-it)

</div>

Satwa replaces the new tab page in Chrome, Brave and other Chromium browsers. Behind a glass search bar lives a small world drawn in pixels and ASCII characters: koi that come for food, frogs that leap when you click, red pandas that stop to look around.

The search bar does the practical work. It finds your open tabs, bookmarks and history, does sums, runs timers and takes commands.

*Satwa* is the Indonesian word for wildlife. Until version 1.1 this project was called ASCII Animals New Tab, and settings and backups from then still work.

## Install

Satwa isn't in the Chrome Web Store, so you load it by hand. It takes about a minute.

1. [Download the ZIP](https://github.com/ArtaHendraa/satwa/archive/refs/heads/main.zip) and unzip it somewhere permanent, or clone it:
   ```bash
   git clone https://github.com/ArtaHendraa/satwa.git
   ```
2. Go to `chrome://extensions` (`brave://extensions` in Brave, `edge://extensions` in Edge).
3. Switch on **Developer mode**.
4. Click **Load unpacked** and choose the folder that has `manifest.json` in it.
5. Open a new tab. If the browser asks whether to keep the new page, choose **Keep it**.

The browser runs Satwa straight from that folder, so leave it where it is. Before moving it or switching browsers, export your settings in **Settings → General → Backup**.

**To update,** run `git pull` or replace the files with a fresh ZIP, then click ↻ on Satwa's card on the extensions page. **To uninstall,** click **Remove** on the same card.

## Meet the animals

Press a number key to switch scene, or let Satwa pick a different animal for every tab.

| Key | Animal | When you click nearby |
| :-: | --- | --- |
| `1` | Butterflies | Scatter. They keep away from your cursor too. |
| `2` | Koi | Come and eat: a click drops food. |
| `3` | Jellyfish | Pulse away. |
| `4` | Dragonflies | Dart off. They're wary of your cursor. |
| `5` | Frogs | Leap. |
| `6` | Cranes | Veer off course. |
| `7` | Axolotls | Flick their tails and go. Otherwise they come to your cursor. |
| `8` | Manta rays | Glide away. |
| `9` | Red pandas | Run for it. Otherwise they amble over to your cursor. |
| `0` | Fireflies | Flare up all at once. Otherwise they circle your cursor. |

The number keys work when the cursor isn't in the search bar. Press `Esc` first if it is.

| | |
| :---: | :---: |
| <img src="docs/screenshots/butterflies.png" alt="Butterflies" width="420" /> | <img src="docs/screenshots/koi.png" alt="Koi" width="420" /> |
| <img src="docs/screenshots/jellyfish.png" alt="Jellyfish" width="420" /> | <img src="docs/screenshots/dragonflies.png" alt="Dragonflies" width="420" /> |
| <img src="docs/screenshots/frogs.png" alt="Frogs" width="420" /> | <img src="docs/screenshots/cranes.png" alt="Cranes" width="420" /> |
| <img src="docs/screenshots/axolotls.png" alt="Axolotls" width="420" /> | <img src="docs/screenshots/redpandas.png" alt="Red pandas" width="420" /> |

### They notice things

- Start typing and the ones nearby drift over to watch.
- They get drowsy after 10 pm, sleep from 11, and are up by 7. A click or some typing wakes them.
- The sky changes with the hour, from a rose dawn to a deep blue night.
- Snow falls from December 1 to January 6. Fireworks start at 8 pm on New Year's Eve and run through New Year's Day.
- Give Satwa your city and the weather there joins in. When it rains, the animals shelter by the search bar; lightning makes them jump.

Each of these has its own switch. The weather is off until you turn it on.

## The search bar

A new tab puts your cursor in it. From anywhere else on the page, press `/` or `⌘K` (`Ctrl+K` on Windows and Linux).

Type a search or an address and press `Enter`. Satwa searches with your browser's default engine, or with Google, Brave, DuckDuckGo or Bing if you choose one. Places you've been are completed as you type, so `lo` can become `localhost:3000`.

It understands a few other things:

| Type | What happens |
| --- | --- |
| `yt` then `Tab` | Searches YouTube. `gh` does the same for GitHub, and you can add your own keywords. |
| `>` | Lists commands. See below. |
| `@tabs`, `@bookmarks`, `@history` | Searches only that place. |
| `25m`, `1h30m`, `90s` | Starts a countdown that shows on every new tab, with a notification at the end. |
| `12*8+5`, `20% of 350` | Shows the answer. `Enter` copies it. |
| `5 km to mi`, `100 f in c` | Converts it. Indonesian unit names work too: `2 jam ke menit`. |

Before you type anything, the list offers the link you just copied, the tabs you closed last and your recent history. Picking an open tab switches to it instead of opening the page twice.

### Commands

| Command | What it does |
| --- | --- |
| `>save Work` | Saves the open tabs as a workspace called *Work*. |
| `>work` | Opens that workspace again, in its own tab group. |
| `>dup` | Closes duplicate tabs. Pinned tabs are left alone. |
| `>mute`, `>pin` | Mutes a tab that's playing, or pins one by name. |
| `>layout` | Changes how the page is arranged. |
| `>panda` | Switches to that animal. Any of the ten will do. |
| `>fireworks`, `>snow`, `>rain` | Changes the scene, just for fun. |
| `>downloads`, `>extensions` | Opens the browser's own pages. |

You don't need the exact words: a few letters narrow the list down.

### Your own keywords

Add keywords in **Settings → Search → Keywords**. Put `%s` in the address where the search text belongs:

```
en.wikipedia.org/wiki/Special:Search/%s
```

Without `%s`, the keyword fills in the address for you to open.

## Make it yours

Everything is in **Settings**, behind the gear in the bottom-right corner. Changes show right away, and **Hold to peek** hides the window so you can look at the page.

### Six layouts

| Classic | Aligned |
| :---: | :---: |
| <img src="docs/screenshots/classic.png" alt="Classic layout" width="420" /> | <img src="docs/screenshots/aligned.png" alt="Aligned layout" width="420" /> |
| Centred, with shortcuts wherever you put them. | Greeting, search bar and shortcuts on the same edges. |
| **Dock** | **Pixel clock** |
| <img src="docs/screenshots/dock.png" alt="Dock layout" width="420" /> | <img src="docs/screenshots/clock.png" alt="Pixel clock layout" width="420" /> |
| Shortcuts in a glass dock at the bottom. | The time, built from the same cells as the animals. |
| **Panel** | **Side** |
| <img src="docs/screenshots/panel.png" alt="Panel layout" width="420" /> | <img src="docs/screenshots/side.png" alt="Side layout" width="420" /> |
| Everything on one pane of glass. | A big greeting on the left, room for animals on the right. |

### Shortcuts

Click **+** to add a site, and right-click a tile to edit or delete it. You can have up to 24, each with the site's icon, an emoji, some text or your own image. In Classic you also choose the tiles' shape, size, colour and position; the other layouts handle most of that for you.

### The rest

| Page | What you can change |
| --- | --- |
| **General** | Your name, 12 or 24-hour clock, the tab's icon and title, weather, backup |
| **Search** | Search engine, what gets suggested, commands, timers, keywords |
| **Animals** | Which animal, how many, how they move, how they react |
| **Look** | Layout, animal size and depth, pixel size, trails, sky, seasons, glass |
| **Shortcuts** | Your sites, workspaces, tiles and labels |
| **Guide** | Every feature explained, with a *Try it* button on many of them |

Press `?` on the page to jump to the Guide.

Settings sync through your browser account where sync is on. Uploaded images stay on the device, and a backup file carries both.

<details>
<summary><b>All the keys</b></summary>

| Key | Action |
| --- | --- |
| `/` or `⌘K` / `Ctrl+K` | Go to the search bar. `⌘K` works from Settings too. |
| `↑` `↓` then `Enter` | Pick a suggestion |
| `Tab` | Use a keyword, or complete an `@` place |
| `Backspace` | In an empty site search, bring the keyword back |
| `Esc` | Close the suggestions or Settings. Press again to leave the search bar. |
| `1` to `9`, `0` | Switch animal |
| `?` | Open the Guide |

</details>

## Privacy

No tracking, no analytics, no ads, no server of ours. Satwa talks to the internet for two reasons:

- **Search suggestions.** What you type goes to the engine you picked (Google by default), without cookies. Turn off **Search engine suggestions** and it stops.
- **Weather, if you turn it on.** Your city's name goes to [Open-Meteo](https://open-meteo.com) to find its coordinates, then the coordinates go back for the forecast. Satwa never reads your location.

Your tabs, bookmarks, history and most visited sites are read on your device to fill in suggestions, and are never sent anywhere. The clipboard is read only when the list opens with nothing typed.

<details>
<summary><b>Why each permission is there</b></summary>

| Permission | Used for |
| --- | --- |
| `storage` | Keeping your settings |
| `search` | Searching with your browser's default engine |
| `favicon` | Site icons on shortcuts and suggestions |
| `history` | Suggesting pages you've visited. Satwa also removes its own page from your history so it doesn't pile up there. |
| `tabs` | Finding, switching to, closing, muting and pinning tabs |
| `tabGroups` | Naming the group a workspace opens in |
| `sessions` | Reopening tabs you closed |
| `bookmarks` | Suggesting bookmarks. They are never changed. |
| `topSites` | Offering your most visited sites as first shortcuts |
| `clipboardRead` | Offering the link you copied |
| `alarms`, `notifications` | Telling you when a timer ends |
| Google, Brave, DuckDuckGo, Bing | Search suggestions, only from the engine in use |
| Open-Meteo | Weather, only when it's on |

</details>

## If something's off

**The old new tab page still shows.** Check that Satwa is on in `chrome://extensions`, and turn off any other new tab extension. Only one can win.

**"Manifest file is missing or unreadable".** You picked the wrong folder. Choose the one with `manifest.json` directly inside.

**Satwa vanished.** Its folder was probably moved, renamed or deleted. Load it again from where it is now.

**The address bar shows a long `chrome-extension://` address.** Browsers reserve the cursor for the address bar on a new tab, so Satwa reloads itself once to claim it. Turn off **Settings → Search → Cursor in the search bar** if you'd rather have an empty address bar.

**It's choppy.** Lower *Density*, turn off *Foreground blur*, or raise *Cell size*. Less *Frost* helps too.

**The animals are slow.** Your system may have *Reduce motion* on. Satwa respects it.

## Hack on it

Plain HTML, CSS and JavaScript: no framework, no build step. Edit a file, click ↻ on the extensions page and open a new tab. You can also open `newtab.html` directly for quick visual work, without the browser features.

```
satwa/
├── newtab.html       the page
├── newtab.css        glass, layouts, settings
├── newtab.js         animals, scene, search bar, settings
├── answers.js        sums and unit conversions
├── focus.js          puts the cursor in the search bar
├── background.js     timer notifications
├── manifest.json
├── icons/  fonts/
└── docs/screenshots/
```

There are no sprite files. Each animal is a function that says what colour, if any, belongs at a given point of its body, and the scene asks it for every cell on a `<canvas>` grid. Solid parts become pixels; wispy ones become characters.

**To add an animal,** add an entry to `ANIMALS` in `newtab.js` with an `id`, a `label`, its colours, how it moves, and `prep` and `sample` functions. Its portrait in Settings is drawn from the same code. The first ten get number keys.

Bugs and ideas are welcome in [Issues](https://github.com/ArtaHendraa/satwa/issues), and so are pull requests. A screenshot helps when the change is visible.

## License

[MIT](LICENSE). The bundled [Geist and Geist Mono](https://vercel.com/font) fonts are © Vercel, under the [SIL Open Font License 1.1](fonts/OFL.txt).
