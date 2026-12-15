"use client";
import { useState, type FormEvent } from "react";
import { personal } from "@/lib/data";
import Icon from "@/components/ui/Icon";
export default function Contact() {
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [status, setStatus] = useState<
    "idle" | "loading" | "success" | "error"
  >("idle");
  const [errMsg, setErrMsg] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setStatus("loading");
    setErrMsg("");

    /** Inlined at build time — must be NEXT_PUBLIC_* and match Web3Forms dashboard. */
    const accessKey = process.env.NEXT_PUBLIC_WEB3FORMS_ACCESS_KEY?.trim();
    if (!accessKey) {
      setStatus("error");
      setErrMsg("Delivery is unavailable. Please email me directly.");
      return;
    }

    try {
      const res = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          access_key: accessKey,
          name: form.name,
          email: form.email,
          message: form.message,
          subject: `Portfolio: ${form.name}`,
          from_name: form.name,
          replyto: form.email,
        }),
      });
      const raw = await res.text();
      const cleaned = raw.replace(/^\uFEFF/, "").trim();
      let data: { success?: boolean; message?: string } = {};
      if (cleaned) {
        try {
          data = JSON.parse(cleaned) as typeof data;
        } catch {
          setStatus("error");
          setErrMsg("Delivery failed. Please email me directly.");
          return;
        }
      }

      if (!res.ok || !data.success) {
        setStatus("error");
        setErrMsg(data.message || "Could not send. Please email me directly.");
        return;
      }

      setStatus("success");
      setForm({ name: "", email: "", message: "" });
    } catch {
      setStatus("error");
      setErrMsg("Network error. Please email directly.");
    }
  }

  return (
    <section id="contact" className="band">
      <div className="wrap split">
        <div>
          <h2>Get in touch</h2>
          <p>
            I’m looking for 2027 new grad roles in software and AI engineering.
            I expect to graduate from Maryland in May 2027.
          </p>
          <div className="addresses">
            <a href={"mailto:" + personal.email}>{personal.email}</a>
            <a href={"tel:" + personal.phone.replace(/[^0-9+]/g, "")}>
              {personal.phone}
            </a>
            <div>
              <a href={personal.linkedin} className="textLink">
                LinkedIn <Icon name="external" size={15} />
              </a>
              <a href={personal.github} className="textLink">
                GitHub <Icon name="external" size={15} />
              </a>
            </div>
          </div>
        </div>
        <form onSubmit={handleSubmit}>
          <label>
            Name
            <input
              name="name"
              autoComplete="name"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </label>
          <label>
            Email
            <input
              name="email"
              type="email"
              autoComplete="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </label>
          <label>
            Message
            <textarea
              name="message"
              rows={4}
              required
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
            />
          </label>
          <button disabled={status === "loading"} className="solid">
            {status === "loading" ? "Sending…" : "Send message"}{" "}
            <Icon name="arrow" />
          </button>
          <p role="status">
            {status === "error"
              ? errMsg
              : status === "success"
                ? "Thanks, your message was sent."
                : ""}
          </p>
        </form>
      </div>
    </section>
  );
}
