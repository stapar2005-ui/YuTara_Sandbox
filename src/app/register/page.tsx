"use client";

import { FormEvent, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  FileCheck2,
  Info,
  Lock,
  MapPin,
  ScanFace,
} from "lucide-react";
import Link from "next/link";
import { AppNav } from "@/components/AppNav";
import { YuTaraLogo } from "@/components/YuTaraLogo";
import {
  createPendingUser,
  isEmailRegisteredOrPending,
} from "@/lib/demo-auth";

export default function RegisterPage() {
  const [submitting, setSubmitting] = useState(false);
  const [step, setStep] = useState(1);
  const [submitted, setSubmitted] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [faceVerified, setFaceVerified] = useState(false);
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [uploads, setUploads] = useState<Record<string, string>>({});
  const fileInputRef1 = useRef<HTMLInputElement>(null);
  const fileInputRef2 = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState<{
    fullName: string;
    mobile: string;
    email: string;
    password: string;
    confirmPassword: string;
  }>({
    fullName: "",
    mobile: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const idUploadCount = (uploads["id1"] ? 1 : 0) + (uploads["id2"] ? 1 : 0);

  const update = (key: keyof typeof form, value: string) => {
    setError("");
    setForm((current) => ({ ...current, [key]: value }));
  };

  const hasMinLength = form.password.length >= 6;
  const passwordsMatch =
    form.confirmPassword.length > 0 && form.password === form.confirmPassword;

  const accountStepComplete =
    Boolean(form.fullName.trim()) &&
    Boolean(form.mobile.trim()) &&
    Boolean(form.email.trim()) &&
    form.email.includes("@") &&
    hasMinLength &&
    passwordsMatch;

  const accountStepError = (): string => {
    if (!form.fullName.trim()) return "Please enter your full name.";
    if (!form.email.trim() || !form.email.includes("@")) {
      return "Please enter a valid email address.";
    }
    if (!form.mobile.trim()) return "Please enter your mobile number.";
    if (!form.password) return "Please create a password.";
    if (form.password.length < 6) {
      return "Password must be at least 6 characters.";
    }
    if (!form.confirmPassword) return "Please confirm your password.";
    if (form.password !== form.confirmPassword) {
      return "Passwords do not match.";
    }
    return "";
  };

  function handleFileChange(
    label: string,
    event: React.ChangeEvent<HTMLInputElement>,
  ) {
    const file = event.target.files?.[0];
    if (file) {
      const uploadKey = label === "Valid ID #1" ? "id1" : "id2";
      setUploads((current) => ({ ...current, [uploadKey]: file.name }));
    }
  }

  function startScan() {
    setScanning(true);
    window.setTimeout(() => {
      setScanning(false);
      setFaceVerified(true);
    }, 1100);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      if (!form.fullName.trim()) {
        setError("Please enter your full name.");
        setSubmitting(false);
        return;
      }
      if (!form.mobile.trim()) {
        setError("Please enter your mobile number.");
        setSubmitting(false);
        return;
      }
      if (!form.email.trim() || !form.email.includes("@")) {
        setError("Please enter a valid email address.");
        setSubmitting(false);
        return;
      }
      if (!form.password || form.password.length < 6) {
        setError("Password must be at least 6 characters.");
        setSubmitting(false);
        return;
      }
      if (form.password !== form.confirmPassword) {
        setError("Passwords do not match.");
        setSubmitting(false);
        return;
      }
      if (isEmailRegisteredOrPending(form.email)) {
        setError(
          "This email is already registered or has a pending application.",
        );
        setSubmitting(false);
        return;
      }
      if (idUploadCount === 0) {
        setError("Please upload at least one sample ID file.");
        setSubmitting(false);
        return;
      }
      if (!consent) {
        setError("Please accept the terms and privacy notice.");
        setSubmitting(false);
        return;
      }
      if (!faceVerified) {
        setError("Please complete the simulated face check.");
        setSubmitting(false);
        return;
      }

      createPendingUser({
        email: form.email,
        name: form.fullName,
        password: form.password,
        id1: uploads["id1"],
        id2: uploads["id2"] || undefined,
        mobile: form.mobile.trim(),
      });
      setSubmitting(false);
      setSubmitted(true);
    } catch {
      setSubmitting(false);
      setError("Failed to submit application. Please try again.");
    }
  }

  return (
    <div className="register-page-shell">
      <AppNav session={null} />

      <main className="register-stage">
        <div className="container register-layout">
          <section
            className="reg-brand-panel fade-up"
            aria-label="Create Your YuTara Account"
          >
            <div className="topo-pattern" aria-hidden="true" />
            <div className="reg-brand-content">
              <YuTaraLogo variant="light" priority />
              <h1 className="reg-brand-title">
                Create Your
                <br />
                YuTara Account
              </h1>
              <p className="reg-brand-subtitle">
                Set up a Panabo City land marketplace account to save listings,
                inquire about site visits, or draft a land parcel submission.
              </p>

              <ul className="auth-brand-list">
                <li>
                  <MapPin size={16} aria-hidden="true" />
                  Focused on Panabo City, Davao del Norte
                </li>
                <li>
                  <Building2 size={16} aria-hidden="true" />
                  Student prototype from Davao del Norte State College
                </li>
                <li>
                  <Info size={16} aria-hidden="true" />
                  ID upload &amp; face check are simulated for MVP testing
                </li>
              </ul>
            </div>

            <div className="auth-brand-foot">
              <em>Yuta ba? YuTara!</em> &bull; No government identity database
              integration in prototype mode.
            </div>
          </section>

          <section
            className="reg-card fade-up"
            aria-label="Account Registration Form"
          >
            <span className="reg-eyebrow">Account Registration</span>
            <h2 className="reg-title">4-Step Account Setup</h2>
            <p className="reg-subtitle">
              Complete the form steps below to submit your account application
              for prototype review.
            </p>

            {submitted ? (
              <div className="verification-box">
                <h3>Application submitted</h3>
                <p style={{ margin: 0 }}>
                  Your prototype registration has been recorded as pending
                  administrator review. Once approved in the prototype admin
                  workspace, you can sign in using the email and password you
                  created.
                </p>
                <p
                  className="muted"
                  style={{ margin: "12px 0 0", fontSize: ".82rem" }}
                >
                  Note: Account approval in this sandbox runs locally and does
                  not perform official government identity certification.
                </p>
                <Link
                  className="button button-primary"
                  style={{ marginTop: 16 }}
                  href="/login"
                >
                  Go to Log In <ArrowRight size={15} />
                </Link>
              </div>
            ) : (
              <form onSubmit={submit} className="registration-form" noValidate>
                {error && (
                  <p className="form-error" role="alert" style={{ marginBottom: 16 }}>
                    {error}
                  </p>
                )}

                <div
                  className="reg-stepper"
                  role="list"
                  aria-label="Registration progress"
                >
                  {["Info", "ID Upload", "Face Check", "Review"].map(
                    (label, index) => {
                      const targetStep = index + 1;
                      const isCurrent = step === targetStep;
                      const isCompleted = step > targetStep;
                      const canAccess = isCurrent || isCompleted;

                      const canGoToNext = () => {
                        if (step === 1) return accountStepComplete;
                        if (step === 2) return idUploadCount > 0;
                        if (step === 3) return faceVerified;
                        return false;
                      };

                      return (
                        <button
                          type="button"
                          key={label}
                          disabled={!canAccess}
                          className={`reg-step ${isCurrent ? "active" : isCompleted ? "complete" : ""}`}
                          onClick={() => {
                            if (!canAccess) return;
                            if (targetStep > step) {
                              if (canGoToNext()) {
                                setStep(targetStep);
                              } else {
                                setError(
                                  accountStepError() ||
                                    "Please complete all required fields before continuing.",
                                );
                              }
                            } else {
                              setStep(targetStep);
                            }
                          }}
                        >
                          <div className="reg-step-circle">
                            {isCompleted ? <Check size={15} /> : targetStep}
                          </div>
                          <span className="reg-step-label">{label}</span>
                        </button>
                      );
                    },
                  )}
                </div>

                {step === 1 && (
                  <div className="form-grid">
                    <label>
                      Full Name
                      <input
                        className="form-input"
                        value={form.fullName}
                        onChange={(event) =>
                          update("fullName", event.target.value)
                        }
                        placeholder="e.g., Juan Dela Cruz"
                        autoComplete="name"
                        required
                      />
                    </label>

                    <div className="reg-grid-2">
                      <label>
                        Email Address
                        <input
                          className="form-input"
                          type="email"
                          value={form.email}
                          onChange={(event) =>
                            update("email", event.target.value)
                          }
                          placeholder="name@example.com"
                          autoComplete="email"
                          required
                        />
                      </label>
                      <label>
                        Mobile Number
                        <input
                          className="form-input"
                          value={form.mobile}
                          onChange={(event) =>
                            update("mobile", event.target.value)
                          }
                          placeholder="09XX XXX XXXX"
                          inputMode="numeric"
                          autoComplete="tel"
                          required
                        />
                      </label>
                    </div>

                    <div className="reg-grid-2">
                      <label>
                        Create Password
                        <div className="login-input-wrap">
                          <Lock size={15} aria-hidden="true" />
                          <input
                            className="form-input"
                            type={showPassword ? "text" : "password"}
                            value={form.password}
                            onChange={(event) =>
                              update("password", event.target.value)
                            }
                            placeholder="At least 6 characters"
                            autoComplete="new-password"
                            required
                          />
                          <button
                            type="button"
                            className="pw-toggle-btn"
                            onClick={() => setShowPassword((prev) => !prev)}
                            aria-label={
                              showPassword ? "Hide password" : "Show password"
                            }
                          >
                            {showPassword ? (
                              <EyeOff size={15} />
                            ) : (
                              <Eye size={15} />
                            )}
                          </button>
                        </div>
                      </label>

                      <label>
                        Confirm Password
                        <div className="login-input-wrap">
                          <Lock size={15} aria-hidden="true" />
                          <input
                            className="form-input"
                            type={showConfirmPassword ? "text" : "password"}
                            value={form.confirmPassword}
                            onChange={(event) =>
                              update("confirmPassword", event.target.value)
                            }
                            placeholder="Re-enter password"
                            autoComplete="new-password"
                            required
                          />
                          <button
                            type="button"
                            className="pw-toggle-btn"
                            onClick={() =>
                              setShowConfirmPassword((prev) => !prev)
                            }
                            aria-label={
                              showConfirmPassword
                                ? "Hide confirmation password"
                                : "Show confirmation password"
                            }
                          >
                            {showConfirmPassword ? (
                              <EyeOff size={15} />
                            ) : (
                              <Eye size={15} />
                            )}
                          </button>
                        </div>
                      </label>
                    </div>

                    <div className="pw-validation-list" aria-live="polite">
                      <span className={`pw-rule ${hasMinLength ? "valid" : ""}`}>
                        <CheckCircle2 size={14} aria-hidden="true" />
                        At least 6 characters
                      </span>
                      <span
                        className={`pw-rule ${passwordsMatch ? "valid" : ""}`}
                      >
                        <CheckCircle2 size={14} aria-hidden="true" />
                        Passwords match
                      </span>
                    </div>
                  </div>
                )}

                {step === 2 && (
                  <div className="document-list">
                    <div className="verification-box">
                      <strong>
                        Sample ID Upload ({idUploadCount} of 2 attached)
                      </strong>
                      <p style={{ margin: "6px 0 0", fontSize: ".82rem" }}>
                        Attach at least one ID file (PDF, JPG, or PNG) to test
                        the onboarding workflow.{" "}
                        <strong>
                          Prototype notice: YuTara does not connect to
                          government ID databases or perform official identity
                          certification.
                        </strong>
                      </p>
                    </div>
                    {[
                      {
                        label: "Valid ID #1",
                        uploadKey: "id1" as const,
                        ref: fileInputRef1,
                      },
                      {
                        label: "Valid ID #2",
                        uploadKey: "id2" as const,
                        ref: fileInputRef2,
                      },
                    ].map(({ label, uploadKey, ref }) => {
                      const handleUploadClick = () => {
                        ref.current?.click();
                      };
                      return (
                        <div className="document-card" key={label}>
                          <div>
                            <strong>{label}</strong>
                            <p>
                              {label === "Valid ID #1"
                                ? "Required to advance to step 3"
                                : "Optional secondary document"}
                            </p>
                          </div>
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: 8,
                            }}
                          >
                            <input
                              ref={ref}
                              type="file"
                              accept=".pdf,.jpg,.jpeg,.png"
                              className="form-input"
                              onChange={(event) =>
                                handleFileChange(label, event)
                              }
                              style={{ display: "none" }}
                            />
                            {uploads[uploadKey] ? (
                              <>
                                <FileCheck2
                                  size={14}
                                  style={{
                                    verticalAlign: "-2px",
                                    marginRight: 4,
                                    color: "var(--action-green)",
                                  }}
                                />
                                <strong style={{ color: "var(--earth)" }}>
                                  {uploads[uploadKey]}
                                </strong>
                              </>
                            ) : (
                              <button
                                className="button button-primary"
                                type="button"
                                onClick={handleUploadClick}
                              >
                                Upload{" "}
                                {label === "Valid ID #1" ? "ID #1" : "ID #2"}
                              </button>
                            )}
                            {uploads[uploadKey] && (
                              <button
                                className="upload-button upload-button-ghost"
                                type="button"
                                onClick={(event) => {
                                  event.stopPropagation();
                                  setUploads((current) => {
                                    const next = { ...current };
                                    delete next[uploadKey];
                                    return next;
                                  });
                                }}
                              >
                                Remove
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {step === 3 && (
                  <div className="face-scan-box">
                    <div className="face-frame">
                      <ScanFace size={58} />
                    </div>
                    <h3>
                      {faceVerified
                        ? "Simulated check complete"
                        : scanning
                          ? "Running prototype check..."
                          : "Simulated Face Check (MVP)"}
                    </h3>
                    <p>
                      Click below to simulate the proposed liveness check step.
                    </p>
                    <p className="muted" style={{ fontSize: ".78rem" }}>
                      <strong>Prototype transparency:</strong> This step is
                      simulated in the student MVP and does not capture
                      biometric data or perform official identity certification.
                    </p>
                    {!faceVerified && (
                      <button
                        type="button"
                        className="button button-primary"
                        onClick={startScan}
                      >
                        {scanning ? "Running check..." : "Run Simulated Check"}
                      </button>
                    )}
                    {faceVerified && (
                      <span className="badge badge-green">
                        <Check size={12} /> Simulated Check Complete
                      </span>
                    )}
                  </div>
                )}

                {step === 4 && (
                  <div className="review-panel">
                    <div className="review-row">
                      <span>Account type</span>
                      <strong>User (Buyer &amp; Landowner)</strong>
                    </div>
                    <div className="review-row">
                      <span>Full name</span>
                      <strong>{form.fullName}</strong>
                    </div>
                    <div className="review-row">
                      <span>Mobile number</span>
                      <strong>{form.mobile}</strong>
                    </div>
                    <div className="review-row">
                      <span>Email address</span>
                      <strong>{form.email}</strong>
                    </div>
                    <div className="review-row">
                      <span>Sample ID(s) attached</span>
                      <strong>{idUploadCount} file(s)</strong>
                    </div>
                    <div className="review-row">
                      <span>Simulated face check</span>
                      <strong>Completed (Prototype)</strong>
                    </div>
                    <label
                      className="check-label"
                      style={{
                        padding: 14,
                        background: "var(--cream-soft)",
                        border: "1px solid var(--border-color)",
                        borderRadius: 8,
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={consent}
                        onChange={(event) => setConsent(event.target.checked)}
                      />{" "}
                      I understand this is a student prototype and agree to the
                      YuTara terms and privacy notice.
                    </label>
                  </div>
                )}

                <div className="registration-actions">
                  {step > 1 && (
                    <button
                      type="button"
                      className="button button-ghost"
                      onClick={() => setStep(step - 1)}
                    >
                      <ArrowLeft size={15} /> Back
                    </button>
                  )}
                  {step < 4 ? (
                    <button
                      type="button"
                      className="button button-primary"
                      style={{ flex: 1 }}
                      onClick={() => {
                        if (step === 1) {
                          if (accountStepComplete) {
                            setStep(step + 1);
                          } else {
                            setError(
                              accountStepError() ||
                                "Please complete all required fields before continuing.",
                            );
                          }
                        } else if (step === 2) {
                          if (idUploadCount > 0) {
                            setStep(step + 1);
                          } else {
                            setError(
                              "Please upload at least one sample ID file before continuing.",
                            );
                          }
                        } else if (step === 3) {
                          if (faceVerified) {
                            setStep(step + 1);
                          } else {
                            setError(
                              "Please complete the simulated face check before continuing.",
                            );
                          }
                        }
                      }}
                    >
                      Next Step <ArrowRight size={15} />
                    </button>
                  ) : (
                    <button
                      className="button button-primary"
                      style={{ flex: 1 }}
                      type="submit"
                      disabled={
                        submitting ||
                        idUploadCount === 0 ||
                        !consent ||
                        !faceVerified ||
                        !form.fullName.trim() ||
                        !form.mobile.trim() ||
                        !form.email.trim() ||
                        !form.password ||
                        form.password.length < 6 ||
                        form.password !== form.confirmPassword
                      }
                    >
                      {submitting
                        ? "Submitting..."
                        : "Submit Prototype Application"}
                      <ArrowRight size={15} />
                    </button>
                  )}
                </div>
              </form>
            )}

            <p className="reg-login-prompt">
              Already have an account? <Link href="/login">Log In Here</Link>
            </p>
          </section>
        </div>
      </main>

      <footer className="public-footer">
        <div className="footer-grid">
          <div className="footer-brand">
            <div className="footer-brand-row">
              <YuTaraLogo variant="light" />
              <span className="footer-brand-text">YuTara</span>
            </div>
            <div className="footer-slogan">Yuta ba? YuTara!</div>
            <p className="footer-description">
              A student-developed digital land marketplace prototype from Davao
              del Norte State College, focused on clearer property discovery in
              Panabo City.
            </p>
          </div>
          <div>
            <div className="footer-heading">Navigation</div>
            <ul className="footer-links">
              <li><Link href="/">Home</Link></li>
              <li><Link href="/marketplace">Marketplace</Link></li>
              <li><Link href="/services">Services</Link></li>
              <li><Link href="/about">About Us</Link></li>
              <li><Link href="/contact">Contact Us</Link></li>
            </ul>
          </div>
          <div>
            <div className="footer-heading">Platform Scope</div>
            <ul className="footer-links">
              <li><Link href="/marketplace">Find Properties</Link></li>
              <li><Link href="/services">Document Review</Link></li>
              <li><Link href="/services">Property Site Visits</Link></li>
              <li><Link href="/services">Transaction Assistance</Link></li>
              <li><Link href="/register">Account Management</Link></li>
            </ul>
          </div>
          <div>
            <div className="footer-heading">Contact Us</div>
            <ul className="footer-links">
              <li>
                Davao del Norte State College, Panabo City, Davao del Norte,
                Philippines
              </li>
              <li>
                <a href="mailto:YutaraPanabo@gmail.com">
                  YutaraPanabo@gmail.com
                </a>
              </li>
              <li>
                <a href="tel:+639510891896">0951 089 1896</a>
              </li>
            </ul>
            <div className="footer-social">
              <a
                href="https://yutarasandbox.vercel.app/"
                target="_blank"
                rel="noreferrer"
              >
                Website
              </a>
              <Link href="/contact">Send Inquiry</Link>
            </div>
          </div>
        </div>
        <div className="footer-bottom">
          <span className="footer-bottom-text">
            © 2026 YuTara • Davao del Norte State College, Panabo City, Davao
            del Norte.
          </span>
          <span className="footer-bottom-text">
            Student PropTech prototype — not an official government title
            verification registry.
          </span>
        </div>
      </footer>
    </div>
  );
}
