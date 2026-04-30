import { Navigate, Route, Routes, Link, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import { api, setToken } from "./api";
import { AuthPage } from "./pages/AuthPage";
import { DashboardPage } from "./pages/DashboardPage";
import { ProjectsPage } from "./pages/ProjectsPage";
import { ProjectDetailsPage } from "./pages/ProjectDetailsPage";
import { CalendarPage } from "./pages/CalendarPage";
import { KanbanPage } from "./pages/KanbanPage";

export type User = { id: number; name: string; email: string; role: "ADMIN" | "MEMBER" };

function App() {
  const [token, setAuthToken] = useState(localStorage.getItem("token") || "");
  const [user, setUser] = useState<User | null>(null);
  const location = useLocation();

  useEffect(() => {
    setToken(token);
    if (!token) {
      setUser(null);
      return;
    }
    api
      .get("/auth/me")
      .then((res) => setUser(res.data))
      .catch(() => {
        localStorage.removeItem("token");
        setAuthToken("");
      });
  }, [token]);

  const onAuthSuccess = (newToken: string, currentUser: User) => {
    localStorage.setItem("token", newToken);
    setAuthToken(newToken);
    setUser(currentUser);
  };

  const logout = () => {
    localStorage.removeItem("token");
    setAuthToken("");
    setUser(null);
  };

  if (!token || !user) {
    return <AuthPage onAuthSuccess={onAuthSuccess} />;
  }

  return (
    <div className="layout">
      <header className="topbar">
        <h1>🚀 TeamFlow</h1>
        <nav>
          <Link to="/dashboard" className={`nav-link ${location.pathname === '/dashboard' ? 'active' : ''}`}>
            📊 Dashboard
          </Link>
          <Link to="/projects" className={`nav-link ${location.pathname === '/projects' ? 'active' : ''}`}>
            📁 Projects
          </Link>
          <Link to="/calendar" className={`nav-link ${location.pathname === '/calendar' ? 'active' : ''}`}>
            📅 Calendar
          </Link>
          <Link to="/kanban" className={`nav-link ${location.pathname === '/kanban' ? 'active' : ''}`}>
            📋 Kanban
          </Link>
          <button onClick={logout} className="logout-btn">
            🚪 Logout
          </button>
        </nav>
      </header>

      <Routes>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/projects" element={<ProjectsPage user={user} />} />
        <Route path="/projects/:projectId" element={<ProjectDetailsPage user={user} />} />
        <Route path="/calendar" element={<CalendarPage />} />
        <Route path="/kanban" element={<KanbanPage />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </div>
  );
}

export default App;
