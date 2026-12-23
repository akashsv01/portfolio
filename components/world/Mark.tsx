import Image from "next/image";

/**
 * Cisco's mark comes from the licensed icon set. The other institutions are
 * set in type, because no approved artwork is available for them.
 */
export function Mark({ company }: { company: string }) {
  if (company === "Cisco")
    return (
      <span className="mark-tile">
        <Image src="/atlas/cisco.svg" alt="" width={44} height={44} unoptimized />
      </span>
    );
  const text = company.startsWith("S&P")
    ? "S&P"
    : company.startsWith("Vasavi")
      ? "VCE"
      : "UMD";
  return (
    <span className="mark-tile" data-mark={text} aria-hidden="true">
      {text}
    </span>
  );
}
