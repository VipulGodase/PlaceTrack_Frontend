import { useCallback, useEffect, useState } from "react";
import { Activity, ArrowRight, CalendarCheck2, CheckCircle2, CircleAlert, Target, TrendingUp } from "lucide-react";
import { Link } from "react-router-dom";
import { api, getErrorMessage } from "../api.js";
import { EmptyState, ErrorState, formatDate, LoadingState, PageIntro, ProgressRing, SubjectTag } from "../components.jsx";

const subjectColors = { DSA: "var(--mint)", DBMS: "var(--coral)", MERN: "var(--blue)", AI: "var(--gold)" };

export function ProgressPage() {
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      setProgress(await api("/progress"));
    } catch (requestError) {
      if (requestError.status === 404 && requestError.code === "PLAN_NOT_FOUND") {
        setProgress({ noPlan: true });
      } else {
        setError(getErrorMessage(requestError));
      }
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  if (!progress && error) return <ErrorState message={error} onRetry={load} />;
  if (!progress) return <LoadingState label="Adding up your progress…" />;

  if (progress.noPlan) {
    return (
      <div className="progress-page">
        <PageIntro eyebrow="YOUR PROGRESS" title={<>Your journey, <span className="serif-accent">your pace.</span></>} description="Every completed task is a step closer to what’s next." />
        <EmptyState icon={Activity} title="Your progress starts with a plan." description="Build your personal schedule and your completed tasks will show up here." action={<Link className="button button-primary" to="/syllabus">Explore the syllabus <ArrowRight size={16} /></Link>} />
      </div>
    );
  }

  const { totals, subjects, history, plan } = progress;
  const subjectEntries = Object.entries(subjects);
  const todayRate = totals.todayTotal ? Math.round((totals.todayCompleted / totals.todayTotal) * 100) : 0;

  return (
    <div className="progress-page">
      <PageIntro eyebrow="YOUR JOURNEY SO FAR" title={<>Look how far <span className="serif-accent">you’ve come.</span></>} description="A little consistency goes a long way. Here’s the story your effort is telling." action={<span className="plan-status"><span className="status-live-dot" /> Plan through {formatDate(plan.endDate)}</span>} />
      {error && <ErrorState message={error} onRetry={load} />}

      <section className="progress-overview-card">
        <div className="progress-overview-ring"><ProgressRing value={totals.completionRate} size={146} stroke={10} label="of your plan complete" /><span>OVERALL COMPLETION</span></div>
        <div className="progress-overview-copy">
          <span className="eyebrow">YOUR PLAN, SO FAR</span>
          <h2>{totals.completed} little wins.<br /><span>More on the way.</span></h2>
          <p>Every task you finish is proof that you’re showing up for yourself. Keep that feeling close.</p>
          <div className="progress-facts">
            <span><CheckCircle2 size={15} /> {totals.completed} completed</span>
            <span><Target size={15} /> {totals.total - totals.completed} to go</span>
            {totals.overdue > 0 && <span className="fact-overdue"><CircleAlert size={15} /> {totals.overdue} overdue</span>}
          </div>
        </div>
        <div className="progress-overview-decoration" />
      </section>

      <div className="stat-grid progress-stat-grid">
        <article className="stat-card">
          <div className="stat-card-icon"><CalendarCheck2 size={18} /></div>
          <span className="stat-label">TODAY’S MOMENTUM</span>
          <strong className="stat-value">{totals.todayCompleted}<small> / {totals.todayTotal}</small></strong>
          <span className="stat-foot">{todayRate}% of today’s tasks complete</span>
        </article>
        <article className="stat-card">
          <div className="stat-card-icon stat-icon-green"><TrendingUp size={18} /></div>
          <span className="stat-label">OVERALL PACE</span>
          <strong className="stat-value">{totals.completionRate}<small>% complete</small></strong>
          <span className="stat-foot">{totals.completed} out of {totals.total} scheduled tasks</span>
        </article>
        <article className="stat-card">
          <div className="stat-card-icon stat-icon-coral"><CircleAlert size={18} /></div>
          <span className="stat-label">PAST DUE</span>
          <strong className="stat-value">{totals.overdue}<small> task{totals.overdue === 1 ? "" : "s"}</small></strong>
          <span className="stat-foot">{totals.overdue ? "A fresh start is always available" : "Nothing holding you back"}</span>
        </article>
      </div>

      <div className="progress-content-grid">
        <section className="content-card progress-subject-card">
          <div className="card-heading"><div><span className="eyebrow">YOUR LEARNING MAP</span><h2>Progress by subject</h2></div></div>
          <div className="subject-progress-list progress-subject-list">
            {subjectEntries.map(([subject, item]) => {
              const percentage = item.total ? Math.round((item.completed / item.total) * 100) : 0;
              return (
                <article className="progress-subject-row" key={subject}>
                  <div className="progress-subject-top">
                    <SubjectTag subject={subject} label={item.label} />
                    <div className="progress-subject-name"><strong>{item.label}</strong><span>{item.completed} of {item.total} completed{item.overdue ? ` · ${item.overdue} overdue` : ""}</span></div>
                    <strong className="progress-subject-percent">{percentage}%</strong>
                  </div>
                  <div className="progress-track"><span style={{ width: `${percentage}%`, background: subjectColors[subject] || "var(--mint)" }} /></div>
                </article>
              );
            })}
          </div>
          <Link className="progress-syllabus-link" to="/syllabus">Revisit your syllabus <ArrowRight size={15} /></Link>
        </section>

        <section className="content-card completion-history-card">
          <div className="card-heading"><div><span className="eyebrow">YOUR WINS</span><h2>Completion history</h2></div><span className="history-count">{history.length}</span></div>
          {history.length ? (
            <div className="history-list">
              {history.slice(0, 7).map((task) => (
                <article className="history-item" key={task.assignmentId}>
                  <span className="history-check"><CheckCircle2 size={18} /></span>
                  <div><strong>{task.title}</strong><span>{task.id} · due {formatDate(task.dueDate)}</span></div>
                  <time>{formatDate(task.completedAt)}</time>
                </article>
              ))}
            </div>
          ) : (
            <EmptyState icon={Activity} title="Your first win is waiting." description="Complete a task and you’ll see it here." />
          )}
          {history.length > 7 && <div className="history-more">Showing your latest 7 completions</div>}
        </section>
      </div>
      <div className="progress-footnote"><span>↗</span> Dates follow your plan. Completing a late task still counts as a win — the original due date stays in your schedule.</div>
    </div>
  );
}
