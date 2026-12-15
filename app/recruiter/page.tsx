import Link from "next/link";
import About from "@/components/sections/About";
import CareerTimeline from "@/components/sections/CareerTimeline";
import Skills from "@/components/sections/Skills";
import Certifications from "@/components/sections/Certifications";
import Testimonials from "@/components/sections/Testimonials";
import HonorsAwards from "@/components/sections/HonorsAwards";
import Contact from "@/components/sections/Contact";
import ThemeToggle from "@/components/ui/ThemeToggle";
import { personal, projects, skillsNetworkGroups } from "@/lib/data";
import "../world.css";
export const metadata = {
  title: "Recruiter view · Akash S Vora",
  alternates: { canonical: "/recruiter" },
};
export default function Resume() {
  return (
    <main className="reader wrap">
      <header>
        <Link href="/#home">← Akash World</Link>
        <a href={personal.resumePath}>Résumé ↗</a>
        <ThemeToggle />
      </header>
      <div className="readerIntro">
        <h1>{personal.name}</h1>
        <p>
          {personal.tagline} {personal.status}
        </p>
      </div>
      <nav aria-label="Portfolio sections">
        {[
          "about",
          "experience",
          "projects",
          "skills",
          "education",
          "honors",
          "certifications",
          "contact",
        ].map((s) => (
          <a key={s} href={"#" + s}>
            {s}
          </a>
        ))}
      </nav>
      <About />
      <CareerTimeline />
      <section className="wrap" id="projects">
        <h2>Projects</h2>
        <div className="results">
          {projects.map((p) => (
            <a key={p.slug} href={"/projects/" + p.slug}>
              <span>
                {p.name}
                <small>{p.desc}</small>
              </span>
              ↗
            </a>
          ))}
        </div>
      </section>
      <Skills />
      <noscript>
        {skillsNetworkGroups.map((g) => (
          <p key={g.id}>
            {g.label} · {g.items.join(", ")}
          </p>
        ))}
      </noscript>
      <CareerTimeline academic />
      <HonorsAwards />
      <Certifications />
      <Testimonials />
      <Contact />
    </main>
  );
}
