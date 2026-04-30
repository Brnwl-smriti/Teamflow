import express from "express";
import { prisma } from "../prisma.js";
import { requireAuth } from "../middlewares/auth.js";

const router = express.Router();

router.use(requireAuth);

router.get("/summary", async (req, res) => {
  const now = new Date();
  const whereScope =
    req.user.role === "ADMIN"
      ? {}
      : {
          OR: [
            { assignedToId: req.user.id },
            { project: { members: { some: { userId: req.user.id } } } },
          ],
        };

  const [total, todo, inProgress, done, overdue, myTasks, recentActivity] = await Promise.all([
    prisma.task.count({ where: whereScope }),
    prisma.task.count({ where: { ...whereScope, status: "TODO" } }),
    prisma.task.count({ where: { ...whereScope, status: "IN_PROGRESS" } }),
    prisma.task.count({ where: { ...whereScope, status: "DONE" } }),
    prisma.task.count({ where: { ...whereScope, dueDate: { lt: now }, status: { not: "DONE" } } }),
    prisma.task.findMany({
      where: { assignedToId: req.user.id },
      include: { project: true },
      orderBy: { dueDate: "asc" },
      take: 10,
    }),
    prisma.activity.findMany({
      where: req.user.role === "ADMIN" ? {} : {
        OR: [
          { userId: req.user.id },
          { project: { members: { some: { userId: req.user.id } } } },
          { task: { project: { members: { some: { userId: req.user.id } } } } }
        ]
      },
      include: { user: true, task: true, project: true },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
  ]);

  return res.json({
    counts: { total, todo, inProgress, done, overdue },
    myTasks,
    recentActivity: recentActivity.map((activity) => ({
      id: activity.id,
      action: activity.action,
      details: activity.details,
      timestamp: activity.createdAt,
      user: { name: activity.user.name },
      task: activity.task ? { title: activity.task.title } : null,
      project: activity.project ? { name: activity.project.name } : null,
    })),
  });
});

router.get("/overdue", async (req, res) => {
  const now = new Date();
  const where =
    req.user.role === "ADMIN"
      ? { dueDate: { lt: now }, status: { not: "DONE" } }
      : {
          dueDate: { lt: now },
          status: { not: "DONE" },
          project: { members: { some: { userId: req.user.id } } },
        };

  const tasks = await prisma.task.findMany({
    where,
    include: { project: true, assignedTo: true },
    orderBy: { dueDate: "asc" },
  });
  return res.json(tasks);
});

export default router;
