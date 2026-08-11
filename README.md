# Bikrant Life Tracker

Multi-user life dashboard. Each person signs in with their own account and
builds their own set of tracks (goals & check-ins, checklists/habits,
counters, or the built-in Job Search board), with a dashboard showing
streaks, an activity heatmap, and today's outstanding items.

## What's new in this version

- **Real login** via Supabase Auth (email + password) -- no more shared
  edit password. Everyone sees a login screen before the app.
- **Invite-only**: there's no public signup. You invite people from
  `/admin` (only visible to `ADMIN_EMAIL`); they get an emailed temp
  password and sign in themselves.
- **Custom tracks per person**: anyone can add their own tracks from the
  dashboard ("+ Add track"), choosing a name/icon/color and one of three
  types -- Goals & Check-ins, Checklist/Habit, or Counter. No code changes
  needed. (The Job Search board stays a special track type, seeded only
  for the original account during migration.)
- **Dashboard**: per-track streak/completion cards, a 12-week activity
  heatmap across all tracks, and a "still to do today" panel for checklist
  items.
- Each user's data is isolated (Postgres row-level security + server-side
  scoping by the authenticated user id) -- nobody can see or edit anyone
  else's tracks.

## First-time setup

### 1. Supabase
Run `schema.sql` in the SQL Editor. It's additive/safe to rerun -- it adds
the new `tracks` table (per-user, RLS-protected) alongside the old
`tracker_data` table, which stays in place until you migrate off it.

### 2. Environment variables
See `.env.local.example` for the full list. New ones needed:
- `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` -- from
  Supabase dashboard -> Settings -> API (the "anon public" key, safe to
  expose to the browser).
- `ADMIN_EMAIL` / `NEXT_PUBLIC_ADMIN_EMAIL` -- your email, set to the same
  value in both. This is what grants you access to `/admin` to invite
  people.

Set these locally in `.env.local` and in Vercel -> Settings -> Environment
Variables for production, then redeploy.

### 3. Migrate your existing data
Once the app is running (locally or deployed) with the env vars above set,
call the one-time migration endpoint to create your account and move your
old single-row data into the new per-user `tracks` table:

```bash
curl -X POST http://localhost:3000/api/admin/migrate \
  -H "x-edit-token: <your EDIT_PASSWORD value>"
```

This creates a Supabase auth user for `ADMIN_EMAIL` (if one doesn't exist
yet) and copies your old `jobs` data + the 6 generic tracks into it. It's
safe to call again -- it skips if tracks already exist for that user. You
may need to set that account's password via Supabase dashboard ->
Authentication -> Users (or trigger a password-reset email) the first time
you log in.

### 4. Push and deploy
```bash
git add .
git commit -m "Add multi-user login, custom tracks, dashboard"
git push
```
Pushing to `main` triggers an automatic Vercel redeploy if your repo is
already connected.

## Inviting people

Sign in as `ADMIN_EMAIL`, go to `/admin`, enter their email (and optional
display name), and send the invite. They'll get an email with a temporary
password and a link to `/login`. They start with zero tracks and build
their own from the dashboard.

## Adding a new entry type (for developers)

The three selectable types live in `lib/entryTypes.js`, each mapped to a
component: `checkins` -> `components/GenericTrack.js`, `checklist` ->
`components/ChecklistTrack.js`, `counter` -> `components/CounterTrack.js`.
To add a new type: add an entry to `ENTRY_TYPES` with its empty data shape,
build a component following the existing `{ track, data, onSave, editable }`
prop pattern, and wire it into the dispatch in `pages/track/[id].js`.
