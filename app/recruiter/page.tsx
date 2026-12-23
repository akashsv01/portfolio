import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ChatSlot } from "@/components/chat/ChatLauncher";
import ThemeToggle from "@/components/ui/ThemeToggle";
import Recruiter from "@/components/world/Recruiter";
import { personal } from "@/lib/data";
import { brand } from "@/lib/brand";
import "../professional.css";

export const metadata = {
  title: `Recruiter view · ${personal.name} | ${brand}`,
  description: `${personal.name} · ${personal.title}. ${personal.subTagline}. ${personal.status}`,
  alternates: { canonical: "/recruiter" },
};

export default function RecruiterPage() {
  return (
    <>
      <header className="profileMast">
        <div>
          <span className="profileMark" aria-hidden="true">ASV<span>.</span></span>
          <span>Recruiter view</span>
          <Link href="/#home" prefetch={false}>
            <ArrowLeft aria-hidden="true" size={17} />
            {brand}
          </Link>
          <ChatSlot/><ThemeToggle />
        </div>
      </header>
      <main>
        <Recruiter />
      </main>
    </>
  );
}
