import Image from "next/image";
import { certifications } from "@/lib/certifications";
import Icon from "@/components/ui/Icon";
export default function Certifications() {
  return (
    <section id="certifications" className="wrap">
      <h2>Certifications</h2>
      <div className="badges">
        {certifications.map((c) => (
          <article key={c.id}>
            <Image src={c.badgeImage} width={104} height={104} alt="" />
            <small>
              <a href={c.issuerUrl}>{c.issuer}</a> · {c.issued}
            </small>
            <h3>{c.name}</h3>
            <p>{c.skills.join(" · ")}</p>
            <a href={c.credentialUrl} className="textLink">
              View credential <Icon name="external" size={15} />
            </a>
          </article>
        ))}
      </div>
    </section>
  );
}