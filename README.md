# Bikrant Life Tracker

Multi-track life dashboard: Job Search, Home Upgrade, Upskilling, Hobbies,
Fitness, Personal Projects, Business. Job Search has a custom board + 7-week
plan + applications view; every other track uses a generic Goals +
Check-ins view with a streak counter. Add more tracks any time by editing
`lib/tracksConfig.js` -- no other code changes needed for a standard track.

## What's new in this version

- **Multiple tracks** via a tab-style nav, driven by `lib/tracksConfig.js`
- **Sharing**: anyone with your site URL can view everything (good for
  loved ones checking in on you). Only someone with your `EDIT_PASSWORD`
  can check things off or add entries -- enforced server-side in the API,
  not just hidden in the UI.
- **Streaks**: each generic track shows a daily check-in streak.

Note on the sharing model: this is a shared password, not per-person
accounts. Good enough for "my partner/parents can see my progress and I
trust them," not built for anything more sensitive. If you later want
individual logins, that's a bigger addition (Supabase Auth) -- happy to
build that when you're ready.

## First-time setup (if you haven't deployed the earlier version yet)

See the full walkthrough below. If you already have the job-tracker
deployed from before, you only need to do the "Upgrading" section.

### 1. Supabase
Run `schema.sql` in the SQL Editor (safe to rerun -- it migrates old
columns into the new `jobs`/`tracks` shape automatically if they exist).

### 2. Environment variables (Vercel -> Settings -> Environment Variables)
Add `EDIT_PASSWORD` to your existing variables (see `.env.local.example`
for the full list). Redeploy after adding it.

### 3. Push and deploy
See "Pushing this to your GitHub repo" below.

## Pushing this to your GitHub repo (run these on your own machine)

You already have a GitHub account and repo, so:

```bash
# 1. Unzip the project I gave you, then cd into it
cd job-tracker

# 2. If this folder isn't a git repo yet:
git init
git branch -M main

# 3. Point it at your existing GitHub repo (replace with your actual repo URL)
git remote add origin https://github.com/<your-username>/<your-repo>.git

# If you're updating a repo that already has commits/history, instead do:
#   git remote add origin https://github.com/<your-username>/<your-repo>.git
#   git pull origin main --allow-unrelated-histories
#   (resolve any conflicts, then continue below)

# 4. Copy your real secrets into .env.local (do NOT commit this file --
#    it's already in .gitignore)
cp .env.local.example .env.local
# edit .env.local with your real Supabase/Resend/password values

# 5. Commit and push
git add .
git commit -m "Bikrant Life Tracker: multi-track dashboard"
git push -u origin main
```

If your GitHub repo is already connected to a Vercel project, pushing to
`main` will trigger an automatic redeploy -- nothing else to do. If it
isn't connected yet, go to vercel.com -> New Project -> import that repo,
add the environment variables, and deploy once.

**Authentication note**: if `git push` asks for a password and rejects your
GitHub password, GitHub now requires a Personal Access Token instead --
generate one at github.com -> Settings -> Developer settings -> Personal
access tokens, and use that as the password when prompted. Alternatively,
set up SSH keys (`gh auth login` if you have the GitHub CLI) so you're not
prompted each time.

## Adding features going forward

- **New standard track** (goals + check-ins): add one line to
  `lib/tracksConfig.js`. Nothing else needed.
- **Custom track UI** (like Jobs has its own board): create a new component
  in `components/`, add `kind: 'custom'` in `tracksConfig.js`, wire it into
  `pages/index.js` the same way `JobsTrack` is wired in.
- Paste updated files back into a chat with me any time, or use Claude Code
  to work in the repo directly and push commits for you.
