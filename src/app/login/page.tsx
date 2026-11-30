"use client";

import { FormEvent, useState } from "react";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  Layers,
  Lock,
  Mail,
  MapPin,
} from "lucide-react";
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
  const [forgotMessageType, setForgotMessageType] = useState<
    "info" | "error" | "success"
  >("info");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    if (!email.trim()) {
      setSubmitting(false);
      setError("Email address is required.");
      return;
    }
    if (!email.includes("@")) {
      setSubmitting(false);
      setError("Please enter a valid email address.");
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
          ? "Your application is still pending administrator review. You can sign in once it is approved."
          : pending?.status === "DENIED"
            ? "Your application was not approved. Please contact the YuTara team for assistance."
            : "We could not match that email and password. Please check your credentials and try again.",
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
      ) ||
      (pending && pending.status === "APPROVED");

    setForgotSubmitting(false);
    if (accountExists) {
      setForgotMessage(
        "If an account exists for this email, a password reset link has been simulated for this prototype.",
      );
      setForgotMessageType("success");
    } else {
      setForgotMessage(
        "If an account exists for this email, a password reset link has been simulated for this prototype.",
      );
      setForgotMessageType("success");
    }
  }

  const passwordValidLength = password.length >= 6;

  return (
    <main className="auth-split-page">
      <aside className="auth-brand-aside" aria-label="YuTara Brand Overview">
        <div className="topo-pattern" aria-hidden="true" />
        <div style={{ position: "relative", zIndex: 2 }}>
          <Link href="/" aria-label="Return to YuTara Home">
            <YuTaraLogo variant="light" priority />
          </Link>
        </div>

        <div className="auth-brand-body">
          <div className="hero-eyebrow" style={{ marginBottom: 14 }}>
            <MapPin size={13} aria-hidden="true" />
            Panabo City Land Marketplace
          </div>
          <h1>
            Yuta ba?
            <span>YuTara!</span>
          </h1>
          <p>
            Sign in to explore Panabo City land listings, save properties to
            compare later, submit listing inquiries, or manage your parcel
            drafts.
          </p>
          <ul className="auth-brand-list">
            <li>
              <Layers size={16} aria-hidden="true" />
              Centralized residential, agricultural, and commercial parcels
            </li>
            <li>
              <MapPin size={16} aria-hidden="true" />
              Focused on Panabo City, Davao del Norte
            </li>
            <li>
              <Building2 size={16} aria-hidden="true" />
              Developed by student founders at Davao del Norte State College
            </li>
          </ul>
        </div>

        <div className="auth-brand-foot">
          Student PropTech prototype &bull; Davao del Norte State College,
          Panabo City
        </div>
      </aside>

      <section className="auth-form-main" aria-label="Log in to YuTara">
        <div className="auth-form-card">
          <div className="auth-card-top">
            <YuTaraLogo priority />
            <Link
              href="/"
              style={{
                fontSize: "0.84rem",
                fontWeight: 600,
                color: "var(--action-green)",
              }}
            >
              &larr; Back to Home
            </Link>
          </div>

          <h2>Log In</h2>
          <p className="muted" style={{ marginBottom: 22, fontSize: "0.91rem" }}>
            Enter your email address and password to access your account.
          </p>

          <form onSubmit={submit} className="form-grid" noValidate>
            <label>
              Email Address
              <div className="login-input-wrap">
                <Mail size={16} aria-hidden="true" />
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
              </div>
            </label>

            <label>
              Password
              <div className="login-input-wrap">
                <Lock size={16} aria-hidden="true" />
                <input
                  className="form-input"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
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
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  <span>{showPassword ? "Hide" : "Show"}</span>
                </button>
              </div>
              {password.length > 0 && (
                <div className="pw-validation-list" aria-live="polite">
                  <span
                    className={`pw-rule ${passwordValidLength ? "valid" : ""}`}
                  >
                    <CheckCircle2 size={13} aria-hidden="true" />
                    At least 6 characters
                  </span>
                </div>
              )}
            </label>

            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                alignItems: "center",
                marginTop: -4,
                fontSize: "0.86rem",
              }}
            >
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
              {submitting ? "Signing you in…" : "Log In"}{" "}
              <ArrowRight size={15} />
            </button>
          </form>

          <p className="reg-login-prompt">
            Don&apos;t have an account?{" "}
            <Link href="/register">Create an Account</Link>
          </p>
        </div>
      </section>

      {forgotOpen && (
        <Modal title="Forgot Password" onClose={() => setForgotOpen(false)}>
          <form onSubmit={handleForgotPassword} className="form-grid">
            <p className="muted">
              Enter your email address below to request password recovery
              instructions (simulated in prototype mode).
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
              <div
                className="modal-foot"
                style={{ justifyContent: "space-between" }}
              >
                <button
                  type="button"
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
                  type="button"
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
