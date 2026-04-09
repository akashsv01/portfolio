import { notFound } from "next/navigation";
import Link from "next/link";
import { studies } from "@/lib/studies";
import Icon from "@/components/ui/Icon";
import ProjectStory from "@/components/world/ProjectStory";
import ThemeToggle from "@/components/ui/ThemeToggle";
import Image from "next/image";
type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => studies.map(({ slug }) => ({ slug }));
async function find({ params }: Props) {
  const { slug } = await params;
  return studies.find((p) => p.slug === slug) ?? notFound();
}
export async function generateMetadata(props: Props) {
  const p = await find(props);
  const title = p.name + " | Akash S Vora";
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
  const next = studies[(studies.indexOf(p) + 1) % studies.length];
  return (
    <main className="wrap case">
      <nav className="sectionTop">
        <Link href={"/#" + p.slug} className="textLink">
          <span className="reverse">
            <Icon name="arrow" />
          </span>
          Back to Akash World
        </Link>
        <ThemeToggle />
      </nav>
      <ProjectStory p={p} />
      <Link className="sectionTop nextCase" href={"/projects/" + next.slug}>
        <span>Next project</span>
        <strong>{next.name} ↗</strong>
        <Image
          src={next.thumbnail}
          alt=""
          width={108}
          height={72}
          unoptimized
        />
      </Link>
    </main>
  );
}
