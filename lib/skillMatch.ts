/** Kept apart from lib/world so the home page does not load every stack record. */
import type { studies } from "./studies";
import { toolsIn } from "./technology";

const evidence: Record<string, string[]> = {
  "Generative AI": ["omnipitch", "tidewell", "terp", "biteright", "snaptask"],
  "LLM Integration": ["terp", "tidewell", "snaptask"],
  "Load testing": ["kickoff", "terrapin-events"],
  Python: ["kickoff", "terp", "biteright"],
  TypeScript: ["kickoff"],
  SQL: ["healthcare", "movie-mania", "kickoff"],
};
export function matchesSkill(p: (typeof studies)[number], term: string) {
  return (
    [...p.skills, ...toolsIn(p.slug)].some(
      (s) => s.toLowerCase() === term.toLowerCase() || s.endsWith(" " + term),
    ) ||
    evidence[term]?.includes(p.slug)
  );
}
