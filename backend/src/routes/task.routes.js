import express from "express";
import { z } from "zod";
import { prisma } from "../prisma.js";
import { requireAuth, requireRole } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import { canAccessProject } from "../utils/access.js";

const router = express.Router();

const projectParam = z.object({ id: z.coerce.number().int().positive() });
const taskParam = z.object({ id: z.coerce.number().int().positive() });

const taskCreateSchema = z.object({
  title: z.string().min(2),
  description: z.string().optional(),
  dueDate: z.string().datetime().optional(),
  assignedToId: z.number().int().positive().optional(),
  status: z.enum(["TODO", "IN_PROGRESS", "DONE"]).optional(),
});

const taskUpdateSchema = z.object({
  title: z.string().min(2).optional(),
  description: z.string().nullable().optional(),
  dueDate: z.string().datetime().nullable().optional(),
  assignedToId: z.number().int().positive().nullable().optional(),
  status: z.enum(["TODO", "IN_PROGRESS", "DONE"]).optional(),
});

router.use(requireAuth);

router.get("/tasks", async (req, res) => {
  const whereScope =
    req.user.role === "ADMIN"
      ? {}
      : {
          OR: [
            { assignedToId: req.user.id },
            { project: { members: { some: { userId: req.user.id } } } },
          ],
        };

  const tasks = await prisma.task.findMany({
    where: whereScope,
    include: { project: true, assignedTo: true, createdBy: true },
    orderBy: { dueDate: "asc" },
  });

  return res.json(tasks);
});

router.post(
  "/projects/:id/tasks",
  requireRole("ADMIN"),
  validate(projectParam, "params"),
  validate(taskCreateSchema),
  async (req, res) => {
    const task = await prisma.task.create({
      data: {
        title: req.body.title,
        description: req.body.description,
        dueDate: req.body.dueDate ? new Date(req.body.dueDate) : null,
        assignedToId: req.body.assignedToId || null,
        status: req.body.status || "TODO",
        projectId: req.params.id,
        createdById: req.user.id,
      },
    });

    // Log activity
    await prisma.activity.create({
      data: {
        action: "Created task",
        details: `Task "${task.title}" was created`,
        taskId: task.id,
        projectId: req.params.id,
        userId: req.user.id,
      },
    });

    return res.status(201).json(task);
  }
);

router.get("/projects/:id/tasks", validate(projectParam, "params"), async (req, res) => {
  const projectId = req.params.id;
  const allowed = await canAccessProject(projectId, req.user);
  if (!allowed) return res.status(403).json({ message: "Forbidden" });

  const tasks = await prisma.task.findMany({
    where: { projectId },
    include: { assignedTo: true, createdBy: true },
    orderBy: { createdAt: "desc" },
  });
  return res.json(tasks);
});

router.patch("/tasks/:id", validate(taskParam, "params"), validate(taskUpdateSchema), async (req, res) => {
  const taskId = req.params.id;
  const task = await prisma.task.findUnique({ where: { id: taskId } });
  if (!task) return res.status(404).json({ message: "Task not found" });

  const allowedProject = await canAccessProject(task.projectId, req.user);
  if (!allowedProject) return res.status(403).json({ message: "Forbidden" });

  if (req.user.role !== "ADMIN") {
    const allowedOnlyStatus = Object.keys(req.body).every((k) => k === "status");
    if (!allowedOnlyStatus || task.assignedToId !== req.user.id) {
      return res.status(403).json({ message: "Members can only update status of assigned tasks" });
    }
  }

  const updated = await prisma.task.update({
    where: { id: taskId },
    data: {
      ...req.body,
      dueDate:
        req.body.dueDate === undefined
          ? undefined
          : req.body.dueDate === null
          ? null
          : new Date(req.body.dueDate),
    },
  });

  // Log activity for status changes
  if (req.body.status && req.body.status !== task.status) {
    await prisma.activity.create({
      data: {
        action: `Changed status to ${req.body.status}`,
        details: `Task "${task.title}" status changed from ${task.status} to ${req.body.status}`,
        taskId: task.id,
        projectId: task.projectId,
        userId: req.user.id,
      },
    });
  }

  return res.json(updated);
});

router.delete("/tasks/:id", requireRole("ADMIN"), validate(taskParam, "params"), async (req, res) => {
  await prisma.task.delete({ where: { id: req.params.id } });
  return res.status(204).send();
});

export default router;
