# Changelog

## 2026-12-15 · Online with Supabase and GitHub Pages
- The game runs on its own website (GitHub Pages) with a private Supabase backend; no Claude session is needed
- Animated welcome screen: the cottage with glowing windows and chimney smoke, Lucky and Kotchie, drifting clouds, butterflies, falling petals and gentle music (made in the browser, starts after your first tap, with an on/off button)
- Sign in with email and password (Remember Me, Forgot Password, set a new password, Sign out). Your account decides whether you play Alex or PS. Public sign-up is off
- All progress saves to Supabase: the game's existing "collection/id" documents in one table, and money, love and the pantry in an append-only ledger. The database refuses overspending, double purchases and double rewards, even when both of you buy at the same moment
- Row Level Security on every table, a private live room (Realtime Authorization) and private storage, all limited to your household
- Live play over Supabase Realtime: who's online, walking (throttled, and only sent while the other is online), sitting, sleeping, outfits, hearts and love interactions; furniture, coins, carts, letters, businesses and everything else update live
- Reconnects by itself and catches up on anything missed; a small label shows Saved, Saving, Reconnecting or Offline
- Daily backup to private storage (14 days kept), download a backup, restore a cloud backup, and "Move in our progress" from the earlier Claude version's save file
- Installable app (PWA): manifest, icons, iPhone and iPad launch screens, offline start, and an "A new version is ready" Update button after each deploy
- Removed everything that only worked inside Claude (its database, live room and page metadata)

## 2026-12-14 · Optimization and stability
- See CHECKLIST.md (frame loop protection, safe saving, viewport culling, graphics quality setting, layout fixes)

## Earlier
- Phases 1 to 8 (Build Mode, outside world, groceries and cooking, shopping, parks and pets, town life, destinations and events, businesses and homes), Scrapbook, Surprise Mode, more destinations, main home
