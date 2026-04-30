import express from "express";
import { z } from "zod";
import { prisma } from "../prisma.js";
import { requireAuth, requireRole } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import { canAccessProject } from "../utils/access.js";

const router = express.Router();

const idParamSchema = z.object({ id: z.coerce.number().int().positive() });
const memberDeleteParamSchema = z.object({
  id: z.coerce.number().int().positive(),
  userId: z.coerce.number().int().positive(),
});

const projectSchema = z.object({
  name: z.string().min(2),
  description: z.string().optional(),
});

const updateProjectSchema = z.object({
  name: z.string().min(2).optional(),
  description: z.string().nullable().optional(),
});

const memberSchema = z.object({
  userId: z.number().int().positive(),
  roleInProject: z.enum(["ADMIN", "MEMBER"]).optional(),
});

router.use(requireAuth);

router.post("/", requireRole("ADMIN"), validate(projectSchema), async (req, res) => {
  const project = await prisma.project.create({
    data: {
      ...req.body,
      createdById: req.user.id,
      members: {
        create: { userId: req.user.id, roleInProject: "ADMIN" },
      },
    },
  });
  return res.status(201).json(project);
});

router.get("/", async (req, res) => {
  if (req.user.role === "ADMIN") {
    const projects = await prisma.project.findMany({ include: { members: true } });
    return res.json(projects);
  }
  const projects = await prisma.project.findMany({
    where: { members: { some: { userId: req.user.id } } },
    include: { members: true },
  });
  return res.json(projects);
});

router.get("/:id", validate(idParamSchema, "params"), async (req, res) => {
  const projectId = req.params.id;
  const allowed = await canAccessProject(projectId, req.user);
  if (!allowed) return res.status(403).json({ message: "Forbidden" });

  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: { members: { include: { user: true } }, tasks: true },
  });
  if (!project) return res.status(404).json({ message: "Project not found" });
  return res.json(project);
});

router.patch(
  "/:id",
  requireRole("ADMIN"),
  validate(idParamSchema, "params"),
  validate(updateProjectSchema),
  async (req, res) => {
    const project = await prisma.project.update({
      where: { id: req.params.id },
      data: req.body,
    });
    return res.json(project);
  }
);

router.post(
  "/:id/members",
  requireRole("ADMIN"),
  validate(idParamSchema, "params"),
  validate(memberSchema),
  async (req, res) => {
    const projectId = req.params.id;
    const { userId, roleInProject } = req.body;
    const member = await prisma.projectMember.upsert({
      where: { userId_projectId: { userId, projectId } },
      create: { userId, projectId, roleInProject: roleInProject || "MEMBER" },
      update: { roleInProject: roleInProject || "MEMBER" },
    });
    return res.status(201).json(member);
  }
);

router.delete(
  "/:id/members/:userId",
  requireRole("ADMIN"),
  validate(memberDeleteParamSchema, "params"),
  async (req, res) => {
    const projectId = req.params.id;
    const userId = req.params.userId;
    await prisma.projectMember.delete({ where: { userId_projectId: { userId, projectId } } });
    return res.status(204).send();
  }
);

export default router;
