"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { ArrowLeft } from "lucide-react";

type LinkProps = {
  slug: string;
  label?: string;
  children?: ReactNode;
};

function Destination({
  slug,
  label,
  children,
  recruiter,
}: LinkProps & { recruiter?: boolean }) {
  if (!children) {
    return (
      <Link
        className="project-return"
        href={recruiter ? "/recruiter" : "/#" + slug}
      >
        <ArrowLeft size={18} aria-hidden="true" />
        {recruiter ? "Back to Recruiter View" : "Back to exhibit"}
      </Link>
    );
  }
  return (
    <Link
      href={"/projects/" + slug + (recruiter ? "?from=recruiter" : "")}
      aria-label={label}
      title={label}
    >
      {children}
    </Link>
  );
}

function ContextLink(props: LinkProps) {
  const query = useSearchParams();
  return (
    <Destination {...props} recruiter={query.get("from") === "recruiter"} />
  );
}

/** Only navigation depends on the query. The article and default links stay static. */
export function StoryLink(props: LinkProps) {
  return (
    <Suspense fallback={<Destination {...props} />}>
      <ContextLink {...props} />
    </Suspense>
  );
}
