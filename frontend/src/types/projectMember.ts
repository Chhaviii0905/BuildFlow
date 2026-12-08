export const ProjectRole = {
  Admin: 1,
  Member: 2,
  Viewer: 3
} as const;

export type ProjectRole = (typeof ProjectRole)[keyof typeof ProjectRole];

export interface ProjectMember {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  role: ProjectRole;
  joinedAtUtc: string;
}

export interface AddProjectMemberRequest {
  email: string;
  role: ProjectRole;
}