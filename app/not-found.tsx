import type { Metadata } from "next";
import Link from "next/link";
import { brand } from "@/lib/brand";
import "./notice.css";

export const metadata: Metadata = { title: `Page not found | ${brand}` };

export default function NotFound() {
  return (
    <main className="notice">
      <p>{brand}</p>
      <h1>This place isn’t on the map.</h1>
      <p>The page may have moved. These will get you back on course.</p>
      <nav aria-label="Ways back">
        <Link href="/">Back to the island</Link>
        <Link href="/#projects">Project City</Link>
        <Link href="/recruiter">Recruiter view</Link>
      </nav>
    </main>
  );
}
