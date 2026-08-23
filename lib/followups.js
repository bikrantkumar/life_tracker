// Pure function over a jobs track's data blob -- no side effects, no writes.
// Surfaces apps/contacts that need a follow-up today, per these rules:
//   1. status 'applied', no response 7+ days      -> nudge recruiter
//   2. contact messaged, no reply 5+ days          -> one follow-up (then cold, manually)
//   3. status 'screen', no update 10+ days         -> check in
//   4. anything with nextTouchAt <= today          -> surface it
// Reads `appliedAt` with a fallback to the old `date` field so pre-existing
// jobs blobs (created before these fields existed) keep working unchanged.
export function getFollowups(jobsData, todayIso) {
  const today = todayIso || new Date().toISOString().slice(0, 10);
  const apps = jobsData?.apps || [];
  const contacts = jobsData?.contacts || [];
  const results = [];
  const seenAppIds = new Set();
  const seenContactIds = new Set();

  const daysSince = (dateStr) => {
    if (!dateStr) return null;
    const diff = Math.floor((new Date(today) - new Date(dateStr)) / 86400000);
    return Number.isNaN(diff) ? null : diff;
  };

  const pushApp = (a, reason) => {
    if (seenAppIds.has(a.id)) return;
    seenAppIds.add(a.id);
    results.push({ kind: 'app', id: a.id, label: `${a.company || '—'} — ${a.role || a.req || ''}`.trim(), reason });
  };
  const pushContact = (c, reason) => {
    if (seenContactIds.has(c.id)) return;
    seenContactIds.add(c.id);
    results.push({ kind: 'contact', id: c.id, label: `${c.name || '—'}${c.company ? ' (' + c.company + ')' : ''}`, reason });
  };

  apps.forEach(a => {
    const appliedAt = a.appliedAt || a.date;
    const dSinceApplied = daysSince(appliedAt);
    const dSinceTouch = daysSince(a.lastTouchAt || appliedAt);

    if (a.status === 'applied' && dSinceApplied !== null && dSinceApplied >= 7) {
      pushApp(a, `Applied ${dSinceApplied}d ago, no response — nudge recruiter`);
    }
    if (a.status === 'screen' && dSinceTouch !== null && dSinceTouch >= 10) {
      pushApp(a, `Screen ${dSinceTouch}d ago, no update — check in`);
    }
    if (a.nextTouchAt && a.nextTouchAt <= today) {
      pushApp(a, `Follow-up due (${a.nextTouchAt})`);
    }
  });

  contacts.forEach(c => {
    const dSinceContact = daysSince(c.contactedAt);
    if (!c.replied && dSinceContact !== null && dSinceContact >= 5) {
      pushContact(c, `Messaged ${dSinceContact}d ago, no reply — one follow-up, then mark cold`);
    }
    if (c.nextTouchAt && c.nextTouchAt <= today) {
      pushContact(c, `Follow-up due (${c.nextTouchAt})`);
    }
  });

  return results;
}
