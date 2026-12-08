import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

import { getMyProjects } from "../../services/projectService";
import type { Project } from "../../types/project";

import CreateProjectForm from "./CreateProjectForm";

import "./DashboardPage.css";

function DashboardPage() {
  const { auth, logout } = useAuth();
  const navigate = useNavigate();

  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showCreateForm, setShowCreateForm] = useState(false);

  useEffect(() => {
    const fetchProjects = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await getMyProjects();

        if (!response.success || !response.data) {
          throw new Error(
            response.message || "Unable to load projects."
          );
        }

        setProjects(response.data);
      } catch (err: any) {
        setError(
          err.response?.data?.message ||
          err.message ||
          "Something went wrong while loading projects."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchProjects();
  }, []);

  const handleProjectCreated = (project: Project) => {
    setProjects((previousProjects) => [
      project,
      ...previousProjects
    ]);

    setShowCreateForm(false);
  };

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="dashboard-container">

      <header className="dashboard-header">
        <div className="brand-section">
          <h1>BuildFlow</h1>
          <span>Project Workspace</span>
        </div>

        <div className="user-section">
          <span>
            Welcome, {auth?.user.fullName}
          </span>

          <button
            className="btn-secondary"
            onClick={handleLogout}
          >
            Logout
          </button>
        </div>
      </header>

      <main className="dashboard-content">

        <section className="projects-heading">
          <div>
            <h2>Your Projects</h2>
            <p>
              Manage your projects and collaborate with your team.
            </p>
          </div>

          <button
            className="btn-primary"
            onClick={() => setShowCreateForm(true)}
          >
            + Create Project
          </button>
        </section>

        {showCreateForm && (
          <section className="create-project-panel">
            <div className="panel-heading">
              <h3>Create a New Project</h3>

              <button
                className="close-button"
                onClick={() => setShowCreateForm(false)}
              >
                ×
              </button>
            </div>

            <CreateProjectForm
              onSuccess={handleProjectCreated}
              onCancel={() => setShowCreateForm(false)}
            />
          </section>
        )}

        {loading && (
          <div className="dashboard-message">
            Loading your projects...
          </div>
        )}

        {!loading && error && (
          <div className="dashboard-error">
            {error}

            <button
              className="btn-secondary"
              onClick={() => window.location.reload()}
            >
              Retry
            </button>
          </div>
        )}

        {!loading && !error && projects.length === 0 && (
          <div className="empty-projects">
            <h3>No projects yet</h3>

            <p>
              Create your first project to get started with BuildFlow.
            </p>

            <button
              className="btn-primary"
              onClick={() => setShowCreateForm(true)}
            >
              Create Your First Project
            </button>
          </div>
        )}

        {!loading && !error && projects.length > 0 && (
          <section className="projects-grid">

            {projects.map((project) => (
              <article className="project-card" key={project.id}
                onClick={() => navigate(`/projects/${project.id}`)}>
                <div className="project-card-header">
                  <h3>{project.name}</h3>
                  <span className="project-arrow">↗</span>
                </div>

                <p>
                  {project.description ||
                    "No description provided."}
                </p>

                <div className="project-card-footer">
                  <span>
                    Created{" "}
                    {new Date(
                      project.createdAtUtc
                    ).toLocaleDateString()}
                  </span>

                  <span className="project-role">
                    Your workspace
                  </span>
                </div>
              </article>
            ))}

          </section>
        )}

      </main>
    </div>
  );
}

export default DashboardPage;