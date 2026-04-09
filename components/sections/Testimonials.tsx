"use client";
import Image from "next/image";
import { useState } from "react";
import { testimonials } from "@/public/data/testimonials.json";
import Icon from "@/components/ui/Icon";
export default function Testimonials() {
  const [index, select] = useState(0);
  const item = testimonials[index];
  return (
    <section id="testimonials" className="band">
      <div className="wrap">
        <div className="sectionTop">
          <h2>From colleagues</h2>
          <div className="quoteNav">
            <button
              aria-label="Previous testimonial"
              onClick={() =>
                select((index + testimonials.length - 1) % testimonials.length)
              }
            >
              <span className="reverse">
                <Icon name="arrow" />
              </span>
            </button>
            {testimonials.map((t, i) => (
              <button
                key={t.id}
                aria-label={"Show " + t.name + "’s testimonial"}
                aria-pressed={i === index}
                onClick={() => select(i)}
              >
                <i />
              </button>
            ))}
            <button
              aria-label="Next testimonial"
              onClick={() => select((index + 1) % testimonials.length)}
            >
              <Icon name="arrow" />
            </button>
          </div>
        </div>
        <div aria-live="polite">
          <figure key={item.id}>
            <blockquote>“{item.text}”</blockquote>
            <figcaption>
              <Image width={60} height={60} src={item.image} alt="" />
              <div>
                <a className="textLink" href={item.linkedin}>
                  {item.name} <Icon name="external" size={14} />
                </a>
                <p>
                  {item.title}
                  {item.company && ", " + item.company}
                </p>
                <small>
                  {item.relationship} · {item.date}
                </small>
              </div>
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}
