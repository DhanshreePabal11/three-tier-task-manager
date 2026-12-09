import {
  ArrowRightIcon,
  CheckCircleIcon,
  ClockIcon,
  ListIcon,
  TrendingIcon,
} from "./Icons";

export function DashboardScreen({ tasks, stats, loading, onOpenTasks }) {
  const recentTasks = [...tasks].reverse().slice(0, 5);

  return (
    <div>
      <section className="kpi-grid" aria-label="Task metrics">
        <div className="kpi-card">
          <div>
            <div className="kpi-label">Total Tasks</div>
            <div className="kpi-value">{stats.total}</div>
          </div>
          <div className="kpi-icon" aria-hidden="true">
            <ListIcon />
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Pending</div>
            <div className="kpi-value">{stats.pending}</div>
          </div>
          <div className="kpi-icon" aria-hidden="true">
            <ClockIcon />
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Completed</div>
            <div className="kpi-value">{stats.completed}</div>
          </div>
          <div className="kpi-icon" aria-hidden="true">
            <CheckCircleIcon />
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Completion Rate</div>
            <div className="kpi-value">{stats.rate}%</div>
          </div>
          <div className="kpi-icon" aria-hidden="true">
            <TrendingIcon />
          </div>
        </div>
      </section>

      <div className="dashboard-grid">
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Progress Overview</h2>
              <p className="card-subtitle">Overall task completion status</p>
            </div>
          </div>
          <div className="progress-card-body">
            <div className="progress-row">
              <span>Completed tasks</span>
              <span className="progress-percent">{stats.rate}%</span>
            </div>

            <div
              className="progress-bar-track"
              role="progressbar"
              aria-valuenow={stats.rate}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="progress-bar-fill"
                style={{ width: `${stats.rate}%` }}
              />
            </div>

            <div className="breakdown-list">
              <div className="breakdown-item">
                <span>Remaining pending</span>
                <span className="breakdown-count">{stats.pending}</span>
              </div>
              <div className="breakdown-item">
                <span>Finished tasks</span>
                <span className="breakdown-count">{stats.completed}</span>
              </div>
            </div>

            <button
              type="button"
              className="btn btn-primary btn-full"
              onClick={onOpenTasks}
            >
              Open Task Management
              <ArrowRightIcon />
            </button>
          </div>
        </section>

        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Recent Tasks</h2>
              <p className="card-subtitle">Latest items in your workspace</p>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onOpenTasks}
            >
              View All
            </button>
          </div>

          {loading ? (
            <div className="skeleton-list" aria-busy="true">
              <div className="skeleton-item" />
              <div className="skeleton-item" />
              <div className="skeleton-item" />
            </div>
          ) : recentTasks.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon" aria-hidden="true">
                <ListIcon />
              </div>
              <h3 className="empty-title">No tasks yet</h3>
              <p className="empty-desc">
                Head over to Task Management to create your first task.
              </p>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={onOpenTasks}
              >
                Create a Task
              </button>
            </div>
          ) : (
            <div className="recent-list">
              {recentTasks.map((task) => (
                <div className="recent-item" key={task.id}>
                  <div style={{ minWidth: 0 }}>
                    <p
                      className={`recent-title ${
                        task.completed ? "done" : ""
                      }`}
                    >
                      {task.title}
                    </p>
                    {task.description && (
                      <p className="recent-desc">{task.description}</p>
                    )}
                  </div>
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
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

