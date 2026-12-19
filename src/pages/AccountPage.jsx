import { useState } from "react";
import { ArrowRight, Eye, EyeOff, MapPin, ShieldCheck, Sparkles } from "lucide-react";
import { api, getErrorMessage } from "../api.js";
import { ErrorState } from "../components.jsx";

export function AccountPage({ onAuthenticated, serviceError, onRetry }) {
  const [mode, setMode] = useState("login");
  const [showPassword, setShowPassword] = useState(false);
  const [values, setValues] = useState({ name: "", email: "", password: "", confirmPassword: "" });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  const update = (field) => (event) => {
    setValues((current) => ({ ...current, [field]: event.target.value }));
    setErrors((current) => ({ ...current, [field]: "" }));
    setFormError("");
  };

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setErrors({});
    setFormError("");
  };

  const submit = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (mode === "register" && !values.name.trim()) nextErrors.name = "Add your name to get started.";
    if (values.name.length > 120) nextErrors.name = "Your name must be 120 characters or fewer.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) nextErrors.email = "Enter a valid email address.";
    if (mode === "register" && (values.password.length < 12 || values.password.length > 128)) {
      nextErrors.password = "Use 12 to 128 characters for a stronger password.";
    } else if (mode === "login" && !values.password) nextErrors.password = "Enter your password.";
    if (mode === "register" && values.password !== values.confirmPassword) nextErrors.confirmPassword = "Your passwords don’t match.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setBusy(true);
    setFormError("");
    try {
      const path = mode === "register" ? "/auth/register" : "/auth/login";
      const body = mode === "register"
        ? { name: values.name.trim(), email: values.email.trim(), password: values.password }
        : { email: values.email.trim(), password: values.password };
      const result = await api(path, { method: "POST", body });
      onAuthenticated(result.user);
    } catch (error) {
      if (error.fields) setErrors(error.fields);
      setFormError(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="account-page">
      <section className="account-showcase">
        <div className="showcase-orbit orbit-one" /><div className="showcase-orbit orbit-two" />
        <div className="account-brand">
          <span className="brand-mark brand-mark-light"><MapPin size={20} fill="currentColor" /></span>
          <span>place<span>track</span></span>
        </div>
        <div className="showcase-content">
          <span className="showcase-kicker"><Sparkles size={14} /> YOUR NEXT CHAPTER STARTS HERE</span>
          <h1>Big goals.<br /><span>Small, doable</span><br />steps.</h1>
          <p>Make your placement prep feel a little less overwhelming — and a lot more yours.</p>
          <div className="showcase-note">
            <div className="showcase-check"><ShieldCheck size={18} /></div>
            <div><strong>Your plan, your pace</strong><span>Private to your account. Progress saved as you go.</span></div>
          </div>
        </div>
        <div className="showcase-footer"><span>SHOW UP FOR YOUR FUTURE</span><span>01 — 04</span></div>
      </section>

      <section className="account-form-side">
        <div className="account-mobile-brand">
          <span className="brand-mark"><MapPin size={19} fill="currentColor" /></span>
          <span>place<span>track</span></span>
        </div>
        <div className="account-form-wrap">
          {serviceError && <ErrorState message={serviceError} onRetry={onRetry} />}
          <div className="account-form-heading">
            <span className="eyebrow">{mode === "login" ? "WELCOME BACK" : "LET’S GET YOU STARTED"}</span>
            <h2>{mode === "login" ? "Good to see you." : "Create your account."}</h2>
            <p>{mode === "login" ? "Pick up right where you left off." : "One account. One personal plan. All your progress."}</p>
          </div>
          <div className="account-tabs" role="tablist" aria-label="Account options">
            <button type="button" className={mode === "login" ? "selected" : ""} role="tab" aria-selected={mode === "login"} onClick={() => switchMode("login")}>Sign in</button>
            <button type="button" className={mode === "register" ? "selected" : ""} role="tab" aria-selected={mode === "register"} onClick={() => switchMode("register")}>Create account</button>
          </div>
          <form className="account-form" onSubmit={submit} noValidate>
            {mode === "register" && (
              <label className="field">
                <span>Your name</span>
                <input autoComplete="name" maxLength={120} value={values.name} onChange={update("name")} placeholder="e.g. Aanya Sharma" aria-invalid={Boolean(errors.name)} />
                {errors.name && <small className="field-error">{errors.name}</small>}
              </label>
            )}
            <label className="field">
              <span>Email address</span>
              <input type="email" autoComplete="email" maxLength={254} value={values.email} onChange={update("email")} placeholder="you@example.com" aria-invalid={Boolean(errors.email)} />
              {errors.email && <small className="field-error">{errors.email}</small>}
            </label>
            <label className="field">
              <span>Password</span>
              <span className="password-input">
                <input type={showPassword ? "text" : "password"} autoComplete={mode === "login" ? "current-password" : "new-password"} maxLength={128} value={values.password} onChange={update("password")} placeholder={mode === "register" ? "At least 12 characters" : "Enter your password"} aria-invalid={Boolean(errors.password)} />
                <button type="button" className="password-toggle" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword(!showPassword)}>
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </span>
              {errors.password && <small className="field-error">{errors.password}</small>}
            </label>
            {mode === "register" && (
              <label className="field">
                <span>Confirm password</span>
                <input type={showPassword ? "text" : "password"} autoComplete="new-password" maxLength={128} value={values.confirmPassword} onChange={update("confirmPassword")} placeholder="Type it one more time" aria-invalid={Boolean(errors.confirmPassword)} />
                {errors.confirmPassword && <small className="field-error">{errors.confirmPassword}</small>}
              </label>
            )}
            {formError && <div className="form-alert" role="alert">{formError}</div>}
            <button className="button button-primary account-submit" type="submit" disabled={busy}>
              {busy ? "One moment…" : mode === "login" ? "Sign in to PlaceTrack" : "Create my account"}
              {!busy && <ArrowRight size={17} />}
            </button>
          </form>
          <div className="account-privacy"><ShieldCheck size={15} /><span>Your password is encrypted. Your progress stays private.</span></div>
        </div>
        <footer className="account-copyright">© 2026 PlaceTrack <span>Made for the work that comes next.</span></footer>
      </section>
    </main>
  );
}
