"use client";

import { FormEvent, useState } from "react";
import { ArrowLeft, ArrowRight, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { YuTaraLogo } from "@/components/YuTaraLogo";
import { apiRegister } from "@/lib/api-client";
import { setStoredSession } from "@/lib/demo-auth";

export default function RegisterPage() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    fullName: "",
    mobile: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const update = (key: keyof typeof form, value: string) => {
    setError("");
    setForm((current) => ({ ...current, [key]: value }));
  };

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (form.fullName.trim().length < 2) {
      setError("Please enter your full name (at least 2 characters).");
      return;
    }
    if (!form.email.trim() || !form.email.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }
    if (form.password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (!consent) {
      setError("Please acknowledge the Privacy Notice and Terms of Use.");
      return;
    }

    setSubmitting(true);
    const res = await apiRegister({
      name: form.fullName.trim(),
      email: form.email.trim(),
      password: form.password,
      mobile: form.mobile.trim() || undefined,
      consent,
    });
    setSubmitting(false);

    if (!res.ok || !res.data?.user) {
      setError(res.error || "Unable to create account. Please check your details.");
      return;
    }

    setStoredSession(res.data.user);
    const next = new URLSearchParams(window.location.search).get("next");
    const safeNext =
      next && next.startsWith("/") && !next.startsWith("//")
        ? next
        : "/?view=marketplace";
    router.push(safeNext);
  }

  return (
    <main className="login-page">
      <div className="login-visual">
        <div className="login-visual-copy">
          <div>
            <div className="eyebrow">Create Demo Account · Panabo City</div>
            <h1 className="display">
              Yuta ba?
              <br />
              <em>YuTara!</em>
            </h1>
            <p>
              Create a standard buyer/seller sandbox account to message sellers,
              request site visits, or draft a Panabo City listing for document
              review.
            </p>
          </div>
        </div>
      </div>

      <section className="login-panel">
        <div className="login-form-wrap login-card login-card-wide">
          <div className="login-card-top">
            <Link className="login-back" href="/login">
              <ArrowLeft size={14} /> Back to sign in
            </Link>
          </div>
          <div className="login-logo-header">
            <Link href="/" className="login-logo-link" aria-label="YuTara home">
              <YuTaraLogo priority size="lg" />
            </Link>
            <h2 className="display">Create account</h2>
            <p className="muted">
              Standard buyer &amp; seller sandbox registration.
            </p>
          </div>

          <div className="yt-disclaimer-box yt-disclaimer-compact" style={{ marginBottom: 16 }}>
            <div className="yt-disclaimer-lead">
              <ShieldCheck size={15} aria-hidden="true" />
              <p>
                <strong>Privacy safeguard active:</strong> Real government ID
                uploads, National ID (PhilSys) numbers, and face/biometric scans
                are disabled in Demo mode. Public self-registration creates a
                standard buyer/seller account only.
              </p>
            </div>
          </div>

          <form onSubmit={submit} className="form-grid">
            {error && (
              <p className="form-error" role="alert" style={{ gridColumn: "1 / -1" }}>
                {error}
              </p>
            )}

            <label>
              Full name
              <input
                className="form-input"
                type="text"
                autoComplete="name"
                value={form.fullName}
                onChange={(e) => update("fullName", e.target.value)}
                placeholder="e.g. Alex Cruz (Demo)"
                required
              />
            </label>

            <label>
              Mobile number (optional)
              <input
                className="form-input"
                type="tel"
                value={form.mobile}
                onChange={(e) => update("mobile", e.target.value)}
                placeholder="Optional demo contact number"
              />
            </label>

            <label style={{ gridColumn: "1 / -1" }}>
              Email address
              <input
                className="form-input"
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={(e) => update("email", e.target.value)}
                placeholder="you@example.com"
                required
              />
            </label>

            <label>
              Password (min. 8 characters)
              <input
                className="form-input"
                type="password"
                autoComplete="new-password"
                value={form.password}
                onChange={(e) => update("password", e.target.value)}
                placeholder="At least 8 characters"
                required
              />
            </label>

            <label>
              Confirm password
              <input
                className="form-input"
                type="password"
                autoComplete="new-password"
                value={form.confirmPassword}
                onChange={(e) => update("confirmPassword", e.target.value)}
                placeholder="Re-enter password"
                required
              />
            </label>

            <label className="check-label" style={{ gridColumn: "1 / -1" }}>
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
              />
              <span>
                I acknowledge the{" "}
                <Link href="/privacy" className="button-link">
                  Privacy Notice
                </Link>{" "}
                and{" "}
                <Link href="/terms" className="button-link">
                  Terms of Use
                </Link>{" "}
                and understand this is an isolated Demo sandbox.
              </span>
            </label>

            <button
              className="button button-primary login-submit-btn"
              type="submit"
              style={{ gridColumn: "1 / -1" }}
              disabled={submitting}
            >
              {submitting ? "Creating account…" : "Create Account"}{" "}
              <ArrowRight size={15} />
            </button>
          </form>

          <p className="login-register">
            Already have an account?{" "}
            <Link href="/login" className="button-link">
              Log in here
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
