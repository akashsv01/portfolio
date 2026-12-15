import type { Project } from "../studies";
export const featured: Project[] = [
  {
    slug: "kickoff",
    name: "KickOff26",
    repo: "KickOff26",
    revision: "afad583915d749e0e15bc00ab2ca5f1d6f543e6e",
    path: "backend/app/services/simulator.py",
    year: 2026,
    demo: "https://kick-off26.vercel.app",
    role: "Solo project",
    domain: "Real-time systems",
    skills: [
      "Next.js",
      "FastAPI",
      "Neon PostgreSQL",
      "WebSockets",
      "Vercel",
      "DigitalOcean",
    ],
    desc: "What happens to the bracket if your team draws? I built a World Cup companion where fans can follow scores, simulate the tournament and talk through the odds together.",
    problem:
      "A match has one official score and countless possible endings. Fans need to explore those alternatives without losing track of what actually happened.",
    decision:
      "I split the application into refresh jobs for sports data, a FastAPI service backed by PostgreSQL and a Next.js interface. The simulator uses Elo ratings and repeated Monte Carlo trials. A separate WebSocket gateway handles conversations in fan rooms.",
    contribution:
      "I built and deployed the full stack, including the match parser, fan rooms, AI assistant and simulator. I also designed and load-tested the REST APIs.",
    outcome:
      "My load test averaged under 300 ms across 1,000+ requests with 100+ concurrent users. Automated refreshes reduced manual updates by 90%. These figures come from my résumé and describe the test workload.",
    flow: [
      [
        "Fixtures",
        "The sync service turns sports data into fixtures, events and results.",
      ],
      [
        "Match state",
        "PostgreSQL holds the tournament records that FastAPI reads for the bracket.",
      ],
      [
        "Simulation",
        "Elo ratings inform repeated trials for the remaining matches. Each trial produces another possible path through the tournament.",
      ],
      [
        "Fan view",
        "The interface lets a fan compare projected outcomes with the current bracket. Chat travels over a separate WebSocket connection.",
      ],
    ],
    change: ["58d5a62c84", "Persist fan room votes"],
  },
  {
    slug: "tidewell",
    name: "TideWell",
    repo: "TideWell",
    revision: "1591b9dcd2f32c746fe53b4a7ee1dce6aef453a5",
    path: "backend/app/ai/checkin.py",
    year: 2026,
    demo: "https://tide-well.vercel.app",
    role: "Team project",
    domain: "Voice interfaces",
    skills: ["Python", "FastAPI", "Gemini", "Claude"],
    desc: "A voice-first check-in for new parents. I worked on the moment between speaking, seeing a transcript and deciding who gets an update.",
    problem:
      "When a parent is holding a baby, even a short form can be hard to complete. Voice input helps, but waiting for transcription or being unclear about who receives a message creates a different kind of friction.",
    decision:
      "The backend separates speech, model calls and notification delivery. Dedicated Gemini and Claude adapters keep provider details out of the check-in interface. Support preferences are collected during onboarding.",
    contribution:
      "I revised the consent questions, added immediate transcript feedback and worked on daily mood tracking, SMS and call alerts. I also added a fallback for questions when search is unavailable.",
    outcome:
      "The prototype supports voice check-ins and follow-up alerts. Clinical effectiveness has not been evaluated.",
    flow: [
      [
        "Consent",
        "Onboarding asks about the parent’s support preferences and who may be contacted.",
      ],
      ["Voice", "A transcript gives immediate feedback after a spoken entry."],
      [
        "Check-in",
        "The check-in service processes the entry separately from the code responsible for speech and notifications.",
      ],
      [
        "Follow-up",
        "The notification layer supports SMS and phone follow-up for mood alerts.",
      ],
    ],
    change: ["b787167f7a", "Clarify support consent during onboarding"],
  },
  {
    slug: "omnipitch",
    name: "OmniPitch",
    repo: "omnipitch",
    revision: "667c82b5aee6e1f6e178cf33b25b9308249120f6",
    path: "apps/web/src/lib/useReplay.ts",
    year: 2026,
    role: "Team project",
    domain: "Explainable AI",
    skills: [
      "React",
      "TypeScript",
      "Three.js",
      "Azure AI Foundry",
      "Microsoft Fabric",
    ],
    desc: "A football replay desk that lets fans pause a play, hear commentary in English or Spanish and inspect the events behind a claim.",
    problem:
      "A convincing explanation of a goal can still get the sequence wrong. Viewers need to see which events informed the commentary, especially when jumping back to an earlier play.",
    decision:
      "The team modeled match events, insights and replay state with separate contracts. The interface ties commentary to the replay clock, with an evidence drawer for inspecting the supporting events. Synthetic match data makes the same sequence replayable.",
    contribution:
      "I worked on replay controls, commentary timing, the Spanish interface and the match desk for fans and analysts.",
    outcome:
      "A viewer can revisit a moment, switch perspectives and inspect its evidence. The demonstration uses simulated events. Live broadcast data and production uptime are unverified.",
    flow: [
      [
        "Events",
        "A synthetic feed supplies a repeatable sequence of actions with match timestamps.",
      ],
      [
        "Analysis",
        "Insights reference the events used to explain a play. Separate contracts describe the analysis and broadcast cues.",
      ],
      [
        "Replay",
        "Playback controls determine the current moment and coordinate the commentary with the pitch.",
      ],
      [
        "Evidence",
        "Viewers open the evidence drawer to compare the supporting actions with the explanation.",
      ],
    ],
    demo: "https://omnipitch-web.ashyocean-63b80331.eastus.azurecontainerapps.io/",
    change: ["6cb888bb75", "Support per-viewer replays"],
  },
];
