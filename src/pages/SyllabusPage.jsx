import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowRight, BookOpenCheck, Check, ChevronDown, ChevronRight, CircleCheck, Filter, Heart, Search, Sparkles, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { api, getErrorMessage } from "../api.js";
import { EmptyState, ErrorState, LoadingState, PageIntro, SubjectTag } from "../components.jsx";

const subjectOrder = ["DSA", "DBMS", "MERN", "AI"];
const subjectDescriptions = {
  DSA: "Get comfortable with the patterns that power technical interviews.",
  DBMS: "Build intuition for the systems that keep application data reliable.",
  MERN: "Connect modern interfaces, APIs, and persistent data.",
  AI: "Explore the building blocks of safe, useful AI agents."
};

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

export function SyllabusPage() {
  const navigate = useNavigate();
  const [syllabus, setSyllabus] = useState(null);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("all");
  const [favoriteOnly, setFavoriteOnly] = useState(false);
  const [openSections, setOpenSections] = useState(subjectOrder);
  const [savingFavorite, setSavingFavorite] = useState("");
  const [planModalOpen, setPlanModalOpen] = useState(false);
  const [dailyTarget, setDailyTarget] = useState(3);
  const [startDate, setStartDate] = useState(todayKey());
  const [preview, setPreview] = useState(null);
  const [planError, setPlanError] = useState("");
  const [planBusy, setPlanBusy] = useState(false);

  const load = useCallback(async () => {
    setError("");
    try {
      setSyllabus(await api("/syllabus"));
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filteredTasks = useMemo(() => {
    if (!syllabus) return [];
    const needle = query.trim().toLowerCase();
    return syllabus.tasks.filter((task) => {
      const matchesQuery = !needle || `${task.id} ${task.title} ${task.topic} ${task.description} ${task.subjectLabel}`.toLowerCase().includes(needle);
      return matchesQuery &&
        (subjectFilter === "all" || task.subject === subjectFilter) &&
        (!favoriteOnly || task.isFavorite);
    });
  }, [favoriteOnly, query, subjectFilter, syllabus]);

  const groupedTasks = useMemo(() => subjectOrder.map((subject) => ({
    subject,
    label: filteredTasks.find((task) => task.subject === subject)?.subjectLabel ||
      syllabus?.tasks.find((task) => task.subject === subject)?.subjectLabel,
    tasks: filteredTasks.filter((task) => task.subject === subject)
  })).filter((group) => group.tasks.length), [filteredTasks, syllabus]);

  const toggleFavorite = async (task) => {
    if (savingFavorite) return;
    setSavingFavorite(task.id);
    try {
      const result = await api(`/syllabus/${encodeURIComponent(task.id)}/favorite`, {
        method: "PATCH",
        body: { favorite: !task.isFavorite }
      });
      setSyllabus((current) => ({
        ...current,
        tasks: current.tasks.map((item) => item.id === task.id ? { ...item, isFavorite: result.isFavorite } : item)
      }));
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSavingFavorite("");
    }
  };

  const previewPlan = async (event) => {
    event.preventDefault();
    setPlanError("");
    setPlanBusy(true);
    try {
      const params = new URLSearchParams({
        dailyTarget: String(dailyTarget),
        catalogVersion: syllabus.catalogVersion,
        startDate
      });
      setPreview(await api(`/plans/preview?${params}`));
    } catch (requestError) {
      setPlanError(getErrorMessage(requestError));
    } finally {
      setPlanBusy(false);
    }
  };

  const confirmPlan = async () => {
    if (!preview || planBusy) return;
    setPlanBusy(true);
    setPlanError("");
    try {
      await api("/plans", {
        method: "POST",
        body: { dailyTarget: preview.dailyTarget, catalogVersion: preview.catalogVersion, startDate: preview.startDate }
      });
      setPlanModalOpen(false);
      navigate("/dashboard", { replace: true });
    } catch (requestError) {
      setPlanError(getErrorMessage(requestError));
    } finally {
      setPlanBusy(false);
    }
  };

  if (!syllabus && error) return <ErrorState message={error} onRetry={load} />;
  if (!syllabus) return <LoadingState label="Gathering your syllabus…" />;

  const visibleCount = filteredTasks.length;

  return (
    <div className="syllabus-page">
      <PageIntro
        eyebrow="YOUR LEARNING MAP"
        title={<>A little structure.<br className="mobile-break" /> <span className="serif-accent">A lot more clarity.</span></>}
        description="Forty useful starting points, thoughtfully grouped. Explore what’s ahead and make it your own."
        action={!syllabus.hasPlan ? (
          <button className="button button-primary" onClick={() => { setPlanModalOpen(true); setPreview(null); setPlanError(""); }}>
            <Sparkles size={16} /> Build my plan
          </button>
        ) : <span className="plan-status"><span className="status-live-dot" /> Personal plan active</span>}
      />

      {error && <ErrorState message={error} onRetry={load} />}

      {!syllabus.hasPlan && (
        <div className="syllabus-banner">
          <div className="syllabus-banner-icon"><BookOpenCheck size={21} /></div>
          <div><strong>Make the syllabus work for you.</strong><span>Choose your start date and a daily pace. We’ll spread every task across your calendar.</span></div>
          <button className="button button-outline button-small" onClick={() => { setPlanModalOpen(true); setPreview(null); }}>Set my pace <ArrowRight size={14} /></button>
        </div>
      )}

      <div className="syllabus-toolbar">
        <label className="search-field">
          <Search size={17} />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search a topic, task, or keyword…" aria-label="Search syllabus" />
          {query && <button className="search-clear" aria-label="Clear search" onClick={() => setQuery("")}><X size={15} /></button>}
        </label>
        <div className="filter-control">
          <Filter size={15} />
          <select aria-label="Filter by subject" value={subjectFilter} onChange={(event) => setSubjectFilter(event.target.value)}>
            <option value="all">All subjects</option>
            {subjectOrder.map((subject) => <option value={subject} key={subject}>{subject}</option>)}
          </select>
        </div>
        <button className={`favorite-filter ${favoriteOnly ? "favorite-filter-active" : ""}`} onClick={() => setFavoriteOnly(!favoriteOnly)} aria-pressed={favoriteOnly}>
          <Heart size={15} fill={favoriteOnly ? "currentColor" : "none"} /> Favorites
        </button>
        <span className="syllabus-count">{visibleCount} <span>of {syllabus.tasks.length} tasks</span></span>
      </div>

      {visibleCount ? (
        <div className="subject-groups">
          {groupedTasks.map(({ subject, label, tasks }) => {
            const isOpen = openSections.includes(subject) || Boolean(query) || subjectFilter !== "all" || favoriteOnly;
            return (
              <section className={`subject-group subject-group-${subject.toLowerCase()}`} key={subject}>
                <button className="subject-group-header" aria-expanded={isOpen} onClick={() => setOpenSections((current) => current.includes(subject) ? current.filter((item) => item !== subject) : [...current, subject])}>
                  <div className="subject-group-title">
                    <SubjectTag subject={subject} />
                    <span><strong>{label}</strong><small>{subjectDescriptions[subject]}</small></span>
                  </div>
                  <div className="subject-group-meta"><span>{tasks.length} {tasks.length === 1 ? "task" : "tasks"}</span>{isOpen ? <ChevronDown size={18} /> : <ChevronRight size={18} />}</div>
                </button>
                {isOpen && (
                  <div className="syllabus-task-list">
                    {tasks.map((task) => (
                      <article key={task.id} className="syllabus-task">
                        <span className="syllabus-task-index">{String(task.order).padStart(2, "0")}</span>
                        <div className="syllabus-task-copy"><span>{task.topic}</span><strong>{task.title}</strong><p>{task.description}</p></div>
                        <button className={`favorite-button ${task.isFavorite ? "is-favorite" : ""}`} onClick={() => toggleFavorite(task)} disabled={savingFavorite === task.id} aria-label={`${task.isFavorite ? "Remove from" : "Add to"} favorites: ${task.title}`} aria-pressed={task.isFavorite}>
                          <Heart size={17} fill={task.isFavorite ? "currentColor" : "none"} />
                        </button>
                        <div className="syllabus-task-status">{task.isFavorite && <span className="saved-label"><Check size={12} /> Saved</span>}</div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={Search}
          title={favoriteOnly ? "No favorites here yet." : "No topics found."}
          description={favoriteOnly ? "Save a task with the heart icon and it’ll be waiting here." : "Try another search or clear a filter to see more of the syllabus."}
          action={(query || subjectFilter !== "all" || favoriteOnly) && <button className="text-link" onClick={() => { setQuery(""); setSubjectFilter("all"); setFavoriteOnly(false); }}>Clear all filters <X size={14} /></button>}
        />
      )}

      {syllabus.hasPlan && <div className="syllabus-active-plan"><CircleCheck size={17} /> Your syllabus is connected to your personal plan. <button onClick={() => navigate("/dashboard")}>Go to overview <ArrowRight size={14} /></button></div>}

      {planModalOpen && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !planBusy) setPlanModalOpen(false); }}>
          <section className="plan-modal" role="dialog" aria-modal="true" aria-labelledby="plan-modal-title">
            <button className="modal-close icon-button" onClick={() => setPlanModalOpen(false)} aria-label="Close plan builder"><X size={19} /></button>
            {!preview ? (
              <>
                <div className="modal-mark"><Sparkles size={21} /></div>
                <span className="eyebrow">YOUR PLAN, YOUR PACE</span>
                <h2 id="plan-modal-title">Let’s make it doable.</h2>
                <p className="modal-description">A comfortable rhythm beats a perfect plan. Pick the pace that feels right for you.</p>
                <form onSubmit={previewPlan}>
                  <label className="field">
                    <span>Tasks each day</span>
                    <select className="pace-select" value={dailyTarget} onChange={(event) => setDailyTarget(Number(event.target.value))}>
                      {[1, 2, 3, 4, 5].map((number) => <option value={number} key={number}>{number} {number === 1 ? "task" : "tasks"} a day</option>)}
                    </select>
                    <small className="field-hint">40 tasks total · weekends included in your schedule</small>
                  </label>
                  <label className="field">
                    <span>Start date</span>
                    <input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} required />
                  </label>
                  {planError && <div className="form-alert" role="alert">{planError}</div>}
                  <button type="submit" className="button button-primary modal-submit" disabled={planBusy || !startDate}>
                    {planBusy ? "Building your preview…" : "Preview my schedule"} <ArrowRight size={16} />
                  </button>
                </form>
              </>
            ) : (
              <>
                <div className="modal-mark modal-mark-success"><Check size={21} /></div>
                <span className="eyebrow">YOUR SCHEDULE PREVIEW</span>
                <h2 id="plan-modal-title">This feels like a good start.</h2>
                <p className="modal-description">One steady step at a time. Here’s the shape of your plan — you can confirm when you’re ready.</p>
                <div className="preview-summary">
                  <div><strong>{preview.taskCount}</strong><span>tasks</span></div>
                  <div><strong>{preview.dailyTarget}</strong><span>each day</span></div>
                  <div><strong>{preview.days.length}</strong><span>days</span></div>
                  <div><strong>{new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${preview.endDate}T12:00:00Z`))}</strong><span>finish by</span></div>
                </div>
                <div className="preview-days">
                  {preview.days.slice(0, 4).map((day) => (
                    <div className="preview-day" key={day.date}>
                      <span>{new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${day.date}T12:00:00Z`))}</span>
                      <div>{day.tasks.map((task) => <SubjectTag subject={task.subject} key={task.id} />)}</div>
                      <small>{day.tasks.length} tasks</small>
                    </div>
                  ))}
                  {preview.days.length > 4 && <div className="preview-more">+ {preview.days.length - 4} more days, all mapped out</div>}
                </div>
                {planError && <div className="form-alert" role="alert">{planError}</div>}
                <div className="modal-actions">
                  <button className="button button-outline" onClick={() => { setPreview(null); setPlanError(""); }} disabled={planBusy}>Adjust my pace</button>
                  <button className="button button-primary" onClick={confirmPlan} disabled={planBusy}>{planBusy ? "Saving…" : "Start my plan"} <Check size={16} /></button>
                </div>
                <span className="preview-footnote">Your plan is personal to you. You can track every task and completion.</span>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
