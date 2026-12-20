
import { useEffect, useState, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, CalendarDays, FolderKanban, Hash, RefreshCw } from "lucide-react";
import { getProjectById } from "../../services/projectService";
import type { Project } from "../../types/project";
import { getProjectMembers } from "../../services/projectMemberService";
import ProjectTeamMembers from "./components/ProjectTeamMembers";
import "./ProjectDetailsPage.css";
import ProjectTasks from "./components/ProjectTasks";
import { formatDate } from "../../utils/dateUtils";
import type { ProjectMember } from "../../types/projectMember";

function ProjectDetailsPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();

  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  const [members, setMembers] = useState<ProjectMember[]>([]);
  const [membersLoading, setMembersLoading] = useState(true);

  const fetchMembers = useCallback(async () => {
    if (!projectId) return;

    try {
      setMembersLoading(true);
      const response = await getProjectMembers(projectId);
      if (!response.success || !response.data) throw new Error(response.message || "Unable to load project members.");
      setMembers(response.data);
    } catch (err) {
      console.error("Unable to load project members:", err);
    } finally {
      setMembersLoading(false);
    }
  }, [projectId]);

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
          throw new Error(response.message || "Unable to load project.");
        }

        setProject(response.data);
      } catch (err: unknown) {
        const apiError = err as {
          response?: { data?: { message?: string } };
          message?: string;
        };

        setError(
          apiError.response?.data?.message ||
          apiError.message ||
          "Something went wrong while loading the project."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchProject();
  }, [projectId, retryCount]);

  useEffect(() => {
    fetchMembers();
  }, [fetchMembers]);

  if (loading) {
    return (
      <div className="project-page-state">
        <div className="project-loading-icon">
          <FolderKanban size={25} />
        </div>
        <h2>Loading project</h2>
        <p>Getting your workspace ready...</p>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="project-page-state">
        <div className="project-error-icon">
          <FolderKanban size={25} />
        </div>

        <h2>Unable to load project</h2>
        <p>{error || "Project not found."}</p>

        <div className="project-state-actions">
          <button
            className="project-button project-button-secondary"
            onClick={() => navigate("/dashboard")}
          >
            <ArrowLeft size={16} />
            Back to Dashboard
          </button>

          <button
            className="project-button project-button-primary"
            onClick={() => setRetryCount((count) => count + 1)}
          >
            <RefreshCw size={16} />
            Try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="project-details-container">
      <main className="project-details-content">
        <button
          className="project-back-button"
          onClick={() => navigate("/dashboard")}
        >
          <ArrowLeft size={17} />
          Back to Projects
        </button>

        <section className="project-overview">
          <div className="project-overview-top">
            <div className="project-icon">
              <FolderKanban size={26} />
            </div>

            <span className="project-status-label">
              Project workspace
            </span>
          </div>

          <div className="project-overview-main">
            <span className="project-section-label">PROJECT OVERVIEW</span>
            <h1>{project.name}</h1>

            <p>
              {project.description || "No description has been added to this project yet."}
            </p>
          </div>

          <ProjectTasks projectId={project.id} members={members} />

          <section className="project-workspace-section">
            <div className="workspace-section-heading">
              <div>
                <h2>Project workspace</h2>
                <p>Manage your team and collaborate on this project.</p>
              </div>
            </div>

            <ProjectTeamMembers projectId={project.id} members={members} loading={membersLoading} onMembersChanged={fetchMembers}/>
          </section>

          <div className="project-metadata">
            <div className="project-metadata-item">
              <div className="metadata-icon">
                <CalendarDays size={18} />
              </div>

              <div>
                <span>Created on</span>
                <strong>
                  <strong>
                    {formatDate(project.createdAtUtc)}
                  </strong>
                </strong>
              </div>
            </div>

            <div className="project-metadata-item">
              <div className="metadata-icon">
                <Hash size={18} />
              </div>

              <div>
                <span>Project ID</span>
                <strong>{project.id}</strong>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

export default ProjectDetailsPage;
