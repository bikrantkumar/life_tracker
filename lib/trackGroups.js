// Consolidates however many tracks a user has into 3 nav-level groups:
// Job Search (the 'jobs' entry_type track), Fitness (by label), and
// Self Improvement (everything else -- home, upskilling, hobbies, projects,
// business, LLM/GenAI, any custom track a user adds). Keeps the underlying
// per-track rows and data untouched -- this is purely a display grouping.
export function groupTracks(tracks = []) {
  const jobs = tracks.find(t => t.entry_type === 'jobs') || null;
  const fitness = tracks.find(t => t.label.toLowerCase() === 'fitness') || null;
  const selfImprovement = tracks.filter(t => t !== jobs && t !== fitness);
  return { jobs, fitness, selfImprovement };
}
