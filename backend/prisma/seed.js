import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  await prisma.task.deleteMany();
  await prisma.projectMember.deleteMany();
  await prisma.project.deleteMany();
  await prisma.user.deleteMany();

  const adminHash = await bcrypt.hash("admin123", 10);
  const memberHash = await bcrypt.hash("member123", 10);

  const admin = await prisma.user.create({
    data: { name: "Admin User", email: "admin@example.com", passwordHash: adminHash, role: "ADMIN" },
  });
  const member = await prisma.user.create({
    data: { name: "Member User", email: "member@example.com", passwordHash: memberHash, role: "MEMBER" },
  });

  const project = await prisma.project.create({
    data: {
      name: "Website Revamp",
      description: "Team task manager assignment seed project",
      createdById: admin.id,
    },
  });

  await prisma.projectMember.createMany({
    data: [
      { projectId: project.id, userId: admin.id, roleInProject: "ADMIN" },
      { projectId: project.id, userId: member.id, roleInProject: "MEMBER" },
    ],
  });

  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 3);
  const nextWeek = new Date(now);
  nextWeek.setDate(now.getDate() + 7);

  await prisma.task.createMany({
    data: [
      {
        title: "Set up landing page",
        description: "Create responsive landing page",
        status: "IN_PROGRESS",
        dueDate: tomorrow,
        projectId: project.id,
        assignedToId: member.id,
        createdById: admin.id,
      },
      {
        title: "Prepare deployment checklist",
        status: "TODO",
        dueDate: nextWeek,
        projectId: project.id,
        assignedToId: admin.id,
        createdById: admin.id,
      },
    ],
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
