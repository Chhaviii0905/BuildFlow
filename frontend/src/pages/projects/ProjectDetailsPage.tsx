import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import { getProjectById } from "../../services/projectService";
import type { Project } from "../../types/project";

import "./ProjectDetailsPage.css";
import ProjectTeamMembers from "./components/ProjectTeamMembers";

function ProjectDetailsPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();

  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    const fetchProject = async () => {
      if (!projectId) {
        setError("Invalid project ID.");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError("");

        const response = await getProjectById(projectId);

        if (!response.success || !response.data) {
          throw new Error(
            response.message || "Unable to load project."
          );
        }

        setProject(response.data);
      } catch (err: any) {
        setError(
          err.response?.data?.message ||
          err.message ||
          "Something went wrong while loading the project."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchProject();
  }, [projectId, retryCount]);

  if (loading) {
    return (
      <div className="project-details-message">
        Loading project details...
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="project-details-message">
        <h2>Unable to load project</h2>
        <p>{error || "Project not found."}</p>

        <div className="details-actions">
          <button
            className="btn-secondary"
            onClick={() => navigate("/dashboard")}
          >
            Back to Dashboard
          </button>

          <button
            className="btn-primary"
            onClick={() => setRetryCount((count) => count + 1)}
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="project-details-container">
      <header className="project-details-header">
        <button
          className="btn-secondary"
          onClick={() => navigate("/dashboard")}
        >
          ← Back to Projects
        </button>

        <h1>BuildFlow</h1>
      </header>

      <main className="project-details-content">
        <section className="project-overview">
          <span className="section-label">PROJECT OVERVIEW</span>

          <h2>{project.name}</h2>

          <p>
            {project.description || "No description provided."}
          </p>

          <div className="project-metadata">
            <div>
              <span>Created on</span>
              <strong>
                {new Date(project.createdAtUtc).toLocaleDateString()}
              </strong>
            </div>

            <div>
              <span>Project ID</span>
              <strong>{project.id}</strong>
            </div>
          </div>
        </section>

        <ProjectTeamMembers projectId={project.id} />
      </main>
    </div>
  );
}

export default ProjectDetailsPage;