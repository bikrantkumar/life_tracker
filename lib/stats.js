function todayIso() { return new Date().toISOString().slice(0, 10); }

function streakFromDates(dateSet) {
  let streak = 0;
  let cursor = new Date();
  while (true) {
    const iso = cursor.toISOString().slice(0, 10);
    if (dateSet.has(iso)) { streak++; cursor.setDate(cursor.getDate() - 1); }
    else break;
  }
  return streak;
}

// Returns a small summary used by dashboard track cards.
export function summarizeTrack(track) {
  const d = track.data || {};
  const today = todayIso();

  if (track.entry_type === 'checkins') {
    const checkins = d.checkins || [];
    const goals = d.goals || [];
    const dates = new Set(checkins.map(c => c.date));
    return {
      streak: streakFromDates(dates),
      subline: `${goals.filter(g => !g.done).length} active goal${goals.filter(g => !g.done).length !== 1 ? 's' : ''} · ${checkins.length} check-in${checkins.length !== 1 ? 's' : ''}`,
      doneToday: dates.has(today)
    };
  }

  if (track.entry_type === 'checklist') {
    const items = d.items || [];
    const log = d.log || {};
    const dates = new Set(Object.keys(log).filter(date => items.length && items.every(i => log[date][i.id])));
    const todayLog = log[today] || {};
    const doneToday = items.filter(i => todayLog[i.id]).length;
    return {
      streak: streakFromDates(dates),
      subline: items.length ? `${doneToday}/${items.length} done today` : 'No items yet',
      doneToday: items.length > 0 && doneToday === items.length
    };
  }

  if (track.entry_type === 'counter') {
    const entries = d.entries || [];
    const total = entries.reduce((sum, e) => sum + e.value, 0);
    return {
      streak: null,
      subline: `${total} ${d.unit || ''} total · ${entries.length} entries`,
      doneToday: entries.some(e => e.date === today)
    };
  }

  if (track.entry_type === 'jobs') {
    const apps = d.apps || [];
    const open = apps.filter(a => a.status !== 'rejected' && a.status !== 'offer');
    return {
      streak: null,
      subline: `${open.length} application${open.length !== 1 ? 's' : ''} in flight`,
      doneToday: null
    };
  }

  return { streak: null, subline: '', doneToday: null };
}

// Aggregates activity dates across every track into { 'YYYY-MM-DD': count } for the heatmap.
export function activityCounts(tracks) {
  const counts = {};
  const bump = (date) => { if (date) counts[date] = (counts[date] || 0) + 1; };

  tracks.forEach(track => {
    const d = track.data || {};
    if (track.entry_type === 'checkins') (d.checkins || []).forEach(c => bump(c.date));
    if (track.entry_type === 'counter') (d.entries || []).forEach(e => bump(e.date));
    if (track.entry_type === 'checklist') {
      Object.keys(d.log || {}).forEach(date => {
        const anyDone = Object.values(d.log[date] || {}).some(Boolean);
        if (anyDone) bump(date);
      });
    }
  });

  return counts;
}
