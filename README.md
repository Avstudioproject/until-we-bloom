# Until We Bloom

*The little life we've always dreamed of.*

A cozy, private two-player life sim for Alex and PS. You share a pastel isometric cottage with Lucky and
Kotchie, decorate it, cook, shop, travel around Bloom Valley, run little businesses and keep a scrapbook,
together and live, from anywhere.

**Play:** https://avstudioproject.github.io/until-we-bloom/ (sign in with your own account)

## How it's built
- Plain HTML, CSS and JavaScript (its own SVG isometric engine, no framework), hosted on GitHub Pages
- Supabase for accounts (Auth), saves (Postgres with Row Level Security), live play (Realtime) and backups (private Storage)
- Installable as an app (PWA) on iPhone, iPad, Android and computers

## Setting it up
Follow **[SETUP.md](SETUP.md)**. It walks through every step (about 30 to 45 minutes, once).

## Folders
| Path | What it is |
|---|---|
| `index.html`, `css/`, `js/`, `vendor/`, `icons/` | the game |
| `js/supabase-config.js` | your Supabase Project URL and publishable key (the only file you edit) |
| `js/cloud.js`, `js/store.js`, `js/net.js` | sign-in, saving and live play |
| `js/welcome.js`, `js/account.js`, `js/music.js`, `js/pwa.js` | welcome screen, account and backups, music, app install and updates |
| `manifest.webmanifest`, `service-worker.js` | installable app |
| `supabase/migrations/` | the database (run once in the SQL Editor) |
| `supabase/setup/create_household.sql` | links your two accounts to Alex and PS |
| `.github/workflows/` | automatic deploy to GitHub Pages, and an optional keep-awake ping |
| `CHECKLIST.md`, `CHANGELOG.md` | development checklist and history |

## Privacy
No passwords or secret keys are in this repository. The publishable key in `js/supabase-config.js` is meant
to be public; the database only shows anything to Alex and PS after they sign in. Never commit save files
or backups (they hold your letters); `.gitignore` blocks `.json` files for that reason.
