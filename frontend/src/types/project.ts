export interface Project {
  id: string;
  name: string;
  description: string;
  ownerId: string;
  createdAtUtc: string;
}

export interface CreateProjectRequest {
  name: string;
  description: string;
}