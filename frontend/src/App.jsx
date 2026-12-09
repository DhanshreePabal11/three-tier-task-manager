import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import "./App.css";
import { LoginScreen, RegisterScreen } from "./components/AuthScreens";
import { DashboardScreen } from "./components/DashboardScreen";
import {
  BrandIcon,
  DashboardIcon,
  ListIcon,
  LogoutIcon,
  RefreshIcon,
} from "./components/Icons";
import { TaskManagementScreen } from "./components/TaskManagementScreen";

const API_URL = "/api";
const TOKEN_STORAGE_KEY = "tm_token";
const USER_STORAGE_KEY = "tm_user";

function loadStoredToken() {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY) || "";
  } catch {
    return "";
  }
}

function loadStoredUser() {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function getInitials(name = "") {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

async function parseErrorDetail(response, fallback) {
  try {
    const data = await response.json();
    if (typeof data?.detail === "string") return data.detail;
    if (Array.isArray(data?.detail) && data.detail[0]?.msg) {
      return data.detail[0].msg;
    }
  } catch {
    // ignore JSON parse failure
  }
  return fallback;
}

function App() {
  const [token, setToken] = useState(() => loadStoredToken());
  const [user, setUser] = useState(() => loadStoredUser());
  const [authView, setAuthView] = useState("login");
  const [activeScreen, setActiveScreen] = useState("dashboard");

  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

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

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
    setToken("");
    setUser(null);
    setTasks([]);
    setError("");
  }, []);

  const persistSession = useCallback((accessToken, userData) => {
    localStorage.setItem(TOKEN_STORAGE_KEY, accessToken);
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(userData));
    setToken(accessToken);
    setUser(userData);
  }, []);

  const fetchTasks = useCallback(
    async ({ silent = false, activeToken = token } = {}) => {
      if (!activeToken) return;
      if (!silent) setLoading(true);
      setError("");
      try {
        const response = await fetch(`${API_URL}/tasks`, {
          headers: {
            Authorization: `Bearer ${activeToken}`,
          },
        });
        if (response.status === 401) {
          clearSession();
          showToast("Session expired. Please sign in again.", "error");
          return;
        }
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
    },
    [token, clearSession, showToast]
  );

  // Verify existing token on mount and load user's tasks
  useEffect(() => {
    if (!token) return;

    let cancelled = false;
    const verifyAndLoad = async () => {
      try {
        const meRes = await fetch(`${API_URL}/auth/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (meRes.status === 401) {
          if (!cancelled) clearSession();
          return;
        }
        if (meRes.ok) {
          const meData = await meRes.json();
          if (!cancelled) {
            localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(meData));
            setUser(meData);
          }
        }
        if (!cancelled) {
          await fetchTasks({ activeToken: token });
        }
      } catch {
        if (!cancelled) {
          setError("Unable to verify session with server.");
        }
      }
    };

    verifyAndLoad();
    return () => {
      cancelled = true;
    };
  }, [token, clearSession, fetchTasks]);

  const handleLogin = async ({ email, password }) => {
    try {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      if (!response.ok) {
        const detail = await parseErrorDetail(
          response,
          "Invalid email or password."
        );
        return { ok: false, error: detail };
      }

      const data = await response.json();
      setTasks([]);
      persistSession(data.access_token, data.user);
      setActiveScreen("dashboard");
      showToast(`Welcome back, ${data.user.name}`);
      return { ok: true };
    } catch {
      return { ok: false, error: "Unable to connect to authentication server." };
    }
  };

  const handleRegister = async ({ name, email, password }) => {
    try {
      const response = await fetch(`${API_URL}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });

      if (!response.ok) {
        const detail = await parseErrorDetail(
          response,
          "Could not create account."
        );
        return { ok: false, error: detail };
      }

      const data = await response.json();
      setTasks([]);
      persistSession(data.access_token, data.user);
      setActiveScreen("dashboard");
      showToast("Account created successfully");
      return { ok: true };
    } catch {
      return { ok: false, error: "Unable to connect to authentication server." };
    }
  };

  const handleLogout = () => {
    clearSession();
    setAuthView("login");
  };

  const addTask = async ({ title, description }) => {
    try {
      const response = await fetch(`${API_URL}/tasks`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ title, description }),
      });
      if (response.status === 401) {
        clearSession();
        return false;
      }
      if (!response.ok) {
        const detail = await parseErrorDetail(response, "Could not create task.");
        throw new Error(detail);
      }
      await fetchTasks({ silent: true });
      showToast("Task added");
      return true;
    } catch (err) {
      showToast(err.message || "Failed to add task", "error");
      return false;
    }
  };

  const toggleTask = async (task) => {
    try {
      const response = await fetch(`${API_URL}/tasks/${task.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ completed: !task.completed }),
      });
      if (response.status === 401) {
        clearSession();
        return false;
      }
      if (!response.ok) {
        throw new Error("Could not update task status.");
      }
      await fetchTasks({ silent: true });
      showToast(task.completed ? "Marked as pending" : "Task completed");
      return true;
    } catch (err) {
      showToast(err.message || "Failed to update task", "error");
      return false;
    }
  };

  const updateTask = async (id, payload) => {
    try {
      const response = await fetch(`${API_URL}/tasks/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      if (response.status === 401) {
        clearSession();
        return false;
      }
      if (!response.ok) {
        const detail = await parseErrorDetail(response, "Could not save changes.");
        throw new Error(detail);
      }
      await fetchTasks({ silent: true });
      showToast("Task updated");
      return true;
    } catch (err) {
      showToast(err.message || "Failed to update task", "error");
      return false;
    }
  };

  const deleteTask = async (id) => {
    try {
      const response = await fetch(`${API_URL}/tasks/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (response.status === 401) {
        clearSession();
        return false;
      }
      if (!response.ok) {
        throw new Error("Could not delete task.");
      }
      await fetchTasks({ silent: true });
      showToast("Task deleted");
      return true;
    } catch (err) {
      showToast(err.message || "Failed to delete task", "error");
      return false;
    }
  };

  const stats = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter((t) => t.completed).length;
    const pending = total - completed;
    const rate = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { total, completed, pending, rate };
  }, [tasks]);

  if (!token || !user) {
    return (
      <>
        {authView === "register" ? (
          <RegisterScreen
            onRegister={handleRegister}
            onSwitchToLogin={() => setAuthView("login")}
          />
        ) : (
          <LoginScreen
            onLogin={handleLogin}
            onSwitchToRegister={() => setAuthView("register")}
          />
        )}
      </>
    );
  }

  return (
    <div className="app-layout">
      <aside className="sidebar" aria-label="Primary navigation">
        <div className="sidebar-brand">
          <div className="sidebar-logo" aria-hidden="true">
            <BrandIcon size={20} />
          </div>
          <div>
            <div className="sidebar-title">Task Manager</div>
            <div className="sidebar-caption">Three-Tier App</div>
          </div>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section-label">Workspace</div>
          <button
            type="button"
            className={`nav-item ${
              activeScreen === "dashboard" ? "active" : ""
            }`}
            onClick={() => setActiveScreen("dashboard")}
          >
            <DashboardIcon size={17} />
            Dashboard
          </button>

          <button
            type="button"
            className={`nav-item ${activeScreen === "tasks" ? "active" : ""}`}
            onClick={() => setActiveScreen("tasks")}
          >
            <ListIcon size={17} />
            Task Management
          </button>
        </nav>

        <div className="sidebar-footer">
          <div className="user-chip">
            <div className="user-avatar" aria-hidden="true">
              {getInitials(user.name)}
            </div>
            <div className="user-meta">
              <div className="user-name">{user.name}</div>
              <div className="user-email">{user.email}</div>
            </div>
          </div>

          <button
            type="button"
            className="logout-btn"
            onClick={handleLogout}
          >
            <LogoutIcon size={15} />
            Sign Out
          </button>
        </div>
      </aside>

      <div className="content-column">
        <header className="page-header">
          <div>
            <h1 className="page-header-title">
              {activeScreen === "dashboard"
                ? "Dashboard"
                : "Task Management"}
            </h1>
            <p className="page-header-sub">
              {activeScreen === "dashboard"
                ? `Welcome back, ${user.name}. Here is an overview of your tasks.`
                : "Create, edit, complete, and organize your personal tasks."}
            </p>
          </div>

          <div className="page-header-actions">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => fetchTasks()}
              disabled={loading}
            >
              <RefreshIcon size={14} />
              Refresh
            </button>
          </div>
        </header>

        <main className="page-body">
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

          {activeScreen === "dashboard" ? (
            <DashboardScreen
              tasks={tasks}
              stats={stats}
              loading={loading}
              onOpenTasks={() => setActiveScreen("tasks")}
            />
          ) : (
            <TaskManagementScreen
              tasks={tasks}
              stats={stats}
              loading={loading}
              onAddTask={addTask}
              onToggleTask={toggleTask}
              onUpdateTask={updateTask}
              onDeleteTask={deleteTask}
            />
          )}
        </main>
      </div>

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
