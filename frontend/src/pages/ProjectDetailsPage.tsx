import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useParams } from "react-router-dom";
import { api } from "../api";
import type { User } from "../App";

type Task = {
  id: number;
  title: string;
  status: "TODO" | "IN_PROGRESS" | "DONE";
  assignedToId?: number;
};

type Member = {
  userId: number;
  roleInProject: "ADMIN" | "MEMBER";
  user: { id: number; name: string; email: string };
};

export function ProjectDetailsPage({ user }: { user: User }) {
  const { projectId } = useParams();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [title, setTitle] = useState("");
  const [assignedToId, setAssignedToId] = useState("");
  const [newMemberId, setNewMemberId] = useState("");

  const load = async () => {
    const [projectRes, tasksRes] = await Promise.all([
      api.get(`/projects/${projectId}`),
      api.get(`/projects/${projectId}/tasks`),
    ]);
    setMembers(projectRes.data.members);
    setTasks(tasksRes.data);
  };

  useEffect(() => {
    load();
  }, [projectId]);

  const createTask = async (e: FormEvent) => {
    e.preventDefault();
    await api.post(`/projects/${projectId}/tasks`, {
      title,
      assignedToId: assignedToId ? Number(assignedToId) : undefined,
    });
    setTitle("");
    setAssignedToId("");
    load();
  };

  const updateStatus = async (taskId: number, status: Task["status"]) => {
    await api.patch(`/tasks/${taskId}`, { status });
    load();
  };

  const addMember = async (e: FormEvent) => {
    e.preventDefault();
    await api.post(`/projects/${projectId}/members`, { userId: Number(newMemberId), roleInProject: "MEMBER" });
    setNewMemberId("");
    load();
  };

  return (
    <div className="page">
      <h2>Project Details</h2>
      <h3>Team Members</h3>
      <ul>
        {members.map((member) => (
          <li key={member.userId}>
            {member.user.name} ({member.user.email}) - {member.roleInProject}
          </li>
        ))}
      </ul>

      {user.role === "ADMIN" && (
        <form onSubmit={addMember} className="inline-form">
          <input value={newMemberId} onChange={(e) => setNewMemberId(e.target.value)} placeholder="User ID" />
          <button type="submit">Add Member</button>
        </form>
      )}

      <h3>Tasks</h3>
      {user.role === "ADMIN" && (
        <form onSubmit={createTask} className="inline-form">
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Task title" required />
          <select value={assignedToId} onChange={(e) => setAssignedToId(e.target.value)}>
            <option value="">Unassigned</option>
            {members.map((member) => (
              <option key={member.userId} value={member.userId}>
                {member.user.name}
              </option>
            ))}
          </select>
          <button type="submit">Create Task</button>
        </form>
      )}

      <ul>
        {tasks.map((task) => (
          <li key={task.id}>
            {task.title} - {task.status}{" "}
            {(user.role === "ADMIN" || task.assignedToId === user.id) && (
              <select value={task.status} onChange={(e) => updateStatus(task.id, e.target.value as Task["status"])}>
                <option value="TODO">TODO</option>
                <option value="IN_PROGRESS">IN_PROGRESS</option>
                <option value="DONE">DONE</option>
              </select>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
