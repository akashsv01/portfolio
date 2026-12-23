"use client";
import { useRef } from "react";
import Image from "next/image";
import { honors, type Honor } from "@/lib/honors";
import Icon from "@/components/ui/Icon";
function Award({ honor: h }: { honor: Honor }) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <article className="award">
      <div>
        <small>
          {h.organization} · {h.dateLine}
        </small>
        <h3>{h.title}</h3>
        <p>{h.description}</p>
      </div>
      {h.imageSrc && (
        <>
          <button
            onClick={() => ref.current?.showModal()}
            aria-label={"Enlarge " + h.title}
          >
            <Image width={144} height={105} src={h.imageSrc} alt="" />
            <Icon name="external" size={16} />
          </button>
          <dialog
            aria-label={h.title}
            ref={ref}
            onClick={(e) => {
              if (e.target === ref.current) ref.current.close();
            }}
          >
            <button
              aria-label="Close image"
              onClick={() => ref.current?.close()}
            >
              <Icon name="close" />
            </button>
            <Image src={h.imageSrc} width={1100} height={820} alt={h.title} />
          </dialog>
        </>
      )}
    </article>
  );
}
export default function HonorsAwards() {
  return (
    <section className="wrap split" id="honors">
      <div>
        <h2>Awards &amp; honors</h2>
      </div>
      <div>
        {honors
          .filter((h) => !h.projectSlug)
          .map((h) => (
            <Award key={h.id} honor={h} />
          ))}
      </div>
    </section>
  );
}
