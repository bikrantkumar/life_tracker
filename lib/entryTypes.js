// Metadata for the entry types a user can pick when creating a track.
// 'jobs' is not selectable here -- it's a special kind seeded only for
// Bikrant's account during migration (see pages/api/admin/migrate.js).
export const ENTRY_TYPES = [
  { id: 'checkins', label: 'Goals & Check-ins', desc: 'Set goals with target dates, log a daily rated check-in with notes.', emptyData: { goals: [], checkins: [] } },
  { id: 'checklist', label: 'Checklist / Habit', desc: 'A recurring list of items you tick off each day.', emptyData: { items: [], log: {} } },
  { id: 'counter', label: 'Counter', desc: 'Track a running number over time (pages read, km run, ₹ saved...).', emptyData: { unit: '', entries: [] } }
];

export function entryTypeById(id) {
  return ENTRY_TYPES.find(t => t.id === id) || ENTRY_TYPES[0];
}

export const TRACK_COLORS = [
  '#3B5BA9', '#B4783C', '#5B7FDB', '#9B6BC9',
  '#3D8361', '#C9895B', '#D65F5F', '#2A9D8F',
  '#E07A5F', '#577590'
];
