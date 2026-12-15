# Setting up Until We Bloom online (step by step)

This takes about 30 to 45 minutes, once. After that, you and PS just open
**https://avstudioproject.github.io/until-we-bloom/**, sign in, and play. No Claude session, no
installs, and nobody's computer needs to stay on.

You'll use two free services:

- **Supabase** keeps your home: accounts, saves, live play and backups.
- **GitHub Pages** hosts the game's files.

Never share passwords or the Supabase **secret** key with anyone, including in chats.
Only the **publishable** key goes into the game.

---

## 1. Create the Supabase project

1. Go to https://supabase.com and sign up (the free plan is enough).
2. Click **New project**.
3. Name it `until-we-bloom`.
4. Choose a strong **database password**. Save it in your password manager. The game never needs it.
5. Choose the **region** (step 2 below), then click **Create new project**. Wait a minute or two while it starts.

## 2. Which region to pick

Pick the region closest to where **both** of you usually play:

- **Both in North America:** East US (North Virginia).
- **One in Asia and one in North America:** West US (North California), or the Asia region nearest to that person.
- **One in Europe and one in North America:** East US (North Virginia), or Europe (London / Frankfurt).

For a cozy game like this the difference is small. You can't change the region later without making a new project.

## 3. Run the database setup (SQL migrations)

1. In your project, open **SQL Editor** in the left sidebar, then **New query**.
2. Open the file `supabase/migrations/20261215000000_until_we_bloom.sql` from this folder in any text editor.
   Copy everything, paste it into the SQL Editor and press **Run**.
   You should see "Success. No rows returned". It's safe to run again.

This creates the tables for your home and the security rules. Only Alex and PS can see or change anything,
and the database itself refuses any purchase you can't afford.

## 4. Configure sign-in (Authentication)

1. **Turn off public sign-ups.** Open **Authentication → Sign In / Providers**. Under **User Signups**, turn
   **Allow new users to sign up** OFF and save. Nobody else can make an account.
2. Make sure **Email** is enabled under the providers on the same page (it is by default).
3. Open **Authentication → URL Configuration**.
   - Set **Site URL** to `https://avstudioproject.github.io/until-we-bloom/`.
   - Under **Redirect URLs**, add the same address. Password-reset emails then bring you back to the game.

## 5. Create your two player accounts

1. Open **Authentication → Users → Add user → Create new user**.
2. Enter **Alex's** email and a password. Tick **Auto Confirm User**. Click **Create user**.
3. Do the same for **PS** with her email. She can choose her own password later with "Forgot Password" on
   the welcome screen, so you never need to know it.
4. Back in **SQL Editor → New query**, open `supabase/setup/create_household.sql`.
5. Replace the two example emails at the top with your real ones, paste it in and press **Run**.
   You should see two rows: Alex (you) and PS (her).

The game now knows that Alex's account plays Alex and PS's account plays PS.

## 6. Private storage and the live room

**Storage:** the SQL in step 3 already created a **private** bucket called `household` (daily backups live
there). Check it: open **Storage** and you should see `household` with no "Public" tag.

**Live room:** open **Realtime → Settings** (in some dashboards this is **Project Settings → Realtime**) and
turn **Allow public access** OFF, then save. Now only signed-in members of your household can join your live
room, as set up by the SQL in step 3.

## 7. Find the Project URL and publishable key, and put them in the game

1. In Supabase, click **Connect** at the top of the project, or open **Project Settings → API Keys**.
2. Copy the **Project URL**. It looks like `https://abcdefghijklmno.supabase.co`.
3. Copy the **Publishable key**. It starts with `sb_publishable_`. If you only see "anon public", that works too.
   Do **not** copy the secret or `service_role` key.
4. Open `js/supabase-config.js` in this folder and paste both between the quotes:

   ```js
   window.UWB_SUPABASE = {
     url: 'https://abcdefghijklmno.supabase.co',
     publishableKey: 'sb_publishable_xxxxxxxxxxxxxxxx'
   };
   ```

   You can also do this later on the GitHub website: open the file, click the pencil icon, edit, then
   **Commit changes**.

## 8. Put the game on GitHub

1. Sign in at https://github.com as **Avstudioproject**.
2. The repository **Avstudioproject/until-we-bloom** has already been created (public). If you ever need to make it again:

   - **If you don't**, click **New** (top left). Name it `until-we-bloom`, set it to **Public** (free GitHub
     Pages needs a public repository; your saves and messages stay private in Supabase, and no secret is
     in these files), and click **Create repository**.
   - **If it already exists**, keep it. The steps below add these files on top and keep its history.

3. Upload the files. The easiest reliable way is **GitHub Desktop** (https://desktop.github.com):
   1. **File → Clone repository** and pick `until-we-bloom`.
   2. Copy everything from this folder into the cloned folder. That includes the hidden `.github` folder
      (on a Mac press Cmd+Shift+. to show hidden files).
   3. Write a summary like "Until We Bloom online", then click **Commit to main** and **Push origin**.

   Without GitHub Desktop: on the repository page choose **Add file → Upload files** and drag everything
   in. Then check that `.github/workflows/deploy.yml` arrived. Browsers often skip hidden folders; if it's
   missing, choose **Add file → Create new file**, type the name `.github/workflows/deploy.yml`, paste the
   file's contents and commit.

## 9. Turn on GitHub Pages

1. In the repository, open **Settings → Pages**.
2. Under **Build and deployment → Source**, choose **GitHub Actions**.
3. Open the **Actions** tab. A run called "Deploy to GitHub Pages" starts after each push. If none is
   running, open it and click **Run workflow**.
4. When it shows a green tick, open **https://avstudioproject.github.io/until-we-bloom/**. The first time
   can take a minute or two.

You should see the cottage and **Welcome Home ♡**. If it says **Almost ready**, the keys from step 7 aren't
in `js/supabase-config.js` on GitHub yet.

## 10. Keep the free project awake (recommended)

Free Supabase projects pause after about a week without any use. Your data is kept, and you can press
**Restore** in Supabase to wake it. To avoid pauses during a busy week:

1. In GitHub, open **Settings → Secrets and variables → Actions → Variables** and add:
   - `SUPABASE_URL`: your Project URL
   - `SUPABASE_PUBLISHABLE_KEY`: your publishable key

   Use **Variables**, not Secrets. These two values are not secret.
2. The included workflow `keep-awake.yml` then gives the project a tiny nudge twice a week.

## 11. Move in your existing progress

Do this right after your first sign-in, before playing much:

1. Open the **current Claude version** of the game. Go to **Settings** (gear icon) and choose
   **Download our save for the new website**. A file like `until-we-bloom-save-2026-12-15.json` is saved.
   It holds your letters and notes, so keep it private. Don't upload it to GitHub (the `.gitignore` file
   blocks this).
2. Open the new website and sign in as Alex. Go to **Settings → Move in our progress**, choose that file and
   confirm. The cloud home only has the welcome gift at that point. It is backed up first, then replaced by
   your save.
3. The game reloads with everything. PS gets a message to reload too.

After moving in, every change saves to the cloud automatically. A full backup is also kept once a day in
your private storage (the last 14 days). Find it under **Settings → Restore a cloud backup**, or download a
copy anytime with **Download a backup to this device**.

## 12. Install it on your phones

- **iPhone or iPad (Safari):** open the link, tap **Share** (the square with an arrow), then
  **Add to Home Screen**, then **Add**.
- **Android (Chrome):** open the link, tap the **⋮** menu, then **Install app** (or **Add to Home screen**).
- **Samsung Internet:** menu, then **Add page to**, then **Home screen**.
- **Computer (Chrome or Edge):** click the install icon at the right end of the address bar.

It opens full-screen like an app. When a new version is published, the game shows **A new version is
ready** with an **Update** button. Your progress lives in the cloud, so updating never loses anything.

## 13. Check that you're really playing together

With both of you signed in at the same time, on two different devices:

1. You each appear as yourselves: Alex's account plays Alex, PS's account plays PS.
2. Each of you sees the other's portrait with a green dot, and sees the other walking around.
3. Alex buys something cheap in Build Mode. PS sees it appear and the shared coins go down on both screens.
4. PS writes a fridge note. Alex sees it.
5. You both try to buy something that costs more than half your coins at the same moment. Only one purchase
   goes through.
6. Alex closes the game. PS changes something. Alex opens it later and sees the change.
7. Turn a phone's Wi-Fi off for a moment. The small label under the portraits says Offline, then
   Reconnecting, then Saved again when the connection is back.

If something doesn't work, the welcome screen and the small label under your portraits explain what's wrong
in plain words. The browser console has the technical details.
