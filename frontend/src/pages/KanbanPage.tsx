import { useEffect, useState } from "react";
import { api } from "../api";

type Task = {
  id: number;
  title: string;
  description?: string;
  status: 'TODO' | 'IN_PROGRESS' | 'DONE';
  dueDate?: string;
  assignedToId?: number;
  project: { name: string };
  assignedTo?: { name: string };
};

type Project = {
  id: number;
  name: string;
  tasks: Task[];
};

export function KanbanPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [draggedTask, setDraggedTask] = useState<Task | null>(null);

  useEffect(() => {
    const fetchProjects = async () => {
      try {
        const res = await api.get("/projects");
        const projectsWithTasks = await Promise.all(
          res.data.map(async (project: Project) => {
            const tasksRes = await api.get(`/projects/${project.id}/tasks`);
            return { ...project, tasks: tasksRes.data };
          })
        );
        setProjects(projectsWithTasks);
      } catch (error) {
        console.error("Failed to fetch projects:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchProjects();
  }, []);

  const handleDragStart = (task: Task) => {
    setDraggedTask(task);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = async (e: React.DragEvent, newStatus: Task['status']) => {
    e.preventDefault();
    if (!draggedTask) return;

    try {
      await api.patch(`/tasks/${draggedTask.id}`, { status: newStatus });

      // Update local state
      setProjects(prevProjects =>
        prevProjects.map(project => ({
          ...project,
          tasks: project.tasks.map(task =>
            task.id === draggedTask.id ? { ...task, status: newStatus } : task
          )
        }))
      );
    } catch (error) {
      console.error("Failed to update task status:", error);
    }

    setDraggedTask(null);
  };

  const getTasksByStatus = (projectId: number, status: Task['status']) => {
    const project = projects.find(p => p.id === projectId);
    return project?.tasks.filter(task => task.status === status) || [];
  };

  const statusConfig = {
    TODO: { title: '📝 To Do', color: '#6b7280' },
    IN_PROGRESS: { title: '🚧 In Progress', color: '#f59e0b' },
    DONE: { title: '✅ Done', color: '#10b981' }
  };

  if (loading) {
    return (
      <div className="page">
        <div className="loading">
          <div className="spinner"></div>
          Loading kanban board...
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="mb-4">
        <h2 className="mb-2">📋 Kanban Board</h2>
        <p className="text-gray-600">Drag and drop tasks to update their status.</p>
      </div>

      {projects.map(project => (
        <div key={project.id} className="kanban-project">
          <h3 className="kanban-project-title">📁 {project.name}</h3>

          <div className="kanban-board">
            {(Object.keys(statusConfig) as Array<Task['status']>).map(status => (
              <div
                key={status}
                className="kanban-column"
                onDragOver={handleDragOver}
                onDrop={(e) => handleDrop(e, status)}
              >
                <div className="kanban-column-header">
                  <h4 style={{ color: statusConfig[status].color }}>
                    {statusConfig[status].title}
                  </h4>
                  <span className="kanban-count">
                    {getTasksByStatus(project.id, status).length}
                  </span>
                </div>

                <div className="kanban-tasks">
                  {getTasksByStatus(project.id, status).map(task => (
                    <div
                      key={task.id}
                      className="kanban-task"
                      draggable
                      onDragStart={() => handleDragStart(task)}
                    >
                      <div className="kanban-task-title">{task.title}</div>
                      {task.description && (
                        <div className="kanban-task-description">
                          {task.description.length > 50
                            ? `${task.description.substring(0, 50)}...`
                            : task.description
                          }
                        </div>
                      )}
                      <div className="kanban-task-meta">
                        {task.assignedTo && <span>👤 {task.assignedTo.name}</span>}
                        {task.dueDate && (
                          <span>📅 {new Date(task.dueDate).toLocaleDateString()}</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}

      {projects.length === 0 && (
        <div className="text-center text-gray-500 mt-4">
          <p>No projects found. Create your first project to get started! 🚀</p>
        </div>
      )}
    </div>
  );
}