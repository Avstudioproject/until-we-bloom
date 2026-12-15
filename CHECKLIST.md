# Until We Bloom: development checklist

Last updated: 15 December 2026 (Cinematic expansion, Phase 3 complete: streets, buildings and nature)

## Previously completed
- Isometric dollhouse home: bedroom, living room, kitchen, dining area, porch, backyard
- Movement: WASD/arrows, Shift to run, tap/click to walk, phone joystick, pinch and wheel zoom, pathfinding, collision, depth sorting
- Alex, PS, Lucky and Kotchie; pups with their own routines (naps, food, fetch, butterflies)
- Couple interactions wheel (18 interactions, 2 unlocked by love level), hold hands, follow, piggyback, selfie
- Love Garden, letters (mailbox), fridge notes, story/memory book, moving-in scene
- Love bar and love levels with unlocks, household level, Bloom Coins (shared wallet, savings, goals, history)
- Daily and weekly activities, pantry with instant grocery delivery
- Movie night (4 films, snacks, blanket, cuddling, falling asleep)
- Bedtime (pajamas, sides, positions, goodnight kiss, whisper, hold hands, steal the blanket, morning message, sunrise)
- Day and night from the real clock, daily weather, fireflies, stargazing (love level 5)

## Newly implemented (Phase 1: Build Mode)
- Hammer button beside the bottom-right controls; smooth zoom-out; subtle grid; normal controls paused and restored
- Select any furniture (original or bought): highlight plus floating actions
- Original furniture: move, turn (faces the other wall), tint (6 colourways), store (decorative pieces only); essential pieces (bed, sofa, TV, fridge, dining set, wardrobe, fireplace, coffee table, bench, doghouse, bowl, mailbox, pup bed) can't be removed
- Bought furniture: move, turn 4 ways, 4 colours, copy, store, sell for 75%
- Drag and drop, tap-to-place, quarter-tile snapping, green/red previews with reasons, purchase confirmation, undo and redo
- Rules: no overlaps, doorways kept clear, nobody trapped, every important spot stays reachable; small decorations sit on tables, counters, nightstands and shelves; art, frames, curtains, clocks, string lights and hanging plants go on back walls
- Interactions move and turn with furniture (sleep, sit, movie night, pup nap spots, feeding, baking)
- 93-item catalog in 7 categories and 10 collections, illustrated thumbnails, search, filters, collection filter, price sorting, wishlist, owned, recent, cart, gifts for each other
- Rooms: wallpaper and flooring per room, lighting tint and brightness, opening partition walls, building a bathroom
- Working new furniture: beds, seats, swings, wardrobes, vanity, fridge, stove, sinks/showers/baths, lamps, TV, fireplace, record player, console, coffee machine, microwave, pet beds, pet bowls, photo frames (ready for the Scrapbook)
- Camera: closer zoom (up to 2.8×) while keeping the dollhouse view
- Environment: contact shadows under furniture, fabric seams and throw pillows on new sofas and beds, hanging plants, swaying grass, birds flying over and pecking on the lawn (they flutter off when you come near)

## Newly implemented (Phase 2: Outside World Foundation)
- Front lawn and property fence with a working front gate (opens and closes when anyone walks up), a stone path from the porch, a mailbox by the gate (opens your mailbox) and street lights; the house, yard and all furniture stay where they were
- Bloom Valley around the house: Main Street, Maple Road and Blossom Avenue with dashed centre lines, sidewalks, pedestrian crossings, a bicycle lane, street lights that glow at night, trees, flower beds and fences
- Public garden with a stream, a small bridge, the duck pond, flower beds and benches you can sit on (your partner joins you when offline)
- Neighbourhood buildings that face the camera: Bloom Mart (opening soon), Special Delicakes vacant storefront with a For Sale sign, and four neighbour houses; windows light up at night
- One shared world: the camera follows you anywhere, collision and pathfinding cover the whole town, and the partner's live position works outside too
- Six neighbours (simulated, not online players): Hana the florist, Mr. Bramble and his corgi Biscuit, Mina the Bloom Mart cashier, Jun the mail carrier, Grandma Mei and Ollie. Each has a look, personality, job and morning/midday/evening routine; they go home at night, keep it short in the rain, sit on benches, and chat with you (friendship grows with each chat)
- World map (map button beside the hammer): your position, your partner's when online, neighbours, places with notes, locked destinations, a yellow marker, an edge arrow when the marker is off-screen, Show the way, Walk there, Return home and Find my partner
- Lucky and Kotchie stay on the property: they follow you to the gate and wait there
- Build Mode stays limited to your own property (house, porch, yard and the new front lawn)

## Newly implemented (Phase 3: Groceries and Cooking)
- Bloom Mart is open: walk in through its door on Blossom Avenue (a soft fade into the store's own area of the shared world) and back out the same way
- Inside: 11 sections (fruits & vegetables, meat & seafood, eggs & dairy, bread & pastries, rice & pasta, baking, coffee & beverages, ice cream & desserts, snacks & chocolates, pet food & supplies, household), hanging aisle signs, fridges, crates, shelves stocked with little products, a cart corral and a checkout counter
- Take a cart and push it; it fills up as you shop. Pick products off shelves, adjust quantities, see prices and the running total in the cart chip at the top
- Shared cart: both of you add to and remove from the same cart
- Three weekly deals (25% off) marked on the shelves
- "Sneak a treat into the cart" in the snack aisle
- Mina works the checkout during the day (she walks in and out through the door); at night it's a self-checkout
- Paying writes the coins and groceries as one record with a fixed id, so a double tap or two devices paying the same cart at once charges once; a paper receipt is shown and saved
- Groceries go straight into the shared fridge and pantry; you carry the bags home and they're "put away" when you step onto your property
- Instant delivery stays in the pantry as an optional convenience
- Every product has a use: recipes, coffee/tea/cocoa for two, ready-to-share snacks, pup treats (given when you pet the pups), bubble soap (used when freshening up)
- Cooking together at the stove: 14 recipes (cookies, pancakes, omelette, salad, sandwiches, pasta, fried rice, stew, salmon dinner, apple crumble, shortcake, coffee, tea, cocoa), some unlocked by household level; ingredients are used from the real pantry
- Mini-games: chop (tap on the green marks), stir (tap fast), fry and bake (stop the heat in the golden zone; too late burns it), brew, plate (choose a garnish); 1 to 3 stars
- PS helps (heats the stove / watches the heat) and comes to the kitchen when offline; a "Throw flour" button starts a flour fight
- Burnt food becomes a "slightly burnt surprise"
- Secret recipes: a perfect batch of pancakes reveals Heart pancakes, a perfect pasta reveals Love-heart pasta
- Dishes go into the pantry: serve them at the dining table (eat together, then feed each other a bite) or sell them for coins

## Newly implemented (Phase 4: Shopping and Customization)
- A new shopping row at the south end of Blossom Avenue, with sidewalks, street lights and trees; the town map grew to match
- Cozy Corner furniture store (walk in through its door): three decorated display rooms (strawberry bedroom, cloud living room, dining nook with a swing) built from the real catalog, a catalog kiosk with all 93 items, and Ivy the decorator at the counter
- Look at any display piece up close: big preview, colours, price, "Buy & deliver home" (optionally gift-wrapped for your partner) and wishlist
- Furniture bought at Cozy Corner uses the same catalog, prices, fixed-id charge and storage as Build Mode: it appears under Build Mode → Owned, ready to place without paying again
- Bloom Boutique clothing store: five racks (tops & sweaters; bottoms & dresses; shoes & accessories; formal, pajamas & swimwear; couple sets), a mirror, a fitting room and Coco the stylist
- 33 clothing items: tees, hoodies, sweaters, plaid shirt, cardigan, trousers, jeans, skirts, dresses, shoes, a bow, cap, beanie, flower clip, flower crown, heart clip, a navy suit, a rose gown, starry pajamas, beach swimwear, and three matching couple sets
- New accessories drawn on the characters in every walking direction (bow, cap, beanie, flower clip, flower crown, heart clip)
- Try things on (your character wears them right away), see the whole look in the fitting room, buy the look, or gift any piece to your partner; couple sets give one to each of you (+10 love)
- Home wardrobe (the bedroom wardrobe and any wardrobe you buy): live preview, your original outfits, every piece of clothing you own to mix and match, three saved looks, pajamas, take off accessories, and gifts to unwrap (+20 love)
- Outfits, saved looks and pajamas are kept together in one record per person, so changing one never overwrites another; your partner sees what you're wearing
- Neighbours now go in and out of shops through the front doors (Hana does her grocery shopping inside Bloom Mart, Ivy and Coco work their counters)

## Newly implemented (Phase 5: Parks, Pets, Flowers)
- Buttercup Park: the public garden grew into a full park south of the stream, with gravel paths, Petal Lane in from Main Street, two new benches, lamps, trees, buttercups and park signs
- Swings (sit together, +8 love when you're both on them), a picnic blanket and basket, a heart photo arch, and three ducks that swim around the pond
- Picnic date: bring a meal you cooked or a snack from the pantry (it's used up), sit on the blanket together, +50 love as a date (once every 3 hours)
- Feed the ducks with bread from Bloom Mart (they paddle over; +6 love)
- Six wildflower patches: pick each one once a day (3 wildflowers), shared by both of you so nothing is picked twice
- Couple photos at the heart arch: your outfits, PS when she's with you, and the pups (in their gear) are saved to "Our photos" in the menu, ready for the Scrapbook
- Dog walks: take Kotchie and Lucky for a walk at the gate or from the new pup menu; they follow on pink leashes anywhere in town, come into the park, Hana's Blooms and Pawprint Pets, and wait by the door at other shops; the walk ends when you come home
- Walks are shared: if PS is walking them and she's online, the pups follow her on your screen too
- Fetch in the park with either pup (a frisbee goes further and earns more love)
- Hana's Blooms flower shop (Hana works the counter): flower buckets, a wrapping table, a seed rack and a garden shelf
- Bouquet maker: up to 9 stems from 8 flowers plus your own wildflowers, 4 papers, 4 ribbons, a card message, live preview
- Send a bouquet: it arrives in your partner's mailbox (mailbox flag + notice); opening it gives love and the bouquet can go in the vase on the round table at home; or keep a bouquet for the vase yourself
- Seeds: spare seed packet (plant one more everyday flower after the daily seed), and four rare varieties drawn in the Love Garden (peony, bluebell, moonflower, rainbow rose)
- Garden supplies: plant food (feed the Love Garden once a day from the pantry: the flowers bloom bigger, +10 love), and planters/garden decor from the shared furniture catalog
- Pawprint Pets pet shop (Theo, a new neighbour, works the counter): food and treat packs, dental chews, toys (squeaky duck, plush bone, frisbee), pet furniture from the shared catalog, and a grooming tub
- Pet outfits and accessories drawn on the pups: 6 outfits (sweaters, hoodie, raincoat, tutu, cape), 4 neck pieces (bandanas, bow tie, bell), 5 head pieces (bow, flower crown, party hat, beanie, crown) and 5 collars; try on before buying; dress each pup separately; both of you see what they wear
- Grooming: bring the pups on a walk, 45 coins once a day, a bubble bath and a sparkle for the rest of the day (+15 love)
- Pup menu: walk, dress up, play with owned toys, give a chew, fed and groomed status
- Pantry has two new sections, "Flowers & garden" and "Pet supplies", each item with something to do (give wildflowers, feed the garden, give a chew, play with a toy)
- New weekly goals: 3 walks, 2 picnic dates
- The map, the routes and the place list now include Buttercup Park, Hana's Blooms and Pawprint Pets; they were removed from the "coming later" list

## Newly implemented (Phase 6: Town Life)
- Bloom Valley grew south: Main Street and Blossom Avenue continue past the park, with new sidewalks, crossings, street lights and trees, and a new Bloom Valley Square (paving, flower beds, four benches and a fountain where you can toss a coin and make a wish)
- Honeybun Bakery (Mabel): honey buns, cinnamon rolls, cupcakes, macarons, shortcake and croissants to take home, or a "Treat for two" at a table (+20 love, once every 2 hours)
- Bloom and Brew Café (Rosa): drinks to go, or a coffee date with a drink each and something to share (+25 love)
- Luna Trattoria (Marco) and Sakura Noodle Bar (Kenji): sit down together, choose a dish each and an optional dessert, the food arrives at your table; a dinner date (+50 love, once every 3 hours)
- Treats from the bakery and café go into the pantry's "Ready to share" list and can be brought on a picnic
- Moonlight Cinema (Nico): choose one of four films, tickets and snacks, sit in the middle seats together, the lights go down and the film plays on the big screen with your reactions; +40 love; leaving your seat ends the film
- Bloom Valley Bank (Mr. Penny): deposit and withdraw from your shared savings, collect weekly interest (2%, up to 150, once a week), see savings goals
- Bloom Realty (Priya): four homes for sale with pictures and prices; choose a dream home together and it becomes a shared savings goal with a progress bar. Buying is not offered yet (said plainly)
- Special Delicakes storefront: walk inside your future bakery (still empty) and pin ideas together on a shared dream board; owning it is not offered yet (said plainly)
- Seven new neighbours with daily routines (Mabel, Rosa, Marco, Kenji, Nico, Mr. Penny, Priya); older neighbours now visit the bakery, café, cinema, trattoria and noodle bar too
- Friendship levels (New neighbour → Best friend): chats count 1 point, favours 3; shopkeepers who are your friends (3 hearts) give 10% off at the new counters
- Daily favours: every neighbour asks for one small thing a day (rotating); bring it and talk to them to hand it over for Bloom Coins and friendship (once per neighbour per day)
- New "Neighbours" panel in the menu: level, hearts, where each neighbour is right now, today's favour, and a Find button
- New weekly goals: 2 dinner dates, a film at the cinema
- Map: the south blocks, the square and all new places, with routes; "coming later" now lists buying homes and owning businesses
- Interiors are placed far apart so you can never see one room from another; route-finding was made faster for the bigger town

## Newly implemented (Phase 7: Destinations, Travel, Events)
- Petal Train Station at the south end of Main Street: platform, canopy, ticket kiosk, a parked Petal Express, benches and a clock
- Travel by train with a little train-ride scene: tickets for both of you (16 to 24 Bloom Coins), free ride home; PS comes along (or joins herself when online), and the pups come too when you are walking them
- A train-line map of everywhere the train goes, plus the stops that are not built yet (listed as coming later; the train does not go there)
- Peach Beach: seashells to find (once per shell per day, shared), a sandcastle you build in three steps together (+15 love), ice cream cart, beach towels to watch the waves (+30 love), paddling, a lifeguard tower, palms and a photo sign
- Whispering Lake: a rowboat ride around the lake together (+30 love), fishing from the dock (a quick reaction game, six kinds of fish, a catch log, small coin rewards; every fish is let go), a campfire with marshmallows (+20 love), willows, lily pads and a photo sign
- Strawberry Farm: six strawberry rows to pick (2 baskets each, once a day, shared), a red barn, an animal pen with a goat, bunnies and hens to pet, a farm stand with cheaper eggs, milk, strawberries, carrots and lettuce, sunflowers and a photo sign
- Starlight Carnival (open 4 pm to 11 pm): a turning Ferris wheel with a view from the top (+40 love), a carousel (+10), ring toss (land 2 of 3 rings to win a plush, one prize a day, delivered to Build Mode storage), cotton candy and string lights
- Photos at every destination are saved to "Our photos" with the place's name
- Bloom Bikes: a rack in Buttercup Park sells a matching pair (250, once). Ride outdoors in town and at destinations at almost twice walking speed; the bikes are parked automatically at the gate, at shop doors and on the train; PS rides along when she's with you
- Events, set by the real calendar: Winter Festival in Bloom Valley Square (December to 6 January: a big tree you light together once a day for +20 love, a hot cocoa stand), the Weekend Farmers Market (Saturday and Sunday 8 am to 2 pm: produce and seed stalls at 25% off), Starlight Carnival evenings, and your anniversary and both birthdays (a banner in the square and fireworks after dark)
- An Events panel in the menu: what's happening now and what's coming up, with dates and countdowns
- New items: seashells, cotton candy. New weekly goal: take the train somewhere together
- The town map now includes the station; the "coming later" list was updated
- New menu entries: Events, Bloom Bikes

## Newly implemented (Phase 8: Businesses, Homes, Moving)
- Special Delicakes can be bought (3,000 Bloom Coins, from your wallet and then savings, charged once). It turns into a real bakery: a display case that shows your stock, an oven, an OPEN/CLOSED sign, two tables and flowers; the dream board stays
- Sweet Scoops: buy the corner lot (2,000) and it becomes your ice cream parlour, with its own interior, display case, sign and three tables; the building outside changes to match
- Running a business: bake (or churn) batches from real pantry ingredients (4 products each, 6 to 10 pieces a batch), turn the sign to Open, and neighbours buy about 3 to 4 pieces an hour during opening hours (bakery 8:00 to 20:00, ice cream 11:00 to 21:00), even while you're away. Sales are worked out from the time that passed, so nothing is lost when the game is closed
- Earnings wait in a shared till; collecting is done once per collection (two devices can't double-collect). Sales today, all-time sales and stock are shown
- Buying a home: the four homes at Bloom Realty can be bought (wallet first, then savings; charged once; the matching dream-home savings goal is removed). +100 love the first time
- Each bought home has its own interior with a built-in bed and a window seat; visit it from the listing at Bloom Realty, and leave back to Bloom Realty
- Moving day: send furniture from Build Mode storage to a bought home (the movers lay it out), or send it back to storage. To move something from your cottage, store it in Build Mode first. Things in another home no longer show in Build Mode storage
- Your cottage stays your main home (bedtime, cooking, the garden and Build Mode all stay there)

## Newly implemented (Scrapbook and Surprise Mode)
- Scrapbook (menu → Scrapbook): a cover with your names, the day you got together and totals, then one page per month that fills itself with your photos and the moments you shared (dates, trips, the Ferris wheel, new homes, your businesses, bouquets, found surprises and more)
- On each page: add stickers, write a note (both shared), caption any photo, and hang a photo in any photo frame on your walls at home (the frame shows the picture)
- Surprise Mode (menu → Surprise Mode): plan a hidden love note, a wrapped present (with a treat from the pantry inside), decorations in the living room, a candlelit dinner or breakfast in bed, and choose where to hide notes and presents
- A surprise waits at home, with a little glow only for the person it's for. When they walk over to it on their own device it opens with confetti, the note, the treat goes into the pantry and +40 love; the one who planned it is told when it's found
- Plans can be taken back before they're found (the treat returns to the pantry)

## Newly implemented (More destinations)
- Four new train stops, on the train map and in the Travel list: Evergreen Mountains (26), Botanical Gardens (18), Cloudberry Mall (14), Sunny Days Park (24)
- Evergreen Mountains (with the campground): hike to the lookout (+25), camp out under the stars by the tent (+30), the waterfall (+8), three wild berry bushes to pick once a day (berries go to the pantry as strawberries), a photo spot
- Botanical Gardens: greenhouse (+8), rose tunnel walk (+15), feed the koi (2 coins, +6), butterfly garden (+8), a gift shop with rare seeds at 10% off and planters from the furniture catalog, a photo spot
- Cloudberry Mall (the shopping district, under one roof): Cloud Nine Sweets (treats to the pantry), Glow Arcade claw machine (4 coins a try, one plush prize a day to Build Mode storage), photo booth (5 coins), Sparkle Keepsakes (bracelets 40, locket 60, star charms 30, each bought once, +15 love), a wishing fountain
- Sunny Days Park (open 10 am to 10 pm): roller coaster ride scene (12, +35), teacups (6, +10), bumper cars (6, +8), haunted house (8, +15), a photo spot
- Every love reward has a cooldown, keepsakes and the daily claw prize use fixed ledger ids so they can't be bought or won twice
- The "coming later" list is now empty on the train map; the town map's list only mentions making a bought home your main home

## Online version: GitHub Pages + Supabase (December 2026)

### Implemented
- The game no longer depends on Claude. Claude's shared database and live room (the only two Claude-specific pieces, in store.js and net.js) were replaced with Supabase. The Claude page metadata was removed. Every other game file is unchanged except small hooks (who you play comes from your account; Settings gains Account and backup options)
- Supabase database (supabase/migrations/20261215000000_until_we_bloom.sql):
  - households and household_members link each account to Alex ("you") or PS ("her")
  - docs holds every game document as "collection/id" with its JSON unchanged (furniture, layout, outfits, clothes, homes, businesses, carts, pets, garden, letters, fridge notes, scrapbook, photos, Surprise Mode, goals and so on). It has versioning and server-side timestamps
  - ledger is append-only: coins, savings, love, experience and the pantry. A database trigger with a per-household lock refuses overspending of coins, savings or pantry items, and the primary key stops duplicate purchases and rewards
  - import_part moves a save in (empty household only, or replace after a backup)
  - Row Level Security on every table, no hard deletes (tombstones), narrowed privileges, a private Realtime room per household (Realtime Authorization policies) and a private storage bucket per household
- Sign-in: email and password, Remember Me (session in this browser, or only until it closes), Forgot Password (email link), choosing a new password, persistent sessions, Sign out, a clear message for accounts that aren't in the household. Public sign-up is turned off in the dashboard (SETUP.md step 4). No passwords or secret keys in any file
- Animated welcome screen: the cottage with glowing windows and chimney smoke, Lucky and Kotchie, drifting clouds, three butterflies, falling petals, gentle music generated in the browser (starts after the first tap, with an on/off switch), the "Welcome Home ♡" card. Portrait and landscape layouts
- Saving and live play:
  - changes show at once and are undone if the cloud refuses them
  - document writes retry twice; ledger writes are never retried into a double charge
  - automatic catch-up after a dropped connection or returning to the app
  - a "Saved / Saving… / Reconnecting… / Offline" label
  - a warning before closing while a save is still on its way
- Live play: online status and slower state through Presence; walking positions as broadcasts (about 7 a second, and only while the other player is online); hearts and love interactions as broadcasts; everything else (furniture, coins, carts, letters, businesses, homes) through database change events
- Backups: a daily backup to private storage (14 kept), download a backup, restore a cloud backup (today's state is saved first), and "Move in our progress" for the save file from the Claude version. The Claude version now has "Download our save for the new website" in Settings
- Installable app: manifest, icons (192, 512, maskable, Apple touch, SVG), iPhone and iPad launch screens, a service worker that caches one version at a time, an offline start, and an "A new version is ready" Update button. The deploy workflow stamps each version. All paths are relative, so they work under /until-we-bloom/
- GitHub: deploy workflow (Pages via Actions, with a secret-key check), an optional keep-awake workflow (free projects pause after a week unused), .gitignore (blocks save and backup files), README, SETUP (13 steps), CHANGELOG

### Tested (automated, in this cloud workspace)
- Real Postgres 16 with stand-ins for Supabase's auth, realtime and storage schemas (tests/sql_test.sh): the migration runs twice cleanly, the household setup runs twice cleanly, and members can read and write their own household. Also checked:
  - strangers and signed-out visitors see nothing and can't write
  - hard deletes are refused
  - overspending coins, savings or pantry items is refused
  - a duplicate id is refused, while a retry of the same purchase is quietly ignored
  - ledger rows can't be changed or deleted
  - import only into an empty household; restore replaces
  - the live room and storage are limited to your own household
  - two truly simultaneous purchases from two connections: one goes through, one is refused
- Two separate browser profiles (like two devices, one desktop and one phone-sized with touch), against a stand-in Supabase server that applies the same rules (tests/t_two_players.py). All 21 checks pass:
  - each account plays its own character, sees the other online, and walking syncs
  - both move at the same time
  - a heart reaches the other player; outfit, furniture, shared balance and shopping cart sync
  - a simultaneous overspend is refused once
  - progress made while the other is offline is there later on a new device
  - a dropped connection reconnects and catches up
  - daily backup, moving in a save (with a backup first), the other player told to reload, and sign out
- Sign-in (tests/t_auth.py, t_welcome.py): a wrong password gets a clear message, Remember Me on and off both behave, and Forgot Password, the new-password screen (too short refused) and the new password on another device all work. An account outside the household is turned away
- Installable app (tests/t_pwa.py), served from an /until-we-bloom/ folder: no missing files, manifest and icons, the service worker installs and caches 54 files, it opens offline, a new version is offered and Update switches cleanly, and without keys it shows the "Almost ready" note
- The real Supabase JavaScript library (2.120.0) has every method the game calls with these arguments (checked in a browser)
- The local test mode (no Supabase) still passes the earlier game tests (bedtime, Build Mode, cooking, groceries, park, carnival, businesses, Surprise Mode, main home, shopping, stability)

### Not tested yet (needs your accounts or real devices)
- Not yet tested against a real Supabase project: the real Auth, Realtime and Storage servers, and real email delivery for password resets. That needs your project (SETUP.md steps 1 to 7)
- Not yet tested on the live address https://avstudioproject.github.io/until-we-bloom/ (not deployed yet: this session has no GitHub access)
- Real two-device multiplayer between Alex and PS on the real site (SETUP.md step 13)
- Installing on a real iPhone, iPad and Android phone; launch screens on real devices; music on iOS after locking the phone

### Known limits
- When both players buy at the exact same moment, the database now settles it, and the second purchase is refused with "not enough coins"
- Free Supabase projects pause after about a week without use. The keep-awake workflow prevents that once its two variables are set; otherwise press Restore in Supabase
- Password-reset emails use Supabase's built-in email service, which allows only a few emails per hour
- Changes can't be saved while offline. You see "Offline" and the game says when something couldn't be saved; nothing is queued to overwrite newer changes later

## Optimization and stability audit (December 2026)

How it was tested: automated browser tests in headless Chromium (Playwright) on a 2-core cloud machine with software rendering (no graphics card), plus viewport, touch and slow-CPU emulation and code inspection. No real phones, tablets, Safari, Firefox or Edge were available, so nothing here claims to be tested on them.

### Problems found, causes and fixes (most severe first)
1. Crashes and data loss
- One error inside a frame stopped the game loop for good, so the game froze. Cause: the loop scheduled its next frame after the update, and nothing caught errors. Fix: errors are caught and reported, and the loop keeps running. If errors keep happening (4 in 15 s), a bar offers "Reload the game" (progress is saved) or "Keep playing"
- If the game files didn't finish loading, the screen stayed blank. Fix: after 15 s a message explains it and offers Try again
- A broken saved copy on the device was silently treated as empty, and the next save would have overwritten it. Fix: it is kept aside under its own name first, and a notice explains what happened
- Writes made in the first moments after opening could replace shared data that hadn't loaded yet. Fix: writes into a watched collection wait (up to 8 s) for it to load from the server
- A dropped connection silently stopped live updates for the rest of the session. Fix: each live connection reconnects by itself (2 s, then backing off to every 30 s)
- A save that failed because of a brief connection drop was lost. Fix: whole-document saves retry twice (safe, because they can't double-apply). Deletes retry too
- If the shared home didn't answer within 9 s, the game quietly switched to a separate copy on this device. Fix: a notice now says so and offers Try again
- Full or disabled device storage failed silently. Fix: a one-time notice explains it
2. Gameplay
- Two quick purchases (or one on a slow connection) could both pass the balance check and spend the same coins. Cause: the balance only updated when the database echoed the purchase back. Fix: purchases, savings and pantry checks count the device's own purchases that are still on their way. One-time rewards (fixed ids) are never paid twice, even if two taps arrive before the database answers
- Tapping the action button rapidly could run an action several times. Fix: one action per 0.35 s (6 rapid taps open one panel)
- When PS was offline and away from the cottage (for example in a bought home or at a destination), she could stand forever because she had no way to walk to the cottage bed. Fix: she naps in the main home's bed when she's in it, and otherwise goes straight to sleep
3. Multiplayer
- Position updates were sent every frame while walking (up to 60 a second). Fix: movement is sent at most 10 times a second (the other screen glides between updates), and sitting, sleeping, outfits and area changes go out at once. The latest state is always sent
- Which bed someone was sleeping in wasn't shared (added during the main home work and kept)
4. Movement and input
- On slow frames, steps of more than a tile could skip through thin walls, and very slow devices walked slower. Fix: time steps are capped at 0.15 s, and each move is split into small collision-checked steps; the ball's physics is split the same way. Measured: 2.47 tiles a second normally (design speed 2.5) and 2.05 to 2.15 with the CPU slowed 4×
- Keys, the joystick and touches stayed "held" after switching apps or locking the phone. Fix: all input is released when the page is hidden or loses focus, and your position is saved at that moment. Measured: no movement while hidden
5. Layout and layering
- On 320 px wide phones, the top-left and top-right HUD bars overlapped. Fix: a compact layout below 370 px
- Bottom buttons shrank to 34 px on small phones. Fix: they stay 40 px or larger
- Messages appeared behind open panels. Fix: one layering order (world, nav arrow, build tools, HUD, wheel, panels, messages, overlays, error bar); messages move to the top while a panel is open
- Without viewport-fit=cover, the safe-area insets for notches, Dynamic Island and gesture bars were always 0. Fix: added, so the existing safe-area padding now applies. Panels respect the safe areas too
- Added: no long-press menus or callouts on the game, no rubber-band scrolling, no whole-page pinch zoom on iOS (the game's own pinch zoom still works), no zoom-on-focus in text boxes (16 px on touch screens), and menus sized to the dynamic viewport height
6. Performance and memory
- The camera measured the screen's layout every frame, which forced a full layout each frame (about 20% of the frame time in the profile). Fix: the size is measured only when it changes (resize, rotation, keyboard, returning to the app)
- About 13,600 drawing elements and over 550 running animations were active everywhere in the world, even far off screen. Fix: viewport culling switches off furniture, buildings and ground pieces far outside the view (with a wide margin so nothing pops in). Near the cottage, about 3,500 ground pieces and 400 objects are off, and running animations dropped from about 550 to 120–390
- Every time someone walked past furniture, all ~640 objects were re-appended to the page to fix their layering. Fix: only the moving characters are re-slotted; depth sorting itself is unchanged
- The camera rewrote the view every frame even when it hadn't moved. Fix: only when it changes
- About 2 minutes of continuous walking, moving around the world and opening panels: memory stayed at 23.8 to 24.2 MB, the element count was stable, no timers were left running, and the effects layer didn't grow. Re-entering the home 4 times left walking speed and element count unchanged (no duplicate loops or listeners)
7. Graphics quality (new, in Settings)
- Auto, Low, Medium, High. Auto measures this device's real frame rate every 4 s and steps down after two slow readings, or up after four smooth ones. It starts a notch lower on devices that report 2 cores or 2 GB of memory
- Low calms the scenery animations (grass, leaves, water, twinkles, dust, curtains, fireflies, farm animals), halves the hearts and sparkles, turns off the frosted-glass blur behind the HUD, and culls closer to the screen edge. Medium calms half of them and turns off the blur. High is everything. Characters, pups and interaction feedback keep moving at every level, and nothing in the game is turned off
- Not applicable: the game is drawn as vector graphics (SVG), so there is no texture or render-resolution setting to lower

### Performance before and after (headless Chromium, 960×540, 2-core cloud machine, software rendering; frames a second and game-update time per frame)
| Place | Before | After, High | After, Low |
|---|---|---|---|
| Cottage, standing | 13.5 fps · 16.4 ms | 34.5 fps · 1.1 ms | 59.5 fps · 0.8 ms |
| Cottage, walking | 12.9 fps · 16.9 ms | 26.3 fps · 1.5 ms | 41.3 fps · 1.4 ms |
| Town, standing | 13.7 fps · 20.7 ms | 28.3 fps · 5.8 ms | 52.5 fps · 5.7 ms |
| Town, walking | 12.2 fps · 18.8 ms | 22.1 fps · 11.8 ms | 34.2 fps · 11.6 ms |
| Beach | 14.8 fps · 20.7 ms | 40.2 fps · 9.7 ms | 58.5 fps · 7.8 ms |
| Sunny Days Park | 23.4 fps · 15.6 ms | 56.3 fps · 7.9 ms | 59.8 fps · 7.5 ms |
- This machine has no graphics card, so absolute numbers are far below what a phone or computer with a GPU would show; the before/after comparison is the useful part. A browser trace while walking in town measured about 1 ms of game code per frame with no forced layouts; the rest of each frame is the browser drawing

### Devices and browsers
- Tested: headless Chromium (Playwright) only, with viewport emulation at 320×568, 360×800, 375×667, 390×844, 393×852, 412×915, 430×932, 768×1024, 1024×768, 1280×720, 1366×768, 1440×900, 1920×1080, 2560×1440 and landscape 568×320, 667×375, 844×390, 932×430 (no HUD overlap, nothing off screen, panels and menus scroll inside the screen); mobile emulation with touch and 2× pixel density (joystick, pinch zoom, tap to walk); 4× CPU slowdown
- Not tested (needs physical devices): iPhone and iPad Safari, iOS home-screen web app, Android Chrome and Samsung Internet, Android home-screen web app, lower-end Android phones, macOS Safari, Firefox, Edge, ultrawide monitors, real notches, camera cutouts and gesture bars, the on-screen keyboard, rotating a real device, real app switching and phone locking

### Features verified after the fixes (automated)
- Opening, loading saved progress, walking, running, joystick, tap to walk, pinch zoom, camera
- Bedtime and the morning message, sofa and sitting, pups (walks, fetch, feeding, leash), Love Garden, mailbox and notes
- Build Mode (buy, place, move, store, sell), shopping (Cozy Corner, boutique, try-on, gifts), groceries and cooking, eating together
- Town and neighbours, park and picnic, florist and pet shop, eateries, cinema, wishing fountain, bank, realty
- Train trips to all eight destinations and their activities, carnival prize, bikes
- Businesses (Delicakes, Sweet Scoops), buying a home, moving day, main home, scrapbook and Surprise Mode
- Error recovery, input release when hidden, single action per tap, no double spending, one-time rewards once, broken local save kept aside, no memory growth, no duplicate loops

### Not applicable
- Audio: the game has no music or sound effects yet, so there is nothing to fix there
- Installed app (PWA): the game has no web app manifest or service worker, so there's no offline cache that could serve an outdated version. Opening it from a home-screen bookmark works like a normal page. Making it a full installable app would be a new feature
- Logging in: the game uses the page's shared database and live room; there's no separate login screen

### Remaining known issues
- If both of you buy something at the exact same moment on two devices, each device checks the balance it knows, so the shared balance could briefly go below what both purchases needed. Spending then stops until coins are earned. A full fix needs the database to check balances itself
- Live play between two real devices (presence throttling, bed sharing, reconnecting) couldn't be tested here, because the live room only exists in the published page
- Frame rates on real phones are unknown until measured on them; Auto graphics adapts to whatever it measures

### Tests that need physical devices
- iPhone (small and Pro Max) and iPad in Safari: notch and Dynamic Island spacing, rotation, keyboard over the mailbox and notes, switching apps mid-walk, Auto graphics level chosen
- Android phone (including a low-end one) and tablet in Chrome and Samsung Internet: gesture bar spacing, camera cutout, joystick feel, frame rate
- Desktop Safari, Firefox and Edge: keyboard, mouse wheel zoom, Build Mode dragging
- Two devices together: walking side by side, buying at the same time, one device going offline and coming back

## Newly implemented (Main home)
- In a bought home, "Moving day & main home" lets either of you make it your main home (a shared record, so it's the same on both devices), with +30 love the first time. You can switch back to the cottage at any time, and nothing is sold or moved
- Return home on the map now walks you to your main home and lets you in (through Bloom Realty). From a train destination it tells you to take the train back first
- Every bought home now has a built-in kitchenette: Cook together opens the same cooking menu, PS comes to help, and dishes go to the shared pantry. Fridge notes and the pantry open from its fridge
- The built-in bed now has the full bedtime: pajamas, getting into bed, the In bed menu (goodnight kiss, whisper, morning message) and the Good morning screen when you get up. Heads show on the pillows
- When PS is offline and your main home is a bought home, she naps in its bed, and "Cuddle up with PS" joins her there
- Which bed you're in is now shared on two devices (this also covers beds bought in Build Mode), so the other screen shows you in the right bed
- A "Home ♥" sign hangs in your main home, Bloom Realty shows "Our main home" on its listing, and the town map no longer has a "coming later" list

## Newly implemented (Cinematic expansion, Phase 1: first-person Bloom Mart)
- Backup checkpoint before the work: git tag `checkpoint-before-phase1`
- Walking into Bloom Mart now switches to a first-person view of the store (new file `js/mart-fp.js`, fetched the first time you walk in and cached for offline play). If it can't be fetched (offline on a first visit), the old walk-around store still works
- No walking inside: the joystick, arrow-key walking and the action button are paused. You move by tapping the hanging aisle tabs, the ‹ › arrows, swiping left or right, or the arrow keys, with a sliding camera and a slower-moving back wall (parallax)
- Entrance: automatic glass doors slide open with a chime, banners, a "Fresh this week" sign, shelves seen through the doors, and two neighbours (Hana and Mr. Bramble, in the game's own character art) browsing. You pick a basket or a cart (a basket is taken for you if you skip it)
- 13 sections after the entrance: fresh fruits, fresh vegetables, meat and seafood, dairy and eggs, frozen and ice cream, bread and pastries, rice and pasta, baking, coffee and drinks, snacks and sweets, pet supplies, household, checkout. Every one of the 31 Bloom Mart products is in one section
- Every product has its own drawn package (no emoji): bags, boxes, bottles, cartons, trays, tubs and jars with "Bloom" labels, shadows, shelf price tags, and pink 25%-off stickers on this week's deals
- Reaching for a product: your hand (your own skin tone and sleeve colour) reaches in, the product comes up close. The close-up shows the price (with the deal), what it's for, recipes that use it, how many you have at home and in the cart, Single or Pack of 3 (same price per item), and a quantity. Drag the package to turn it around and see the back. Add drops it into your basket or cart; Put it back returns it to the shelf. You can also drag a product straight onto your basket
- Fridges: glass doors with frost, condensation drops and a handle; tap or drag to open (cold mist puffs out), and doors close when you leave the aisle. Products inside can only be taken with the door open
- Freezer: a sliding glass lid you drag or tap open, with cold mist
- Fresh produce: tap a crate to pick a piece into your produce bag, then tap the scale: the bag is weighed (kilograms count up), a price sticker prints, and it goes in the cart. Anything left in the bag goes into the cart when you walk away, so nothing is lost
- Bakery: slide the glass case open, tongs pick a pastry into a paper bag, then fold the bag to add it
- Snacks: "shh" still sneaks a treat into the cart (+3 love)
- The basket or cart in the corner fills up with the products you've added and shows the count and total; tap it to see and change the shared cart
- Shared cart: still the same shared record. When your partner adds or removes something you're told by name ("PS added Coffee × 1 to the cart")
- Checkout: unload items one by one or "Put everything on the belt". The belt moves, the scanner flashes and beeps, the screen lists each line and the total, items land in the bagging area. Pay shows once everything is scanned. Paying uses the same checkout as before (shared wallet, refuses overspending), then a receipt prints and two Bloom Mart bags are handed to you. Mina staffs the till when she's at work (she greets you and chats); otherwise it's a self-checkout kiosk. Quick checkout pays in one tap
- After paying, groceries are in the shared pantry, you earn the shopping XP as before, and you walk out carrying your bags
- In the shared world your character walks with the cart to the matching part of the store as you browse, so your partner sees you shopping (each of you has your own camera)
- Sounds are made in the browser and follow the music on/off button. Reduced motion is respected (animations are shortened)

## Newly implemented (Cinematic expansion, Phase 2 part 1: character motion and interaction fixes)
- Backup checkpoint before the work: git tag `checkpoint-before-phase2`
- Fixed: on a computer, Alex and PS disappeared for about 3 seconds during every couple interaction (hug, kiss, dance and the rest). The phone joystick's style shared a name with the characters' happy-face state and hid them. The joystick's styles now only apply to the joystick; the bottom-right buttons' style was scoped the same way
- Fixed: in couple interactions one of you stood in front of the other, one facing the camera and one showing their back, so one face was hidden. You now walk to their left or right (whichever side you're on, or the free one), at a distance that suits the interaction (heads touch for a kiss or hug, arm's length for dancing or flowers), and turn to face each other in profile. Hold hands and selfies stand side by side facing the camera. The same facing is used on your partner's screen
- Fixed: if PS was offline and her "awake" time ran out while you walked up to her, she walked off to nap. She now stops and waits for you
- New file `js/anim.js`: people's motion is worked out every frame instead of fixed CSS loops
  - Steps follow the distance actually walked (walking and running each have their own stride), so the feet keep pace and stop when you walk into a wall instead of walking on the spot
  - Starting and stopping ease in and out instead of snapping
  - A short turn when the facing direction changes
  - Arms swing opposite the legs, the body bobs twice per stride and leans forward when running
  - Standing still: gentle weight shifting, a slight arm sway and small head movements
  - Each person blinks at their own pace (before, everyone blinked at the same moment)
  - Looking at each other: when you're close, your head turns slightly toward your partner
  - Blushing gets stronger during romantic moments
  - Sitting down, standing up and stepping onto an interaction spot glide (about a fifth of a second) instead of jumping
  - Reduced motion is respected

## Newly implemented (Cinematic expansion, Phase 2 part 2: poses, held items, hair and clothing)
- Arms now act out each couple interaction and ease in and out of it: arms around each other in hugs and cuddles, hands on shoulders for a kiss, a hand on the head for head pats, both hands on the cheeks, wiggling fingers for tickles, arms up for dancing, flowers and snacks held out, a phone held up for a selfie
- Holding hands: each arm reaches exactly far enough for your hands to meet between you, and stays joined while you walk together
- Piggyback: the carrier's arms hold the rider's legs, the rider's arms go around their shoulders and their legs swing
- Eating together: both of you lift a spoon to your mouths in turn
- Movie night: you nibble popcorn or sip cocoa or soda from a mug during the film
- Cooking: you stir with a ladle at the stove while the cooking menu is open (PS helps when she's in the kitchen)
- Shopping: the shopping bag is held in your hand and moves with your arm; pushing a cart puts both hands on the handle
- Bikes: legs pedal in step with how fast you ride, hands on the handlebars
- Hair sways and trails behind when walking and running, and settles when you stop; skirts swing with each step

## Newly implemented (Cinematic expansion, Phase 2 part 3: bedtime, scene changes and scene fixes)
- Getting into bed: you sink under the covers instead of vanishing (the bed then shows you asleep, as before)
- Waking up: you slide out from the edge of the bed and stretch, arms over your head
- Scene changes (shops, homes, the Bloom Mart): the camera eases in toward you for a moment before the soft fade
- Fixed: on the park picnic blanket, park swing, town benches and café tables, one of you almost completely covered the other. You now sit with both faces showing (the picnic places moved, bench places are further apart, and you lean apart a little when sharing a seat)
- Fixed: arriving on a trip (beach, lake, farm, carnival), you had your back to the camera and PS stood straight behind you. You now arrive side by side, facing the camera
- Kisses and hugs: the extra body lean added in part 2 made heads overlap too much on top of the existing lean, so it was removed for kisses and halved for hugs, and the kiss and hug distances are slightly wider
- Phase 2 (character animation improvements and interaction fixes) is complete

## Newly implemented (Cinematic expansion, Phase 3 part 1: weather, light and neighbour life)
- Backup checkpoint before the work: git tag `checkpoint-before-phase3`
- New file `js/sky.js`: weather and daylight over the whole town, not just your yard, shown whenever you're outdoors and switched off indoors
  - Rain with raindrop splashes, and puddles on the pavements, in the square and in your yard, with rings rippling in them
  - Snow: from December to February, rainy days (and some grey ones) snow instead
  - Blossom petals drift over the whole town on petal days
  - Cloud shadows drift slowly across the town (more on grey days)
  - Peach light at sunrise, golden light in the late afternoon and pink light at sunset, fading in and out with the time of day
  - Lower graphics levels use fewer drops and flakes; reduced motion keeps the weather still
- Umbrellas: you, PS and the neighbours put up an umbrella when out in the rain (and lower it indoors, when sitting, or for a hug)
- Neighbours carry on with their day in the rain instead of hurrying home
- Errands: neighbours leave Bloom Mart, the bakery and other shops with a shopping bag, carry a coffee from the café, and sit down to eat or drink at a free table in restaurants and cafés
- Neighbours who bump into each other stop for a short chat (weather talk on rainy and snowy days), facing each other with little hand gestures
- When you walk past a neighbour, they look up and wave and greet you by name ("Hello, you two!" when PS is with you), and you wave back. They notice when your outfit has changed since they last saw you, sometimes thank you again for a favour you did them this week, and tell you when it's their birthday (each neighbour has one day a year; chatting with them that day shows hearts)
- Shopkeepers recognise regulars: from your third visit to a shop, the shopkeeper waves and welcomes you back (visits are counted on each device)

## Fixed (15 December 2026): "Reconnecting…" and live updates, and the town at night
- The game said "Reconnecting…" all the time, and furniture, the shared balance and the shopping cart didn't update live on the other phone. Cause: Realtime only allows private channels for your household (setup step 6), but saved-game changes listened on a separate public channel, which Supabase refused. They now arrive on the household's private live room, which it allows. No change needed in Supabase
- The test server now refuses public channels just like your project, so this can't slip through again. With the old code it fails 5 two-player checks; with the fix all 21 pass
- At night the town now glows like your home: street lamps reach full brightness with a glowing lamp head and a pool of light, and windows glow warm yellow with light spilling onto the pavement (before, street lamps only lit up fully when your house lights were on)

## Newly implemented (Cinematic expansion, Phase 3 part 2: streets, buildings and nature)
- New file `js/street.js`: traffic on Bloom Valley's roads
  - Cars drive both ways on Main Street, Garden Avenue and the east road, keep their distance from the car in front, and take turns at junctions
  - Cars and buses stop for anyone in the road (you, PS, neighbours, pets, cyclists) and drive on once the way is clear; you can't walk into a car, you wait for it to pass
  - The Bloom Bus runs up Main Street every minute or two and stops at the new bus stop shelter (tap it to read about it)
  - A delivery van stops outside Bloom Mart to drop off a box, and the pink Petal Post mail van stops by your gate
  - Headlights glow at night; fewer cars on low graphics
- Cyclists ride along the bike lane on Garden Avenue and slow down behind anyone walking in it
- Street lights now brighten little by little through the evening instead of switching on all at once
- Homes have chimneys with smoke curling up; shops have an OPEN sign by the door (it glows at night), a menu board out front and flower boxes under the windows; windows still light up at night
- Doors swing open, showing the warm inside, when someone comes or goes, and close again afterwards
- Neighbours line up at the counter in shops and the café, are served one at a time and leave with their shopping or coffee
- Leaves and blossom petals drift down from the trees; fish swim in the pond; trees sway harder on rainy and snowy days
- In December: wreaths on the doors and fairy lights along the eaves
- Neighbours' paths checked: they stay on valid paths, never walk through buildings or fences, and never stand in a doorway
- Phase 3 (community, neighbours and environment) is complete

## In progress

## Awaiting dependencies
- Hygiene from showers and baths: no hygiene stat exists yet, so freshening up is cosmetic

## Remaining expansions (in order)
- All eight phases of the expansion plan are in
- Scrapbook and Surprise Mode are in
- The later destinations are in: Evergreen Mountains (camping is part of it), Botanical Gardens, Cloudberry Mall (the shopping district is inside it) and Sunny Days Park
- Making a bought home your main home is in
- Possible next step for homes: free placement with Build Mode inside bought homes (the movers still arrange furniture there)
- Cinematic expansion (in this order, each tested before the next): Phase 2 animations and fixes, Phase 3 community, neighbours and environment, Phase 4 cooking, Phase 5 dates, Phase 6 pets and gardening, Phase 7 fishing and destinations, Phase 8 business counters, Phase 9 boutique and other stores, Phase 10 events, two-device checks and speed

## Known issues
- The new destinations' ride scenes, camp-out and claw machine play on your own screen; on two devices your partner sees you at the same place and shares the love, but doesn't watch the same scene
- Bought homes: furniture there is arranged by the movers (not placed by hand), and wall pieces stay boxed
- With a bought main home, the Love Garden, the pups' bed and bowl, the mailbox, Build Mode and Surprise Mode spots stay at the cottage; the pups live at the cottage. Cookies baked in a bought home still go on the cottage's cookie plate
- Sharing which bed you're in hasn't been tested between two real devices yet; it was tested on one device
- Businesses sell to simulated neighbours; there's no shop counter mini-game yet
- The Weekend Farmers Market and special-day decorations only appear on their real dates, so they were checked by their date rules and the Events panel, not seen live today
- Bikes and the rowboat are shown on your own screen; on two devices your partner sees you walking (riding together isn't synced yet)
- Original furniture turns by facing the other wall (mirrored), not all four directions; bought furniture turns all four ways
- Windows and doors can't be added yet; the bathroom is the only room you can add
- Live decorating on two devices at the same time hasn't been tested between two real devices; each piece is saved on its own and shows as "being moved" while held
- Neighbours are simulated characters on each screen; they are not other players. Friendship and favours are shared between you both
- Eating out, the cinema and favours were tested by switching between Alex and PS on one device, not yet on two devices at the same time
- With PS offline, the simulated PS joins you at the table or in the cinema; with PS online, she sits down herself
- The pups are simulated on each screen: during a walk they follow whoever holds the leash, and if the walker goes offline they head home on the other screen
- Live walks, bouquets and pup outfits on two real devices at the same time haven't been tested between two separate devices; they use the same shared records as outfits and the cart, and were tested by switching between Alex and PS
- Picnics, swings and photos with the simulated PS (when she isn't online) work as before; a couple photo needs PS standing next to you
- Cooking mini-games are played on the cook's device; on two devices your partner sees you in the kitchen and shares the result, but doesn't play the same mini-game at the same time
- Shared cart edits from both devices at the exact same moment: the later edit wins
- Local-only by design: camera position, last standing spot, bed side, seen-message markers
- First-person Bloom Mart: your partner sees you walking around the store with a cart, not your first-person view
- First-person Bloom Mart: neighbours shop at the entrance only, and the cashier (Mina) stands at the till without a scanning animation of her own
- First-person Bloom Mart: the store sells the 31 products that already exist in the game, so frozen foods and ice cream share one section (ice cream is the only frozen product). Produce is still priced per piece; the scale shows the weight for fun
- First-person Bloom Mart: turning a product flips between its front and back (not a full 3D turn)
- First-person Bloom Mart hasn't been tried on a real phone or by two real devices at the same time yet; it was tested in desktop and phone-sized browsers with two players

## Testing results (Cinematic expansion, Phase 3 part 2)
- Visual audit: traffic, the bus at the bus stop, a car waiting for you in the road, a cyclist in the bike lane, and the same street at noon and 8 pm. Fixed after the audit: chimneys were on the far side of the roof where you couldn't see them, and the bus stopped past the bus stop
- New automated test, 19 checks, all pass (with the clock set to midday), run several times in a row: OPEN signs and chimneys; falling leaves and pond fish; December lights only in December; the bus stop doesn't block the pavement; the bus stops at the bus stop; over a busy minute no vehicle ever drives into anyone and no two vehicles collide at junctions; neighbours never walk through buildings or fences and never stand in a doorway; a car waits for you in the road and drives on once you step off; the café door opens and closes; a cyclist rides the bike lane; three neighbours line up at the café counter and are served in turn; street lights off at midday; no errors
- The test first caught people walking into the side of a stopped car, a bus nudging a neighbour, a cyclist meeting the bus at the crossing, two cars entering a junction together, and a car creeping forward instead of stopping; all fixed (people and cyclists wait for vehicles, junctions have a fixed right of way, cars hold their stop). The queue first formed against the café's back wall; it now starts where you order and runs along the side with room
- All earlier tests still pass: weather and neighbours (15), scenes (13), character motion (10), live play (8), two players (21), first-person Bloom Mart at desktop and phone size (54). One scenes check missed once by a fraction of a second while all tests ran back to back, and passed on both reruns

## Testing results (Cinematic expansion, Phase 3 part 1)
- Visual audit: the street in rain, snow, petals and cloud; inside the house during rain; neighbours with umbrellas, a coffee and a shopping bag; a neighbour waving; the same street at sunrise, noon, 5 pm and 7 pm. Fixed after the audit: the umbrella was held beside the head instead of over it, and the golden-hour light was too faint to notice
- New automated test, 15 checks, all pass (with the clock set to midday): rain, splashes and puddles in town; your umbrella outdoors and none indoors; snow days; the light at sunrise, golden hour and sunset; neighbours' umbrellas; two neighbours stopping to chat and finishing; a neighbour waving as you pass, noticing your new outfit, and you waving back; a coffee cup after the café; a shopkeeper welcoming regulars; no errors

## Testing results (Cinematic expansion, Phase 2 part 3)
- Scene audit: screenshots of both of you on the home sofa and table, getting into and out of bed, the park picnic, park swing, a town bench, a café table, and arriving at the beach, lake, farm and carnival. The audit found the covered faces and the trip arrival problem above; both were fixed and screenshotted again
- New automated test, 13 checks, all pass: both faces show on six shared seats; getting into bed cleans up after itself; waking slides out of bed and stretches, and the stretch ends by itself; the camera eases in and resets on a scene change, and the scene still changes; arriving at the beach and lake side by side facing the camera; no errors
- The character motion test caught kiss heads overlapping more than intended; fixed (see above). That check now measures the distance between heads rather than outline edges, since arms now reach toward each other
- All earlier tests still pass: character motion (10), live play (8), two players (21), first-person Bloom Mart at desktop and phone size (54)
- The character motion test caught the kiss overlap above; it now measures the distance between heads, not outline edges
- All earlier tests still pass: character motion (10), live play (8), two players (21), first-person Bloom Mart at desktop and phone size (54)

## Testing results (Cinematic expansion, Phase 2 part 2)
- Visual audit: every pose screenshotted on Alex and PS up close (15 poses), plus the real hug, hold hands (standing and walking) and piggyback flows. Raised-arm angles for head pats, dancing, eating and drinking were adjusted after the first audit so hands stop at the head instead of going above it
- Measured during a real hug: both characters' arms reach around each other (both at the same angle), with no errors
- All earlier tests still pass: character motion (10), live play (8), two players (21), first-person Bloom Mart at desktop and phone size (54)

## Testing results (Cinematic expansion, Phase 2 part 1)
- Visual audit: all 15 couple interactions screenshotted before and after. Before: both characters invisible during the interaction (on a computer), and when they were drawn one hid the other. After: both visible, side by side, facing each other
- Automated two-player test, 10 checks, all pass: legs move through many poses while walking; they ease back to standing after stopping; walking into a wall stops the legs; Alex and PS blink at their own times; both stay visible during a kiss; they stand side by side and face each other, on both screens; sitting down glides and ends exactly on the seat; no errors
- Earlier tests still pass: live play (8), two players (21), first-person Bloom Mart at desktop and phone size (54)

## Testing results (Cinematic expansion, Phase 1: first-person Bloom Mart)
- Automated two-player test (Alex and PS in two browsers), run at desktop size (960×540) and phone size (844×390, touch): 27 checks each, all pass, no errors
- Checked: entering opens the first-person store and the doors slide open; arrow keys change aisle and don't walk; taking a cart moves you to the first aisle and your character pushes a cart in the shared world; swiping changes aisle; picking 2 tomatoes, weighing and adding; opening a fridge door; reaching for milk shows its price and recipes; adding 2 milk; PS sees the same cart; Alex is told when PS adds coffee; the freezer lid slides open; tongs put a croissant in the paper bag and folding adds it; PS sees Alex inside Bloom Mart; everything goes down the belt; paying takes exactly the total (500 → 462); the cart empties; the groceries are in the pantry; PS sees the same balance; leaving closes the view and you come out with bags; quick checkout pays in one tap
- Fixed during testing: a pay button that ignored taps (a style name clash), a Pay button that showed up while the last item was still on the belt, the cart widget covering the basket and the checkout, toasts covering buttons, and the aisle tabs being able to scroll the whole page on phones
- Earlier live-play test (following and partner movement) still passes

## Testing results (Main home)
- Bought the cottage, made it the main home (+30 love), the Home sign and welcome change: pass
- Cooking in the kitchenette with PS coming over to help: pass
- Bedtime in the bought home: into bed, In bed menu, get up, Good morning screen, wake beside the bed: pass
- PS napping offline shows in the main home's bed, and "Cuddle up with PS" appears: pass
- Return home from town walks to Bloom Realty and lets you into the main home: pass
- Switching back to the cottage: pass
- Earlier tests re-run (cottage bedtime and morning message, homes and moving day, businesses, scrapbook and surprises, cooking and eating, groceries, Build Mode, shopping, new destinations): pass

## Testing results (More destinations)
- Travel to each new stop and ride home: pass; pathfinding across the bigger world stays fast (about 20 to 33 ms for a long path)
- Mountains: lookout +25, berry picked to the pantry (bush shows picked), camp-out +30: pass
- Gardens: rose tunnel +15, koi (2 coins) +6, butterflies +8: pass
- Mall: keepsake bought once (then shows "yours"), claw machine charges 4 per try, photo booth saves a photo: pass
- Sunny Days Park: teacups, bumper cars, haunted house and roller coaster each charge once and add love: pass
- Night shading now covers the far east of the world (it stopped short at the gardens): fixed and checked
- Earlier tests re-run (businesses, scrapbook and surprises, town life, carnival prize): pass

## Testing results (Scrapbook and Surprise Mode)
- Alex hid a wrapped present with a cupcake on the sofa (20 coins once, cupcake wrapped); PS switched in, walked to the sofa, it opened with the note (+40 love, cupcake back in the pantry); Alex then saw it as found: pass
- Scrapbook: cover totals, December page with the photo and the moment, caption saved, photo hung in a placed frame and drawn on the wall: pass
- Earlier tests re-run (Build Mode, Cozy Corner, Bloom Mart, bedtime, park): pass

## Testing results (Phase 8)
- Special Delicakes: bought (3,000 once), shortcake baked (ingredients used), sign opened, 3 hours of sales worked out (6 sold), till collected (+108) once: pass
- Corner lot: bought (2,000), became Sweet Scoops inside and out, vanilla churned: pass
- Home: Sunny Two-Bedroom Cottage bought with wallet plus savings (+100 love), visited from Bloom Realty, five pieces moved in and laid out, bed cuddle (+20), left back to Bloom Realty; the moved pieces are no longer in Build Mode storage: pass
- Earlier tests re-run (Bloom Mart, Build Mode, Cozy Corner, town and neighbours, fountain, carnival prize, bedtime): pass

## Testing results (Phase 7)
- Train: station panel, tickets charged once per trip, travel to all four destinations and back, PS arrives with you: pass
- Peach Beach: seashell (once a day), sandcastle in three steps (+15), ice cream, watching the waves (+30), photo: pass
- Whispering Lake: full rowboat loop (+30), fishing catch (+18 coins), campfire (+20): pass
- Strawberry Farm: strawberries picked, animals petted, farm stand: pass
- Starlight Carnival: cotton candy, carousel (+10), ring toss win (plush delivered to storage), Ferris wheel (+40): pass
- Bikes: bought once, riding, parked automatically at the gate: pass
- Events: Winter Festival tree lit (+20) and cocoa stand; Events panel lists today's events and upcoming dates correctly: pass
- Phone portrait: train panel: pass
- Earlier tests re-run (Bloom Mart, bedtime, movement, town and neighbours, Build Mode, Boutique, park, pet shop, restaurants, favours): pass

## Testing results (Phase 6)
- All eight new places: enter, counter action, leave; no other room visible from inside: pass
- Bakery: honey bun to go (pantry), treat for two (28 coins once, seated together, food served, +20 love): pass
- Trattoria: lasagna, spaghetti and tiramisu (68), food served at the table: pass
- Cinema: tickets and snacks (44), seated together, lights down, film on the big screen, +40 love at the end, cleaned up afterwards: pass
- Bank: deposit 250, weekly interest +5 into savings, second claim refused: pass
- Realty: choose a dream home, savings goal created; Delicakes: pin an idea on the dream board (shows on the wall): pass
- Neighbours panel; favour handed to Hana by talking to her (+25, item used, friendship up a level); fountain wish: pass
- Phone portrait: restaurant menu and town map: pass
- Earlier tests re-run (Bloom Mart, cooking and eating, bedtime, movement, town and neighbours, Build Mode, Cozy Corner, Boutique, park, flowers, pet shop): pass

## Testing results (Phase 5)
- Walk: start at the gate, pups follow on leashes down Main Street into Buttercup Park, wait outside Bloom Mart, come into Pawprint Pets, walk ends at home: pass
- Park: feed the ducks (bread used), pick wildflowers (once per patch per day), picnic date with popcorn (+50 love, food used), swing, photo saved and shown, fetch: pass
- Hana's Blooms: bouquet with roses and a wildflower sent to PS (charged 29 once, wildflower used), PS sees the mailbox flag, opens it (+28 love), puts it in the vase; keep a bouquet for the vase; seeds, plant food 3-pack, planters list: pass
- Love Garden: plant a rare peony (seed used), plant with a spare packet after the daily seed: pass
- Pawprint Pets: grooming refused without the pups, food and chew packs, frisbee and squeaky duck (bought once), sweater, flower crown and bandana bought and worn, pet furniture list, grooming with the pups (+15 love, sparkle): pass
- Pantry actions: feed the garden, give wildflowers (vase), give a chew, play with the squeaky duck: pass
- Phone portrait: park view and Dress the pups: pass
- Earlier tests re-run (Bloom Mart trip, cooking and eating, bedtime and morning message, movement, town and neighbours incl. Theo, Build Mode, Cozy Corner, Bloom Boutique, phone controls): pass

## Testing results (Phase 4)
- Cozy Corner: walk in, look at the cloud sofa, buy and deliver (charged once), see it under Build Mode → Owned, full catalog in the kiosk: pass
- Bloom Boutique: try on three pieces, fitting room preview, buy the look (210) and wear it, gift a dress to PS, couple tees in both wardrobes: pass
- Wardrobe: wear owned clothes, save a look; PS unwraps her gift (+20 love) and wears it: pass
- Interiors don't show through each other; Bloom Mart no longer mistakes other shops for itself: pass
- Earlier tests re-run (Bloom Mart trip, cooking and eating, bedtime with pajamas and the morning message, movement, town and neighbours, Build Mode, phone controls): pass

## Testing results (Phase 3)
- Store trip: enter, take a cart, shop four sections, weekly deal shown, sneak a treat, pay Mina, pantry updated, cart cleared, bags put away at home: pass
- Paying the same cart twice at once charges once: pass
- Cooking pancakes: stir, fry (golden), plate, three stars, +25 love with PS helping, meal in the pantry, Heart pancakes discovered: pass
- Serve from the pantry, eat together (+15), feed each other (+10), sell a meal: pass
- Earlier tests re-run (movement, town, neighbours, Build Mode, movie night, phone controls): pass. The old economy test was written for the former "Bake cookies" button and pantry labels; baking now lives in the cooking menu

## Testing results (Phase 2)
- Paths from the house to the garden, the shops and the far streets; the yard has no back way out (you go through the house and gate): pass
- Gate opens when someone is near; street lights and lit windows at night; neighbours go home at night: pass
- Map: Walk there reaches the garden, the marker clears on arrival, Find my partner explains when they're offline, Return home: pass
- Chat with a neighbour (friendship recorded), Bloom Mart sign, For Sale sign: pass
- Build Mode refuses the street and accepts the front lawn; pups stay home: pass
- All Phase 1 and earlier tests re-run: pass

## Testing results (Phase 1)
- Build Mode: buy with confirmation, charge once, move, undo/redo, turn, recolour, store, re-place without charge, sell at 75%, cart, gift wrap and unwrap, wishlist, search, filters, sort: pass
- Original furniture: move, turn, tint, sleep and sit still work after moving and turning, pup naps follow: pass
- Rooms: wallpaper, floor, open a wall, build the bathroom and walk into it, night lighting tints: pass
- Earlier features re-tested (movement, collision, garden, fetch, love wheel, movie night, bedtime, coins, quests, story flow, phone joystick and pinch): pass
