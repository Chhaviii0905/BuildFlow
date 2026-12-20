
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    ArrowUpRight,
    FolderKanban,
    Plus,
    CalendarDays,
    Sparkles,
    RefreshCw
} from "lucide-react";

import { getMyProjects } from "../../services/projectService";
import type { Project } from "../../types/project";

import CreateProjectForm from "./CreateProjectForm";

import "./DashboardPage.css";
import { formatDate } from "../../utils/dateUtils";

function DashboardPage() {
    const navigate = useNavigate();

    const [projects, setProjects] = useState<Project[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [showCreateForm, setShowCreateForm] = useState(false);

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
        } catch (err: unknown) {
            const message =
                typeof err === "object" &&
                err !== null &&
                "response" in err
                    ? (
                        err as {
                            response?: {
                                data?: { message?: string };
                            };
                        }
                    ).response?.data?.message
                    : undefined;

            setError(
                message ||
                (err instanceof Error
                    ? err.message
                    : "Something went wrong while loading projects.")
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchProjects();
    }, []);

    const handleProjectCreated = (project: Project) => {
        setProjects((previousProjects) => [
            project,
            ...previousProjects
        ]);

        setShowCreateForm(false);
    };

    const openProject = (projectId: string) => {
        navigate(`/projects/${projectId}`);
    };

    const handleProjectKeyDown = (
        event: React.KeyboardEvent<HTMLElement>,
        projectId: string
    ) => {
        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            openProject(projectId);
        }
    };

    return (
        <main className="dashboard-content">
            {/* Page introduction */}
            <section className="dashboard-welcome">
                <div className="dashboard-welcome-text">
                    <span className="dashboard-eyebrow">
                        <Sparkles size={13} />
                        YOUR WORKSPACE
                    </span>

                    <h2>Let's get things moving.</h2>

                    <p>
                        Organize your projects, manage tasks and keep
                        your team on track.
                    </p>
                </div>

                <button
                    type="button"
                    className="btn-primary"
                    onClick={() => setShowCreateForm(true)}
                >
                    <Plus size={17} />
                    Create project
                </button>
            </section>

            {/* Project overview */}
            <section className="dashboard-summary">
                <div className="summary-card">
                    <div className="summary-icon">
                        <FolderKanban size={19} />
                    </div>

                    <div>
                        <span>Total projects</span>
                        <strong>
                            {loading ? "—" : projects.length}
                        </strong>
                    </div>
                </div>

                <div className="summary-description">
                    <span>YOUR WORK, ALL IN ONE PLACE</span>
                    <p>
                        Every project starts with a plan. Create one
                        and bring your team together.
                    </p>
                </div>
            </section>

            {/* Create project form */}
            {showCreateForm && (
                <section className="create-project-panel">
                    <div className="panel-heading">
                        <div>
                            <span className="panel-eyebrow">
                                NEW WORKSPACE
                            </span>
                            <h3>Create a project</h3>
                        </div>

                        <button
                            type="button"
                            className="close-button"
                            onClick={() => setShowCreateForm(false)}
                            aria-label="Close create project form"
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

            {/* Projects section */}
            <section className="projects-section">
                <div className="projects-section-heading">
                    <div>
                        <h3>Your projects</h3>
                        <p>
                            Access and manage your project workspaces.
                        </p>
                    </div>

                    {!loading && projects.length > 0 && (
                        <span className="project-count">
                            {projects.length}{" "}
                            {projects.length === 1 ? "project" : "projects"}
                        </span>
                    )}
                </div>

                {loading && (
                    <div className="dashboard-state">
                        <div className="state-icon loading-icon">
                            <RefreshCw size={21} />
                        </div>
                        <strong>Loading your projects</strong>
                        <p>Getting your workspaces ready...</p>
                    </div>
                )}

                {!loading && error && (
                    <div className="dashboard-state dashboard-error">
                        <div className="state-icon error-icon">
                            <RefreshCw size={21} />
                        </div>
                        <strong>Couldn't load your projects</strong>
                        <p>{error}</p>

                        <button
                            type="button"
                            className="btn-secondary"
                            onClick={fetchProjects}
                        >
                            <RefreshCw size={15} />
                            Try again
                        </button>
                    </div>
                )}

                {!loading && !error && projects.length === 0 && (
                    <div className="dashboard-state empty-projects">
                        <div className="state-icon">
                            <FolderKanban size={25} />
                        </div>

                        <strong>Your workspace is ready</strong>

                        <p>
                            You haven't created any projects yet.
                            Start by creating your first project.
                        </p>

                        <button
                            type="button"
                            className="btn-primary"
                            onClick={() => setShowCreateForm(true)}
                        >
                            <Plus size={16} />
                            Create your first project
                        </button>
                    </div>
                )}

                {!loading && !error && projects.length > 0 && (
                    <div className="projects-grid">
                        {projects.map((project, index) => (
                            <article
                                className={`project-card project-card-${index % 4}`}
                                key={project.id}
                                role="button"
                                tabIndex={0}
                                aria-label={`Open project ${project.name}`}
                                onClick={() => openProject(project.id)}
                                onKeyDown={(event) =>
                                    handleProjectKeyDown(event, project.id)
                                }
                            >
                                <div className="project-card-top">
                                    <div className="project-card-icon">
                                        <FolderKanban size={20} />
                                    </div>

                                    <span className="project-arrow">
                                        <ArrowUpRight size={18} />
                                    </span>
                                </div>

                                <div className="project-card-content">
                                    <h4>{project.name}</h4>

                                    <p>
                                        {project.description ||
                                            "No description provided for this project."}
                                    </p>
                                </div>

                                <div className="project-card-footer">
                                    <span>
                                        <CalendarDays size={13} />
                                        {formatDate(
                                            project.createdAtUtc
                                        )}
                                    </span>

                                    <span className="project-role">
                                        Workspace
                                    </span>
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </section>
        </main>
    );
}

export default DashboardPage;
