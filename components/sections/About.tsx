import { personal, aboutParagraphs } from "@/lib/data";
import Icon from "@/components/ui/Icon";
import Link from "next/link";
export default function About() {
  return (
    <section id="about" className="wrap split">
      <div>
        <h2>About me</h2>
        <p className="place">{personal.location}</p>
        <p className="graduate">
          M.S. Software Engineering
          <br />
          University of Maryland · May 2027 (expected)
        </p>
      </div>
      <div>
        {aboutParagraphs.map((p, i) => (
          <p className={i === 0 ? "lead" : ""} key={p}>
            {p}
          </p>
        ))}
        <p>{personal.status}</p>
        <div className="projectLinks">
          <Link className="textLink" href="/projects/omnipitch">
            Explore OmniPitch <Icon name="arrow" />
          </Link>
          <a
            className="textLink"
            href={personal.resumePath}
            target="_blank"
            rel="noopener"
          >
            Resume <Icon name="external" />
          </a>
        </div>
      </div>
    </section>
  );
}
