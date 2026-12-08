import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import "./App.css";
import {
  BrandIcon,
  CheckCircleIcon,
  CheckIcon,
  ClockIcon,
  CloseIcon,
  EditIcon,
  ListIcon,
  PlusIcon,
  RefreshIcon,
  SearchIcon,
  TrashIcon,
} from "./components/Icons";

const API_URL = "/api";

function App() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");

  const [searchQuery, setSearchQuery] = useState("");
  const [filter, setFilter] = useState("all");

  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  const showToast = useCallback((message, type = "success") => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToast({ message, type });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 3000);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const fetchTasks = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    setError("");
    try {
      const response = await fetch(`${API_URL}/tasks`);
      if (!response.ok) {
        throw new Error(`Failed to load tasks (${response.status})`);
      }
      const data = await response.json();
      setTasks(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Unable to connect to the task service.");
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const addTask = async (e) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle || submitting) return;

    setSubmitting(true);
    setError("");
    try {
      const response = await fetch(`${API_URL}/tasks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: trimmedTitle,
          description: description.trim() || null,
        }),
      });
      if (!response.ok) {
        throw new Error("Could not create task.");
      }
      setTitle("");
      setDescription("");
      await fetchTasks({ silent: true });
      showToast("Task added");
    } catch (err) {
      showToast(err.message || "Failed to add task", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const toggleTask = async (task) => {
    try {
      const response = await fetch(`${API_URL}/tasks/${task.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ completed: !task.completed }),
      });
      if (!response.ok) {
        throw new Error("Could not update task status.");
      }
      await fetchTasks({ silent: true });
      showToast(task.completed ? "Marked as pending" : "Task completed");
    } catch (err) {
      showToast(err.message || "Failed to update task", "error");
    }
  };

  const deleteTask = async (id) => {
    try {
      const response = await fetch(`${API_URL}/tasks/${id}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        throw new Error("Could not delete task.");
      }
      if (editingId === id) {
        setEditingId(null);
      }
      await fetchTasks({ silent: true });
      showToast("Task deleted");
    } catch (err) {
      showToast(err.message || "Failed to delete task", "error");
    }
  };

  const startEditing = (task) => {
    setEditingId(task.id);
    setEditTitle(task.title);
    setEditDescription(task.description || "");
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditTitle("");
    setEditDescription("");
  };

  const saveEdit = async (e, id) => {
    e.preventDefault();
    const trimmedTitle = editTitle.trim();
    if (!trimmedTitle || savingEdit) return;

    setSavingEdit(true);
    try {
      const response = await fetch(`${API_URL}/tasks/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: trimmedTitle,
          description: editDescription.trim() || null,
        }),
      });
      if (!response.ok) {
        throw new Error("Could not save changes.");
      }
      setEditingId(null);
      await fetchTasks({ silent: true });
      showToast("Task updated");
    } catch (err) {
      showToast(err.message || "Failed to update task", "error");
    } finally {
      setSavingEdit(false);
    }
  };

  const stats = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter((t) => t.completed).length;
    const pending = total - completed;
    const rate = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { total, completed, pending, rate };
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return tasks.filter((task) => {
      if (filter === "pending" && task.completed) return false;
      if (filter === "completed" && !task.completed) return false;
      if (!query) return true;
      const inTitle = task.title?.toLowerCase().includes(query);
      const inDesc = task.description?.toLowerCase().includes(query);
      return inTitle || inDesc;
    });
  }, [tasks, filter, searchQuery]);

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <div className="brand-icon" aria-hidden="true">
              <BrandIcon />
            </div>
            <div>
              <h1 className="brand-title">TaskFlow</h1>
              <p className="brand-subtitle">Organize and track your daily work</p>
            </div>
          </div>

          <div className="topbar-actions">
            <div className="progress-pill" title="Overall completion progress">
              <span>{stats.rate}% complete</span>
              <div className="progress-track">
                <div
                  className="progress-fill"
                  style={{ width: `${stats.rate}%` }}
                />
              </div>
            </div>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => fetchTasks()}
              disabled={loading}
              title="Refresh tasks"
            >
              <RefreshIcon size={14} />
              Refresh
            </button>
          </div>
        </div>
      </header>

      <main className="main-content">
        {error && (
          <div className="error-banner" role="alert">
            <span>{error}</span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => fetchTasks()}
            >
              Retry
            </button>
          </div>
        )}

        <section className="stats-grid" aria-label="Task summary">
          <div className="stat-card">
            <div>
              <div className="stat-label">Total Tasks</div>
              <div className="stat-value">{stats.total}</div>
            </div>
            <div className="stat-icon stat-icon--total" aria-hidden="true">
              <ListIcon />
            </div>
          </div>

          <div className="stat-card">
            <div>
              <div className="stat-label">Pending</div>
              <div className="stat-value">{stats.pending}</div>
            </div>
            <div className="stat-icon stat-icon--pending" aria-hidden="true">
              <ClockIcon />
            </div>
          </div>

          <div className="stat-card">
            <div>
              <div className="stat-label">Completed</div>
              <div className="stat-value">{stats.completed}</div>
            </div>
            <div className="stat-icon stat-icon--completed" aria-hidden="true">
              <CheckCircleIcon />
            </div>
          </div>
        </section>

        <div className="workspace-grid">
          <aside className="panel-card create-panel">
            <div className="panel-header">
              <div>
                <h2 className="panel-title">New Task</h2>
                <p className="panel-subtitle">Add an item to your queue</p>
              </div>
            </div>

            <form className="task-form" onSubmit={addTask}>
              <div className="field-group">
                <label className="field-label" htmlFor="task-title">
                  Title<span className="field-required">*</span>
                </label>
                <input
                  id="task-title"
                  type="text"
                  className="input-control"
                  placeholder="e.g. Finalize Q4 roadmap"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="task-desc">
                  Description
                </label>
                <textarea
                  id="task-desc"
                  className="input-control textarea-control"
                  placeholder="Add context, links, or acceptance criteria..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <button
                type="submit"
                className="btn btn-primary btn-full"
                disabled={submitting || !title.trim()}
              >
                <PlusIcon size={16} />
                {submitting ? "Adding..." : "Add Task"}
              </button>
            </form>
          </aside>

          <section className="panel-card tasks-panel" aria-label="Task list">
            <div className="tasks-toolbar">
              <div className="search-box">
                <span className="search-icon" aria-hidden="true">
                  <SearchIcon />
                </span>
                <input
                  type="text"
                  className="search-input"
                  placeholder="Search tasks..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  aria-label="Search tasks"
                />
                {searchQuery && (
                  <button
                    type="button"
                    className="search-clear"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search"
                  >
                    <CloseIcon size={13} />
                  </button>
                )}
              </div>

              <div className="filter-tabs" role="tablist" aria-label="Filter tasks">
                <button
                  type="button"
                  role="tab"
                  aria-selected={filter === "all"}
                  className={`filter-tab ${filter === "all" ? "active" : ""}`}
                  onClick={() => setFilter("all")}
                >
                  All <span className="tab-count">{stats.total}</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={filter === "pending"}
                  className={`filter-tab ${filter === "pending" ? "active" : ""}`}
                  onClick={() => setFilter("pending")}
                >
                  Pending <span className="tab-count">{stats.pending}</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={filter === "completed"}
                  className={`filter-tab ${filter === "completed" ? "active" : ""}`}
                  onClick={() => setFilter("completed")}
                >
                  Completed <span className="tab-count">{stats.completed}</span>
                </button>
              </div>
            </div>

            {loading ? (
              <div className="skeleton-list" aria-busy="true" aria-label="Loading tasks">
                <div className="skeleton-item" />
                <div className="skeleton-item" />
                <div className="skeleton-item" />
              </div>
            ) : filteredTasks.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon" aria-hidden="true">
                  <ListIcon size={22} />
                </div>
                <h3 className="empty-title">
                  {tasks.length === 0
                    ? "No tasks yet"
                    : "No matching tasks"}
                </h3>
                <p className="empty-desc">
                  {tasks.length === 0
                    ? "Create your first task using the form on the left to get started."
                    : "Try adjusting your search query or switching the status filter."}
                </p>
              </div>
            ) : (
              <div className="task-list">
                {filteredTasks.map((task) => {
                  const isEditing = editingId === task.id;
                  return (
                    <article
                      key={task.id}
                      className={`task-item ${
                        task.completed ? "task-item--completed" : ""
                      }`}
                    >
                      <button
                        type="button"
                        className={`task-checkbox ${
                          task.completed ? "checked" : ""
                        }`}
                        onClick={() => toggleTask(task)}
                        aria-label={
                          task.completed
                            ? `Mark "${task.title}" as pending`
                            : `Mark "${task.title}" as completed`
                        }
                      >
                        <CheckIcon size={12} />
                      </button>

                      <div className="task-body">
                        {isEditing ? (
                          <form
                            className="edit-form"
                            onSubmit={(e) => saveEdit(e, task.id)}
                          >
                            <input
                              type="text"
                              className="input-control"
                              value={editTitle}
                              onChange={(e) => setEditTitle(e.target.value)}
                              placeholder="Task title"
                              autoFocus
                              required
                            />
                            <textarea
                              className="input-control textarea-control"
                              value={editDescription}
                              onChange={(e) => setEditDescription(e.target.value)}
                              placeholder="Description (optional)"
                            />
                            <div className="edit-actions">
                              <button
                                type="submit"
                                className="btn btn-primary btn-sm"
                                disabled={savingEdit || !editTitle.trim()}
                              >
                                {savingEdit ? "Saving..." : "Save changes"}
                              </button>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={cancelEditing}
                                disabled={savingEdit}
                              >
                                Cancel
                              </button>
                            </div>
                          </form>
                        ) : (
                          <>
                            <div className="task-top-row">
                              <h3 className="task-title">{task.title}</h3>
                              <span
                                className={`status-badge ${
                                  task.completed
                                    ? "status-badge--completed"
                                    : "status-badge--pending"
                                }`}
                              >
                                <span className="status-dot" />
                                {task.completed ? "Completed" : "Pending"}
                              </span>
                            </div>
                            {task.description && (
                              <p className="task-desc">{task.description}</p>
                            )}
                          </>
                        )}
                      </div>

                      {!isEditing && (
                        <div className="task-actions">
                          <button
                            type="button"
                            className="btn btn-ghost"
                            onClick={() => startEditing(task)}
                            aria-label={`Edit "${task.title}"`}
                            title="Edit task"
                          >
                            <EditIcon size={15} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger-ghost"
                            onClick={() => deleteTask(task.id)}
                            aria-label={`Delete "${task.title}"`}
                            title="Delete task"
                          >
                            <TrashIcon size={15} />
                          </button>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </main>

      {toast && (
        <div
          className={`toast ${toast.type === "error" ? "toast--error" : ""}`}
          role="status"
          aria-live="polite"
        >
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}

export default App;
