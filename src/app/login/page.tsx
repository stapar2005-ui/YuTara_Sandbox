"use client";

import { FormEvent, useState } from "react";
import { ArrowRight, Lock, Mail, MapPin, ShieldCheck, UserCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  authenticate,
  readPendingUsers,
  setStoredSession,
} from "@/lib/demo-auth";
import { isAgencyRole } from "@/lib/agency-service";
import { YuTaraLogo } from "@/components/YuTaraLogo";
import { Modal } from "@/components/Modal";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotSubmitting, setForgotSubmitting] = useState(false);
  const [forgotMessage, setForgotMessage] = useState("");
  const [forgotMessageType, setForgotMessageType] = useState<"info" | "error" | "success">("info");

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
    const session = authenticate(email, password);
    if (!session) {
      setSubmitting(false);
      const pending = readPendingUsers().find(
        (user) => user.email === email.trim().toLowerCase(),
      );
      setError(
        pending?.status === "PENDING"
          ? "Your application is still pending administrator approval. You can sign in after it is approved."
          : pending?.status === "DENIED"
            ? "Your application was not approved. Please contact YuTara support for next steps."
            : "Invalid email or password.",
      );
      return;
    }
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

  async function handleForgotPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setForgotSubmitting(true);
    setForgotMessage("");
    if (!forgotEmail.trim()) {
      setForgotSubmitting(false);
      setForgotMessage("Please enter your email address.");
      setForgotMessageType("error");
      return;
    }
    if (!forgotEmail.includes("@")) {
      setForgotSubmitting(false);
      setForgotMessage("Enter a valid email address.");
      setForgotMessageType("error");
      return;
    }

    const pending = readPendingUsers().find(
      (u) => u.email === forgotEmail.trim().toLowerCase(),
    );
    const accountExists =
      Object.prototype.hasOwnProperty.call(
        (await import("@/lib/demo-auth")).DEMO_ACCOUNTS,
        forgotEmail.trim().toLowerCase(),
      ) || (pending && pending.status === "APPROVED");

    setForgotSubmitting(false);
    if (accountExists) {
      setForgotMessage(
        "If an account exists for this email, a password reset link has been sent.",
      );
      setForgotMessageType("success");
    } else {
      setForgotMessage(
        "If an account exists for this email, a password reset link has been sent.",
      );
      setForgotMessageType("success");
    }
  }

  return (
    <main className="login-stage-page">
      <div className="login-stage-grid">
        <section className="login-brand-col">
          <Link href="/" className="login-logo-chip" aria-label="YuTara Home">
            <YuTaraLogo priority />
          </Link>
          <span className="login-badge-pill">
            <ShieldCheck size={15} /> Start Local. Build Trust.
          </span>
          <h1 className="login-headline">
            Yuta ba?
            <span>YuTara.</span>
          </h1>
          <p className="login-lead">
            Verified land and trusted connections, starting in Panabo City.
          </p>
          <div className="login-indicators">
            <span className="login-indicator-pill">
              <ShieldCheck size={15} /> Trusted Listings
            </span>
            <span className="login-indicator-pill">
              <UserCheck size={15} /> Verified Sellers
            </span>
            <span className="login-indicator-pill">
              <MapPin size={15} /> Panabo City
            </span>
          </div>
        </section>

        <section className="login-card-glass" aria-label="Log in to YuTara">
          <div className="login-card-top">
            <YuTaraLogo priority />
            <Link className="login-back" href="/">
              ← Back to Home
            </Link>
          </div>
          <h2>Log In</h2>
          <p className="muted" style={{ marginBottom: 18 }}>
            Sign in to your account to continue.
          </p>
          <form onSubmit={submit} className="form-grid">
            <label>
              Email
              <div className="login-input-wrap">
                <Mail size={16} aria-hidden="true" />
                <input
                  className="form-input"
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    setError("");
                  }}
                />
              </div>
            </label>
            <label>
              Password
              <div className="login-input-wrap">
                <Lock size={16} aria-hidden="true" />
                <input
                  className="form-input"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    setError("");
                  }}
                />
                <button
                  type="button"
                  className="pw-toggle-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </label>
            <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", marginBottom: 8, fontSize: "0.875rem" }}>
              <button
                type="button"
                className="forgot-password-link"
                onClick={() => {
                  setForgotEmail(email);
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
              className="button button-primary"
              type="submit"
              disabled={submitting}
              style={{ width: "100%", minHeight: 46 }}
            >
              {submitting ? "Signing you in…" : "Log In"} <ArrowRight size={15} />
            </button>
          </form>
          <p className="login-register">
            Don&apos;t have an account?{" "}
            <Link href="/register" className="button-link">
              Register
            </Link>
          </p>
        </section>
      </div>

      {forgotOpen && (
        <Modal title="Forgot Password" onClose={() => setForgotOpen(false)}>
          <form onSubmit={handleForgotPassword} className="form-grid">
            <p className="muted">
              Enter your email address and we will send instructions to reset
              your password.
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
              <p
                className={`form-message ${forgotMessageType}`}
                role="alert"
                style={{
                  marginTop: 10,
                  padding: 10,
                  borderRadius: "8px",
                  background:
                    forgotMessageType === "success"
                      ? "var(--soft-green)"
                      : "#fef2f2",
                  color:
                    forgotMessageType === "success"
                      ? "var(--action-green)"
                      : "var(--danger)",
                  fontSize: "0.875rem",
                }}
              >
                {forgotMessage}
              </p>
            )}
            {forgotMessageType !== "success" && (
              <div className="modal-foot" style={{ justifyContent: "space-between" }}>
                <button
                  className="button button-ghost"
                  onClick={() => setForgotOpen(false)}
                >
                  Cancel
                </button>
                <button
                  className="button button-primary"
                  type="submit"
                  disabled={forgotSubmitting}
                >
                  {forgotSubmitting ? "Sending…" : "Send reset link"}
                </button>
              </div>
            )}
            {forgotMessageType === "success" && (
              <div className="modal-foot" style={{ justifyContent: "center" }}>
                <button
                  className="button button-primary"
                  onClick={() => setForgotOpen(false)}
                >
                  Done
                </button>
              </div>
            )}
          </form>
        </Modal>
      )}
    </main>
  );
}
