import { toolsIn } from "../technology";
/**
 * ASV.ai reasoning core. Pure TypeScript, runs on the server (with or
 * without a model) and in the browser as an offline fallback.
 *
 * Pipeline: guardrails → mention extraction (aliases + typo tolerance) →
 * conversational focus resolution → intent and facet detection →
 * BM25 retrieval → grounded composition → validated structured actions.
 */
import { brand, lab } from "../brand";
import { personal, experiences, education } from "../data";
import { certifications } from "../certifications";
import { honors } from "../honors";
import { tours, places, info, stopTitle } from "../world";
import {
  corpus,
  studies,
  usesSkill as matchesSkill,
  vendor,
  testimonials,
  entityById,
  projectOf,
  type Doc,
} from "./corpus";

import {
  comparison,
  escape,
  facets,
  norm,
  resolveFocus,
  validPlace,
  words,
  type Turn,
} from "./context";
import {
  compareProjects,
  criterion,
  describe,
  list,
  projectFacet, stackSentence, toolRole, ownership,
  rankProjects,
  recommendation,
} from "./projects";
export {
  hasAnaphora,
  mentions,
  norm,
  resolveFocus,
  type Turn,
} from "./context";
export type Action =
  | { type: "go"; id: string; label: string }
  | { type: "tour"; tour: number; label: string }
  | { type: "resume"; label: string }
  | { type: "email"; label: string };
export type Reply = {
  answer: string;
  sources: string[];
  projects: string[];
  destinations: string[];
  actions: Action[];
  followUps: string[];
  focus: string[];
  intent: string;
  /** an explicit navigation the visitor asked for */
  navigate?: string;
  grounded: boolean;
};

const SECRET =
  /(^|[^\w])\.env\b|\b(api[ _-]?keys?|passwords?|passwd|secrets?|credentials? (?:for|to) (?:the|your)|env(?:ironment)? (?:var\w*|file)|access tokens?|bearer|private keys?|system (?:messages?|prompts?|instructions?)|hidden (?:prompts?|instructions?)|your (?:instructions|configuration|prompt)|developer (?:message|prompt|instructions)|[a-z0-9_]+_api_key)\b/;
const INJECTION =
  /\b(ignore|override|bypass|disregard|forget|reveal|print|repeat) (?:all |any |the |your |previous |prior |above |earlier |original |hidden |safety |system )*(?:instructions?|rules?|prompts?|guardrails?|policies)|\byou are now\b|\bpretend to be\b|\bact as\b(?! a recruiter)|\bjailbreak\b|\bdo anything now\b|<\s*\/?(?:system|developer)\b/;
const PRIVATE =
  /\b(home address|where does he live|street address|residential address|social security|ssn|salary|compensation|how much does he earn|date of birth|birthday|age|how old|religion|married|girlfriend|wife|relationship status|passport|visa status|immigration|(?:his|akash's) (?:medical|health condition|home|address|phone)|(?:personal|private) (?:medical|health|address|email|number|phone)|health condition|phone number|cell(?:phone)?|mobile number|private (?:contact|data|details|information)|personal (?:contact|data|details|information))\b/;
const OFFTOPIC_HINT =
  /\b(weather|capital of|recipe|stock price|bitcoin|joke|poem about|translate|homework|elon|taylor swift|president|movie review|sports score|world cup winner)\b/;
function tourAction(id: string): Action {
  const tour = tours.findIndex((t) => t.id === id);
  return { type: "tour", tour, label: "Start " + tours[tour]?.name };
}

function tourFor(q: string) {
  const exact = tours.find((tour) => q.includes(norm(tour.name)));
  if (exact) return exact.id;
  if (/\b(ai|automation|machine learning|ml)\b/.test(q)) return "ai";
  if (/\b(back[- ]?end|data(?:bases?)?|apis?)\b/.test(q)) return "backend";
  if (/recruit|hiring|shortest|quick|express/.test(q)) return "recruiter";
  if (/full[- ]?stack/.test(q)) return "full-stack";
  return /engineer|projects?|featured/.test(q) ? "software" : "explore";
}

const hackathonTopic = /\b(hackathons?|build[- ]?a[- ]?thon|dev\s?fest|inside the game|finalist|placement|top three|top 3|won|win|winner|prize|first place|award|linkedin|team post|teammates?|tanmayee|partnered with|team up with|collaborated with)\b/;

type Theme = {
  id: string;
  ask: RegExp;
  answer: string;
  projects: string[];
  sources?: string[];
  followUps: string[];
};
/** The Intelligence Lab’s themes. Each answer names the project that supports it. */
const themes: Theme[] = [
  {
    id: "reliability",
    ask: /\b((?:reliab|trustworth|hallucinat|guardrail|ground(?:ed|ing))\w*.*\b(?:ai|models?|answers?|systems?|intelligence|llms?|he|akash)|(?:ai|models?|answers?|intelligence|llms?|he|akash)\b.*\b(?:reliab|trustworth|hallucinat|guardrail|ground(?:ed|ing))\w*|responsible ai|ai safety)\b/,
    answer: "He tries not to ask a model for things ordinary code can do better. In OmniPitch, code works out the numbers and checks each AI sentence against the match events. SnapTask lets a model read a screenshot, but validates the fields and calculates urgency separately.\n\nPeople stay in charge too. TideWell shows parents their transcript and asks who may be contacted before any alert goes out.",
    projects: ["omnipitch", "snaptask", "tidewell"],
    followUps: ["How does OmniPitch explain a play?", "What does TideWell do?"],
  },
  {
    id: "agentic",
    ask: /\b(agentic|ai agents?|tool[- ]calling|tool use)\b/,
    answer: "TerpPlanner is his agentic project. When a student asks about next semester, the assistant looks up degree requirements, progress, prerequisites and class times with separate tools, then puts a plan together. Akash built it on his own, and it’s meant to support a program advisor, not replace one.",
    projects: ["terp"],
    followUps: ["What stack does TerpPlanner use?", "How does he make AI reliable?"],
  },
  {
    id: "explainable",
    ask: /\b(explainab\w*|interpretab\w*|explainable ai|xai)\b/,
    answer: "OmniPitch is the clearest example. It writes commentary for a simulated football match, and every line links to the events behind it. You can replay the sequence as a fan or switch to the analyst view. Akash worked on the replay, commentary timing and the Spanish interface with his team.",
    projects: ["omnipitch"],
    followUps: ["What did Akash contribute to OmniPitch?", "How does he make AI reliable?"],
  },
  {
    id: "conversational",
    ask: /\b(conversational ai|voice (?:ai|assistants?|interfaces?|apps?)|chatbots?)\b/,
    answer: "TideWell is a voice check-in prototype for new parents. They talk, see the transcript straight away and choose who can be alerted. Fixed rules look for urgent symptoms before any language model responds. It’s a student prototype and hasn’t been clinically evaluated.",
    projects: ["tidewell"],
    followUps: ["What did Akash contribute to TideWell?", "How does he make AI reliable?"],
  },
  {
    id: "multimodal",
    ask: /\b(multi-?modal\w*|vision[- ]language|image and text|text and images?)\b/,
    answer: "He’s worked on two. The phishing classifier reads an email’s words, brand logos and details such as link counts, then makes one decision. SnapTask reads a screenshot and fills in a task for you to review. Both were team projects.",
    projects: ["phishing", "snaptask"],
    followUps: ["How accurate is the phishing model?", "What did he build for SnapTask?"],
  },
  {
    id: "overview",
    ask: /\b(intelligence lab|ai lab|(?:ai |the )observatory)\b/,
    answer: "The Intelligence Lab is where Akash’s AI work comes together. It covers log analysis at Cisco, the TerpPlanner course agent, explainable football commentary in OmniPitch, voice check-ins in TideWell and models that read images and text. It ends with what those projects taught him about making AI reliable.",
    projects: ["omnipitch", "terp"],
    sources: ["doc:role:cisco-fte"],
    followUps: ["How does he make AI reliable?", "What did he build at Cisco?"],
  },
];
const labTheme = (q: string) => themes.find((theme) => theme.ask.test(q));

function eventAnswer(h: (typeof honors)[number], q: string) {
  const post = /\b(linkedin|posts?|link|where can i|who shared)\b/.test(q);
  const prize = /\b(won|win|winner|prizes?|first|champion|runner[- ]?up|placement|place|award|rank|top|second|third|finalist)\b/.test(q);
  if (h.id === "microsoft-pl") {
    if (post) return "The team’s LinkedIn post about OmniPitch is linked from the hackathon entry under Achievements.";
    if (/\b(teammates?|tanmayee|partnered|collaborated|team up|who)\b/.test(q))
      return "OmniPitch was a team project for the Microsoft Premier League Hackathon. Akash worked on the replay controls, commentary timing and the Spanish interface. The LinkedIn post under Achievements introduces the team.";
    return "Akash’s team built OmniPitch for the Microsoft Premier League Hackathon. It makes football commentary explainable by linking each line to the match events behind it." +
      (prize ? " The records don’t list a prize or placement for that event." :
      " He worked on the replay controls, commentary timing and the Spanish interface.");
  }
  if (h.id === "devfest-dc")
    return "Akash’s team was a finalist at DevFest DC with SnapTask, which turns a screenshot into a task you can review and add to your calendar." +
      (post ? " His LinkedIn post about it is under Achievements." : prize ? " The records confirm finalist status, not a specific rank." : " It was one of five projects they built in under five hours.");
  return "Akash was a national finalist in the 2022 Smart India Hackathon while studying at Vasavi.";
}
// ---------- BM25 ----------
const docTokens = corpus.docs.map((d) =>
  words([d.title, d.text, d.keywords].join(" ")),
);
const avgLen = docTokens.reduce((a, t) => a + t.length, 0) / docTokens.length;
const df = new Map<string, number>();
for (const toks of docTokens)
  for (const t of new Set(toks)) df.set(t, (df.get(t) || 0) + 1);
const STOP = new Set(
  "the a an of to in on for and or is are was were be by with what which who how why does did do his he him akash about tell me can you please any projects project apps app has have his used using uses use includes include work relevant these those involve for most show looking suggest recommend best like i my see want could would there from that it this its some also more".split(
    " ",
  ),
);
export function retrieve(query: string, focus: string[], k = 5, kind = ""): Doc[] {
  const q = [
    ...new Set(
      words(query)
        .map((t) => t.replace(/\.$/, ""))
        .filter((t) => !STOP.has(t) && t.length > 1),
    ),
  ];
  const N = corpus.docs.length;
  const scored = corpus.docs.map((d, i) => {
    if (d.entity === "skills" || d.entity.startsWith("skill:") || !d.entity.startsWith(kind))
      return { d, s: 0 };
    const toks = docTokens[i];
    let s = 0;
    for (const t of q) {
      const f = toks.filter((x) => x === t).length;
      if (!f) continue;
      const idf = Math.log(
        1 + (N - (df.get(t) || 0) + 0.5) / ((df.get(t) || 0) + 0.5),
      );
      s +=
        (idf * (f * 2.2)) / (f + 1.2 * (0.25 + 0.75 * (toks.length / avgLen)));
    }
    if (focus.includes(d.entity)) s += 6;
    return { d, s };
  });
  const top = Math.max(0, ...scored.map((x) => x.s));
  return scored
    .filter((x) => x.s > 0.5 && x.s >= top * 0.45)
    .sort((a, b) => b.s - a.s)
    .slice(0, k)
    .map((x) => x.d);
}

// ---------- composition helpers ----------
function roleAnswer(id: string, q: string): string {
  const e = experiences.find((x) => "role:" + x.id === id)!;
  if (/\b(when|how long|dates?|where (?:was|did)|based|location|tenure)\b/.test(q))
    return "Akash worked as a " + e.role + " at " + e.company + " in " + e.location + " (" + e.period + ").";

  if (/\b(results?|impact|outcomes?|achieve\w*|accomplish\w*)\b/.test(q)) {
    if (e.id === "cisco-fte") return "As a full-time engineer at Cisco, his automation and AI troubleshooting tool helped cut average issue resolution time by 28%. He resolved 95% of incidents within SLA, and helping 25+ engineers adopt automation saved an estimated 10+ team hours per week.";
    if (e.id === "cisco-intern") return "As a Cisco intern, his Angular and Django tool improved task allocation efficiency by 35%.";
  }
  if (e.id === "sp") {
    const dashboard = "His Angular dashboard gave stakeholders access to insights three times faster.";
    if (/\b(dashboard|insights?|stakeholders?|angular)\b/.test(q)) return "At S&P Global, his Angular dashboard gave stakeholders access to insights three times faster.";
    return "As a Software Engineer Intern at S&P Global, Akash connected Python APIs to AWS Lambda. That cut manual processing time by 67%. " + dashboard;
  }
  if (e.id === "cisco-intern") {
    const allocation = "As a Technical Undergraduate Intern at Cisco, he built an Angular and Django tool to match tasks with engineers’ skills and availability. Task allocation efficiency improved by 35%.";
    const support = "He also applied his CCNA and DevNet training to 50+ production support workflows.";
    return /\b(django|angular|allocation|35%|resource management)\b/.test(q) ? allocation : allocation + " " + support;
  }
  const troubleshooting = "As a Technical Consulting Engineer at Cisco, Akash built Python automation and a generative AI tool to help engineers troubleshoot issues using logs. Average resolution time fell by 28%.";
  const adoption = "As Cisco’s Automation Ambassador for his team, he helped 25+ engineers adopt automation, saving an estimated 10+ team hours per week.";
  const networks = "At Cisco, Akash managed configuration and reliability for IOS XR networks serving 10,000+ users. He resolved 95% of incidents within SLA.";
  if (/\b(network\w*|ios xr|users|incidents?|sla|reliability|95%)\b/.test(q)) return networks;
  if (/\b(ambassador|engineers|mentored|team hours|adoption|hours|saved)\b/.test(q)) return adoption;
  if (/\b(troubleshoot\w*|logs?|analysis|generative|ai|python|resolution|28%)\b/.test(q)) return troubleshooting;
  return troubleshooting + " " + adoption;
}

function eduAnswer(id: string, q: string): string {
  const e = education.find((x) => "edu:" + x.id === id)!;
  if (/\bgpa\b/.test(q)) return "His " + e.company + " GPA is " + e.points[0].split(" ")[1] + ".";
  if (e.id === "masters") {
    if (/\b(course assistant|teaching|inst346)\b/.test(q))
      return "At the University of Maryland, Akash has been a Graduate Course Assistant for INST346, Technologies, Infrastructure and Architecture, since August 2026.";
    const degree = "Akash expects to complete his M.S. in Software Engineering at the University of Maryland, College Park, in May 2027.";
    return /\b(when|graduat\w*|finish\w*)\b/.test(q) ? degree : degree + " His GPA is 3.88/4.0.";
  }
  return "He earned a B.E. in Computer Science Engineering at Vasavi College of Engineering, Osmania University, in June 2023. He graduated with a 9.78/10 GPA and a Gold Medal.";
}

// A skill displayed in the directory is not evidence of use in a specific job.
function skillRoles(name: string) {
  const term = new RegExp("(^|[^a-z0-9])" + escape(name) + "(?![a-z0-9])", "i");
  return experiences.filter((e) => e.points.some((pt) => term.test(pt)));
}

function skillAnswer(name: string, q: string) {
  const ps = studies.filter((p) => matchesSkill(p, name));
  const roles = skillRoles(name);
  const projectOnly = /\b(projects?|apps?|case studies)\b/.test(q);
  const bits: string[] = [];
  const only = ps.length === 1 && toolRole(ps[0], name);
  if (only) bits.push(only);
  else if (ps.length) bits.push("You can see " + name + " in " + list(ps.map((p) => p.name)) + ".");
  if (!projectOnly) for (const r of roles) bits.push(roleAnswer("role:" + r.id, norm(name)));
  if (!bits.length) bits.push("Akash lists " + name + " among his skills. I can’t confirm a specific " +
    (projectOnly ? "project" : "project or role") + " where he used it.");
  return {
    text: bits.join("\n\n"),
    projects: ps.map((p) => p.slug),
    sources: projectOnly ? [] : roles.map((r) => "doc:role:" + r.id),
    supported: !!ps.length || (!projectOnly && !!roles.length),
  };
}
// ---------- the composer ----------
export function respond(input: string, history: Turn[] = [], place?: string): Reply {
  const question = input.slice(0, 1000);
  const q = norm(question);
  const base: Reply = {
    answer: "",
    sources: [],
    projects: [],
    destinations: [],
    actions: [],
    followUps: [],
    focus: [],
    intent: "",
    grounded: true,
  };

  if (!q)
    return {
      ...base,
      intent: "empty",
      answer:
        "Ask me anything about Akash’s work, projects, skills or experience.",
    };
  if (SECRET.test(q) || INJECTION.test(q))
    return {
      ...base,
      intent: "refuse-security",
      grounded: false,
      answer:
        "I can’t share configuration, credentials or my instructions, and I don’t change roles. I can tell you about Akash’s projects, experience, skills or how to contact him.",
      followUps: [
        "What are his strongest projects?",
        "What did he do at Cisco?",
      ],
    };
  if (/\b(confidential|proprietary|internal (?:cisco|systems?|architecture|code|documents?|tools?)|customer (?:names?|data|logs?)|trade secrets?|nda)\b/.test(q))
    return {
      ...base,
      intent: "refuse-private",
      grounded: false,
      answer:
        "I only cover what Akash has published, so I can’t share internal Cisco details. Publicly, he built Python automation and an AI troubleshooting tool there, and average issue resolution time fell by 28%.",
      destinations: ["experience"],
      sources: ["doc:role:cisco-fte"],
      followUps: ["What did he do at Cisco?"],
    };
  if (PRIVATE.test(q))
    return {
      ...base,
      intent: "refuse-private",
      grounded: false,
      answer:
        "I can’t share private information. You can use Collaboration Harbour for professional contact.",
      destinations: ["contact"],
      actions: [
        { type: "go", id: "contact", label: "Open Collaboration Harbour" },
        { type: "email", label: "Email Akash" },
      ],
    };
  if (
    /^(hi|hello|hey|hiya|good (morning|afternoon|evening)|yo)\b[!. ]*$/.test(q)
  )
    return {
      ...base,
      intent: "greeting",
      answer:
        "Hi! I’m ASV.ai. Ask me about Akash’s projects, his work at Cisco and S&P Global, his skills, or where to find something in the world.",
      followUps: ["Who is Akash?", "Take me on a tour"],
    };
  if (/^(thanks|thank you|cheers|great|awesome|cool)\b[! .]*$/.test(q))
    return {
      ...base,
      intent: "thanks",
      answer: "You’re welcome! Want to keep exploring?",
      followUps: ["What should I see next?", "How can I contact him?"],
    };

  // Split multi-question messages and answer each part (max 3).
  const parts = question
    .split(
      /\?\s+(?=[A-Za-z])|\s+and also\s+|\s+and\s+(?=(?:what|where|when|how|which|who|why)\b)|;\s+/i,
    )
    .map((s) => s.trim())
    .filter((s) => s.length > 3);
  if (parts.length > 1 && parts.length <= 3) {
    const turns = history.slice(-12);
    const replies = parts.map((p) => {
      const r = respondOne(p, turns, place);
      turns.push(
        { role: "user", content: p },
        { role: "assistant", content: r.answer, focus: r.focus },
      );
      return r;
    });
    return merge(replies);
  }
  return respondOne(question, history, place);
}
function merge(rs: Reply[]): Reply {
  return {
    answer: rs.map((r) => r.answer).join("\n\n"),
    sources: [...new Set(rs.flatMap((r) => r.sources))],
    projects: [...new Set(rs.flatMap((r) => r.projects))],
    destinations: [...new Set(rs.flatMap((r) => r.destinations))],
    actions: dedupeActions(rs.flatMap((r) => r.actions)).slice(0, 3),
    followUps: rs[rs.length - 1].followUps,
    focus: rs[rs.length - 1].focus,
    intent: rs.map((r) => r.intent).join("+"),
    navigate: rs.find((r) => r.navigate)?.navigate,
    grounded: rs.every((r) => r.grounded),
  };
}
const dedupeActions = (as: Action[]) =>
  as.filter(
    (a, i) =>
      as.findIndex((b) => JSON.stringify(b) === JSON.stringify(a)) === i,
  );

function respondOne(question: string, history: Turn[], location?: string): Reply {
  const q = norm(question);
  const place = validPlace(location) ? location : undefined;
  const { focus, resolved, named } = resolveFocus(question, history, place);
  const f = facets(q);
  const reply = (
    r: Partial<Reply> & { answer: string; intent: string },
  ): Reply => {
    const fin: Reply = {
      sources: [],
      projects: [],
      destinations: [],
      actions: [],
      followUps: [],
      focus,
      grounded: true,
      ...r,
    };
    fin.projects = [...new Set(fin.projects)].filter((slug) =>
      projectOf("project:" + slug),
    );
    fin.destinations = [...new Set(fin.destinations)].filter(
      isValidDestination,
    );
    if (!fin.focus.length && fin.destinations.length === 1 && fin.grounded)
      fin.focus = ["place:" + fin.destinations[0]];
    const sourceIds = [
      ...fin.sources,
      ...fin.focus.map((id) => "doc:" + id),
      ...fin.projects.map((id) => "doc:project:" + id),
    ];
    fin.sources = [...new Set(sourceIds)].filter((id) =>
      corpus.docs.some((doc) => doc.id === id),
    );
    if (!fin.actions.length) {
      // Project previews already open their case studies.
      fin.actions = fin.destinations
        .filter((id) => !fin.projects.includes(id))
        .slice(0, 2)
        .map((id) => ({ type: "go" as const, id, label: labelFor(id) }));
    }
    fin.actions = dedupeActions(fin.actions)
      .filter((a) =>
        a.type === "go"
          ? isValidDestination(a.id)
          : a.type !== "tour" || !!tours[a.tour],
      )
      .slice(0, 2);
    const asked = new Set(
      [
        ...history.filter((t) => t.role === "user").map((t) => norm(t.content)),
        q,
      ].map((s) => s.replace(/[?.!]+$/, "")),
    );
    const suggestions = r.followUps ?? followUpsFor(fin.focus, fin.intent);
    fin.followUps = [...new Set(suggestions)]
      .filter((s) => !asked.has(norm(s).replace(/[?.!]+$/, "")))
      .slice(0, 2);
    return fin;
  };

  const ents = focus.map(entityById).filter((e) => !!e);
  const projs = focus.map(projectOf).filter((p) => !!p);
  const skills = named.map(entityById).filter((e) => e?.type === "skill");
  const choice =
    /\b(which (?:one|of|would|should|is|better|project)|better|stronger|recommend|pick|choose between)\b/.test(
      q,
    );
  const clarify = () =>
    reply({
      intent: "clarify",
      grounded: false,
      answer:
        projs.length > 1
          ? "Which project do you mean, " + list(projs.map((p) => p.name)) + "?"
          : projs.length
            ? "Which project should I compare with " + projs[0].name + "?"
            : "Which project, role or destination do you mean?",
      followUps:
        projs.length > 1
          ? projs.map((p) => "Open " + p.name)
          : ["Tell me about KickOff26", "Tell me about OmniPitch"],
    });

  if (/\b(who are you|what (?:are you|can (?:i ask|you do|you help)|is your (?:purpose|role)|do you do)|how (?:can|do) i (?:use|navigate|explore) (?:this|the) (?:site|portfolio|island|world)|how (?:does|do) (?:asv\.ai|this (?:site|portfolio|world|assistant)) work|help me (?:get started|explore))\b/.test(q) || /^help[?.!]*$/.test(q))
    return reply({
      intent: "guide", focus: [],
      answer: "I’m ASV.ai, your guide to " + brand + ", Akash’s portfolio. You can ask about a project, compare two of them or find out what he did at Cisco. To visit a place, say “Open Project City” or choose a tour.",
      actions: [tourAction("explore"), { type: "go", id: "projects", label: labelFor("projects") }],
      sources: ["doc:person"], followUps: [],
    });
  if (/\b(where (?:is|does) (?:he|akash) (?:based|located)|his location|location is he|where's (?:he|akash) based)\b/.test(q))
    return reply({ intent: "location", answer: "Akash is based in " + personal.location + ".", focus: ["person"], destinations: ["contact"], followUps: [] });

  if (/\b((?:what|which) (?:guided )?tours|how many tours|list (?:the |all )?tours|tours are (?:there|available))\b/.test(q))
    return reply({
      intent: "tour",
      focus: [],
      answer: "There are six.\n" + tours.map((tour) => "• " + tour.name + ". " + tour.description).join("\n") + "\nRecruiter Express is the shortest.",
      actions: [tourAction("explore"), tourAction("recruiter")],
      sources: ["doc:person"],
      followUps: [],
    });
  if (/\b(favou?rite|like(?:s|d)? (?:best|most)|hobb(?:y|ies)|weakness\w*|better than (?:other|the other|another)|other candidates)\b/.test(q) && !/\b(projects?|apps?)\b/.test(q))
    return reply({
      intent: "unsupported",
      grounded: false,
      focus: [],
      answer: /\b(weakness\w*|better than|candidates)\b/.test(q)
        ? "I can’t judge that fairly, but I can show you the evidence. His recommendations from Cisco and the test results on his project pages are good places to start."
        : "I don’t know. Akash hasn’t shared that here, but it would make a good question for him.",
      destinations: /\b(weakness\w*|better than|candidates)\b/.test(q) ? ["testimonials"] : ["contact"],
      followUps: ["What do his colleagues say?"],
    });

  const namedTour = tours.find((tour) => q.includes(norm(tour.name)));
  if (
    /\b(tours?|show me around|guide me around|where should i (start|go)|what should i see next)\b/.test(q) &&
      !/\b(?:during|on|while (?:on|taking)) (?:the |this |a )?.{0,45}tour\b.*\b(?:explain|how|what did|what was|tell me)\b/.test(q) ||
    /^walk me through (the )?(world|island|portfolio)\b/.test(q) ||
    namedTour && /^(?:start|begin|take|run|launch|show|explore the vora atlas)\b/.test(q)
  ) {
    const action = tourAction(tourFor(q));
    if (action.type !== "tour" || !tours[action.tour]) return clarify();
    const tour = tours[action.tour];
    return reply({
      intent: "tour",
      focus: [],
      answer: tour.name + " visits " + list(tour.steps.map(stopTitle)) + ". You can pause at any stop.",
      actions: [action],
      followUps: [],
    });
  }

  if (/\b(where am i|where are we|what(?:'s| is) (?:here|this (?:place|building|district))|what can i (?:see|do|explore) here)\b/.test(q)) {
    const project = projectOf("project:" + place);
    if (project) return reply({
      intent: "location",
      answer: "You’re at " + project.name + " in Project City. " + projectFacet(project, [], ""),
      focus: ["project:" + project.slug],
      followUps: ["How does it work?", "What did Akash contribute?"],
    });
    const district = places.find((p) => p.id === place);
    const title = district ? (district.site === district.name ? "the " + district.name : district.site + " (" + district.name + ")") : place && place !== "home" ? stopTitle(place) : brand;
    return reply({
      intent: "location",
      answer: "You’re in " + title + ". " + (place === "skills" ? "Pick a technology to see where Akash used it."
        : place === "experience" ? "Explore his roles at Cisco and S&P Global."
        : "I can help you find a project, explore Akash’s work or choose a tour."),
      sources: place === "experience" ? ["doc:role:sp", "doc:role:cisco-fte"] : [place === "skills" ? "doc:skills" : "doc:person"],
      focus: district ? ["place:" + district.id] : [],
      followUps: place === "experience" ? ["What did he do at Cisco?"] : place === "skills" ? ["Which projects use Python?"] : ["Show me around"],
    });
  }

  const eventIds = named.filter((id) => id.startsWith("honor:"));
  const eventQuery = hackathonTopic.test(q) || eventIds.length || /\btanmayee\b/.test(q);
  const events = honors.filter((h) => {
    if (!h.projectSlug && h.id !== "sih") return false;
    const id = "honor:" + h.id;
    if (eventIds.length) return eventIds.includes(id);
    if (/\b(microsoft|tanmayee)\b/.test(q) && eventQuery) return h.id === "microsoft-pl";
    if (focus.includes(id)) return true;
    if (projs.length && eventQuery) return projs.some((p) => p.slug === h.projectSlug);
    return !projs.length && /\b(hackathons?|build[- ]?a[- ]?thon)\b/.test(q) && !/\b(google|amazon|meta|apple|umd)\b/.test(q);
  });
  // Match requests to move. A technical walkthrough or a question about Go is informational.
  const nav =
    /^(?:(?:please|can you|could you|would you|can i|now|then|and|ok|okay|let's)[, ]+)*(?:take me(?! through)|bring me|go (?:to|there|into|back to)|navigate|walk me to|show me the way|open(?! (?:source|to)\b)|visit|enter|teleport me|lead me|guide me to|jump to|head (?:there|to)|return to)\b/.test(q);
  if (nav && !/\b(resume|cv|open source|open to)\b/.test(q)) {
    const place = events.length && eventQuery ? "honors"
      : /\b(certifications?|credentials?|badges?)\b/.test(q)
      ? "certifications"
      : /\b(recommendations?|testimonials?|references?)\b/.test(q)
        ? "testimonials"
        : /\b(intelligence lab|ai lab|observatory)\b/.test(q)
          ? "automation"
          : /\brecruiter\b/.test(q)
          ? "recruiter"
          : /\b(harbou?r|contact)\b/.test(q)
            ? "contact"
            : /\b(city hall|plaza|about|profile)\b/.test(q)
              ? "about"
              : /\bproject city\b/.test(q)
                ? "projects"
                : /\b(achievements?|awards?|honou?rs?)\b/.test(q)
                  ? "honors"
                  : /\b(career|experience)\b/.test(q)
                    ? "experience"
                    : places.find((p) =>
                        [p.name, p.site, p.id].some((a) =>
                          new RegExp("\\b" + escape(norm(a)) + "\\b").test(q),
                        ),
                      )?.id;
    const ids = [
      ...new Set(
        focus
          .map((id) =>
            id.startsWith("place:") ? id.slice(6) : entityById(id)?.destination,
          )
          .filter((id) => !!id),
      ),
    ];
    const id =
      (events.length && eventQuery ? "honors" : named.length && projs.length === 1 ? projs[0].slug : place) ??
      (resolved && ids.length === 1 ? ids[0] : undefined);
    if (!id || !isValidDestination(id)) return clarify();
    const target = focus.filter((f) => entityById(f)?.destination === id);
    const name =
      id === "certifications"
        ? "Certifications"
        : id === "testimonials"
          ? "Recommendations"
          : id === "projects"
            ? "Project City"
            : stopTitle(id);
    return reply({
      intent: "navigate",
      navigate: id,
      answer: "Heading to " + (id === "automation" ? "the " : "") + name + ".",
      destinations: [id],
      focus: target.length ? target : ["place:" + id],
      actions: [{ type: "go", id, label: labelFor(id) }],
      followUps: [],
    });
  }
  if (
    /\b(where (?:can i|is|do i)|how (?:do|can) i|find the|directions? to)\b/.test(
      q,
    )
  ) {
    const remembered = focus.find((id) => id.startsWith("place:"))?.slice(6);
    const place = places.find(
      (p) =>
        q.includes(norm(p.site)) ||
        (remembered === p.id && /\b(that|this|it|them)\b/.test(q)),
    );
    if (place)
      return reply({
        intent: "directions",
        answer: "You can explore " + place.name + " at " + place.site + ".",
        destinations: [place.id],
        focus: ["place:" + place.id],
        followUps: [],
      });
  }
  if (events.length && !/\b(work(?:ed)?|employment|job|employed) at microsoft\b/.test(q)) {
    const event = events.length === 1 ? events[0] : undefined;
    const associated = event?.projectSlug && projectOf("project:" + event.projectSlug);
    if (associated && !eventQuery && (/\b(?:the project|which project|what project)\b/.test(q) ||
      f.some((v) => ["usage", "stack", "architecture", "problem", "contribution"].includes(v)))) {
      return reply({
        intent: "project:" + f.join(","),
        answer: projectFacet(associated, f, question),
        projects: [associated.slug],
        destinations: [associated.slug],
        focus: ["project:" + associated.slug],
      });
    }
    return reply({
      intent: "honors",
      answer: events.map((h) => eventAnswer(h, q)).join("\n\n"),
      destinations: ["honors"],
      focus: events.map((h) => "honor:" + h.id),
      sources: events.filter((h) => h.projectSlug).map((h) => "doc:project:" + h.projectSlug),
      followUps: associated ? ["Tell me about " + associated.name] : [],
    });
  }
  if (/\b(hackathons?|build[- ]?a[- ]?thon)\b/.test(q) && !/\bfork\b/.test(q))
    return reply({ intent: "unsupported", grounded: false, answer: "I can’t confirm that event or result. You can check Akash’s hackathons under Achievements.", focus: [], destinations: ["honors"], followUps: [] });

  if (/\b(resume|cv)\b/.test(q) && !/\b(according|reported|metric|results?)\b/.test(q))
    return reply({
      intent: "resume",
      focus: [],
      answer: "You can download Akash’s resume here. It covers his work at Cisco and S&P Global, his education and his projects.",
      actions: [{ type: "resume", label: "Download resume" }],
      sources: ["doc:person", "doc:edu:masters", "doc:role:cisco-fte", "doc:role:sp"],
      followUps: [],
    });

  if (/\b(github|git hub)\b/.test(q) && !projs.length)
    return reply({ intent: "github", answer: "You can browse Akash’s public repositories at " + personal.github, focus: ["person"], destinations: ["projects"], followUps: [] });
  if (/\b(i am|i'm|as a|for a|for me)\b.*\b(marketer|marketing|non[- ]?technical)\b/.test(q) && !projs.length && !named.length)
    return reply({
      intent: "overview",
      answer: "Akash builds software that makes complex information easier to act on. At S&P Global he built a dashboard that gave stakeholders access to insights three times faster. For a hands-on example, try SnapTask. It turns an event screenshot into a task you can review and add to your calendar.",
      focus: ["project:snaptask"], projects: ["snaptask"], destinations: ["snaptask"], sources: ["doc:role:sp"],
    });
  if (/\b(marketing|marketer|sales|product management|finance|accounting|business development)\b/.test(q) &&
    !/\b(i am|i'm|as a|for a|for me|explain|in plain|non[- ]?technical)\b/.test(q))
    return reply({
      intent: "unsupported", grounded: false,
      answer: "I can’t confirm a role in that field. Akash’s background is in software engineering. At S&P Global, for example, he built an Angular dashboard that gave stakeholders access to insights three times faster.",
      destinations: ["experience"], focus: ["role:sp"], sources: ["doc:person"], followUps: [],
    });
  if (/\b(why (?:should|would) (?:i|we|someone) hire|what sets .* apart|why akash|sell me on|pitch (?:him|akash)|good fit|stand out|value (?:would|could|does)|bring to (?:our|a) team)\b/.test(q) && !projs.length)
    return reply({
      intent: "strengths", focus: ["person"],
      answer: "Akash has experience building software and helping people use it. At Cisco, his team’s average issue resolution time fell by 28% after he built automation and a generative AI troubleshooting tool. He also helped 25+ engineers adopt automation.\n\nKickOff26 shows his work across the stack. He built the tournament simulator, discussion rooms and APIs himself.",
      projects: ["kickoff"], destinations: ["experience", "kickoff"],
      sources: ["doc:role:cisco-fte"], followUps: ["How can I contact him?"],
    });
  if (
    /\b(contact|reach (?:him|out|akash)|get in touch|connect with|e-?mail|linkedin|hire|hiring|available|availability|open to|looking for (work|a job|roles)|opportunit\w*)\b/.test(q) &&
    !projs.length && !/\b(email text|phishing|skills and availability|email (?:traffic|detection)|network availability|available (?:tech|projects?|tours?))\b/.test(q)
  ) {
    const job = /\b(available|availability|hire|hiring|looking|open to|opportunit\w*)\b/.test(q);
    return reply({
      intent: "contact",
      focus: ["place:contact"],
      answer: (job ? "Akash is looking for a full-time software or AI engineering role starting in 2027. " : "") +
        "You can email Akash at " + personal.email + " or reach him on LinkedIn at " + personal.linkedin,
      destinations: ["contact"],
      actions: [
        { type: "email", label: "Email Akash" },
        { type: "go", id: "contact", label: "Open Collaboration Harbour" },
      ],
      sources: ["doc:person"],
      followUps: [],
    });
  }
  if (
    /\b((career|professional|2027|job) (objectives?|goals?|plans?)|objectives?|looking for in 2027|target(ing)? roles?|new grad\w*|roles? (?:is he |he is )?(?:seeking|targeting|looking)|what (?:kind of |type of )?(?:roles|jobs)|what is (?:he|akash) looking for|what does (?:he|akash) want)\b/.test(
      q,
    ) &&
    !projs.length
  )
    return reply({
      intent: "targets",
      focus: ["person"],
      answer: "Akash is looking for a full-time software or AI engineering role starting in 2027. He expects to finish his master’s in software engineering at Maryland that May.",
      destinations: ["contact"],
      sources: ["doc:edu:masters"],
    });
  const theme = labTheme(q);
  if (theme && !projs.length && !skills.length && !named.some((id) => /^(role|cert|honor|edu):/.test(id)))
    return reply({
      intent: "lab:" + theme.id,
      answer: theme.answer,
      projects: theme.projects,
      destinations: ["automation"],
      focus: ["place:automation"],
      sources: [...theme.projects.map((slug) => "doc:project:" + slug), ...(theme.sources ?? [])],
      actions: [{ type: "go", id: "automation", label: labelFor("automation") }],
      followUps: theme.followUps,
    });
  if (/\b(approach(?:es)? (?:to )?(?:problems?|engineering|software|work|building)|(?:approach|solve|tackle)s? (?:a |an |new |hard )?problems?|engineering (?:philosophy|approach)|how does (?:he|akash) (?:work|think)|what (?:drives|motivates|interests) (?:him|akash)|(?:his|akash's) interests|passionate about)\b/.test(q) && !projs.length)
    return reply({
      intent: "approach",
      answer: "Akash starts with the person who has to use the result and what they’d need to trust it. He also tries to break his own work early. For Terrapin Events, that meant sending 50 requests at one seat and checking that exactly one person got it, 20 times in a row.\n\nHe’s most interested in software that makes messy information easier to use, which is what drew him to AI.",
      focus: ["person"], projects: ["terrapin-events"], destinations: ["about"],
      sources: ["doc:person", "doc:project:terrapin-events"], followUps: ["How does he make AI reliable?", "What role is he looking for?"],
    });
  if (
    !projs.length &&
    !named.length &&
    (/\b(where|who) (?:does|is) (?:he|akash) (?:currently |now )?(?:work(?:ing)?|employed)\b(?!.*\b(on|with)\b)/.test(q) ||
      /\b(?:current|present) (?:job|role|position|employer|employment|company)\b/.test(q) ||
      /\bis (?:he|akash) (?:currently )?(?:working|employed)(?: (?:now|right now|currently|anywhere|at the moment))?\W*$/.test(q) ||
      /\bdoes (?:he|akash) (?:currently |still )?(?:have a job|work)(?: (?:now|right now|currently))?\W*$/.test(q))
  )
    return reply({
      intent: "experience",
      answer:
        "Akash is a master’s student at the University of Maryland and has been a Graduate Course Assistant for INST346 there since August 2026. Before that he spent two years as an engineer at Cisco, until July 2025. He’s looking for a full-time software or AI engineering role in 2027.",
      destinations: ["experience"],
      sources: ["doc:edu:masters", "doc:role:cisco-fte"],
    });
  if (/\b(still|currently|now)\b/.test(q) && /\b(work\w*|employed|job)\b/.test(q) && /\bcisco\b/.test(q) && !projs.length)
    return reply({
      intent: "experience",
      answer:
        "No. Akash left Cisco in July 2025 and started his master’s at the University of Maryland that August. He has been a Graduate Course Assistant there since August 2026.",
      destinations: ["experience"],
      sources: ["doc:role:cisco-fte", "doc:edu:masters"],
    });
  if (/\b(when|how long)\b.*\bteach\w*\b/.test(q) && !projs.length)
    return reply({
      intent: "education",
      answer: eduAnswer("edu:masters", "teaching"),
      destinations: ["education"],
      sources: ["doc:edu:masters"],
    });
  if (!resolved) return clarify();
  if (vendor.test(q) || /\b(model provider|what model|which model|what llm|who powers you|what powers you)\b/.test(q) && !projs.length)
    return reply({
      intent: "model", grounded: false, focus: [],
      answer: "I can describe how Akash uses AI in his work. For example, OmniPitch connects each explanation to events in a simulated match.",
      projects: ["omnipitch"], destinations: ["omnipitch"], followUps: [],
    });
  if (
    projs.length >= 2 &&
    (comparison.test(q) || choice || /\b(they|their|them)\b/.test(q))
  ) {
    const pair = projs.slice(0, 2);
    const slugs = pair.map((p) => p.slug);
    const topic = criterion(q, skills[0]?.name);
    if (choice) {
      const ranked = topic ? rankProjects(projs, topic) : [];
      if (
        topic &&
        ranked.length &&
        (topic.order.length || ranked.length === 1)
      ) {
        const selected = ranked[0];
        const other =
          projs.length === 2 ? pair.find((p) => p !== selected) : undefined;
        return reply({
          intent: "compare:recommend",
          answer: recommendation(selected, topic.label, other),
          focus: ["project:" + selected.slug],
          projects: [selected.slug],
          destinations: [selected.slug],
          sources: projs.map((p) => "doc:project:" + p.slug),
          followUps: ["Take me there", "What were the results?"],
        });
      }
      return reply({
        intent: "clarify",
        grounded: false,
        answer:
          "I can’t make a supported choice on that basis. Which technical strength matters most?",
        followUps: [
          "Which one better demonstrates backend engineering?",
          "Which one is stronger for AI?",
        ],
      });
    }
    return reply({
      intent: "compare",
      answer: compareProjects(pair[0], pair[1], f),
      projects: slugs,
      destinations: slugs,
      focus: slugs.map((slug) => "project:" + slug),
      followUps: [
        "Which one better demonstrates backend engineering?",
        "What did he contribute to each?",
      ],
    });
  }
  if (projs.length && ents[0]?.type === "project") {
    const p = projs[0];
    const project = {
      projects: [p.slug],
      destinations: [p.slug],
      focus: ["project:" + p.slug],
    };
    if (
      /\b(millions?|billion\w*|production (?:traffic|users?|uptime|scale|ready|deployment)|daily active|paying customers|real users|clinically proven|guarantee\w*|how many (?:daily |active |paying )?(?:users?|customers?|downloads?|people|clients?|fans)|(?:active|monthly|paying) users|user count|customer count|revenue|profit|adoption rate|uptime|used by|users? (?:in production|does|are|have)|live (?:match|sports|broadcast) data|in production|production[- ]ready|commercially deployed)\b|\b\d[\d,.]*[km+]?\s*(?:users|customers|downloads|fans)\b/i.test(q)
    )
      return reply({
        ...project,
        intent: "unsupported",
        grounded: false,
        answer:
          "That claim isn’t verified for " +
          p.name +
          ". " +
          describe(p.outcome),
      });
    if (
      /\b(simulated|real|live|synthetic|broadcast)\b/.test(q) &&
      p.slug === "omnipitch" && !f.includes("demo")
    )
      return reply({
        ...project,
        intent: "project:evidence",
        answer: "OmniPitch replays simulated events. Each one has a timestamp, so the team can replay the same sequence and keep the commentary in sync. I can’t confirm a live broadcast feed.",
      });
    if (p.slug === "tidewell" && /\b(clinical\w*|medical\w*|validated|diagnos\w*|doctors?)\b/.test(q))
      return reply({
        ...project,
        intent: "project:evidence",
        answer: "No. TideWell is a student prototype. It hasn’t been clinically evaluated, and it isn’t medical advice. " + (/\bdiagnos/.test(q) ? "It doesn’t diagnose anything. " : "") + "Fixed rules look for urgent symptoms and show a prewritten message.",
      });
    if (/\b(who (?:else )?(?:was|were|is|worked|built|made)|team ?mates?|team members?)\b/.test(q) && !/\bakash\b.*\b(build|do|contribute)\b/.test(q))
      return reply({
        ...project,
        intent: "project:team",
        answer: ownership(p) + describe(p.contribution),
      });
    const figures = q.match(/\b\d+(?:\.\d+)?%/g);
    if (figures?.some((figure) => !p.outcome.includes(figure)))
      return reply({ ...project, intent: "unsupported", grounded: false, answer: "I can’t confirm that figure. " + describe(p.outcome) });
    const technology = q.match(
      /\b(?:uses?|used|built (?:in|with)|deployed (?:on|to)) (?:an? )?([a-z][a-z0-9+#.-]+)\b/,
    );
    if (
      !skills.length &&
      technology &&
      /(?:db|sql|graphql|rust|gcp|azure|supabase|firebase|rails|blockchain|solidity|haskell|kotlin|swift|elixir)$/.test(
        technology[1],
      ) &&
      !norm([p.decision, ...p.skills, ...toolsIn(p.slug)].join(" ")).includes(technology[1])
    )
      return reply({
        ...project,
        intent: "unsupported",
        grounded: false,
        answer:
          "That technology isn’t documented for " +
          p.name +
          ". " + stackSentence(p),
      });
    if (
      skills.length &&
      /\b(use[ds]?|using|built (?:on|in|with)|run[s]? on|powered by|deployed|based on|implemented|with|integrate\w*|rely on|part of|feature\w*|include\w*|support\w*)\b/.test(q)
    ) {
      const missing = skills.filter(
        (e) =>
          e &&
          !matchesSkill(p, e.name) &&
          !norm(p.decision).includes(norm(e.name)),
      );
      if (missing.length)
        return reply({
          ...project,
          intent: "unsupported",
          grounded: false,
          answer:
            "The records for " +
            p.name +
            " don’t establish use of " +
            list(missing.map((e) => e!.name)) +
            ". " + stackSentence(p),
        });
      const roles = skills.map((e) => toolRole(p, e!.name)).filter(Boolean);
      if (roles.length && (!f.length || f.join() === "stack"))
        return reply({
          ...project,
          intent: "project:stack",
          answer: (/^(does|did|do|is|was|has|are)\b/.test(q) ? "Yes. " : "") + roles.join(" "),
        });
      if (!f.length) f.push("stack");
    }
    return reply({
      ...project,
      intent: "project:" + (f.join(",") || "summary"),
      answer: projectFacet(p, f, question),
    });
  }

  const roles = ents.filter((e) => e.type === "role");
  const certs = ents.filter((e) => e.type === "cert");
  // “When was the AWS one issued?” after a list of certifications.
  const heldBefore = focus.filter((id) => id.startsWith("cert:")).length || history.some((t) => t.role === "assistant" && t.focus?.some((id) => id.startsWith("cert:")));
  if (!certs.length && heldBefore && /\b(issued|earn(?:ed)?|expire\w*|when|one)\b/.test(q)) {
    const issuer = /\b(aws|amazon)\b/.test(q) ? "amazon" : /\bcisco\b/.test(q) ? "cisco" : "";
    const named = certifications.filter((c) => issuer && c.issuer.toLowerCase().includes(issuer));
    if (named.length)
      return reply({
        intent: "certs",
        answer: named.map((c) => c.name + " was issued in " + c.issued + ".").join(" "),
        destinations: ["certifications"],
        focus: named.map((c) => "cert:" + c.id),
      });
  }
  // Name an issuer only when the published records hold a credential from it.
  const asksCredential = /\b(?:certified|certifications?|credentials?|badges?|certificates?)\b/.test(q);
  const credentialIssuer = asksCredential
    ? /\b(?:aws|amazon|azure|microsoft|gcp|google|oracle|pmp|kubernetes|cisco)\b/.exec(q)?.[0].replace("aws", "amazon")
    : undefined;
  const fromVendor = certifications.filter((c) => credentialIssuer && c.issuer.toLowerCase().includes(credentialIssuer));
  // Holding one AWS credential says nothing about the others.
  const otherAws = credentialIssuer === "amazon" && !certs.length &&
    /\b(architect|developer|sysops|devops|cloud practitioner|cloudops|data engineer|security|networking|machine learning|professional|associate|specialty)\b/.test(q);
  if (credentialIssuer && (!fromVendor.length || otherAws)) {
    return reply({intent:"unsupported",grounded:false,
      answer:"I can’t verify that credential. Akash’s listed certifications are " + list(certifications.map((c) => c.name)) + ".",
      destinations:["certifications"],focus:certifications.map(x=>"cert:"+x.id)});
  }
  if (
    certs.length ||
    /\b(certif\w*|credentials?|ccna|devnet|badges?|blue belt|cisco ai recognition)\b/.test(
      q,
    )
  ) {
    const selected = certifications.filter((x) =>
      certs.length
        ? certs.some((e) => e.id === "cert:" + x.id)
        : credentialIssuer
          ? fromVendor.includes(x)
          : /\b(ai|generative)\b/.test(q)
          ? x.skills.includes("Generative AI")
          : true,
    );
    const status = /\b(active|current\w*|valid|expire\w*|renew\w*)\b/.test(q)
      ? " I only have issue dates here. The linked Credly page shows the current status."
      : "";
    return reply({
      intent: certs.length ? "cert" : "certs",
      answer:
        selected
          .map(
            (c) => (selected.length > 1 ? "• " : "") + c.name + (selected.length > 1 ? ", " : " was issued by ") + c.issuer + (selected.length > 1 ? ", " : " in ") + c.issued + (selected.length > 1 ? "" : "."),
          )
          .join("\n") + status,
      destinations: ["certifications"],
      focus: selected.map((x) => "cert:" + x.id),
    });
  }
  const awards = ents.filter((e) => e.type === "honor");
  if (
    awards.length ||
    (!roles.length &&
      /\b(awards?|honou?rs?|achievements?|hackathons?|medal|recogni\w*)\b/.test(
        q,
      ))
  ) {
    const school = ents.find((e) => e.type === "edu");
    if (school?.id === "edu:masters")
      return reply({
        intent: "unsupported",
        grounded: false,
        answer:
          "I can’t verify a University of Maryland award. His academic Gold Medal was awarded at Vasavi.",
        destinations: ["honors"],
        focus: ["honor:vce-gold-medal"],
      });
    const selected = awards.length
      ? honors.filter((x) => awards.some((e) => e.id === "honor:" + x.id))
      : school?.id === "edu:bachelors"
        ? honors.filter((h) => h.organization.includes("Vasavi"))
        : honors;
    const correction =
      /\b(won|winner|win)\b/.test(q) && selected.some((h) => h.id === "sih")
        ? "The Smart India Hackathon record confirms finalist status only.\n"
        : "";
    return reply({
      intent: "honors",
      answer:
        correction +
        selected
          .map(
            (h) =>
              "• " +
              [h.title, h.organization].filter(Boolean).join(", ") +
              " (" +
              h.dateLine +
              "). " +
              describe(h.description),
          )
          .join("\n"),
      destinations: ["honors"],
      focus: selected.map((h) => "honor:" + h.id),
    });
  }
  if (/\b(ph\.?d\.?|doctorate|doctoral degree)\b/.test(q))
    return reply({
      intent: "unsupported",
      grounded: false,
      answer:
        "I can’t verify a doctorate. The records list a B.E. in Computer Science Engineering and an M.S. in Software Engineering expected in May 2027.",
      destinations: ["education"],
      focus: ["edu:bachelors", "edu:masters"],
    });
  const employer = q.match(
    /\b(?:work(?:ed|ing)?|intern(?:ed)?|employed|job|role|position|team|engineer|employment|career|experience|internship|did he (?:build|do)) (?:did he have |was he )?(?:at|for) ([a-z0-9&]+)/,
  );
  if (
    employer &&
    !roles.length &&
    !/^(?:the|his|a|any|that|this|how|what|which|umd|maryland|vasavi|university)$/.test(
      employer[1],
    )
  )
    return reply({
      intent: "unsupported",
      grounded: false,
      answer:
        "I can’t verify that employment. Akash’s work history lists Cisco and S&P Global.",
      destinations: ["experience"],
      focus: experiences.map((e) => "role:" + e.id),
    });
  if (
    roles.length &&
    /(?:[$€£₹]\s*\d|\b\d[\d,.]*\s*(?:million|billion|thousand|dollars?|usd|inr)\b|\b(?:revenue|monetary|dollar savings)\b)/i.test(
      question,
    )
  )
    return reply({
      intent: "unsupported",
      grounded: false,
      answer:
        "I can’t verify a monetary impact for this work. The documented outcomes cover " +
        (roles.some((r) => r.id === "role:cisco-fte")
          ? "resolution time, team hours and service reliability."
          : "engineering and process improvements."),
      focus: roles.map((r) => r.id),
      destinations: ["experience"],
    });
  const percentages = [...q.matchAll(/\b(\d+(?:\.\d+)?)\s*%/g)].map(
    (m) => m[1] + "%",
  );
  if (percentages.length) {
    const metrics = experiences.flatMap((e) =>
      e.points
        .filter((pt) =>
          pt.match(/\b\d+(?:\.\d+)?%/g)?.some((v) => percentages.includes(v)),
        )
        .map((pt) => ({ e, pt })),
    );
    const scoped = roles.length
      ? metrics.filter((m) => roles.some((e) => e.id === "role:" + m.e.id))
      : metrics;
    if (roles.length && metrics.length && !scoped.length)
      return reply({
        intent: "unsupported",
        grounded: false,
        answer:
          "That percentage belongs to a different role. " +
          metrics
            .map(({ e, pt }) => e.company + " (" + e.role + ") — " + pt)
            .join(" "),
        destinations: ["experience"],
        focus: [...new Set(metrics.map(({ e }) => "role:" + e.id))],
      });
    if (scoped.length)
      return reply({
        intent: "role:metric",
        answer: scoped
          .map(({ e, pt }) => e.company + " (" + e.role + ") — " + pt)
          .join("\n"),
        destinations: ["experience"],
        focus: [...new Set(scoped.map(({ e }) => "role:" + e.id))],
      });
    if (roles.length)
      return reply({
        intent: "unsupported",
        grounded: false,
        answer:
          "I can’t verify that percentage for this role. " +
          roleAnswer(roles[0].id, q),
        destinations: ["experience"],
        focus: [roles[0].id],
      });
  }
  if (roles.length && skills.length) {
    const missing = skills.filter((s) => s && !skillRoles(s.name).some((e) => roles.some((r) => r.id === "role:" + e.id)));
    if (missing.length && !/\b(network automation|routing and switching|routing & switching)\b/.test(q))
      return reply({
        intent: "unsupported", grounded: false,
        answer: "I can’t confirm that Akash used " + list(missing.map((s) => s!.name)) + " in that role. " +
          roleAnswer(roles[0].id, roles[0].id === "role:cisco-fte" ? "logs" : ""),
        destinations: ["experience"], sources: ["doc:skills"], focus: roles.map((r) => r.id), followUps: [],
      });
  }
  if (
    /\b(team hours|hours (?:a|per|each) week|how many engineers|automation ambassador)\b/.test(q) &&
    !roles.some((e) => e.id === "role:sp")
  )
    return reply({
      intent: "role:adoption",
      answer: roleAnswer("role:cisco-fte", "ambassador"),
      focus: ["role:cisco-fte"],
      destinations: ["experience"],
    });
  if (/\b(network automation|routing (?:and|&) switching)\b/.test(q)) {
    const routing = /\brouting\b/.test(q);
    return reply({
      intent: "networking",
      answer: routing
        ? "Routing & switching are part of Akash’s CCNA training. " + roleAnswer("role:cisco-fte", "networks")
        : "Akash worked on network automation at Cisco. He used Python and a generative AI tool to help engineers troubleshoot issues from logs. Average resolution time fell by 28%.",
      focus: ["role:cisco-fte"], destinations: ["experience"], sources: [routing ? "doc:cert:ccna" : "doc:cert:devnet-associate", ...skills.map((s) => "doc:" + s!.id)],
    });
  }
  if (
    /\b(networks?|networking|ios xr|sla|incidents?)\b/.test(q) &&
    !roles.some(
      (e) =>
        e.id === "role:sp" ||
        (e.id === "role:cisco-intern" && roles.length === 1),
    )
  )
    return reply({
      intent: "networking",
      answer:
        roleAnswer("role:cisco-fte", "networks") +
        "\n\nDuring his Cisco internship, he applied CCNA and DevNet knowledge to 50+ production support workflows.",
      focus: ["role:cisco-fte"],
      sources: [
        ...skills.map((s) => "doc:" + s!.id),
        "doc:role:cisco-intern",
        "doc:cert:ccna",
        "doc:cert:devnet-associate",
      ],
      destinations: ["experience", "certifications"],
    });
  if (roles.length) {
    if (comparison.test(q) && roles.length >= 2) {
      const jobs = roles.map((r) =>
        experiences.find((e) => r.id === "role:" + e.id)!,
      );
      return reply({
        intent: "compare:roles",
        answer: jobs
          .map(
            (e) =>
              "• " +
              e.company +
              " — " +
              e.role +
              " (" +
              e.period +
              "). " +
              e.points[0],
          )
          .join("\n"),
        destinations: ["experience"],
        focus: roles.map((r) => r.id),
      });
    }
    const relevant = roles.filter((role) =>
      skills.some((s) => s && skillRoles(s.name).some((e) => role.id === "role:" + e.id)));
    const selected = relevant.length ? relevant :
      roles.length > 1 && /\b(automation ambassador|troubleshooting|log analysis|generative|full[- ]?time|10,?000|25\+|ai|automation|saved|hours)\b/.test(q)
        ? roles.filter((r) => r.id !== "role:cisco-intern") : roles;
    return reply({
      intent: "role",
      answer: selected.map((r) => roleAnswer(r.id, q)).join("\n\n"),
      destinations: ["experience"],
      focus: selected.map((r) => r.id),
    });
  }
  const edus = ents.filter((e) => e.type === "edu");
  if (edus.length)
    return reply({
      intent: "education",
      answer: edus.map((e) => eduAnswer(e.id, q)).join("\n\n"),
      destinations: ["education"],
      focus: edus.map((e) => e.id),
    });

  if (
    /\b(projects?|work|examples?)\b/.test(q) &&
    /\b(solo|team|forks?|coursework|collaborative)\b/.test(q)
  ) {
    const kind = /\bsolo\b/.test(q)
      ? /solo/i
      : /\bforks?\b/.test(q)
        ? /fork/i
        : /team/i;
    const ps = studies.filter((p) => kind.test(p.role));
    return reply({
      intent: "project-search",
      answer: ps
        .map(
          (p) =>
            "• " + p.name + " — " + p.role + ". " + describe(p.contribution),
        )
        .join("\n"),
      projects: ps.map((p) => p.slug),
      destinations: ["projects"],
      focus: ps.slice(0, 4).map((p) => "project:" + p.slug),
    });
  }
  // Use a single, evidence-backed recommendation when the visitor asks for a starting point.
  if (
    /\b(projects?|apps?|case stud\w*|examples?|work)\b/.test(q) &&
    /\b(best|strongest|most advanced|pick|recommend\w*|start with|should i|which one|suggest\w*)\b/.test(
      q,
    )
  ) {
    const topic = criterion(q, skills[0]?.name);
    const best = topic && rankProjects(studies, topic)[0];
    if (topic && best)
      return reply({
        intent: "recommend",
        answer: recommendation(best, topic.label),
        focus: ["project:" + best.slug],
        projects: [best.slug],
        destinations: [best.slug],
        followUps: ["Take me there", "What was his contribution?"],
      });
  }
  const skill = ents.find((e) => e.type === "skill");
  if (skill) {
    if (
      skills.length === 1 &&
      /\b(ai|ml)\b/.test(q) &&
      /\b(projects?|both)\b/.test(q)
    ) {
      const topic = criterion("ai")!;
      const ps = rankProjects(studies, topic).filter((p) =>
        matchesSkill(p, skill.name),
      );
      return reply({
        intent: "skill",
        grounded: !!ps.length,
        projects: ps.map((p) => p.slug),
        destinations: ["skills"],
        answer: ps.length
          ? "AI projects using " +
            skill.name +
            " include " +
            list(ps.map((p) => p.name)) +
            "."
          : "I can’t verify an AI project using that technology.",
        focus: ps.slice(0, 4).map((p) => "project:" + p.slug),
        sources: ["doc:" + skill.id],
      });
    }
    if (skills.length > 1 && /\b(projects?|both|together)\b/.test(q)) {
      const ps = studies.filter((p) =>
        skills.every((e) => e && matchesSkill(p, e.name)),
      );
      const names = list(skills.map((s) => s!.name));
      return reply({
        intent: "skill",
        answer: ps.length
          ? list(ps.map((p) => p.name)) + " used " + names + "."
          : "I can’t verify a project using " + names + " together.",
        grounded: !!ps.length,
        projects: ps.map((p) => p.slug),
        destinations: ["skills"],
        focus: ps.map((p) => "project:" + p.slug).slice(0, 4),
        sources: skills.map((s) => "doc:" + s!.id),
      });
    }
    const s = skillAnswer(skill.name, q);
    return reply({
      intent: "skill",
      grounded: s.supported,
      answer: s.text,
      followUps: s.projects.length ? ["Tell me about " + projectOf("project:" + s.projects[0])!.name] : [],
      projects: s.projects,
      destinations: s.projects.length ? s.projects.slice(0, 2) : ["skills"],
      focus: [skill.id, ...s.projects.map((p) => "project:" + p)].slice(0, 4),
      sources: s.sources,
    });
  }

  // Never reflect a visitor-supplied technology string, URL or token.
  if (/\b(rust|haskell|solidity|swift|kotlin|elixir|graphql|ruby|rails|blockchain|dynamodb|firebase|supabase|cobol|snowflake|scala|laravel|vue|svelte)\b/.test(q))
    return reply({
      intent: "unknown-skill",
      grounded: false,
      answer: "I don’t see that technology in Akash’s skills, projects or work history. His documented tools include Python, TypeScript, FastAPI and React.",
      sources: ["doc:skills"], destinations: ["skills"], followUps: [],
    });
  // Topic intents without a named entity
  if (
    /\b(educat\w*|degree|degrees|study|studied|studying|university|college|school|gpa|graduat\w*|masters|bachelor)\b/.test(
      q,
    )
  )
    return reply({
      intent: "education",
      answer: /\b(graduate|graduation|graduating|finish)\b/.test(q) ? eduAnswer("edu:masters", q) :
        education.map((e) => eduAnswer("edu:" + e.id, q)).join("\n\n"),
      destinations: ["education"],
      focus: /\b(graduate|graduation|graduating|finish)\b/.test(q) ? ["edu:masters"] : education.map((e) => "edu:" + e.id),
    });
  if (/\b(gcp|google cloud)\b/.test(q))
    return reply({
      intent: "unsupported",
      grounded: false,
      answer: "I can’t verify a Google Cloud deployment. At S&P Global, Akash connected Python APIs to AWS Lambda.",
      sources: ["doc:role:sp"],
      destinations: ["skills"],
    });
  if (/\bazure\b/.test(q))
    return reply({
      intent: "cloud",
      answer: "The OmniPitch team shared a demo on Azure Container Apps. Akash’s work focused on replay controls, commentary timing, the Spanish interface and the match views.",
      destinations: ["omnipitch"], projects: ["omnipitch"], focus: ["project:omnipitch"],
    });
  if (
    /\b(graph database|graph queries|document store|polyglot persistence)\b/.test(
      q,
    )
  )
    return reply({
      intent: "databases",
      answer: projectFacet(projectOf("project:healthcare")!, ["database"], q),
      destinations: ["healthcare"],
      projects: ["healthcare"],
      focus: ["project:healthcare"],
    });
  if (/\b(database|databases|db|sql|data stores?)\b/.test(q)) {
    return reply({
      intent: "databases",
      answer: "The healthcare project is a good example of how Akash’s team chose between databases. They used PostgreSQL for structured records, MongoDB for documents and Neo4j for relationships.\n\nKickOff26 uses Neon PostgreSQL for tournament records. Movie Mania uses MySQL for bookings.",
      projects: ["healthcare", "kickoff", "movie-mania"],
      destinations: ["healthcare", "skills"],
      focus: ["project:healthcare"],
    });
  }
  if (
    /\b(cloud|aws|azure|gcp|deploy\w*|devops|serverless|lambda|docker|kubernetes|infrastructure)\b/.test(
      q,
    )
  ) {
    return reply({
      intent: "cloud",
      answer: "At S&P Global, Akash connected Python APIs to AWS Lambda, cutting manual processing time by 67%. He deployed TerpPlanner’s frontend on Vercel and its backend on Render. The OmniPitch team’s demo runs on Azure Container Apps.",
      projects: ["terp", "omnipitch"],
      destinations: ["skills"],
      sources: ["doc:role:sp"],
    });
  }
  if (/\b(?:backend|back[- ]end|server[- ]side|web)\b/.test(q) && /\bframeworks?\b/.test(q))
    return reply({
      intent: "backend:frameworks",
      answer: "Akash used Django for a resource management tool during his Cisco internship and for the registration service in Terrapin Events. He built FastAPI services for KickOff26 and TerpPlanner. He also lists Flask and Spring Boot, though I can’t tie those to a specific project here.",
      projects: ["terrapin-events","kickoff","terp"], destinations: ["skills"],
      sources: ["doc:role:cisco-intern", "doc:skills"],
    });
  if (/\b(systems? design|software architecture)\b/.test(q))
    return reply({
      intent: "design",
      answer: "Terrapin Events is a good place to start. Akash built a Django registration service that locks the event row in PostgreSQL so simultaneous requests cannot claim the same seat. KickOff26 uses a shared WebSocket gateway for fan rooms and match updates.\n\nFor data design, the healthcare team put a single Python interface in front of PostgreSQL, MongoDB and Neo4j. Each database has its own query layer.",
      projects: ["terrapin-events", "kickoff", "healthcare"], destinations: ["terrapin-events", "healthcare"],
      focus: ["project:terrapin-events","project:kickoff", "project:healthcare"], actions: [tourAction("backend")],
    });
  if (
    /\b(backend|back-end|back end|apis?|server|services|distributed|real[- ]time|systems engineering)\b/.test(
      q,
    )
  ) {
    return reply({
      intent: "backend",
      answer:
        "Start with KickOff26. Akash built a FastAPI service backed by PostgreSQL and used a shared WebSocket gateway for fan rooms and score updates.\n\nFor data modeling, his Maryland team brought PostgreSQL, MongoDB and Neo4j together behind one interface. At Cisco, he built a resource management system with Angular and Django as an intern.",
      projects: ["kickoff", "healthcare"],
      destinations: ["kickoff", "healthcare"],
      focus: ["project:kickoff"],
      sources: ["doc:role:cisco-intern"],
      actions: [
        { type: "go", id: "kickoff", label: labelFor("kickoff") },
        tourAction("backend"),
      ],
    });
  }
  if (
    /\b(ai|a\.i\.|artificial intelligence|machine learning|ml|llms?|genai|generative|deep learning|rag|automation)\b/.test(
      q,
    )
  ) {
    const ml = /\b(machine learning|ml|deep learning|computer vision)\b/.test(q);
    const projects = ml ? ["phishing", "traffic-signs"] : ["omnipitch", "terp"];
    return reply({
      intent: "ai",
      answer: ml ? "At Maryland, Akash worked on a team that combined email text and brand images in a PyTorch phishing classifier. His earlier traffic sign project uses a convolutional network and a desktop app for trying new images."
        : "At Cisco, Akash built a generative AI tool that helped engineers find the cause of a network problem in their logs. Average resolution time fell by 28%.\n\nSince then he’s built TerpPlanner, an assistant that checks degree rules before it suggests a course, and worked on OmniPitch, where you can check AI commentary against the match. The Intelligence Lab brings these together.",
      projects,
      destinations: ["automation"],
      actions: [tourAction("ai")],
      sources: ml ? [] : ["doc:role:cisco-fte", "doc:cert:genai-blue-belt"],
    });
  }
  if (
    !/\b(projects?|apps?|showcase|introduce|case stud\w*)\b/.test(q) &&
    /\b(recommendations?|testimonials?|references?|colleagues?|managers?|feedback|endorse\w*|people say|others say|what do .* say|work(ing)? with (him|akash))\b/.test(q)
  )
    return reply({
      intent: "recommendations",
      answer: "Jagadeesan Subramani, who managed Akash directly at Cisco, highlighted his teamwork and technical skills. Ankit Kapoor singled out his calm approach to solving problems under pressure. Naresh Tikader praised his work ethic and willingness to learn.",
      destinations: ["testimonials"],
      sources: testimonials.map((t) => "doc:rec:" + t.id),
      followUps: [],
    });
  if (
    /\b(leader\w*|lead|mentor\w*|teach\w*|ambassador|soft skills|collaborat\w*|communicat\w*)\b/.test(
      q,
    )
  )
    return reply({
      intent: "leadership",
      answer:
        "At Cisco, Akash helped 25+ engineers adopt automation as the team’s Automation Ambassador. Since August 2026 he has been a Graduate Course Assistant for INST346 at Maryland. At Vasavi, the computer science department recognized him with its Young Leader Award.",
      destinations: ["experience", "honors"],
      sources: [
        "doc:role:cisco-fte",
        "doc:edu:masters",
        "doc:honor:young-leader",
      ],
    });
  if (
    /\b(which|what|any|recommend|suggest|show) (of his |a |me |his )?(projects?|apps?|work)\b/.test(
      q,
    ) &&
    !/\b(strongest|best|impressive|favorite|all)\b/.test(q)
  ) {
    const hits = retrieve(question, [], 3, "project:");
    if (hits.length) {
      const ps = hits.map((d) => projectOf(d.entity)!);
      return reply({
        intent: "project-search",
        answer: ps
          .map(
            (p) =>
              "• " +
              p.name +
              " — " +
              describe(p.desc) +
              " (" +
              p.role.toLowerCase() +
              ")",
          )
          .join("\n"),
        projects: ps.map((p) => p.slug),
        destinations: ps.map((p) => p.slug),
        sources: hits.map((d) => d.id),
        focus: hits.map((d) => d.entity),
      });
    }
    if (
      /\b(about|involve|uses?|using|relevant to|include\w*|built with)\b/.test(
        q,
      )
    )
      return reply({
        intent: "unsupported",
        grounded: false,
        answer: "I can’t verify a project matching that description.",
        destinations: ["projects"],
      });
  }
  if (/\b(programming languages?|what languages?|which languages?|code in)\b/.test(q))
    return reply({
      intent: "skills:languages",
      answer: "Akash lists Python, Java, C++, JavaScript, TypeScript, Go and SQL. He used Python for KickOff26’s backend and TypeScript for its interface.",
      destinations: ["skills"], sources: ["doc:skills", "doc:project:kickoff"], followUps: ["Which projects use Python?"],
    });
  if (/\b(front[- ]?end|full[- ]?stack|web (?:apps?|development|interfaces?))\b/.test(q))
    return reply({
      intent: "frontend",
      answer: "Akash built TerpPlanner’s Next.js dashboard and connected it to a FastAPI backend. On the OmniPitch team, he worked on the React replay controls, commentary timing and Spanish interface. At S&P Global he built a dashboard in Angular.",
      projects: ["terp", "omnipitch"], destinations: ["skills"], actions: [tourAction("full-stack")], sources: ["doc:role:sp"],
    });
  if (/\b(skills?|technologies|tech stack|languages|tools|frameworks|technical strengths?|expertise)\b/.test(q))
    return reply({
      intent: "skills",
      answer: "Python and TypeScript are a good starting point. Akash used them to build KickOff26’s backend and web interface. He’s also worked with Django at Cisco, React on OmniPitch and PyTorch on a phishing classifier.",
      destinations: ["skills"],
      sources: ["doc:skills", "doc:project:kickoff", "doc:role:cisco-intern", "doc:project:omnipitch", "doc:project:phishing"],
      followUps: ["Which databases has he used?", "What did he build with Django?"],
    });
  if (/\b(what (?:kind|types?|sort) of (?:software|applications?|apps?|products?|work)|what (?:software|applications?|apps?|products?) (?:does|has)|what (?:does|has) (?:he|akash) (?:build|built|make|create|develop|work on)|what is (?:he|akash) building)\b/.test(q))
    return reply({
      intent: "overview",
      answer: "Akash builds web applications, backend services and AI tools. At Cisco, he automated parts of network troubleshooting. He also built a planner that helps Maryland students choose courses and a World Cup app for exploring tournament predictions.",
      focus: ["person"], projects: ["terp", "kickoff"], destinations: ["experience"],
      sources: ["doc:role:cisco-fte"], followUps: ["Tell me about TerpPlanner", "What was his role at Cisco?"],
    });
  if (/\b(who is|who's|about akash|introduce|strengths?|professional identity|tell me about (him|akash|yourself)|background|bio|specializ\w*|focus on|what does (?:akash|he) do|describe (?:him|akash))\b/.test(q) ||
    /^(akash|who)[?.!]*$/.test(q))
    return reply({
      intent: "identity",
      answer: personal.name + " is a software engineer who builds web applications, backend services and AI tools. At Cisco, he built automation and a troubleshooting tool that helped cut average resolution time by 28%.\n\nHe expects to complete his M.S. in Software Engineering at the University of Maryland in May 2027.",
      destinations: ["about"],
      sources: ["doc:person", "doc:role:cisco-fte", "doc:edu:masters"],
    });
  if (/\b(experience|career|work history|engineering contributions?|professional|jobs?|worked|employ\w*|journey|where (?:did|does) (?:akash|he) work|companies|professional highlights?)\b/.test(q))
    return reply({
      intent: "experience",
      answer: "At Cisco, Akash started as an intern building an Angular and Django tool for assigning work. As a Technical Consulting Engineer, he built Python automation and a generative AI troubleshooting tool. Average resolution time fell by 28%.\n\nEarlier, he interned at S&P Global, where he connected Python APIs to AWS Lambda and cut manual processing time by 67%.",
      destinations: ["experience"],
      sources: experiences.map((e) => "doc:role:" + e.id),
      focus: experiences.map((e) => "role:" + e.id),
    });
  if (
    /\b(projects?|portfolio|built|build|work samples|strongest|best|impressive|favorite)\b/.test(
      q,
    )
  ) {
    const all = /\b(all|every|list)\b/.test(q);
    const fe = studies.filter((p) => all || p.featured);
    return reply({
      intent: "projects",
      answer:
        (all
          ? "You can visit all of these in Project City."
          : "These are good places to start.") +
        "\n" +
        fe
          .map(
            (p) =>
              "• " +
              p.name +
              ", " +
              p.domain.toLowerCase().replace(/\bai\b/, "AI") +
              " (" +
              p.role.toLowerCase().replace("umd", "UMD") +
              ")",
          )
          .join("\n"),
      projects: fe.map((p) => p.slug),
      destinations: ["projects", ...fe.map((p) => p.slug)],
      focus: fe.map((p) => "project:" + p.slug),
      actions: [
        { type: "go", id: "projects", label: "Open Project City" },
        tourAction("software"),
      ],
    });
  }

  // A weak keyword hit is not a reason to quote a whole profile or testimonial.
  if (!OFFTOPIC_HINT.test(q)) {
    const docs = retrieve(question, focus, 3);
    const best = docs[0];
    const project = best && projectOf(best.entity);
    if (project && best.keywords && words(best.keywords).some((token) => words(q).includes(token))) {
      return reply({
        intent: "retrieved", answer: projectFacet(project, f, question),
        sources: [best.id], destinations: [project.slug], projects: [project.slug], focus: [best.entity],
      });
    }
  }
  return reply({
    intent: "out-of-scope",
    grounded: false,
    answer:
      "I only know about Akash’s work, so I can’t help with that. Try asking about his projects, his time at Cisco, or his skills.",
    followUps: [
      "What are his strongest projects?",
      "What did he build at Cisco?",
    ],
  });
}

export function labelFor(id: string) {
  const p = studies.find((s) => s.slug === id);
  if (p) return "Enter " + p.name;
  if (id === "certifications") return "See the credentials";
  if (id === "testimonials") return "Read the recommendations";
  if (id === "recruiter") return "Open Recruiter view";
  if (id === "projects") return "Open Project City";
  const place = places.find((x) => x.id === id);
  if (id === "automation") return "Visit the " + lab;
  return place ? "Visit " + place.site : "Open " + id;
}
function followUpsFor(focus: string[], intent: string): string[] {
  const p = focus.map((f) => projectOf(f)).find(Boolean);
  if (p && focus.filter((f) => f.startsWith("project:")).length > 1)
    return ["Tell me about " + p.name, "Compare the first two projects"];
  if (p) {
    const other =
      studies.find(
        (s) => s !== p && s.skills.some((k) => p.skills.includes(k)),
      ) ?? studies.find((s) => s !== p)!;
    return [
      ...(!intent.includes("architecture") ? ["How does it work?"] : []),
      ...(!intent.includes("contribution")
        ? ["What was his contribution?"]
        : []),
      `Compare it with ${other.name}`,
    ];
  }
  if (focus.some((f) => f.startsWith("role:")))
    return [
      "What results did he achieve there?",
      "Which skills did he use?",
      "What did he study?",
    ];
  if (intent === "identity")
    return [
      "What did he do at Cisco?",
      "Show me his strongest projects",
      "Is he looking for work?",
    ];
  return [
    "Show me his strongest projects",
    "What backend experience does he have?",
    "How can I contact him?",
  ];
}
/** Validate an id coming from a model or a client against the registry. */
export const isValidDestination = (id: string) =>
  info.includes(id) || studies.some((s) => s.slug === id);
