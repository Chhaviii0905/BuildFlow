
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
import { showError } from "../../utils/swal";

function ProjectDetailsPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();

  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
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
      showError("Unable to load team members", "Please try again.");
    } finally {
      setMembersLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    const fetchProject = async () => {
      if (!projectId) {
        showError("Invalid project ID", "Please open a valid project.");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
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

        showError(
          "Unable to load project",
          apiError.response?.data?.message ||
          apiError.message ||
          "Please try again."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchProject();
  }, [projectId, retryCount]);

  useEffect(() => {
    const loadMembers = async () => {
      if (!projectId) return;

      try {
        setMembersLoading(true);
        const response = await getProjectMembers(projectId);
        if (!response.success || !response.data) {
          throw new Error(response.message || "Unable to load project members.");
        }
        setMembers(response.data);
      } catch (err) {
        console.error("Unable to load project members:", err);
        showError("Unable to load team members", "Please try again.");
      } finally {
        setMembersLoading(false);
      }
    };

    void loadMembers();
  }, [projectId]);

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

  if (!project) {
    return (
      <div className="project-page-state">
        <div className="project-error-icon">
          <FolderKanban size={25} />
        </div>

        <h2>Unable to load project</h2>
        <p>{"Project not found."}</p>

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

        <>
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
                <FolderKanban size={24} />
              </div>

              <span className="project-status-label">
                Project workspace
              </span>
            </div>

            <div className="project-overview-main">
              <span className="project-section-label">PROJECT OVERVIEW</span>
              <h1>{project.name}</h1>
              <p>
                {project.description ||
                  "No description has been added to this project yet."}
              </p>
            </div>

            <div className="project-metadata">
              <div className="project-metadata-item">
                <div className="metadata-icon">
                  <CalendarDays size={17} />
                </div>
                <div>
                  <span>Created on</span>
                  <strong>{formatDate(project.createdAtUtc)}</strong>
                </div>
              </div>

              <div className="project-metadata-item">
                <div className="metadata-icon">
                  <Hash size={17} />
                </div>
                <div>
                  <span>Project ID</span>
                  <strong title={project.id}>
                    {project.id}
                  </strong>
                </div>
              </div>
            </div>
          </section>

          <section className="project-tasks-section">
            <ProjectTasks
              projectId={project.id}
              ownerId={project.ownerId}
              members={members}
            />
          </section>

          <section className="project-workspace-section">
            <ProjectTeamMembers
              projectId={project.id}
              members={members}
              loading={membersLoading}
              onMembersChanged={fetchMembers}
            />
          </section>
        </>
      </main>
    </div>
  );
}

export default ProjectDetailsPage;
