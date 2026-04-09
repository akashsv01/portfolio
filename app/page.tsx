import World from "@/components/world/World";
import About from "@/components/sections/About";
import CareerTimeline from "@/components/sections/CareerTimeline";
import Skills from "@/components/sections/Skills";
import Certifications from "@/components/sections/Certifications";
import Testimonials from "@/components/sections/Testimonials";
import HonorsAwards from "@/components/sections/HonorsAwards";
import Contact from "@/components/sections/Contact";
import ChatLauncher from "@/components/chat/ChatLauncher";
import "./world.css";
import { personal } from "@/lib/data";
export const metadata = { alternates: { canonical: "/" } };
export default function Home() {
  return (
    <>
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
          about: <About />,
          experience: <CareerTimeline />,
          education: <CareerTimeline academic />,
          skills: <Skills />,
          certifications: <Certifications />,
          testimonials: <Testimonials />,
          honors: <HonorsAwards />,
          contact: <Contact />,
        }}
      />
      <ChatLauncher />
    </>
  );
}
