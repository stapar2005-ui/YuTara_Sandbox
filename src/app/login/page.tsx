"use client";

import { FormEvent, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { setStoredSession } from "@/lib/demo-auth";
import { apiLogin } from "@/lib/api-client";
import { isAgencyRole } from "@/lib/agency-service";
import { SITE_IDENTITY } from "@/lib/site-config";
import { YuTaraLogo } from "@/components/YuTaraLogo";
import { Modal } from "@/components/Modal";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotMessage, setForgotMessage] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    if (!email.trim()) {
      setSubmitting(false);
      setError("Email is required.");
      return;
    }
    if (!email.includes("@")) {
      setSubmitting(false);
      setError("Enter a valid email address.");
      return;
    }
    if (!password) {
      setSubmitting(false);
      setError("Password is required.");
      return;
    }

    const res = await apiLogin(email, password);
    setSubmitting(false);

    if (!res.ok || !res.data?.user) {
      setError(res.error || "Invalid email or password.");
      return;
    }

    const session = res.data.user;
    setStoredSession(session);
    const next = new URLSearchParams(window.location.search).get("next");
    const safeNext =
      next && next.startsWith("/") && !next.startsWith("//") ? next : null;

    router.push(
      safeNext ??
        (session.role === "ADMIN"
          ? "/?view=admin"
          : isAgencyRole(session.role)
            ? "/agency"
            : "/?view=marketplace"),
    );
  }

  function handleForgotPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!forgotEmail.trim() || !forgotEmail.includes("@")) {
      setForgotMessage("Enter a valid email address.");
      return;
    }
    setForgotMessage(
      "Password reset emails are disabled in the isolated Demo sandbox. Contact your sandbox administrator or refer to the evaluation README.",
    );
  }

  return (
    <main className="login-page">
      <div className="login-visual">
        <div className="login-visual-copy">
          <div>
            <div className="eyebrow">Panabo City · Demo Sandbox</div>
            <h1 className="display">
              Yuta ba?
              <br />
              <em>YuTara!</em>
            </h1>
            <p>{SITE_IDENTITY.serviceDescription}</p>
          </div>
        </div>
      </div>
      <section className="login-panel">
        <div className="login-form-wrap login-card">
          <div className="login-card-top">
            <Link className="login-back" href="/">
              <ArrowLeft size={14} /> Back to YuTara
            </Link>
          </div>
          <div className="login-logo-header">
            <Link href="/" className="login-logo-link" aria-label="YuTara home">
              <YuTaraLogo priority size="lg" />
            </Link>
            <h2 className="display">Log in</h2>
            <p className="muted">Sign in with your YuTara sandbox account.</p>
          </div>
          <form onSubmit={submit} className="form-grid">
            <label>
              Email
              <input
                className="form-input"
                type="email"
                autoComplete="email"
                placeholder="Enter your email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setError("");
                }}
              />
            </label>
            <label>
              Password
              <input
                className="form-input"
                type="password"
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  setError("");
                }}
              />
            </label>
            <div className="login-aux-row">
              <button
                type="button"
                className="forgot-password-link"
                onClick={() => {
                  setForgotEmail(email);
                  setForgotMessage("");
                  setForgotOpen(true);
                }}
              >
                Forgot password?
              </button>
            </div>
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <button
              className="button button-primary login-submit-btn"
              type="submit"
              disabled={submitting}
            >
              {submitting ? "Signing you in…" : "Log in"} <ArrowRight size={15} />
            </button>
          </form>
          <p className="login-register">
            Don&apos;t have an account?{" "}
            <Link href="/register" className="button-link">
              Register here
            </Link>
          </p>
          <p className="muted" style={{ fontSize: "0.75rem", textAlign: "center", marginTop: 12, marginBottom: 0 }}>
            By signing in you acknowledge our{" "}
            <Link href="/privacy" className="button-link">Privacy Notice</Link> and{" "}
            <Link href="/terms" className="button-link">Terms of Use</Link>.
          </p>
        </div>
      </section>

      {forgotOpen && (
        <Modal title="Password Recovery" onClose={() => setForgotOpen(false)}>
          <form onSubmit={handleForgotPassword} className="form-grid">
            <p className="muted" style={{ marginTop: 0 }}>
              Enter your email address to check sandbox recovery guidance.
            </p>
            <label>
              Email address
              <input
                className="form-input"
                type="email"
                placeholder="Enter your email"
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
              />
            </label>
            {forgotMessage && (
              <p className="status-message" role="status">
                {forgotMessage}
              </p>
            )}
            <div className="modal-foot" style={{ justifyContent: "space-between" }}>
              <button
                type="button"
                className="button button-ghost"
                onClick={() => setForgotOpen(false)}
              >
                Close
              </button>
              <button className="button button-primary" type="submit">
                Check status
              </button>
            </div>
          </form>
        </Modal>
      )}
    </main>
  );
}
