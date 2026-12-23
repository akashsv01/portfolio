import World from "@/components/world/World";
import { PreloadIsland } from "@/components/world/PreloadIsland";
import Skills from "@/components/sections/Skills";
import Contact from "@/components/sections/Contact";
import "./world.css";
import "./atlas.css";
import { personal } from "@/lib/data";
export const metadata = { alternates: { canonical: "/" } };
export default function Home() {
  return (
    <>
      <PreloadIsland />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Person",
            name: personal.name,
            jobTitle: personal.title,
            sameAs: [personal.github, personal.linkedin],
          }),
        }}
      />
      <noscript>
        <a href="/recruiter" className="fallback">
          Read Akash’s portfolio
        </a>
      </noscript>
      <World
        pages={{
          skills: <Skills id="skills-directory" embedded />,
          contact: <Contact />,
        }}
      />

    </>
  );
}
