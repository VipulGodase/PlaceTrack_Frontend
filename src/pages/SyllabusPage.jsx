import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowRight, BookOpenCheck, Check, ChevronDown, ChevronRight, CircleCheck, Filter, Heart, Plus, Search, Sparkles, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { api, getErrorMessage } from "../api.js";
import { EmptyState, ErrorState, LoadingState, PageIntro, SubjectTag } from "../components.jsx";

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

function normalizeSyllabus(result) {
  if (Array.isArray(result.subjects)) return result;

  const subjects = [...new Map(result.tasks.map((task) => [
    task.subject,
    {
      id: task.subject,
      label: task.subjectLabel,
      description: task.section,
      isPreset: true,
      included: true
    }
  ])).values()];

  return { ...result, subjects };
}

export function SyllabusPage() {
  const navigate = useNavigate();
  const [syllabus, setSyllabus] = useState(null);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("all");
  const [favoriteOnly, setFavoriteOnly] = useState(false);
  const [openSections, setOpenSections] = useState([]);
  const [savingFavorite, setSavingFavorite] = useState("");
  const [savingSubject, setSavingSubject] = useState("");
  const [subjectModalOpen, setSubjectModalOpen] = useState(false);
  const [subjectName, setSubjectName] = useState("");
  const [subjectError, setSubjectError] = useState("");
  const [subjectBusy, setSubjectBusy] = useState(false);
  const [addingTaskFor, setAddingTaskFor] = useState("");
  const [taskDraft, setTaskDraft] = useState({ topic: "", title: "", description: "" });
  const [taskError, setTaskError] = useState("");
  const [taskBusy, setTaskBusy] = useState(false);
  const [planModalOpen, setPlanModalOpen] = useState(false);
  const [dailyTarget, setDailyTarget] = useState(3);
  const [startDate, setStartDate] = useState(todayKey());
  const [preview, setPreview] = useState(null);
  const [planError, setPlanError] = useState("");
  const [planBusy, setPlanBusy] = useState(false);

  const load = useCallback(async () => {
    setError("");
    try {
      setSyllabus(normalizeSyllabus(await api("/syllabus")));
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  }, []);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (syllabus) setOpenSections(syllabus.subjects.map((subject) => subject.id));
  }, [syllabus]);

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

  const groupedTasks = useMemo(() => {
    if (!syllabus) return [];
    return syllabus.subjects.map((subject) => ({
      ...subject,
      tasks: filteredTasks.filter((task) => task.subject === subject.id)
    })).filter((group) =>
      group.tasks.length ||
      (!query && !favoriteOnly && (subjectFilter === "all" || subjectFilter === group.id))
    );
  }, [favoriteOnly, filteredTasks, query, subjectFilter, syllabus]);

  const includedTaskCount = syllabus
    ? syllabus.tasks.filter((task) => syllabus.subjects.find((subject) => subject.id === task.subject)?.included).length
    : 0;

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

  const toggleSubject = async (subject) => {
    setSavingSubject(subject.id);
    setError("");
    try {
      const result = await api(`/subjects/${encodeURIComponent(subject.id)}/selection`, {
        method: "PATCH",
        body: { included: !subject.included }
      });
      setSyllabus((current) => ({
        ...current,
        subjects: current.subjects.map((item) => item.id === subject.id ? { ...item, included: result.included } : item)
      }));
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSavingSubject("");
    }
  };

  const createSubject = async (event) => {
    event.preventDefault();
    setSubjectBusy(true);
    setSubjectError("");
    try {
      const result = await api("/subjects", { method: "POST", body: { name: subjectName } });
      setSyllabus((current) => ({ ...current, subjects: [...current.subjects, result.subject] }));
      setOpenSections((current) => [...current, result.subject.id]);
      setSubjectName("");
      setSubjectModalOpen(false);
    } catch (requestError) {
      setSubjectError(getErrorMessage(requestError));
    } finally {
      setSubjectBusy(false);
    }
  };

  const createTask = async (event, subject) => {
    event.preventDefault();
    setTaskBusy(true);
    setTaskError("");
    try {
      const result = await api(`/subjects/${encodeURIComponent(subject.id)}/tasks`, {
        method: "POST",
        body: taskDraft
      });
      setSyllabus((current) => ({ ...current, tasks: [...current.tasks, result.task] }));
      setTaskDraft({ topic: "", title: "", description: "" });
      setAddingTaskFor("");
    } catch (requestError) {
      setTaskError(getErrorMessage(requestError));
    } finally {
      setTaskBusy(false);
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
        description="Choose the subjects that matter to you, add your own topics, and build a plan at your pace."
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
          <div><strong>Make the syllabus work for you.</strong><span>Choose which subjects to include, add your own, then set a daily pace for your tasks.</span></div>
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
            {syllabus.subjects.map((subject) => <option value={subject.id} key={subject.id}>{subject.label}</option>)}
          </select>
        </div>
        {!syllabus.hasPlan && (
          <button className="button button-outline button-small add-subject-button" onClick={() => { setSubjectModalOpen(true); setSubjectError(""); }}>
            <Plus size={14} /> Add subject
          </button>
        )}
        <button className={`favorite-filter ${favoriteOnly ? "favorite-filter-active" : ""}`} onClick={() => setFavoriteOnly(!favoriteOnly)} aria-pressed={favoriteOnly}>
          <Heart size={15} fill={favoriteOnly ? "currentColor" : "none"} /> Favorites
        </button>
        <span className="syllabus-count">{visibleCount} <span>of {syllabus.tasks.length} tasks</span></span>
      </div>

      {groupedTasks.length ? (
        <div className="subject-groups">
          {groupedTasks.map((subject) => {
            const { id, label, description, isPreset, included, tasks } = subject;
            const isOpen = openSections.includes(id) || Boolean(query) || subjectFilter !== "all" || favoriteOnly;
            return (
              <section className={`subject-group subject-group-${id.toLowerCase()}`} key={id}>
                <div className="subject-group-header">
                  <button className="subject-group-collapse" aria-expanded={isOpen} onClick={() => setOpenSections((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id])}>
                    <div className="subject-group-title">
                      <SubjectTag subject={id} label={label} />
                      <span><strong>{label}</strong><small>{description || (isPreset ? "" : "Your custom subject")}</small></span>
                    </div>
                    <div className="subject-group-meta"><span>{tasks.length} {tasks.length === 1 ? "task" : "tasks"}</span>{isOpen ? <ChevronDown size={18} /> : <ChevronRight size={18} />}</div>
                  </button>
                  <label className="subject-inclusion">
                    <input type="checkbox" checked={included} disabled={syllabus.hasPlan || savingSubject === id} onChange={() => toggleSubject(subject)} />
                    <span>Include</span>
                  </label>
                </div>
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
                    {!tasks.length && <p className="subject-empty-note">No tasks yet. Add the first one to this subject.</p>}
                    {!isPreset && !syllabus.hasPlan && (
                      addingTaskFor === id ? (
                        <form className="custom-task-form" onSubmit={(event) => createTask(event, subject)}>
                          <label className="field"><span>Topic</span><input maxLength={80} required value={taskDraft.topic} onChange={(event) => setTaskDraft((current) => ({ ...current, topic: event.target.value }))} placeholder="e.g. Linear algebra" /></label>
                          <label className="field"><span>Task title</span><input maxLength={120} required value={taskDraft.title} onChange={(event) => setTaskDraft((current) => ({ ...current, title: event.target.value }))} placeholder="e.g. Review vector spaces" /></label>
                          <label className="field"><span>What will you work on?</span><textarea maxLength={1000} required rows={3} value={taskDraft.description} onChange={(event) => setTaskDraft((current) => ({ ...current, description: event.target.value }))} placeholder="Describe the task you want to complete." /></label>
                          {taskError && <div className="form-alert" role="alert">{taskError}</div>}
                          <div className="custom-task-actions">
                            <button type="button" className="button button-outline button-small" disabled={taskBusy} onClick={() => { setAddingTaskFor(""); setTaskError(""); }}>Cancel</button>
                            <button type="submit" className="button button-primary button-small" disabled={taskBusy}>{taskBusy ? "Saving…" : "Add task"}</button>
                          </div>
                        </form>
                      ) : (
                        <button className="text-link add-task-link" onClick={() => { setAddingTaskFor(id); setTaskError(""); }}>
                          <Plus size={14} /> Add task
                        </button>
                      )
                    )}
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
                    <small className="field-hint">{includedTaskCount} included tasks · weekends included in your schedule</small>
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
                      <div>{day.tasks.map((task) => <SubjectTag subject={task.subject} label={task.subjectLabel} key={task.id} />)}</div>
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
      {subjectModalOpen && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !subjectBusy) setSubjectModalOpen(false); }}>
          <section className="plan-modal subject-modal" role="dialog" aria-modal="true" aria-labelledby="subject-modal-title">
            <button className="modal-close icon-button" onClick={() => setSubjectModalOpen(false)} aria-label="Close add subject dialog"><X size={19} /></button>
            <div className="modal-mark"><BookOpenCheck size={21} /></div>
            <span className="eyebrow">YOUR LEARNING MAP</span>
            <h2 id="subject-modal-title">Add a subject.</h2>
            <p className="modal-description">Give it a name, then add the topics and tasks you want to study.</p>
            <form onSubmit={createSubject}>
              <label className="field">
                <span>Subject name</span>
                <input autoFocus maxLength={80} required value={subjectName} onChange={(event) => setSubjectName(event.target.value)} placeholder="e.g. Operating Systems" />
              </label>
              {subjectError && <div className="form-alert" role="alert">{subjectError}</div>}
              <button type="submit" className="button button-primary modal-submit" disabled={subjectBusy}>
                {subjectBusy ? "Adding…" : "Add subject"} <Plus size={16} />
              </button>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
