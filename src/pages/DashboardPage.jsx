import { useCallback, useEffect, useState } from "react";
import { ArrowRight, ArrowUpRight, CalendarCheck2, CheckCircle2, CircleAlert, Flame, Sparkles, Target } from "lucide-react";
import { Link } from "react-router-dom";
import { api, getErrorMessage } from "../api.js";
import { EmptyState, ErrorState, formatDate, LoadingState, PageIntro, PlanCallout, ProgressRing, SubjectTag, TaskRow } from "../components.jsx";

const subjectColors = { DSA: "var(--mint)", DBMS: "var(--coral)", MERN: "var(--blue)", AI: "var(--gold)" };

export function DashboardPage() {
  const [dashboard, setDashboard] = useState(null);
  const [error, setError] = useState("");
  const [busyTask, setBusyTask] = useState("");
  const [expandedTask, setExpandedTask] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      setDashboard(await api("/dashboard"));
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const toggleTask = async (task) => {
    if (busyTask) return;
    setBusyTask(task.assignmentId);
    try {
      await api(`/tasks/${encodeURIComponent(task.assignmentId)}`, {
        method: "PATCH",
        body: { completed: task.status !== "completed" }
      });
      await load();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusyTask("");
    }
  };

  if (!dashboard && error) return <ErrorState message={error} onRetry={load} />;
  if (!dashboard) return <LoadingState />;

  const { hasPlan, totals, subjectProgress, todayTasks = [], nextTasks = [], plan } = dashboard;
  const greetingName = dashboard.user?.name?.split(/\s+/)[0] || "there";
  const completedToday = todayTasks.filter((task) => task.status === "completed").length;
  const dueTodayCount = todayTasks.length;
  const todayPercent = dueTodayCount ? Math.round((completedToday / dueTodayCount) * 100) : 0;
  const plannedSubjects = subjectProgress ? Object.entries(subjectProgress) : [];

  return (
    <div className="dashboard-page">
      <PageIntro
        eyebrow={formatDate(dashboard.today, { year: true })}
        title={<>A fresh start, <span className="serif-accent">{greetingName}.</span></>}
        description={hasPlan ? "You don’t have to do it all today. Just the next thing." : "Let’s make your placement prep feel manageable."}
        action={hasPlan ? <span className="plan-status"><span className="status-live-dot" /> Your plan is active</span> : null}
      />
      {error && <ErrorState message={error} onRetry={load} />}

      {!hasPlan ? (
        <div className="dashboard-unplanned">
          <PlanCallout />
          <div className="welcome-strip">
            <div className="welcome-strip-icon"><CalendarCheck2 size={20} /></div>
            <div><strong>A syllabus that fits you</strong><span>Choose built-in subjects or add your own topics and tasks.</span></div>
            <Link to="/syllabus" className="text-link">Explore the syllabus <ArrowRight size={15} /></Link>
          </div>
        </div>
      ) : (
        <>
          <section className="dashboard-hero">
            <div className="dashboard-hero-copy">
              <span className="hero-kicker"><Sparkles size={14} /> YOUR PLAN, AT A GLANCE</span>
              <h2>Progress is a practice.<br /><span>You’re building yours.</span></h2>
              <p>{totals.completed} of {totals.total} tasks complete. Keep your rhythm going — you’re right where you need to be.</p>
              <Link to="/progress" className="button button-light">See your progress <ArrowUpRight size={16} /></Link>
            </div>
            <div className="hero-progress">
              <ProgressRing value={totals.completionRate} size={132} stroke={9} label="of your plan complete" />
              <span>OVERALL PROGRESS</span>
            </div>
            <div className="hero-decoration hero-decoration-one" /><div className="hero-decoration hero-decoration-two" />
          </section>

          <div className="stat-grid">
            <article className="stat-card stat-card-today">
              <div className="stat-card-icon"><Target size={18} /></div>
              <span className="stat-label">TODAY’S MOMENTUM</span>
              <strong className="stat-value">{completedToday}<small> / {dueTodayCount}</small></strong>
              <span className="stat-foot">{dueTodayCount ? `${todayPercent}% of today’s tasks done` : "A lighter day on your plan"}</span>
            </article>
            <article className="stat-card">
              <div className="stat-card-icon stat-icon-coral"><CircleAlert size={18} /></div>
              <span className="stat-label">NEEDS A LITTLE LOVE</span>
              <strong className="stat-value">{totals.overdue}<small> task{totals.overdue === 1 ? "" : "s"}</small></strong>
              <span className="stat-foot">{totals.overdue ? "You can catch up at your own pace" : "You’re all caught up — lovely work"}</span>
            </article>
            <article className="stat-card">
              <div className="stat-card-icon stat-icon-blue"><Flame size={18} /></div>
              <span className="stat-label">DAILY PACE</span>
              <strong className="stat-value">{plan.dailyTarget}<small> tasks / day</small></strong>
              <span className="stat-foot">Your plan wraps up {formatDate(plan.endDate)}</span>
            </article>
          </div>

          <div className="dashboard-grid">
            <section className="content-card today-card">
              <div className="card-heading">
                <div><span className="eyebrow">YOUR CHECK-IN</span><h2>Today’s tasks <span className="count-badge">{dueTodayCount}</span></h2></div>
                <Link to="/tasks" className="text-link">Open daily tasks <ArrowRight size={15} /></Link>
              </div>
              {todayTasks.length ? (
                <div className="task-list task-list-dashboard">
                  {todayTasks.map((task) => (
                    <TaskRow
                      key={task.assignmentId}
                      task={task}
                      busy={busyTask === task.assignmentId}
                      expanded={expandedTask === task.id}
                      onToggle={toggleTask}
                      onExpand={(item) => setExpandedTask(expandedTask === item.id ? "" : item.id)}
                    />
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={CheckCircle2}
                  title="A little breathing room."
                  description="No tasks are due today. You can get ahead or enjoy the pause."
                  action={<Link to="/tasks" className="text-link">See your upcoming tasks <ArrowRight size={15} /></Link>}
                />
              )}
            </section>

            <section className="content-card subject-card">
              <div className="card-heading">
                <div><span className="eyebrow">THE BIG PICTURE</span><h2>Your subjects</h2></div>
                <Link to="/progress" className="icon-link" aria-label="See progress"><ArrowUpRight size={17} /></Link>
              </div>
              <div className="subject-progress-list">
                {plannedSubjects.map(([subject, progress]) => {
                  const percentage = progress.total ? Math.round((progress.completed / progress.total) * 100) : 0;
                  return (
                    <div className="subject-progress-item" key={subject}>
                      <div className="subject-progress-top"><div><SubjectTag subject={subject} label={progress.label} /><span>{progress.label}</span></div><strong>{progress.completed}<small>/{progress.total}</small></strong></div>
                      <div className="progress-track"><span style={{ width: `${percentage}%`, background: subjectColors[subject] || "var(--mint)" }} /></div>
                    </div>
                  );
                })}
              </div>
              <div className="subject-card-footer"><span>{totals.completionRate}%<small> of your plan complete</small></span><Link to="/progress">View all progress <ArrowRight size={14} /></Link></div>
            </section>
          </div>

          <section className="up-next-section">
            <div className="section-heading-inline"><div><span className="eyebrow">KEEP YOUR MOMENTUM</span><h2>Coming up next</h2></div><Link to="/tasks" className="text-link">All tasks <ArrowRight size={15} /></Link></div>
            <div className="up-next-grid">
              {nextTasks.slice(0, 3).map((task) => (
                <Link className="up-next-card" to="/tasks" key={task.assignmentId}>
                  <div className="up-next-top"><SubjectTag subject={task.subject} label={task.subjectLabel} /><span>Due {formatDate(task.dueDate)}</span></div>
                  <strong>{task.title}</strong><span>{task.topic} · {task.id}</span>
                </Link>
              ))}
              {!nextTasks.length && <div className="up-next-complete"><CheckCircle2 size={19} /> Your whole plan is complete. What a milestone.</div>}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
