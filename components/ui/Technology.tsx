import Image from "next/image";
import {
  Bot,
  Box,
  Cable,
  CodeXml,
  Cpu,
  Database,
  FlaskConical,
  Layers,
  MessageSquare,
  Mic,
  Network,
  Phone,
  Rocket,
  Router,
  CalendarDays,
  ScanEye,
  ScanSearch,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { logoFor, logoTone, stacks, type Layer } from "@/lib/technology";
import "@/app/technology.css";

/** Concepts and libraries without licensed artwork get a drawn symbol. */
const drawn: Record<string, LucideIcon> = {
  WebSockets: Cable,
  "Language model": MessageSquare,
  "Language models": MessageSquare,
  "Generative AI": Bot,
  "Speech recognition": Mic,
  "Tool calling": Wrench,
  "Multimodal model": ScanEye,
  "Microsoft Fabric": Layers,
  CNNs: Network,
  "GitHub issues": CodeXml,
  BeautifulSoup: ScanSearch,
  iCalendar: CalendarDays,
  Twilio: Phone,
  "Cisco IOS XR": Router,
};
const layers: Record<Layer, LucideIcon> = {
  Frontend: CodeXml,
  Backend: Box,
  "Artificial intelligence": Bot,
  "Machine learning": Network,
  Data: Database,
  Hardware: Cpu,
  Deployment: Rocket,
  Testing: FlaskConical,
};

export function TechIcon({
  name,
  symbol,
  size = 22,
}: {
  name: string;
  /** Used when the name has no artwork of its own. */
  symbol?: LucideIcon;
  size?: number;
}) {
  const logo = logoFor(name);
  const Symbol = drawn[name] ?? symbol ?? Box;
  return logo ? (
    <Image
      className="tech-icon"
      data-tone={logoTone(logo)}
      src={`/skills/${logo}.svg`}
      alt=""
      width={size}
      height={size}
      unoptimized
    />
  ) : (
    <Symbol className="tech-icon" size={size} strokeWidth={1.8} aria-hidden="true" />
  );
}

/** Names and logos only. Used where the reader is scanning. */
export function TechList({ names, label }: { names: string[]; label?: string }) {
  return (
    <ul className="tech-list" aria-label={label ?? "Technology"}>
      {names.map((name) => (
        <li key={name}>
          <TechIcon name={name} size={19} />
          {name}
        </li>
      ))}
    </ul>
  );
}

/** What each part of the system uses, and what each tool is there to do. */
export function TechnologyStack({
  slug,
  story = false,
}: {
  slug: string;
  story?: boolean;
}) {
  const Heading = story ? "h2" : "h3";
  const Layer = story ? "h3" : "h4";
  return (
    <section className="tech-stack" aria-label="Technology">
      <Heading>Technology</Heading>
      <div className="tech-layers">
        {stacks[slug].map(({ layer, tools }) => (
          <div key={layer}>
            <Layer>{layer}</Layer>
            <ul>
              {tools.map(({ name, role }) => (
                <li key={name}>
                  <TechIcon name={name} symbol={layers[layer]} size={26} />
                  <p>
                    <strong>{name}</strong> {role}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
