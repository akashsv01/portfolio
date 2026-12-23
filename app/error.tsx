"use client";

import Link from "next/link";
import { useEffect } from "react";
import { brand } from "@/lib/brand";
import "./notice.css";

export default function ErrorPage({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <main className="notice">
      <p>{brand}</p>
      <h1>This page didn’t load.</h1>
      <p>Try once more. The recruiter view has the same information without the map.</p>
      <nav aria-label="Ways back">
        <button type="button" onClick={() => unstable_retry()}>
          Try again
        </button>
        <Link href="/recruiter">Recruiter view</Link>
      </nav>
    </main>
  );
}
