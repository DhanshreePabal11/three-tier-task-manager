import { useMemo, useState } from "react";
import {
  CheckIcon,
  CloseIcon,
  EditIcon,
  ListIcon,
  PlusIcon,
  SearchIcon,
  TrashIcon,
} from "./Icons";

export function TaskManagementScreen({
  tasks,
  stats,
  loading,
  onAddTask,
  onToggleTask,
  onUpdateTask,
  onDeleteTask,
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [filter, setFilter] = useState("all");

  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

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

  const handleCreate = async (e) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle || submitting) return;

    setSubmitting(true);
    const ok = await onAddTask({
      title: trimmedTitle,
      description: description.trim() || null,
    });
    if (ok) {
      setTitle("");
      setDescription("");
    }
    setSubmitting(false);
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

  const handleSaveEdit = async (e, id) => {
    e.preventDefault();
    const trimmedTitle = editTitle.trim();
    if (!trimmedTitle || savingEdit) return;

    setSavingEdit(true);
    const ok = await onUpdateTask(id, {
      title: trimmedTitle,
      description: editDescription.trim() || null,
    });
    if (ok) {
      setEditingId(null);
    }
    setSavingEdit(false);
  };

  const handleDelete = async (id) => {
    const ok = await onDeleteTask(id);
    if (ok && editingId === id) {
      setEditingId(null);
    }
  };

  return (
    <div className="tasks-grid">
      <aside className="card create-card">
        <h2 className="create-card-title">Create Task</h2>
        <p className="create-card-sub">Add a new item to your task list</p>

        <form className="task-form" onSubmit={handleCreate}>
          <div className="field-group">
            <label className="field-label" htmlFor="tm-title">
              Title<span className="field-required">*</span>
            </label>
            <input
              id="tm-title"
              type="text"
              className="input-control"
              placeholder="e.g. Review sprint deliverables"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="tm-desc">
              Description
            </label>
            <textarea
              id="tm-desc"
              className="input-control textarea-control"
              placeholder="Optional details or notes..."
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

      <section className="card tasks-list-card" aria-label="Tasks">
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
              <ListIcon size={20} />
            </div>
            <h3 className="empty-title">
              {tasks.length === 0 ? "No tasks yet" : "No matching tasks"}
            </h3>
            <p className="empty-desc">
              {tasks.length === 0
                ? "Use the form on the left to add your first task."
                : "Try changing your search query or status filter."}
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
                    onClick={() => onToggleTask(task)}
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
                        onSubmit={(e) => handleSaveEdit(e, task.id)}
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
                        onClick={() => handleDelete(task.id)}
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
  );
}

