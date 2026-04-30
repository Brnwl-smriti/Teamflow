import { prisma } from "../prisma.js";

export const isProjectMember = async (projectId, userId) => {
  const member = await prisma.projectMember.findUnique({
    where: { userId_projectId: { userId, projectId } },
  });
  return Boolean(member);
};

export const canAccessProject = async (projectId, user) => {
  if (user.role === "ADMIN") return true;
  return isProjectMember(projectId, user.id);
};
