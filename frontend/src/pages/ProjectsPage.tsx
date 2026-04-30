import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import type { User } from "../App";

type Project = { id: number; name: string; description?: string };

export function ProjectsPage({ user }: { user: User }) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  const loadProjects = () => api.get("/projects").then((res) => setProjects(res.data));

  useEffect(() => {
    loadProjects();
  }, []);

  const createProject = async (e: FormEvent) => {
    e.preventDefault();
    await api.post("/projects", { name, description });
    setName("");
    setDescription("");
    loadProjects();
  };

  return (
    <div className="page">
      <h2>Projects</h2>
      {user.role === "ADMIN" && (
        <form onSubmit={createProject} className="inline-form">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Project name" required />
          <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Description" />
          <button type="submit">Create</button>
        </form>
      )}
      <ul>
        {projects.map((project) => (
          <li key={project.id}>
            <Link to={`/projects/${project.id}`}>{project.name}</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
