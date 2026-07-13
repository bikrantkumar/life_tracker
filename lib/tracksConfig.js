// Add a new track by adding an entry here. 'jobs' uses the custom JobsTrack
// component (board + weekly plan + applications). Every other track uses the
// generic Goals + Check-ins component — no code changes needed to add one.

export const TRACKS = [
  { id: 'jobs', label: 'Job Search', emoji: '🧭', color: '#3B5BA9', kind: 'custom' },
  { id: 'home', label: 'Home Upgrade', emoji: '🏠', color: '#B4783C', kind: 'generic' },
  { id: 'upskilling', label: 'Upskilling', emoji: '📚', color: '#5B7FDB', kind: 'generic' },
  { id: 'hobbies', label: 'Hobbies', emoji: '🎸', color: '#9B6BC9', kind: 'generic' },
  { id: 'fitness', label: 'Fitness', emoji: '🏋️', color: '#3D8361', kind: 'generic' },
  { id: 'projects', label: 'Personal Projects', emoji: '🛠️', color: '#C9895B', kind: 'generic' },
  { id: 'business', label: 'Business', emoji: '📈', color: '#D65F5F', kind: 'generic' }
];

export function trackById(id) {
  return TRACKS.find(t => t.id === id) || TRACKS[0];
}
