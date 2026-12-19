# Firebase setup — Our Kovan Home

The app has its own Firebase project: ID **number-bomb-a166b**, shown as "Our Kovan
Home". It once shared this project with the Number Bomb game, which moved to
`number-bomb-7a3b1` on 19 Dec 2026. **Never delete this project: all the home data
(`hs_units`, `hs_requests`, `hs_meta`, `hs_board`) lives here.**

## 1. Sign-in providers
Firebase console → **Authentication → Sign-in method**
- **Google** → Enable (support email: adrian.wee79@gmail.com) → Save.
- **Email/Password** → Enable → Save. (Only used by the research bot.)
- **Anonymous** stays off; only the game needed it.

## 2. Authorised domain
Authentication → **Settings → Authorized domains** → Add `adrianweegit.github.io`
(skip if already there).

## 3. Security rules
Firestore Database → **Rules** → replace everything with the contents of
[`firestore.rules`](firestore.rules) → **Publish**.

That file lets only these accounts touch the `hs_*` collections (Andrew's board can
also be opened by its secret link):
- adrian.wee79@gmail.com and meiyi77@gmail.com (Google, verified email)
- hs-bot@number-bomb-a166b.firebaseapp.com (the research bot)

The rules are tested on GitHub whenever they change (`tests/rules.test.mjs`).

## 4. Research bot
Claude creates the bot account itself once Email/Password is enabled, and keeps
its password in the scheduled task's settings — never in this repo.

## Notes
- The Firebase web config in `config.js` is a public identifier, not a secret.
  The rules above are what keep the data private.
- iPhone: open the site in Safari → Share → **Add to Home Screen**, then sign
  in from the home-screen app itself (it keeps its own sign-in).
