import { useEffect, useState } from "react";
import { api } from "../api";

type Task = {
  id: number;
  title: string;
  description?: string;
  status: string;
  dueDate?: string;
  project: { name: string };
};

export function CalendarPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentDate, setCurrentDate] = useState(new Date());

  const [error, setError] = useState("");

  useEffect(() => {
    const fetchTasks = async () => {
      try {
        const tasksRes = await api.get("/tasks");
        setTasks(tasksRes.data);
      } catch (error) {
        console.error("Failed to fetch tasks:", error);
        setError("Unable to load calendar tasks. Please refresh or log in again.");
      } finally {
        setLoading(false);
      }
    };

    fetchTasks();
  }, []);

  const getTasksForDate = (date: Date) => {
    return tasks.filter(task => {
      if (!task.dueDate) return false;
      const taskDate = new Date(task.dueDate);
      return taskDate.toDateString() === date.toDateString();
    });
  };

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    const days = [];

    // Add empty cells for days before the first day of the month
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(null);
    }

    // Add days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      days.push(new Date(year, month, day));
    }

    return days;
  };

  const navigateMonth = (direction: 'prev' | 'next') => {
    setCurrentDate(prev => {
      const newDate = new Date(prev);
      if (direction === 'prev') {
        newDate.setMonth(newDate.getMonth() - 1);
      } else {
        newDate.setMonth(newDate.getMonth() + 1);
      }
      return newDate;
    });
  };

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  if (loading) {
    return (
      <div className="page">
        <div className="loading">
          <div className="spinner"></div>
          Loading calendar...
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page">
        <div className="error">{error}</div>
      </div>
    );
  }

  const days = getDaysInMonth(currentDate);

  return (
    <div className="page">
      <div className="mb-4">
        <h2 className="mb-2">📅 Task Calendar</h2>
        <p className="text-gray-600">View your tasks organized by due dates.</p>
      </div>

      <div className="calendar-container">
        <div className="calendar-header">
          <button onClick={() => navigateMonth('prev')} className="btn btn-secondary">
            ← Previous
          </button>
          <h3 className="calendar-title">
            {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
          </h3>
          <button onClick={() => navigateMonth('next')} className="btn btn-secondary">
            Next →
          </button>
        </div>

        <div className="calendar-grid">
          {dayNames.map(day => (
            <div key={day} className="calendar-day-header">
              {day}
            </div>
          ))}

          {days.map((date, index) => (
            <div key={index} className={`calendar-day ${!date ? 'empty' : ''}`}>
              {date && (
                <>
                  <div className="calendar-day-number">{date.getDate()}</div>
                  <div className="calendar-tasks">
                    {getTasksForDate(date).slice(0, 3).map(task => (
                      <div key={task.id} className={`calendar-task status-${task.status.toLowerCase()}`}>
                        {task.title}
                      </div>
                    ))}
                    {getTasksForDate(date).length > 3 && (
                      <div className="calendar-task-more">
                        +{getTasksForDate(date).length - 3} more
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}