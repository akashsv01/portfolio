import type { Project } from "../studies";
export const featured: Project[] = [
  {
    slug: "terrapin-events",
    name: "Terrapin Events",
    repo: "Terrapin-Events",
    privateRepo: true,
    revision: "94ba32a82a75d235babe378c2e8d840077e1942e",
    path: "terrapin/registrations/services.py",
    year: 2026,
    role: "UMD team project",
    domain: "Concurrent systems",
    skills: ["Python", "Django", "PostgreSQL", "Docker", "pytest"],
    desc: "A campus events platform where students register, join a waitlist and get the next open seat in order. Our team focused on what happens when fifty students want the last seat.",
    problem:
      "Two people can see the same open seat before either registration finishes. The system has to prevent double booking and respect the order of the waitlist when someone cancels.",
    decision:
      "We used a modular Django application backed by PostgreSQL. The registration service locks the event row while it checks capacity and assigns a place. A separate worker delivers notifications after the change is saved.",
    contribution:
      "I built the registration API, seat allocation and waitlist promotion. I also implemented sign-in and role checks, wrote integration tests and ran calendar load tests for our ENPM613 team at Maryland.",
    outcome:
      "In each of 20 recorded concurrency tests, 50 clients requested one seat at the same time. Exactly one registration was confirmed and 49 joined the waitlist. These were controlled tests with simulated clients.",
    flow: [
      [
        "Request",
        "Django checks whether the student can register and whether they already have an active registration.",
      ],
      [
        "Lock",
        "PostgreSQL lets one transaction at a time update the event. A second request waits until it can read the new seat count.",
      ],
      [
        "Allocate",
        "The first eligible request gets the seat. The rest join a queue ordered by arrival time, with a registration ID to break ties.",
      ],
      [
        "Promote",
        "When someone cancels or capacity grows, the service promotes the next person in line and records a notification.",
      ],
    ],
  },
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
    desc: "A World Cup companion where fans follow scores, simulate the full tournament and compare predictions in real time. I built it to show how one result changes the rest of the bracket.",
    problem:
      "When a score changes, so does the route to the final. Fans need to see which results are official and which depend on a prediction.",
    decision:
      "I used scheduled jobs to refresh the tournament data in PostgreSQL. FastAPI serves those records to the Next.js client. A shared WebSocket gateway handles fan rooms, match updates and simulation messages.",
    contribution:
      "I built and deployed the match parser, simulator, fan rooms and AI assistant. I also designed and load-tested the REST APIs.",
    outcome: "In my REST API load test, response times averaged under 300 ms across 1,000+ requests with 100+ concurrent users. Automated refreshes reduced manual updates by 90%. Both figures are on my resume, and the response times apply to the test workload.",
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
        "The simulator uses Elo ratings to play out full tournaments in repeated Monte Carlo trials. Each run gives one possible route through the bracket.",
      ],
      [
        "Fan view",
        "Fans can compare the projections with the current bracket and discuss them in a fan room.",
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
    skills: ["Python", "FastAPI", "Speech recognition", "Language models"],
    desc: "A voice check-in app for new parents. They talk about their day, see what TideWell heard and decide who can receive a follow-up alert.",
    problem:
      "Filling out a form with a baby in one arm is awkward. Speaking is easier, but a parent still needs to know what the app recorded and who might get a message.",
    decision:
      "Our team separated transcription, language processing and notifications in the FastAPI backend. The interface can show a transcript immediately, while the check-in service handles the entry and the notification service handles follow-up.",
    contribution:
      "I revised the consent questions, added immediate transcript feedback and worked on daily mood tracking, SMS and call alerts. I also added a fallback for questions when search is unavailable.",
    outcome:
      "The prototype connects daily mood tracking with text and phone alerts. Its clinical effectiveness has not been evaluated.",
    flow: [
      [
        "Consent",
        "Onboarding asks about the parent’s support preferences and who may be contacted.",
      ],
      [
        "Voice",
        "The parent speaks and can read the transcript as soon as it appears.",
      ],
      [
        "Check-in",
        "The check-in service processes the transcript for the day’s mood entry.",
      ],
      [
        "Follow-up",
        "A mood alert can trigger an SMS or a phone call using the parent’s support preferences.",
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
    skills: ["React", "TypeScript", "Three.js", "Microsoft Fabric"],
    desc: "A football replay viewer with commentary in English and Spanish. Pause any play and check the events behind each explanation. Our team built the demo around a simulated match.",
    problem:
      "A goal can look different on a second viewing. When someone rewinds, the commentary and the events behind it need to follow the same moment on the pitch.",
    decision:
      "Our team defined separate data structures for match events, analysis and playback. The replay clock controls when commentary appears. Each explanation points back to specific events, so a viewer can open the evidence drawer and check the sequence.",
    contribution:
      "I worked on the replay controls, commentary timing, Spanish interface and match views for fans and analysts. I participated in the Microsoft Premier League Hackathon with the OmniPitch team.",
    outcome:
      "Fans can revisit a play and switch to the analyst view to check the commentary against the same sequence of simulated events.",
    flow: [
      [
        "Events",
        "Each simulated action has a match timestamp, so the same play can run again.",
      ],
      [
        "Analysis",
        "The analysis links each insight to the actions that prompted it. Broadcast cues tell the interface when to present it.",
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
