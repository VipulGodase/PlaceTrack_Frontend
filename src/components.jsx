import { AlertCircle, ArrowDown, ArrowUpRight, Check, CheckCircle2, ChevronDown, ChevronRight, Clock3, ExternalLink, LoaderCircle, RotateCw, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";

export function LoadingState({ label = "Loading your PlaceTrack…" }) {
  return (
    <div className="loading-state" role="status">
      <LoaderCircle className="spin" size={18} />
      <span>{label}</span>
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="error-state" role="alert">
      <div className="error-state-icon"><AlertCircle size={18} /></div>
      <div className="error-state-copy"><strong>We couldn’t load this right now</strong><span>{message}</span></div>
      {onRetry && <button className="button button-outline button-small" onClick={onRetry}><RotateCw size={14} /> Retry</button>}
    </div>
  );
}

export function PageIntro({ eyebrow, title, description, action }) {
  return (
    <div className="page-intro">
      <div>
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {action && <div className="page-intro-action">{action}</div>}
    </div>
  );
}

export function ProgressRing({ value = 0, size = 96, stroke = 8, label = "complete" }) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const safeValue = Math.max(0, Math.min(100, value));
  return (
    <div className="progress-ring" style={{ width: size, height: size }} role="img" aria-label={`${safeValue}% ${label}`}>
      <svg viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle className="ring-track" cx={size / 2} cy={size / 2} r={radius} fill="none" strokeWidth={stroke} />
        <circle
          className="ring-value"
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - safeValue / 100)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <span>{safeValue}<small>%</small></span>
    </div>
  );
}

export function TaskRow({ task, onToggle, onExpand, expanded = false, busy = false }) {
  const isComplete = task.status === "completed";
  return (
    <article className={`task-row ${isComplete ? "is-complete" : ""} ${expanded ? "is-expanded" : ""}`}>
      <button
        className={`task-check ${isComplete ? "checked" : ""}`}
        aria-label={`${isComplete ? "Mark incomplete" : "Mark complete"}: ${task.title}`}
        aria-pressed={isComplete}
        disabled={busy}
        onClick={() => onToggle(task)}
      >
        {busy ? <LoaderCircle className="spin" size={15} /> : isComplete && <Check size={15} strokeWidth={2.6} />}
      </button>
      <button className="task-main" onClick={() => onExpand(task)} aria-expanded={expanded}>
        <span className="task-id">{task.id}</span>
        <span className="task-copy"><strong>{task.title}</strong><small>{task.topic} <span>·</span> {task.subjectLabel}</small></span>
        <span className={`status-pill status-${task.status}`}>{task.status === "completed" ? "Done" : task.status === "overdue" ? "Overdue" : "To do"}</span>
        {expanded ? <ChevronDown className="task-chevron" size={17} /> : <ChevronRight className="task-chevron" size={17} />}
      </button>
      {expanded && (
        <div className="task-detail">
          <p>{task.description}</p>
          <span className="task-due"><Clock3 size={14} /> Due {formatDate(task.dueDate)}</span>
          {task.resourceUrl && <a href={task.resourceUrl} target="_blank" rel="noreferrer">Open learning resource <ExternalLink size={13} /></a>}
        </div>
      )}
    </article>
  );
}

export function EmptyState({ icon: Icon = CheckCircle2, title, description, action }) {
  return (
    <div className="empty-state">
      <div className="empty-icon"><Icon size={22} /></div>
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  );
}

export function SubjectTag({ subject, label }) {
  const isCustom = subject.startsWith("CUSTOM-");
  const customLabel = label?.trim().split(/\s+/).map((part) => part[0]).join("").slice(0, 4).toUpperCase() || "CUSTOM";
  return <span className={`subject-tag ${isCustom ? "subject-custom" : `subject-${subject.toLowerCase()}`}`}>{isCustom ? customLabel : subject}</span>;
}

export function formatDate(value, options = {}) {
  if (!value) return "—";
  const date = new Date(`${value.slice(0, 10)}T12:00:00`);
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    ...(options.year ? { year: "numeric" } : {})
  }).format(date);
}

export function PlanCallout({ compact = false }) {
  return (
    <div className={`plan-callout ${compact ? "plan-callout-compact" : ""}`}>
      <div className="plan-callout-symbol"><Sparkles size={20} /></div>
      <div className="plan-callout-copy">
        <span className="eyebrow">YOUR NEXT STEP</span>
        <h3>Turn your syllabus into a plan</h3>
        <p>Choose your subjects and tasks, then PlaceTrack will map them onto your calendar.</p>
      </div>
      <Link to="/syllabus" className="button button-primary">Build my plan <ArrowUpRight size={16} /></Link>
      {!compact && <ArrowDown className="callout-decoration" size={44} />}
    </div>
  );
}

