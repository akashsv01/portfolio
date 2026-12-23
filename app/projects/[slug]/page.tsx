import { notFound } from "next/navigation";
import Link from "next/link";
import { studies } from "@/lib/studies";
import { brand } from "@/lib/brand";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { StoryLink } from "@/components/world/ProjectNavigation";
import ProjectStory from "@/components/world/ProjectStory";
import { ChatSlot } from "@/components/chat/ChatLauncher";
import ThemeToggle from "@/components/ui/ThemeToggle";
import "@/app/project-edition.css";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => studies.map(({ slug }) => ({ slug }));
async function find({ params }: Props) {
  const { slug } = await params;
  return studies.find((p) => p.slug === slug) ?? notFound();
}
export async function generateMetadata(props: Props) {
  const p = await find(props);
  const title = `${p.name} · Akash S Vora | ${brand}`;
  return {
    title,
    description: p.desc,
    alternates: { canonical: "/projects/" + p.slug },
    openGraph: {
      title,
      description: p.desc,
      url: "/projects/" + p.slug,
      images: [p.image],
    },
    twitter: { title, description: p.desc, images: [p.image] },
  };
}
export default async function CaseStudy(props: Props) {
  const p = await find(props);
  const index = studies.indexOf(p);
  const previous = studies[(index + studies.length - 1) % studies.length];
  const next = studies[(index + 1) % studies.length];

  return (
    <main className="project-story project-edition" data-location={p.slug}>
      <nav className="project-bar" aria-label="Case study navigation">
        <StoryLink slug={p.slug} />
        <div className="project-crumb">
          <Link href="/">{brand}</Link>
          <ChevronRight size={14} aria-hidden="true" />
          <Link href="/#projects">Project City</Link>
          <ChevronRight size={14} aria-hidden="true" />
          <span aria-current="page">{p.name}</span>
        </div>
        <div className="project-pager">
          <StoryLink slug={previous.slug} label={"Previous project, " + previous.name}>
            <ChevronLeft size={19} aria-hidden="true" />
            <span>Previous</span>
          </StoryLink>
          <StoryLink slug={next.slug} label={"Next project, " + next.name}>
            <span>Next</span>
            <ChevronRight size={19} aria-hidden="true" />
          </StoryLink>
          <ChatSlot/><ThemeToggle />
        </div>
      </nav>
      <ProjectStory key={p.slug} p={p} />
    </main>
  );
}
