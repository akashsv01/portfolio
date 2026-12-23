"use client";

import { useState, type ReactNode } from "react";
import {
  ArrowRight,
  CalendarCheck,
  CalendarDays,
  FileText,
  Image as ImageIcon,
  ListChecks,
  MessageSquare,
  Mic,
  Network,
  ScrollText,
  ShieldAlert,
  type LucideIcon,
} from "lucide-react";
import { ProjectCapture } from "./ProjectCapture";
import { project } from "@/lib/world";
import { preMatch } from "@/lib/matchOdds";
import "@/app/lab.css";

/** Invented for this page. Neither the lines nor the format come from Cisco. */
const log: [time: string, text: string, note?: string][] = [
  ["09:14:02", "clock synchronized with time server"],
  ["09:14:31", "admin session opened from console"],
  ["09:15:07", "link east-2 changed state to down", "It starts here"],
  ["09:15:07", "temperature reading normal"],
  ["09:15:09", "neighbor 192.0.2.14 lost, hold timer expired", "A neighbor drops two seconds later"],
  ["09:15:12", "configuration saved"],
  ["09:15:16", "route to 198.51.100.0/24 withdrawn", "So traffic loses its path"],
  ["09:15:40", "fan speed adjusted to 42 percent"],
];

function Exhibit({
  id,
  title,
  lead,
  flip = false,
  figure,
  children,
}: {
  id: string;
  title: string;
  lead: string;
  flip?: boolean;
  figure: ReactNode;
  children: ReactNode;
}) {
  return (
    <section id={id} className="dest-section lab-exhibit" data-flip={flip}>
      <div className="lab-text">
        <h3>{title}</h3>
        <p className="lab-lead">{lead}</p>
        {children}
      </div>
      {figure}
    </section>
  );
}

function Visit({ slug, children }: { slug: string; children?: ReactNode }) {
  return (
    <a href={"#" + slug}>
      {children ?? "Explore " + project(slug)!.name} <ArrowRight size={16} aria-hidden="true" />
    </a>
  );
}

function Step({ icon: Icon, name, text }: { icon: LucideIcon; name: string; text: string }) {
  return (
    <li>
      <Icon size={22} aria-hidden="true" />
      <p>
        <strong>{name}</strong> {text}
      </p>
    </li>
  );
}

/** The project's own pre-match formula, with two invented teams. */
function MatchOdds() {
  const [gap, setGap] = useState(120);
  const odds = preMatch(1700 + gap, 1700);
  const parts = [
    ["Team A wins", odds.home],
    ["Draw", odds.draw],
    ["Team B wins", odds.away],
  ] as const;
  const percent = (n: number) => Math.round(n * 100) + "%";
  return (
    <figure className="lab-figure lab-odds">
      <label htmlFor="rating-gap">
        Team A’s rating advantage <output htmlFor="rating-gap">{gap}</output>
      </label>
      <input
        id="rating-gap"
        type="range"
        min={0}
        max={400}
        step={20}
        value={gap}
        onChange={(event) => setGap(+event.target.value)}
      />
      <div className="lab-bar" aria-hidden="true">
        {parts.map(([name, value]) => (
          <i key={name} style={{ flexGrow: value }} />
        ))}
      </div>
      <dl>
        {parts.map(([name, value]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{percent(value)}</dd>
          </div>
        ))}
      </dl>
      <figcaption>
        Two invented teams on neutral ground, using KickOff26’s pre-match
        formula. No language model is involved.
      </figcaption>
    </figure>
  );
}

const principles: [title: string, text: string, slug: string][] = [
  [
    "Ground the answer",
    "TerpPlanner looks up degree requirements before it suggests a course. The answer comes from the record, and the model explains it.",
    "terp",
  ],
  [
    "Show the evidence",
    "Every OmniPitch explanation lists the events behind it. If you doubt a line of commentary, you can check it.",
    "omnipitch",
  ],
  [
    "Admit what’s uncertain",
    "A photo can’t show what went into a sauce. BiteRight gives diners questions to ask the kitchen and never calls a dish safe.",
    "biteright",
  ],
  [
    "Measure against something",
    "Our phishing model reached 99.45% on the project dataset. A simple text baseline reached 81.71%. How it would do on new email is still unknown.",
    "phishing",
  ],
  [
    "Let rules handle the rules",
    "In SnapTask the model reads the image. Ordinary code checks the fields, works out the urgency and writes the calendar file.",
    "snaptask",
  ],
  [
    "Leave people in charge",
    "TideWell shows parents what it heard and asks who may be contacted before any alert goes out.",
    "tidewell",
  ],
];

export function IntelligenceLab() {
  return (
    <>
      <Exhibit
        id="lab-automation"
        title="Intelligent automation"
        lead="The clue is in the log. Finding it takes the time."
        figure={
          <figure className="lab-figure lab-log">
            <ol>
              {log.map(([time, text, note]) => (
                <li key={time + text} data-hit={!!note}>
                  <code>
                    <span>{time}</span> {text}
                  </code>
                  {note && <strong>{note}</strong>}
                </li>
              ))}
            </ol>
            <figcaption>
              A synthetic example written for this page. It contains no Cisco
              or customer data.
            </figcaption>
          </figure>
        }
      >
        <p>
          When a network fails, the first few minutes often go to reading. At
          Cisco I built Python automation and a generative AI troubleshooting
          tool that helped engineers get to the relevant evidence sooner. Average
          issue resolution time fell by 28%.
        </p>
        <p>
          A tool only helps if people use it. As the team’s Automation
          Ambassador, I also helped 25+ engineers bring automation into their own
          work.
        </p>
        <a href="#experience">
          See my work at Cisco <ArrowRight size={16} aria-hidden="true" />
        </a>
      </Exhibit>

      <Exhibit
        id="lab-agents"
        title="Agentic systems"
        lead="A good course suggestion needs more than a good guess."
        flip
        figure={
          <figure className="lab-figure lab-agent">
            <p className="lab-ask">
              <MessageSquare size={20} aria-hidden="true" />
              “What should I take next semester?”
            </p>
            <ul aria-label="What the assistant can look up">
              <Step icon={ScrollText} name="Degree requirements" text="Which courses count?" />
              <Step icon={ListChecks} name="Progress" text="What’s left to take?" />
              <Step icon={Network} name="Prerequisites" text="Is the student ready?" />
              <Step icon={CalendarDays} name="Schedule" text="Do the classes clash?" />
            </ul>
            <p className="lab-result">
              <CalendarCheck size={20} aria-hidden="true" />A semester plan to take to an advisor
            </p>
            <figcaption>How TerpPlanner answers a planning question.</figcaption>
          </figure>
        }
      >
        <p>
          TerpPlanner’s assistant works like a careful student. It decides what
          it needs to know, looks that up with a separate tool, then puts a plan
          together. I built the dashboard, the assistant and the tools it uses.
        </p>
        <p>
          It doesn’t replace a program advisor. It helps a student arrive with a
          better question.
        </p>
        <Visit slug="terp" />
      </Exhibit>

      <Exhibit
        id="lab-explain"
        title="Explainable intelligence"
        lead="If a commentator says it, you should be able to check it."
        figure={
          <div className="lab-replay">
            <ProjectCapture
              slug="omnipitch"
              src={project("omnipitch")!.screen!}
              caption={project("omnipitch")!.caption}
            />
            <dl>
              <div>
                <dt>Fan view</dt>
                <dd>What happened, in a sentence you’d hear on TV.</dd>
              </div>
              <div>
                <dt>Analyst view</dt>
                <dd>The same play, with the passes and measurements behind it.</dd>
              </div>
            </dl>
          </div>
        }
      >
        <p>
          In OmniPitch, code works out the numbers and AI writes the words. Before
          a line appears, the system checks it against the match events. You can
          open that evidence, replay the sequence and decide for yourself.
        </p>
        <p>
          Our team built it around simulated matches. I worked on the replay
          controls, commentary timing, Spanish interface and the two views.
        </p>
        <Visit slug="omnipitch">Replay a play in OmniPitch</Visit>
      </Exhibit>

      <Exhibit
        id="lab-voice"
        title="Conversational AI"
        lead="Talking is easier than typing with a baby in one arm."
        flip
        figure={
          <figure className="lab-figure lab-steps">
            <ol>
              <Step icon={Mic} name="The parent speaks" text="A short check-in about the day." />
              <Step icon={FileText} name="The transcript appears" text="They can see exactly what was heard." />
              <Step
                icon={ShieldAlert}
                name="Fixed rules look for urgent symptoms"
                text="A match shows a prewritten message. No model decides this step."
              />
              <Step icon={MessageSquare} name="AI helps with the rest" text="It summarizes the entry and follows up." />
            </ol>
            <figcaption>The order of a TideWell check-in.</figcaption>
          </figure>
        }
      >
        <p>
          TideWell lets new parents check in by voice. The interesting work was
          around the conversation: when to show the transcript, what to ask about
          consent and what should never be left to a language model.
        </p>
        <p>
          It’s a student prototype. It hasn’t been clinically evaluated and it
          isn’t medical advice. I worked on the consent questions, transcript
          feedback, mood tracking and alerts.
        </p>
        <Visit slug="tidewell" />
      </Exhibit>

      <section id="lab-multimodal" className="dest-section lab-pair">
        <div className="lab-text">
          <h3>Multimodal systems</h3>
          <p className="lab-lead">
            Some information only makes sense when you read more than one kind of
            signal.
          </p>
        </div>
        <article>
          <figure className="lab-figure lab-fusion">
            <ul aria-label="What the classifier reads">
              <li>Words</li>
              <li>Brand logos</li>
              <li>Message details</li>
            </ul>
            <p>One decision</p>
          </figure>
          <h4>Reading an email twice</h4>
          <p>
            A phishing email can sound right and look right. Our Maryland team
            trained one network on the wording and another on brand logos, then
            combined them with details such as link counts. I led the integration
            and built the fusion model.
          </p>
          <Visit slug="phishing">Explore phishing detection</Visit>
        </article>
        <article>
          <figure className="lab-figure lab-fusion">
            <ul aria-label="From image to calendar">
              <li>
                <ImageIcon size={18} aria-hidden="true" /> A screenshot
              </li>
              <li>
                <ListChecks size={18} aria-hidden="true" /> Checked details
              </li>
            </ul>
            <p>A calendar event</p>
          </figure>
          <h4>Rescuing a deadline</h4>
          <p>
            SnapTask reads the event flyer you screenshotted and forgot. It fills
            in a fixed set of details for you to review. I built the upload,
            checklist and calendar export for our DevFest DC team.
          </p>
          <Visit slug="snaptask" />
        </article>
      </section>

      <Exhibit
        id="lab-realtime"
        title="Real-time intelligence"
        lead="A forecast and a conversation need different kinds of intelligence."
        figure={<MatchOdds />}
      >
        <p>
          KickOff26 plays out the World Cup thousands of times to estimate who
          might win. That’s probability: team ratings, a scoring model and a lot
          of repetition. The same inputs always describe the same odds.
        </p>
        <p>
          The chat assistant is a separate part. It uses a language model to
          answer questions in plain words, working from the app’s own tournament
          data. I built both.
        </p>
        <Visit slug="kickoff" />
      </Exhibit>

      <section id="lab-reliable" className="dest-section lab-principles">
        <h3>Engineering reliable intelligence</h3>
        <p className="lab-lead">
          What I’ve learned from building these. Each idea points to the project
          that taught it to me.
        </p>
        <dl>
          {principles.map(([title, text, slug]) => (
            <div key={title}>
              <dt>{title}</dt>
              <dd>
                {text}{" "}
                <a href={"#" + slug} aria-label={title + ", " + project(slug)!.name}>
                  {project(slug)!.name}
                </a>
              </dd>
            </div>
          ))}
        </dl>
        <div className="dest-index">
          <h4>Also in the city</h4>
          <Visit slug="traffic-signs">Traffic sign classifier</Visit>
          <Visit slug="biteright">BiteRight</Visit>
          <a href="#skills">
            All my skills <ArrowRight size={16} aria-hidden="true" />
          </a>
        </div>
      </section>
    </>
  );
}
