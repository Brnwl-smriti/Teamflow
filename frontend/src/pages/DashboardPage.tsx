import { useEffect, useState } from "react";
import { api } from "../api";

type Summary = {
  counts: { total: number; todo: number; inProgress: number; done: number; overdue: number };
  myTasks: Array<{ id: number; title: string; status: string; dueDate?: string; project: { name: string } }>;
  recentActivity: Array<{ id: number; action: string; timestamp: string; user: { name: string } }>;
};

export function DashboardPage() {
  const [data, setData] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await api.get("/dashboard/summary");
        setData(res.data);
      } catch (error) {
        console.error("Failed to fetch dashboard data:", error);
        setError("Unable to load dashboard data. Please refresh or log in again.");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="page">
        <div className="loading">
          <div className="spinner"></div>
          Loading dashboard...
        </div>
      </div>
    );
  }

  if (error) return <div className="page">{error}</div>;
  if (!data) return <div className="page">Failed to load dashboard</div>;

  return (
    <div className="page">
      <div className="mb-4">
        <h2 className="mb-2">📊 Dashboard Overview</h2>
        <p className="text-gray-600">Welcome back! Here's your team's progress at a glance.</p>
      </div>

      <div className="cards">
        <div className="card">
          <div className="card-title">Total Tasks</div>
          <div className="card-value">{data.counts.total}</div>
        </div>
        <div className="card">
          <div className="card-title">To Do</div>
          <div className="card-value">{data.counts.todo}</div>
        </div>
        <div className="card">
          <div className="card-title">In Progress</div>
          <div className="card-value">{data.counts.inProgress}</div>
        </div>
        <div className="card">
          <div className="card-title">Completed</div>
          <div className="card-value">{data.counts.done}</div>
        </div>
        <div className="card">
          <div className="card-title">Overdue</div>
          <div className="card-value" style={{ color: data.counts.overdue > 0 ? '#ef4444' : '#10b981' }}>
            {data.counts.overdue}
          </div>
        </div>
      </div>

      <div className="mt-4">
        <h3 className="mb-3">🎯 My Active Tasks</h3>
        {data.myTasks.length === 0 ? (
          <div className="text-center text-gray-500 mt-4">
            <p>No active tasks assigned to you. Great job! 🎉</p>
          </div>
        ) : (
          <div className="task-list">
            {data.myTasks.slice(0, 5).map((task) => (
              <div key={task.id} className="task-item">
                <div className="task-title">{task.title}</div>
                <div className="task-meta">
                  <span className={`task-status status-${task.status.toLowerCase()}`}>
                    {task.status.replace('_', ' ')}
                  </span>
                  <span>📁 {task.project.name}</span>
                  {task.dueDate && <span>📅 {new Date(task.dueDate).toLocaleDateString()}</span>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {data.recentActivity && data.recentActivity.length > 0 && (
        <div className="mt-4">
          <h3 className="mb-3">📈 Recent Activity</h3>
          <div className="task-list">
            {data.recentActivity.slice(0, 5).map((activity) => (
              <div key={activity.id} className="task-item">
                <div className="task-title">{activity.action}</div>
                <div className="task-meta">
                  <span>👤 {activity.user.name}</span>
                  <span>🕒 {new Date(activity.timestamp).toLocaleString()}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
