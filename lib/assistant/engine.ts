/**
 * ASV.ai reasoning core. Pure TypeScript, runs on the server (with or
 * without a model) and in the browser as an offline fallback.
 *
 * Pipeline: guardrails → mention extraction (aliases + typo tolerance) →
 * conversational focus resolution → intent and facet detection →
 * BM25 retrieval → grounded composition → validated structured actions.
 */
import { personal, experiences, education } from "../data";
import { studies } from "../studies";
import { certifications } from "../certifications";
import { honors } from "../honors";
import { matchesSkill, tours, places, info, stopTitle } from "../world";
import {
  corpus,
  testimonials,
  entityById,
  projectOf,
  DB_TERMS,
  CLOUD_TERMS,
  type Doc,
} from "./corpus";

import {
  comparison,
  escape,
  facets,
  norm,
  resolveFocus,
  words,
  type Turn,
} from "./context";
import {
  compareProjects,
  criterion,
  describe,
  list,
  projectFacet,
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
const tourIndex = (name: string) => tours.findIndex((t) => t.name === name);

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
export function retrieve(query: string, focus: string[], k = 5): Doc[] {
  const q = [
    ...new Set(
      words(query)
        .map((t) => t.replace(/\.$/, ""))
        .filter((t) => !STOP.has(t) && t.length > 1),
    ),
  ];
  const N = corpus.docs.length;
  const scored = corpus.docs.map((d, i) => {
    if (d.entity === "skills" || d.entity.startsWith("skill:"))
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
  const head =
    e.role + " at " + e.company + ", " + e.location + " (" + e.period + ").";
  const specific = [
    /network\w*|ios xr|users|incidents?|sla|reliability/,
    /ambassador|engineers|mentored|team hours|adoption/,
    /troubleshooting|log analysis|generative|resolution time/,
    /dashboard|stakeholders?/,
    /task allocation|resource management/,
  ].find((re) => re.test(q));
  const relevant = specific
    ? e.points.filter((pt) => specific.test(norm(pt)))
    : [];
  const points = relevant.length ? relevant : e.points;
  return (
    head +
    (points.length === 1
      ? " " + points[0]
      : "\n" + points.map((p) => "• " + p).join("\n"))
  );
}
function eduAnswer(id: string): string {
  const e = education.find((x) => "edu:" + x.id === id)!;
  return (
    `${e.role}, ${e.company} (${e.period}).\n` +
    e.points.map((p) => "• " + p).join("\n")
  );
}
function skillAnswer(name: string) {
  const ps = studies.filter(
    (p) =>
      matchesSkill(p, name) ||
      p.skills.some((s) => s.toLowerCase() === name.toLowerCase()),
  );
  const term = new RegExp("(^|[^a-z0-9])" + escape(name) + "(?![a-z0-9])", "i");
  const roles = experiences.filter((e) => e.points.some((pt) => term.test(pt)));
  const bits: string[] = [];
  if (ps.length)
    bits.push(`${name} appears in ${list(ps.map((p) => p.name))}.`);
  for (const r of roles)
    bits.push(
      r.company + " (" + r.role + ") — " + r.points.find((pt) => term.test(pt)),
    );
  if (!bits.length)
    bits.push(
      `${name} is listed in his skills, but no verified project or role in this portfolio documents it in detail.`,
    );
  return {
    text: bits.join(" "),
    projects: ps.map((p) => p.slug),
    sources: roles.map((r) => "doc:role:" + r.id),
  };
}
const by = (terms: string[]) =>
  studies.filter((p) =>
    p.skills.some((s) =>
      terms.some((t) => s.toLowerCase().includes(t.toLowerCase())),
    ),
  );

// ---------- the composer ----------
export function respond(input: string, history: Turn[] = []): Reply {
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
      const r = respondOne(p, turns);
      turns.push(
        { role: "user", content: p },
        { role: "assistant", content: r.answer, focus: r.focus },
      );
      return r;
    });
    return merge(replies);
  }
  return respondOne(question, history);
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

function respondOne(question: string, history: Turn[]): Reply {
  const q = norm(question);
  const { focus, resolved, named } = resolveFocus(question, history);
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

  if (
    /\b(tours?|show me around|guide me around|where should i (start|go)|what should i see next)\b/.test(
      q,
    ) ||
    /^walk me through (the )?(world|island|portfolio)\b/.test(q)
  ) {
    const desired = /\bai\b|automation/.test(q)
      ? "AI & automation"
      : /back[- ]?end/.test(q)
        ? "Backend systems"
        : /recruit/.test(q)
          ? "Recruiter overview"
          : /full[- ]?stack/.test(q)
            ? "Full-stack engineering"
            : /selected|projects|featured/.test(q)
              ? "Selected engineering"
              : "Island tour";
    const t = tourIndex(desired);
    if (t < 0) return clarify();
    const tour = tours[t];
    return reply({
      intent: "tour",
      focus: [],
      answer:
        tour.name +
        " visits " +
        list(tour.steps.map(stopTitle)) +
        ". Start when you’re ready. You can pause or leave at any stop.",
      actions: [{ type: "tour", tour: t, label: "Start " + tour.name }],
      followUps: [],
    });
  }

  // Match requests to move. A technical walkthrough or a question about Go is informational.
  const nav =
    /^(?:(?:please|can you|could you|would you|can i|now|then|and|ok|okay|let's)[, ]+)*(?:take me|bring me|go (?:to|there|into)|navigate|walk me to|show me the way|open(?! (?:source|to)\b)|visit|enter|teleport me|lead me|guide me to)\b/.test(
      q,
    );
  if (nav && !/\b(resume|cv|open source|open to)\b/.test(q)) {
    const place = /\b(certifications?|credentials?|badges?)\b/.test(q)
      ? "certifications"
      : /\b(recommendations?|testimonials?|references?)\b/.test(q)
        ? "testimonials"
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
      (named.length && projs.length === 1 ? projs[0].slug : place) ??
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
      answer: "Heading to " + name + ".",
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
  if (
    /\b(resume|cv)\b/.test(q) &&
    !/\b(according|reported|metric|results?)\b/.test(q)
  )
    return reply({
      intent: "resume",
      focus: [],
      answer:
        "Akash’s résumé covers Cisco, S&P Global, his M.S. at the University of Maryland and selected projects.",
      actions: [{ type: "resume", label: "Download résumé" }],
      sources: ["doc:person", "doc:edu:masters", "doc:role:sp"],
    });
  if (
    /\b(contact|reach him|e-?mail|linkedIn|hire|hiring|available|availability|open to|looking for (work|a job|roles)|opportunit\w*)\b/i.test(
      q,
    ) &&
    !projs.length &&
    !/\b(email text|phishing|skills and availability)\b/.test(q)
  )
    return reply({
      intent: "contact",
      focus: ["place:contact"],
      answer:
        personal.status +
        " His M.S. in Software Engineering at the University of Maryland is expected in May 2027. Reach him at " +
        personal.email +
        " or on LinkedIn (" +
        personal.linkedin +
        ").",
      destinations: ["contact"],
      actions: [
        { type: "email", label: "Email Akash" },
        { type: "go", id: "contact", label: "Open Collaboration Harbour" },
      ],
      sources: ["doc:person", "doc:edu:masters"],
    });
  if (
    /\b((career|professional|2027|job) (objectives?|goals?|plans?)|objectives?|looking for in 2027|target(ing)? roles?|new grad\w*|roles? (?:is he |he is )?(?:seeking|targeting|looking)|what (?:kind of |type of )?(?:roles|jobs))\b/.test(
      q,
    ) &&
    !projs.length
  )
    return reply({
      intent: "targets",
      focus: ["person"],
      answer: personal.status + " He expects to finish his M.S. in May 2027.",
      destinations: ["contact"],
      sources: ["doc:edu:masters"],
    });
  if (!resolved) return clarify();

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
      /\b(millions?|billion\w*|production (?:traffic|users?|uptime|scale)|daily active|paying customers|real users|clinically proven|guarantee\w*)\b/.test(
        q,
      )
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
      p.slug === "omnipitch" &&
      !f.includes("demo")
    )
      return reply({
        ...project,
        intent: "project:evidence",
        answer: describe(p.outcome),
      });
    const technology = q.match(
      /\b(?:uses?|used|built (?:in|with)|deployed (?:on|to)) (?:an? )?([a-z][a-z0-9+#.-]+)\b/,
    );
    if (
      !skills.length &&
      technology &&
      /(?:db|sql|graphql|rust|gcp|azure|supabase|firebase|rails|blockchain|solidity|haskell|kotlin|swift|elixir)$/.test(
        technology[1],
      ) &&
      !norm([p.decision, ...p.skills].join(" ")).includes(technology[1])
    )
      return reply({
        ...project,
        intent: "unsupported",
        grounded: false,
        answer:
          "That technology isn’t documented for " +
          p.name +
          ". Its stack includes " +
          list(p.skills) +
          ".",
      });
    if (
      skills.length &&
      /\b(use[ds]?|using|built (?:in|with)|run on|powered by)\b/.test(q)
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
            ". The documented stack includes " +
            list(p.skills) +
            ".",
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
  if (
    certs.length ||
    /\b(certif\w*|credentials?|ccna|devnet|badges?|blue belt|cisco ai recognition)\b/.test(
      q,
    )
  ) {
    const selected = certifications.filter((x) =>
      certs.length
        ? certs.some((e) => e.id === "cert:" + x.id)
        : /\b(ai|generative)\b/.test(q)
          ? x.id === "genai-blue-belt"
          : true,
    );
    const status = /\b(active|current\w*|valid|expire\w*|renew\w*)\b/.test(q)
      ? " The records establish issue dates only. Current validity is unverified."
      : "";
    return reply({
      intent: certs.length ? "cert" : "certs",
      answer:
        selected
          .map(
            (c) => c.name + " — issued by " + c.issuer + ", " + c.issued + ".",
          )
          .join(" ") + status,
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
              h.title +
              " — " +
              h.organization +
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
  if (
    /\b(team hours|hours (?:a|per|each) week|how many engineers|automation ambassador)\b/.test(
      q,
    ) &&
    !roles.some((e) => e.id === "role:sp")
  )
    return reply({
      intent: "role:adoption",
      answer: roleAnswer("role:cisco-fte", "ambassador"),
      focus: ["role:cisco-fte"],
      destinations: ["experience"],
    });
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
        "doc:role:cisco-intern",
        "doc:cert:ccna",
        "doc:cert:devnet-associate",
      ],
      destinations: ["experience", "certifications"],
    });
  if (roles.length) {
    if (/\b(rag|retrieval augmented|langchain)\b/.test(q))
      return reply({
        intent: "unsupported",
        grounded: false,
        answer:
          "The portfolio lists AI skills separately. The role records don’t establish use of that particular technology.",
        destinations: ["experience"],
        sources: ["doc:skills"],
        focus: roles.map((r) => r.id),
      });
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
    const selected =
      roles.length > 1 &&
      /\b(automation ambassador|troubleshooting|log analysis|generative|full[- ]?time|10,?000|25\+)\b/.test(
        q,
      )
        ? roles.filter((r) => r.id !== "role:cisco-intern")
        : roles;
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
      answer: edus.map((e) => eduAnswer(e.id)).join("\n\n"),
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
  if (skill && !(skill.name === "Generative AI" && !/\bprojects?\b/.test(q))) {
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
    const s = skillAnswer(skill.name);
    return reply({
      intent: "skill",
      answer: s.text,
      projects: s.projects,
      destinations: s.projects.length ? s.projects.slice(0, 2) : ["skills"],
      focus: [skill.id, ...s.projects.map((p) => "project:" + p)].slice(0, 4),
      sources: s.sources,
    });
  }

  // A technology we have no record of: say so instead of guessing.
  const techs = [
    ...q.matchAll(
      /\b(?:know|knows|use|uses|used|experience (?:with|in)|worked with|proficient in)\s+([a-z][a-z0-9+#.]{1,20})\b/g,
    ),
  ];
  const known = [
    "akash",
    "him",
    "people",
    "experience",
    "his",
    "him",
    "this",
    "that",
    "my",
    "college",
    "school",
    "university",
    "india",
    "maryland",
    "hackathons",
    "hackathon",
    "awards",
    "certifications",
    "internships",
    "background",
    "work",
    "it",
    "the",
    "a",
    "an",
    "ai",
    "ml",
    "python",
    "backend",
    "cloud",
    "databases",
    "database",
    "sql",
    "llms",
    "llm",
    "react",
    "java",
    "skills",
    "tools",
    "projects",
  ];
  const tech = techs.find((m) => !known.includes(m[1]) && !STOP.has(m[1]));
  if (
    tech &&
    !/\b(cisco|s&p|maryland|vasavi|recommend\w*|testimonials?|references?|awards?|certif\w*|projects?|internships?)\b/.test(
      q,
    )
  )
    return reply({
      intent: "unknown-skill",
      grounded: false,
      answer: `I don’t see ${tech[1]} in Akash’s verified projects, roles or skills, so I can’t claim he uses it. His documented stack centres on Python, TypeScript, FastAPI, React and Next.js, PostgreSQL and cloud tooling.`,
      destinations: ["skills"],
    });

  // Topic intents without a named entity
  if (
    /\b(educat\w*|degree|degrees|study|studied|studying|university|college|school|gpa|graduat\w*|masters|bachelor)\b/.test(
      q,
    )
  )
    return reply({
      intent: "education",
      answer: education.map((e) => eduAnswer("edu:" + e.id)).join("\n\n"),
      destinations: ["education"],
      focus: education.map((e) => "edu:" + e.id),
    });
  if (/\b(gcp|google cloud)\b/.test(q))
    return reply({
      intent: "unsupported",
      grounded: false,
      answer:
        "I can’t verify a Google Cloud deployment. The documented cloud work includes AWS Lambda at S&P Global and Azure AI Foundry in OmniPitch.",
      sources: ["doc:role:sp", "doc:project:omnipitch"],
      destinations: ["skills"],
    });
  if (/\bazure\b/.test(q))
    return reply({
      intent: "cloud",
      answer:
        "OmniPitch lists Azure AI Foundry and Microsoft Fabric. Akash’s contributions were replay controls, commentary timing, the Spanish interface and the match desk.",
      destinations: ["omnipitch"],
      projects: ["omnipitch"],
      focus: ["project:omnipitch"],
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
    const ps = by(DB_TERMS);
    return reply({
      intent: "databases",
      answer: `Database work across his projects: ${ps.map((p) => `${p.name} (${p.skills.filter((s) => DB_TERMS.some((d) => s.includes(d))).join(", ")})`).join("; ")}. The healthcare platform is the deepest example: one interface across PostgreSQL, MongoDB and Neo4j.`,
      projects: ps.map((p) => p.slug),
      destinations: ["healthcare", "skills"],
      focus: ["project:healthcare"],
    });
  }
  if (
    /\b(cloud|aws|azure|gcp|deploy\w*|devops|serverless|lambda|docker|kubernetes|infrastructure)\b/.test(
      q,
    )
  ) {
    const ps = by(CLOUD_TERMS);
    return reply({
      intent: "cloud",
      answer: `At S&P Global he connected Python APIs to AWS Lambda to automate data processing (manual processing time down 67%). In projects: ${ps.map((p) => `${p.name} (${p.skills.filter((s) => CLOUD_TERMS.some((c) => s.includes(c))).join(", ")})`).join("; ")}.`,
      projects: ps.map((p) => p.slug),
      destinations: ["skills"],
      sources: ["doc:role:sp"],
    });
  }
  if (
    /\b(backend|back-end|back end|apis?|server|services|distributed|real[- ]time|systems engineering)\b/.test(
      q,
    )
  ) {
    return reply({
      intent: "backend",
      answer:
        "Start with KickOff26 for backend engineering. Akash built FastAPI services backed by PostgreSQL and a separate WebSocket gateway. His résumé reports a load test averaging under 300 ms across 1,000+ requests with 100+ concurrent users.\n\nFor data modeling, the UMD healthcare team used PostgreSQL, MongoDB and Neo4j. At Cisco, he built an Angular and Django resource management system as an intern.",
      projects: ["kickoff", "healthcare"],
      destinations: ["kickoff", "healthcare"],
      focus: ["project:kickoff"],
      sources: ["doc:role:cisco-intern"],
      actions: [
        { type: "go", id: "kickoff", label: labelFor("kickoff") },
        {
          type: "tour",
          tour: tourIndex("Backend systems"),
          label: "Start the Backend systems tour",
        },
      ],
    });
  }
  if (
    /\b(ai|a\.i\.|artificial intelligence|machine learning|ml|llms?|genai|generative|deep learning|rag|automation)\b/.test(
      q,
    )
  ) {
    const ai = studies.filter((p) =>
      [
        "omnipitch",
        "tidewell",
        "terp",
        "phishing",
        "snaptask",
        "biteright",
        "traffic-signs",
      ].includes(p.slug),
    );
    return reply({
      intent: "ai",
      answer: `At Cisco he built a generative AI troubleshooting system for log analysis (average resolution time down 28%) and earned the Cisco Generative AI Blue Belt. His AI projects: ${ai.map((p) => `${p.name} (${p.domain.toLowerCase()})`).join(", ")}.`,
      projects: ai.map((p) => p.slug),
      destinations: ["automation"],
      actions: [
        { type: "go", id: "automation", label: "Visit the AI Observatory" },
        {
          type: "tour",
          tour: tourIndex("AI & automation"),
          label: "Start the AI & automation tour",
        },
      ],
      sources: ["doc:role:cisco-fte", "doc:cert:genai-blue-belt"],
    });
  }
  if (
    !/\b(projects?|apps?|showcase|introduce|case stud\w*)\b/.test(q) &&
    /\b(recommend\w*|testimonials?|references?|colleagues?|managers?|feedback|endorse\w*|people say|others say|what do .* say|work(ing)? with (him|akash))\b/.test(
      q,
    )
  )
    return reply({
      intent: "recommendations",
      answer:
        "From colleagues at Cisco (LinkedIn recommendations, July 2025):\n" +
        testimonials
          .map(
            (t) =>
              `• ${t.name}, ${t.title} (${t.relationship.toLowerCase()}): “${t.text
                .split(/(?<=[.!])\s/)
                .slice(0, 2)
                .join(" ")}”`,
          )
          .join("\n"),
      destinations: ["testimonials"],
      sources: testimonials.map((t) => "doc:rec:" + t.id),
    });
  if (
    /\b(leader\w*|lead|mentor\w*|teach\w*|ambassador|soft skills|collaborat\w*|communicat\w*)\b/.test(
      q,
    )
  )
    return reply({
      intent: "leadership",
      answer:
        "Leadership in the record:\n• At Cisco he was the team’s Automation Ambassador, helping 25+ engineers adopt automation (an estimated 10+ team hours saved per week).\n• At UMD he is a Graduate Course Assistant for INST346, Technologies, Infrastructure and Architecture.\n• Vasavi’s CSE department gave him its Young Leader Award, and he was a Smart India Hackathon 2022 finalist.",
      destinations: ["experience", "honors"],
      sources: [
        "doc:role:cisco-fte",
        "doc:edu:masters",
        "doc:honor:young-leader",
        "doc:honor:sih",
      ],
    });
  if (
    /\b(which|what|any|recommend|suggest|show) (of his |a |me |his )?(projects?|apps?|work)\b/.test(
      q,
    ) &&
    !/\b(strongest|best|impressive|favorite|all)\b/.test(q)
  ) {
    const hits = retrieve(question, [], 6)
      .filter((d) => d.entity.startsWith("project:"))
      .slice(0, 3);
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
  if (
    /\b(skills?|technologies|tech stack|languages|tools|frameworks)\b/.test(q)
  )
    return reply({
      intent: "skills",
      answer:
        "Python and TypeScript run through most of his work: FastAPI and Django services, React, Angular and Next.js interfaces, PostgreSQL, MongoDB and Neo4j for data, PyTorch for models, and AWS, Azure, Docker and Vercel for delivery. Ask about any one and I’ll show where he used it.",
      destinations: ["skills"],
      sources: [
        "doc:skills",
        "doc:project:omnipitch",
        "doc:project:terp",
        "doc:project:healthcare",
      ],
    });
  if (
    /\b(who is|who's|about akash|introduce|strengths?|professional identity|tell me about (him|akash|yourself)|background|bio|specializ\w*|focus on)\b/.test(
      q,
    ) ||
    /^(akash|who)\b/.test(q)
  )
    return reply({
      intent: "identity",
      answer: `${personal.name} is a software engineer focused on AI and backend systems. He is completing an M.S. in Software Engineering at the University of Maryland (May 2027 expected, GPA 3.88). Before that he spent two years at Cisco as a Technical Consulting Engineer, where he built Python automation and a generative AI troubleshooting tool for log analysis that cut average resolution time by 28%. ${personal.status}`,
      destinations: ["about"],
      sources: ["doc:person", "doc:role:cisco-fte", "doc:edu:masters"],
    });
  if (
    /\b(roles?|positions?|jobs?) (is he|he is|he's)? ?(targeting|looking|seeking|want)|what (kind of|type of) (roles?|jobs?)|target(ing)? roles?\b/.test(
      q,
    )
  )
    return reply({
      intent: "targets",
      answer: personal.status + " His M.S. is expected in May 2027.",
      destinations: ["contact"],
      sources: ["doc:person", "doc:edu:masters"],
    });
  if (
    /\b(experience|career|work history|engineering contributions?|professional|jobs?|worked|employ\w*|journey)\b/.test(
      q,
    )
  ) {
    return reply({
      intent: "experience",
      answer:
        "Akash’s professional journey:\n" +
        experiences
          .map(
            (e) => `• ${e.company} — ${e.role} (${e.period}): ${e.points[0]}`,
          )
          .join("\n"),
      destinations: ["experience"],
      sources: experiences.map((e) => "doc:role:" + e.id),
      focus: experiences.map((e) => "role:" + e.id),
    });
  }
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
          ? "Project City includes all " + studies.length + " projects."
          : "Start with these three of the " +
            studies.length +
            " projects in Project City.") +
        "\n" +
        fe
          .map(
            (p) =>
              "• " +
              p.name +
              " — " +
              p.domain +
              " (" +
              p.role.toLowerCase() +
              ")",
          )
          .join("\n"),
      projects: fe.map((p) => p.slug),
      destinations: ["projects", ...fe.map((p) => p.slug)],
      focus: fe.map((p) => "project:" + p.slug),
      actions: [
        { type: "go", id: "projects", label: "Open Project City" },
        {
          type: "tour",
          tour: tourIndex("Selected engineering"),
          label: "Tour the selected projects",
        },
      ],
    });
  }

  // Retrieval as a last resort; never guess beyond the documents.
  const docs = retrieve(question, focus, 3);
  if (docs.length && !OFFTOPIC_HINT.test(q)) {
    const d = docs[0];
    const e = entityById(d.entity)!;
    const p = projectOf(d.entity);
    return reply({
      intent: "retrieved",
      answer: p
        ? projectFacet(p, f, question)
        : d.entity.startsWith("role:")
          ? roleAnswer(d.entity, q)
          : describe(d.text),
      sources: [d.id],
      destinations: [e.destination],
      projects: p ? [p.slug] : [],
      focus: [d.entity],
    });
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
