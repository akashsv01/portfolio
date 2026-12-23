/** The projects Recruiter View shows, in order. Everything else is one link away in the directory. */
export const recruiterPicks = ["terrapin-events", "kickoff", "tidewell", "omnipitch"];

/** Where a case study opened from Recruiter View returns to. */
export const recruiterReturn = (slug: string) =>
  "/recruiter#" + (recruiterPicks.includes(slug) ? "project-" + slug : "projects");
