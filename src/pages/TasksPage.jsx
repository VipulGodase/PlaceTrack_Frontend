import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowDownWideNarrow, CalendarDays, CheckCheck, CircleAlert, ListTodo, Search } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { api, getErrorMessage } from "../api.js";
import { EmptyState, ErrorState, formatDate, LoadingState, PageIntro, TaskRow } from "../components.jsx";

const viewOptions = [
  { value: "today", label: "Today", icon: CalendarDays },
  { value: "date", label: "By date", icon: ArrowDownWideNarrow },
  { value: "overdue", label: "Overdue", icon: CircleAlert },
  { value: "completed", label: "Completed", icon: CheckCheck }
];

function todayKey() {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(new Date());
  const value = (type) => parts.find((part) => part.type === type)?.value;
  return `${value("year")}-${value("month")}-${value("day")}`;
}

export function TasksPage() {
  const navigate = useNavigate();
  const [view, setView] = useState("today");
  const [date, setDate] = useState(todayKey());
  const [query, setQuery] = useState("");
  const [tasks, setTasks] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyTask, setBusyTask] = useState("");
  const [expandedTask, setExpandedTask] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ view });
      if (view === "date") params.set("date", date);
      if (query.trim()) params.set("query", query.trim());
      const result = await api(`/tasks?${params}`);
      setTasks(result.tasks);
    } catch (requestError) {
      if (requestError.status === 404 && requestError.code === "PLAN_NOT_FOUND") {
        navigate("/syllabus", { replace: true });
        return;
      }
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, [date, navigate, query, view]);

  useEffect(() => { load(); }, [load]);

  const toggleTask = async (task) => {
    setBusyTask(task.assignmentId);
    setError("");
    try {
      const result = await api(`/tasks/${encodeURIComponent(task.assignmentId)}`, {
        method: "PATCH",
        body: { completed: task.status !== "completed" }
      });
      setTasks((current) => current.map((item) => item.assignmentId === task.assignmentId ? result.task : item));
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusyTask("");
    }
  };

  const counts = useMemo(() => ({
    completed: tasks.filter((task) => task.status === "completed").length,
    overdue: tasks.filter((task) => task.status === "overdue").length
  }), [tasks]);

  return (
    <div className="tasks-page">
      <PageIntro
        eyebrow="YOUR PERSONAL CHECKLIST"
        title={<>Make today <span className="serif-accent">count.</span></>}
        description="A clear next step is a good place to begin. Check things off when you’re ready."
      />
      <div className="tasks-summary-strip">
        <div className="tasks-summary-icon"><ListTodo size={18} /></div>
        <div><strong>{tasks.length} {tasks.length === 1 ? "task" : "tasks"} in this view</strong><span>{counts.completed} completed{counts.overdue ? ` · ${counts.overdue} overdue` : ""}</span></div>
        <div className="tasks-summary-progress"><span>{tasks.length ? Math.round((counts.completed / tasks.length) * 100) : 0}%</span><small>done</small></div>
      </div>

      <section className="content-card tasks-card">
        <div className="tasks-tabs-wrap">
          <div className="tasks-tabs" role="tablist" aria-label="Task views">
            {viewOptions.map(({ value, label, icon: Icon }) => (
              <button
                key={value}
                className={`tasks-tab ${view === value ? "tasks-tab-active" : ""}`}
                role="tab"
                aria-selected={view === value}
                onClick={() => setView(value)}
              >
                <Icon size={15} />{label}
              </button>
            ))}
          </div>
        </div>
        <div className="tasks-toolbar">
          {view === "date" ? (
            <label className="date-picker-label"><CalendarDays size={16} /><span>Choose a day</span><input type="date" value={date} onChange={(event) => setDate(event.target.value)} aria-label="Choose task date" /></label>
          ) : (
            <div className="tasks-view-heading">
              <div><span className="eyebrow">{view === "today" ? "YOUR DAILY FOCUS" : view === "overdue" ? "A CHANCE TO CATCH UP" : "LOOK AT YOU GO"}</span><h2>{view === "today" ? "Today’s checklist" : view === "overdue" ? "Tasks to revisit" : "What you’ve completed"}</h2></div>
              {view === "today" && <span className="today-date-chip"><CalendarDays size={14} /> {formatDate(todayKey())}</span>}
            </div>
          )}
          <label className="search-field tasks-search">
            <Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find a task…" aria-label="Search daily tasks" />
          </label>
        </div>
        {view === "date" && <div className="selected-date-heading"><h2>{formatDate(date, { year: true })}</h2><span>Tasks planned for this date</span></div>}
        {error && <div className="tasks-error"><ErrorState message={error} onRetry={load} /></div>}
        {loading ? <LoadingState label="Loading your tasks…" /> : tasks.length ? (
          <>
            <div className="task-list task-list-page">
              {tasks.map((task) => (
                <TaskRow
                  key={task.assignmentId}
                  task={task}
                  busy={busyTask === task.assignmentId}
                  expanded={expandedTask === task.assignmentId}
                  onToggle={toggleTask}
                  onExpand={(item) => setExpandedTask(expandedTask === item.assignmentId ? "" : item.assignmentId)}
                />
              ))}
            </div>
            <div className="tasks-list-footer"><span>Every small step is part of the bigger picture.</span><span>{tasks.length} {tasks.length === 1 ? "task" : "tasks"}</span></div>
          </>
        ) : !error ? (
          <EmptyState
            icon={view === "completed" ? CheckCheck : view === "overdue" ? CircleAlert : CalendarDays}
            title={view === "today" ? "A little breathing room." : view === "overdue" ? "Nothing waiting to be caught up." : view === "completed" ? "Your story starts here." : "No tasks on this date."}
            description={view === "today" ? "No tasks are scheduled for today. Get ahead on an upcoming task, or take the day." : view === "overdue" ? "You’re all caught up. Keep taking things one day at a time." : view === "completed" ? "When you finish a task, it’ll find a home here." : "Try another date or check your daily focus."}
            action={view === "today" && <button className="text-link" onClick={() => setView("date")}>Pick another day <CalendarDays size={14} /></button>}
          />
        ) : null}
      </section>
    </div>
  );
}
