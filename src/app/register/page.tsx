"use client";

import { FormEvent, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, FileCheck2, ScanFace } from "lucide-react";
import Link from "next/link";
import { AppNav } from "@/components/AppNav";
import { YuTaraLogo } from "@/components/YuTaraLogo";
import { createPendingUser, isEmailRegisteredOrPending } from "@/lib/demo-auth";

export default function RegisterPage() {
  const [submitting, setSubmitting] = useState(false);
  const [step, setStep] = useState(1);
  const [submitted, setSubmitted] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [faceVerified, setFaceVerified] = useState(false);
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");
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

  const accountStepComplete =
    Boolean(form.fullName.trim()) &&
    Boolean(form.mobile.trim()) &&
    Boolean(form.email.trim()) &&
    Boolean(form.password) &&
    form.password.length >= 6 &&
    form.password === form.confirmPassword;

  const accountStepError = (): string => {
    if (!form.fullName.trim()) return "Please enter your full name.";
    if (!form.mobile.trim()) return "Please enter your mobile number.";
    if (!form.email.trim()) return "Please enter your email.";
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
      if (!form.email.trim()) {
        setError("Please enter your email.");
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
        setError("This email is already registered or has a pending application.");
        setSubmitting(false);
        return;
      }
      if (idUploadCount === 0) {
        setError("Please upload at least one valid ID.");
        setSubmitting(false);
        return;
      }
      if (!consent) {
        setError("Please accept the terms and privacy notice.");
        setSubmitting(false);
        return;
      }
      if (!faceVerified) {
        setError("Please complete the face scan.");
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
          <section className="reg-brand-panel fade-up" aria-label="Create Your YuTara Account">
            <svg
              className="reg-brand-waves"
              viewBox="0 0 460 190"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path
                className="reg-wave-back"
                d="M0,126 C88,108 164,148 258,130 C338,114 402,78 460,64 L460,190 L0,190 Z"
              />
              <path
                className="reg-wave-mid"
                d="M0,48 C96,68 168,142 276,144 C354,146 414,126 460,112 L460,190 L0,190 Z"
              />
              <path
                className="reg-wave-front"
                d="M0,118 C108,126 196,162 308,150 C376,142 426,120 460,104 L460,190 L0,190 Z"
              />
            </svg>

            <div className="reg-brand-content">
              <div className="reg-brand-logo-wrap">
                <YuTaraLogo priority />
              </div>
              <h1 className="reg-brand-title">
                Create Your
                <br />
                YuTara Account
              </h1>
              <p className="reg-brand-subtitle">
                Join YuTara&apos;s <strong>Panabo City marketplace</strong> and
                start buying and selling land with confidence.
              </p>
            </div>
          </section>

          <section className="reg-card fade-up" aria-label="Account Registration Form">
            <span className="reg-eyebrow">Account Registration</span>
            <h2 className="reg-title">4-Step Verification Setup</h2>
            <p className="reg-subtitle">
              Complete the steps below to submit your account for review.
            </p>

            {submitted ? (
              <div className="verification-box">
                <h3>Application submitted</h3>
                <p style={{ margin: 0 }}>
                  Your registration has been sent for administrator review. Your
                  account is pending and cannot sign in until an administrator
                  approves it. We will notify you using the contact details you
                  submitted once a decision is made.
                </p>
                <p className="muted" style={{ margin: "12px 0 0", fontSize: ".8rem" }}>
                  Keep your email and mobile number available. After approval,
                  return here and sign in with the password you created.
                </p>
                <Link
                  className="button button-primary"
                  style={{ marginTop: 16 }}
                  href="/login"
                >
                  Go to login <ArrowRight size={15} />
                </Link>
              </div>
            ) : (
              <form onSubmit={submit} className="registration-form">
                {error && (
                  <div
                    className="verification-box"
                    style={{
                      background: "#fdecea",
                      color: "#b3261e",
                      border: "1px solid #e57373",
                      marginBottom: 18,
                    }}
                  >
                    {error}
                  </div>
                )}

                <div className="reg-stepper" role="list" aria-label="Registration progress">
                  {["Info", "Gov ID", "Face Check", "Review"].map((label, index) => {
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
                  })}
                </div>

                {step === 1 && (
                  <div className="form-grid">
                    <label>
                      Full Name
                      <input
                        className="form-input"
                        value={form.fullName}
                        onChange={(event) => update("fullName", event.target.value)}
                        placeholder="Your full name"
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
                          onChange={(event) => update("email", event.target.value)}
                          placeholder="Enter your email"
                          required
                        />
                      </label>
                      <label>
                        Mobile Number
                        <input
                          className="form-input"
                          value={form.mobile}
                          onChange={(event) => update("mobile", event.target.value)}
                          placeholder="09XX XXX XXXX"
                          inputMode="numeric"
                          required
                        />
                      </label>
                    </div>
                    <div className="reg-grid-2">
                      <label>
                        Create Password
                        <input
                          className="form-input"
                          type="password"
                          value={form.password}
                          onChange={(event) => update("password", event.target.value)}
                          placeholder="At least 6 characters"
                          required
                        />
                      </label>
                      <label>
                        Confirm Password
                        <input
                          className="form-input"
                          type="password"
                          value={form.confirmPassword}
                          onChange={(event) =>
                            update("confirmPassword", event.target.value)
                          }
                          placeholder="Confirm your password"
                          required
                        />
                      </label>
                    </div>
                  </div>
                )}

                {step === 2 && (
                  <div className="document-list">
                    <div className="verification-box">
                      <strong>
                        Valid ID upload ({idUploadCount} of 2 uploaded)
                      </strong>
                      <p style={{ margin: "6px 0 0", fontSize: ".8rem" }}>
                        Upload a clear photo or scan of your valid government ID
                        (PhilSys, Driver&apos;s License, Passport, etc.). At least
                        one ID is required for registration.
                      </p>
                      <p style={{ fontSize: ".72rem", marginTop: 6 }}>
                        Max file size: 5MB. Accepted formats: PDF, JPG, JPEG, PNG.
                      </p>
                    </div>
                    {[
                      { label: "Valid ID #1", uploadKey: "id1" as const, ref: fileInputRef1 },
                      { label: "Valid ID #2", uploadKey: "id2" as const, ref: fileInputRef2 },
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
                                ? "Required for registration"
                                : "Optional — speeds up approval"}
                            </p>
                          </div>
                          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            <input
                              ref={ref}
                              type="file"
                              accept=".pdf,.jpg,.jpeg,.png"
                              className="form-input"
                              onChange={(event) => handleFileChange(label, event)}
                              style={{ display: "none" }}
                            />
                            {uploads[uploadKey] ? (
                              <>
                                <FileCheck2 size={14} style={{ verticalAlign: "-2px", marginRight: 6 }} />
                                <strong style={{ color: "#8B4A20" }}>{uploads[uploadKey]}</strong>
                              </>
                            ) : (
                              <button
                                className="button button-primary"
                                type="button"
                                onClick={handleUploadClick}
                              >
                                Upload {label === "Valid ID #1" ? "ID #1" : "ID #2"}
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
                      <ScanFace size={62} />
                    </div>
                    <h3>
                      {faceVerified
                        ? "Verification complete"
                        : scanning
                          ? "Scanning..."
                          : "Face Verification"}
                    </h3>
                    <p>Position your face inside the frame.</p>
                    <p className="muted" style={{ fontSize: ".75rem" }}>
                      Face verification confirms a live person and helps reduce
                      fraudulent accounts. <strong>This is simulated in the MVP
                      and does not perform biometric identity verification.</strong>
                    </p>
                    {!faceVerified && (
                      <button
                        type="button"
                        className="button button-primary"
                        onClick={startScan}
                      >
                        {scanning ? "Scanning..." : "Start Face Scan"}
                      </button>
                    )}
                    {faceVerified && (
                      <span className="badge badge-verified">
                        <Check size={12} /> Verified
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
                      <span>ID(s) uploaded</span>
                      <strong>{idUploadCount} valid ID(s)</strong>
                    </div>
                    <div className="review-row">
                      <span>Face verification</span>
                      <strong>Completed</strong>
                    </div>
                    <label
                      className="check-label"
                      style={{ padding: 14, background: "var(--background-green)", borderRadius: 10 }}
                    >
                      <input
                        type="checkbox"
                        checked={consent}
                        onChange={(event) => setConsent(event.target.checked)}
                      />{" "}
                      I agree to the YuTara terms and privacy notice.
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
                            setError("Please upload at least one valid ID before continuing.");
                          }
                        } else if (step === 3) {
                          if (faceVerified) {
                            setStep(step + 1);
                          } else {
                            setError("Please complete the face scan before continuing.");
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
                      {submitting ? "Submitting..." : "Complete Registration"}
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
              Verified Panabo City land marketplace helping buyers and
              landowners connect and transact with confidence.
            </p>
          </div>
          <div>
            <div className="footer-heading">Quick Links</div>
            <ul className="footer-links">
              <li><Link href="/">Home</Link></li>
              <li><Link href="/marketplace">Marketplace</Link></li>
              <li><Link href="/services">Services</Link></li>
              <li><Link href="/about">About Us</Link></li>
              <li><Link href="/contact">Contact Us</Link></li>
            </ul>
          </div>
          <div>
            <div className="footer-heading">Services</div>
            <ul className="footer-links">
              <li><Link href="/marketplace">Digital Land Marketplace</Link></li>
              <li><Link href="/marketplace">Property Discovery</Link></li>
              <li><Link href="/services">Buyer-Seller Connection</Link></li>
              <li><Link href="/services">Digital Reservation</Link></li>
              <li><Link href="/services">Transaction Tracking</Link></li>
              <li><Link href="/services">Agency-Assisted Transfer</Link></li>
            </ul>
          </div>
          <div>
            <div className="footer-heading">Panabo Desk</div>
            <ul className="footer-links">
              <li><Link href="/contact">Panabo City, Davao del Norte</Link></li>
              <li><a href="mailto:YutaraPanabo@gmail.com">YutaraPanabo@gmail.com</a></li>
              <li><a href="tel:+639171234567">+63 917 123 4567</a></li>
            </ul>
          </div>
        </div>
        <div className="footer-bottom">
          <span className="footer-bottom-text">© 2026 YuTara • Panabo City, Davao del Norte. All rights reserved.</span>
          <span className="footer-bottom-text">Internal verification does not replace legal or government due diligence.</span>
        </div>
      </footer>
    </div>
  );
}
