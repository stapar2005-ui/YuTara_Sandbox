"use client";

import { FormEvent, useEffect, useState } from "react";
import { Compass, Info, Mail, MapPin, Phone } from "lucide-react";
import { AppNav } from "@/components/AppNav";
import { SiteFooter } from "@/components/SiteFooter";
import { DocumentDisclaimer } from "@/components/DocumentDisclaimer";
import { Reveal } from "@/components/Reveal";
import { DemoUser, syncServerSession } from "@/lib/demo-auth";
import { apiSubmitContact } from "@/lib/api-client";
import { SITE_CONTACT } from "@/lib/site-config";

export default function ContactPage() {
  const [session, setSession] = useState<DemoUser | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedNotice, setSubmittedNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    void syncServerSession().then(setSession);
  }, []);

  async function handleContactSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    setSubmittedNotice("");

    const res = await apiSubmitContact({ name, email, subject, message });
    setSubmitting(false);

    if (!res.ok) {
      setError(res.error || "Unable to submit message. Please check your inputs.");
      return;
    }

    setSubmittedNotice(
      res.data?.message || "Message recorded in the isolated Demo sandbox.",
    );
    setName("");
    setEmail("");
    setSubject("");
    setMessage("");
  }

  const hasDirectContact = Boolean(
    SITE_CONTACT.email || SITE_CONTACT.phone || SITE_CONTACT.address,
  );

  return (
    <div className="app-shell">
      <AppNav session={session} />

      <div className="carto-header-band fade-up">
        <div className="container">
          <div className="section-heading" style={{ marginBottom: 0 }}>
            <div>
              <div className="eyebrow">Contact Us</div>
              <h1>Reach the YuTara Sandbox Team</h1>
              <p>
                Ask about the Panabo City proof-of-concept, report an issue, or
                request review information.
              </p>
            </div>
            <span className="carto-coord-tag">
              <Compass size={14} /> {SITE_CONTACT.serviceArea}
            </span>
          </div>
        </div>
      </div>

      <section className="section fade-up">
        <div className="container">
          <Reveal className="contact-grid">
            <div>
              <h3>Service Area &amp; Desk Status</h3>
              <p style={{ margin: "0.5rem 0 1.25rem" }}>
                YuTara focuses on Panabo City, Davao del Norte. Do not submit
                sensitive personal IDs or real title documents through this
                public demo form.
              </p>

              <div className="carto-office-blueprint">
                <div className="eyebrow" style={{ marginBottom: "0.65rem" }}>
                  Focused Service Area
                </div>
                <div className="carto-contact-row" style={{ marginBottom: "0.75rem" }}>
                  <span className="carto-contact-icon">
                    <MapPin size={17} />
                  </span>
                  <div>
                    <strong>Coverage</strong>
                    <p style={{ margin: "0.2rem 0 0", color: "var(--muted-color)" }}>
                      {SITE_CONTACT.address || SITE_CONTACT.serviceArea}
                    </p>
                  </div>
                </div>
              </div>

              {SITE_CONTACT.email && (
                <div className="carto-contact-row">
                  <span className="carto-contact-icon">
                    <Mail size={17} />
                  </span>
                  <div>
                    <strong>Official Email</strong>
                    <p style={{ margin: "0.25rem 0 0", color: "var(--muted-color)" }}>
                      <a href={`mailto:${SITE_CONTACT.email}`}>{SITE_CONTACT.email}</a>
                    </p>
                  </div>
                </div>
              )}

              {SITE_CONTACT.phone && (
                <div className="carto-contact-row">
                  <span className="carto-contact-icon">
                    <Phone size={17} />
                  </span>
                  <div>
                    <strong>Official Phone</strong>
                    <p style={{ margin: "0.25rem 0 0", color: "var(--muted-color)" }}>
                      {SITE_CONTACT.phone}
                    </p>
                  </div>
                </div>
              )}

              {!hasDirectContact && (
                <div className="yt-disclaimer-box" style={{ marginTop: "1rem" }}>
                  <div className="yt-disclaimer-lead">
                    <Info size={15} aria-hidden="true" />
                    <p>{SITE_CONTACT.pendingNotice}</p>
                  </div>
                </div>
              )}
            </div>

            <div className="card">
              <div className="card-body">
                <h3>Send a sandbox message</h3>
                <p style={{ color: "var(--muted-color)", marginBottom: "1.25rem" }}>
                  Messages submitted here are stored in the isolated demo
                  sandbox only; no external emails are dispatched.
                </p>
                {submittedNotice && (
                  <div
                    role="status"
                    style={{
                      padding: "1rem 1.25rem",
                      background: "var(--background-green)",
                      border: "1px solid var(--green-border)",
                      borderRadius: "var(--radius-sm)",
                      color: "var(--deep-green)",
                      marginBottom: "1rem",
                    }}
                  >
                    <strong>Message recorded.</strong>
                    <p style={{ margin: "0.35rem 0 0" }}>{submittedNotice}</p>
                  </div>
                )}
                {error && (
                  <p className="form-error" role="alert" style={{ marginBottom: "1rem" }}>
                    {error}
                  </p>
                )}
                <form onSubmit={handleContactSubmit}>
                  <div className="form-field">
                    <label htmlFor="contact-name">Full name</label>
                    <input
                      id="contact-name"
                      className="input"
                      type="text"
                      placeholder="Your name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-field">
                    <label htmlFor="contact-email">Email address</label>
                    <input
                      id="contact-email"
                      className="input"
                      type="email"
                      placeholder="name@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-field">
                    <label htmlFor="contact-subject">Subject</label>
                    <input
                      id="contact-subject"
                      className="input"
                      type="text"
                      placeholder="How can we help?"
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-field" style={{ gridColumn: "1 / -1" }}>
                    <label htmlFor="contact-message">Message</label>
                    <textarea
                      id="contact-message"
                      className="input textarea"
                      placeholder="Share your inquiry or feedback (at least 10 characters)"
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      required
                    />
                  </div>
                  <button
                    className="button button-primary"
                    type="submit"
                    disabled={submitting}
                  >
                    {submitting ? "Sending…" : "Send Message"}
                  </button>
                </form>
              </div>
            </div>
          </Reveal>

          <div style={{ marginTop: "2rem" }}>
            <Reveal delay={100}>
              <DocumentDisclaimer />
            </Reveal>
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
