# Changelog

## 2026-12-15 · Live updates fixed, town lights at night
- Fixed "Reconnecting…": saved-game changes now arrive on the household's private live room, so furniture, money and the cart update live on both phones
- Street lamps, windows and light pools glow in town at night

## 2026-12-15 · Streets, buildings and nature (cinematic expansion, Phase 3 complete)
- Cars, a bus with its own bus stop, a delivery van and the Petal Post mail van on the roads; they stop for people and take turns at junctions
- Cyclists in the bike lane
- Street lights that brighten gradually at dusk, chimney smoke, OPEN signs, menu boards, flower boxes and doors that open as people come and go
- Neighbours queue at shop and café counters
- Falling leaves and petals, fish in the pond, trees swaying in stormy weather, and December wreaths and fairy lights

## 2026-12-15 · Weather, light and neighbour life (cinematic expansion, Phase 3 part 1)
- Rain, snow (in winter), petals and drifting cloud shadows over the whole town, with puddles and splashes
- Warm sunrise, golden-hour and sunset light
- Umbrellas for you, PS and the neighbours in the rain
- Neighbours carry shopping bags and coffee, eat at restaurants, chat with each other, wave at you, notice new outfits, remember favours and celebrate birthdays
- Shopkeepers welcome regulars back


## 2026-12-15 · Bedtime, scene changes and scene fixes (cinematic expansion, Phase 2 complete)
- You sink under the covers when getting into bed, and slide out and stretch when you wake
- The camera eases in toward you before the fade when entering shops, homes and the Bloom Mart
- Fix: sitting together on the picnic blanket, swing, town benches and café tables no longer hides one of your faces
- Fix: arriving on a trip, you now stand side by side facing the camera


## 2026-12-15 · Poses, held items, hair and clothing (cinematic expansion, Phase 2 part 2)
- Arms act out hugs, kisses, cuddles, head pats, cheek squishes, tickles, dancing, flowers, snacks and selfies
- Holding hands: your hands actually meet, standing and walking
- Piggyback: arms and legs line up between carrier and rider
- Eating, sipping drinks at movie night, stirring while cooking, a shopping bag in your hand, hands on the cart handle, pedalling on bikes
- Hair and skirts move with walking and settle when you stop


## 2026-12-15 · Character motion and interaction fixes (cinematic expansion, Phase 2 part 1)
- Fix: Alex and PS no longer vanish during hugs, kisses, dances and other interactions on a computer
- Fix: during interactions you stand side by side and face each other, instead of one of you hiding the other
- Fix: when PS is offline she waits for you instead of wandering off to nap mid-hug
- Walking and running steps now keep pace with movement, ease in and out, and stop when you walk into a wall
- Short turns, weight shifting while standing, small head movements and glances toward your partner, each person blinking at their own pace, and stronger blushing in romantic moments
- Sitting down and standing up glide instead of jumping


## 2026-12-15 · First-person Bloom Mart (cinematic expansion, Phase 1)
- Walking into Bloom Mart switches to a first-person view: sliding glass doors with a chime, banners, neighbours browsing, and a basket or a cart to pick
- No walking inside the store: tap the hanging aisle tabs, the arrows or swipe to move between 13 sections with a sliding camera
- All 31 products have their own drawn packaging, price tags and deal stickers. Reach for one to see it up close (price, recipes, what you have at home), turn it around, choose Single or Pack of 3 and drop it in your basket, or put it back
- Fridge doors and a freezer lid that open with mist and condensation, a produce bag and weighing scale with a printed sticker, and a bakery case with tongs and a paper bag
- Your basket or cart visibly fills up; the cart is still shared, and you're told when your partner adds something
- Checkout with a moving belt, scanner light and beep, a price screen, bagging, Bloom Coin payment, a printed receipt and bags handed to you, with Mina at the till when she's working (or a self-checkout). Quick checkout pays in one tap
- Your partner sees you walking the store with your cart in the shared world
- Fix: the "Follow" and "Hold hands" interactions now end after 30 seconds or when you move, never chase each other, and the partner's movement is smoother and closer to real time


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
