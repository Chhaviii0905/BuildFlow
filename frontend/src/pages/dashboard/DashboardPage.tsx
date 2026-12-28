
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FolderKanban,
  ListTodo,
  CheckCircle2,
  Clock3,
  AlertCircle,
  ClipboardList,
  Plus,
  X,
  CalendarDays,
  ArrowRight
} from "lucide-react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid
} from "recharts";

import { getMyProjects } from "../../services/projectService";
import { getDashboardSummary } from "../../services/dashboardService";
import type { DashboardSummary } from "../../types/dashboard";
import CreateProjectForm from "./CreateProjectForm";
import type { Project } from "../../types/project";
import { showError } from "../../utils/swal";

import "./DashboardPage.css";

const STATUS_COLORS: Record<string, string> = {
  Todo: "#9CA3AF",
  InProgress: "#8B7CF6",
  InReview: "#F5A45D",
  Completed: "#10B981"
};

const PRIORITY_COLORS: Record<string, string> = {
  Low: "#94A3B8",
  Medium: "#8B7CF6",
  High: "#F5A45D",
  Critical: "#EF4444"
};

const formatDate = (date: string) =>
  new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata"
  }).format(new Date(date));

const formatStatus = (value: string) =>
  value.replace(/([A-Z])/g, " $1").trim();

const DashboardPage = () => {
  const navigate = useNavigate();

  const [projects, setProjects] = useState<Project[]>([]);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);

  const [loading, setLoading] = useState(true);
  const [dashboardLoading, setDashboardLoading] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);

  const loadProjects = async () => {
    try {
      const response = await getMyProjects();
      setProjects(response.data ?? []);
    } catch {
      showError("Unable to load projects", "Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const loadDashboard = async () => {
    try {
      const response = await getDashboardSummary();
      setSummary(response.data);
    } catch {
      showError("Unable to load dashboard", "Please try again.");
    } finally {
      setDashboardLoading(false);
    }
  };

  useEffect(() => {
    const loadInitialData = async () => {
      await Promise.all([
        loadProjects(),
        loadDashboard()
      ]);
    };

    void loadInitialData();
  }, []);

  useEffect(() => {
    if (!showCreateForm) return;

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setShowCreateForm(false);
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    window.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleEscape);
    };
  }, [showCreateForm]);

  const handleProjectCreated = (project: Project) => {
    setProjects((current) => [project, ...current]);
    setShowCreateForm(false);

    // Refresh dashboard counts after creating a project.
    loadDashboard();
  };

  const summaryCards = [
    {
      title: "Total Projects",
      value: summary?.totalProjects ?? 0,
      icon: FolderKanban,
      color: "purple"
    },
    {
      title: "Total Tasks",
      value: summary?.totalTasks ?? 0,
      icon: ListTodo,
      color: "blue"
    },
    {
      title: "Completed",
      value: summary?.completedTasks ?? 0,
      icon: CheckCircle2,
      color: "green"
    },
    {
      title: "In Progress",
      value: summary?.inProgressTasks ?? 0,
      icon: Clock3,
      color: "orange"
    },
    {
      title: "Overdue",
      value: summary?.overdueTasks ?? 0,
      icon: AlertCircle,
      color: "red"
    },
    {
      title: "My Tasks",
      value: summary?.myTasks ?? 0,
      icon: ClipboardList,
      color: "blue"
    }
  ];

  return (
    <div className="dashboard-content">

      {/* Welcome banner */}
      <section className="dashboard-welcome">
        <div className="welcome-content">
          <span className="dashboard-eyebrow">
            YOUR WORKSPACE
          </span>

          <h1>Dashboard</h1>

          <p>
            Plan smarter, collaborate better, and keep your projects moving.
          </p>
        </div>

        <button
          className="btn-primary dashboard-create-btn"
          onClick={() => setShowCreateForm(true)}
        >
          <Plus size={17} />
          Create Project
        </button>
      </section>

      {/* Create Project Modal */}
      {showCreateForm && (
        <div
          className="dashboard-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowCreateForm(false);
            }
          }}
        >
          <section
            className="create-project-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-project-title"
            aria-describedby="create-project-description"
          >
            <div className="create-project-modal-header">
              <div className="create-project-modal-heading">
                <div className="create-project-modal-icon">
                  <FolderKanban size={20} />
                </div>

                <div>
                  <span className="create-project-modal-eyebrow">
                    WORKSPACE
                  </span>
                  <h3 id="create-project-title">Create a project</h3>
                  <p id="create-project-description">
                    Set up a new workspace for your team.
                  </p>
                </div>
              </div>

              <button
                type="button"
                className="close-button"
                onClick={() => setShowCreateForm(false)}
                aria-label="Close create project form"
              >
                <X size={18} />
              </button>
            </div>

            <CreateProjectForm
              onSuccess={handleProjectCreated}
              onCancel={() => setShowCreateForm(false)}
            />
          </section>
        </div>
      )}

      {/* Summary Cards */}
      <section className="dashboard-summary-section">
        <div className="section-heading">
          <h2>Overview</h2>
          <p>Your workspace at a glance</p>
        </div>

        <div className="summary-grid">
          {summaryCards.map((card) => {
            const Icon = card.icon;

            return (
              <div
                className={`summary-card ${card.color}`}
                key={card.title}
              >
                <div className={`summary-icon ${card.color}`}>
                  <Icon size={21} />
                </div>

                <div className="summary-card-content">
                  <p>{card.title}</p>
                  <h2>
                    {dashboardLoading ? "—" : card.value}
                  </h2>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Charts */}
      <section className="dashboard-charts-grid">

        {/* Task Status */}
        <div className="dashboard-panel">
          <div className="panel-heading">
            <div>
              <h3>Task Status</h3>
              <p>Distribution of tasks by status</p>
            </div>
          </div>

          {dashboardLoading ? (
            <p className="dashboard-message">Loading chart...</p>
          ) : summary?.taskStatusDistribution.length ? (
            <>
              <div className="chart-container">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={summary.taskStatusDistribution}
                      dataKey="count"
                      nameKey="status"
                      cx="50%"
                      cy="50%"
                      innerRadius={58}
                      outerRadius={90}
                      paddingAngle={3}
                    >
                      {summary.taskStatusDistribution.map((item) => (
                        <Cell
                          key={item.status}
                          fill={STATUS_COLORS[item.status] ?? "#A78BFA"}
                        />
                      ))}
                    </Pie>

                    <Tooltip
                      formatter={(value) => [value, "Tasks"]}
                      labelFormatter={(label) =>
                        formatStatus(String(label))
                      }
                    />
                  </PieChart>
                </ResponsiveContainer>

                <div className="chart-total" aria-hidden="true">
                  <strong>
                    {summary.taskStatusDistribution.reduce(
                      (total, item) => total + item.count,
                      0
                    )}
                  </strong>
                  <span>Tasks</span>
                </div>
              </div>

              <div className="chart-legend">
                {summary.taskStatusDistribution.map((item) => (
                  <div key={item.status}>
                    <span
                      className="legend-dot"
                      style={{
                        backgroundColor:
                          STATUS_COLORS[item.status] ?? "#A78BFA"
                      }}
                    />
                    <span>{formatStatus(item.status)}</span>
                    <strong>{item.count}</strong>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="dashboard-message">
              No task data available yet.
            </p>
          )}
        </div>

        {/* Task Priorities */}
        <div className="dashboard-panel">
          <div className="panel-heading">
            <div>
              <h3>Task Priorities</h3>
              <p>Tasks grouped by priority</p>
            </div>
          </div>

          {dashboardLoading ? (
            <p className="dashboard-message">Loading chart...</p>
          ) : summary?.taskPriorityDistribution.length ? (
            <div className="priority-chart">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={summary.taskPriorityDistribution}
                  margin={{ top: 10, right: 10, left: -20, bottom: 5 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#EAE7F4"
                  />

                  <XAxis
                    dataKey="priority"
                    tickFormatter={formatStatus}
                    tick={{ fontSize: 11, fill: "#77748E" }}
                    axisLine={false}
                    tickLine={false}
                  />

                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: "#77748E" }}
                    axisLine={false}
                    tickLine={false}
                  />

                  <Tooltip
                    formatter={(value) => [value, "Tasks"]}
                    labelFormatter={(label) => String(label)}
                  />

                  <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                    {summary.taskPriorityDistribution.map((item) => (
                      <Cell
                        key={item.priority}
                        fill={PRIORITY_COLORS[item.priority] ?? "#A78BFA"}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="dashboard-message">
              No priority data available yet.
            </p>
          )}
        </div>
      </section>

      {/* Project Progress and Upcoming Tasks */}
      <div className="dashboard-details-grid">

        {/* Project Progress */}
        <section className="dashboard-panel project-progress-panel">
          <div className="panel-heading">
            <div>
              <h3>Project Progress</h3>
              <p>Completion status across your projects</p>
            </div>
          </div>

          {dashboardLoading ? (
            <p className="dashboard-message">
              Loading project progress...
            </p>
          ) : summary?.projectProgress.length ? (
            <div className="progress-list">
              {summary.projectProgress.map((project) => (
                <div className="progress-item" key={project.projectId}>
                  <div className="progress-info">
                    <strong>{project.projectName}</strong>
                    <span>{project.completionPercentage}%</span>
                  </div>

                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.max(0, project.completionPercentage)
                        )}%`
                      }}
                    />
                  </div>

                  <p>
                    {project.completedTasks} of {project.totalTasks} tasks
                    completed
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="dashboard-message">
              Create a project and add tasks to see progress.
            </p>
          )}
        </section>

        {/* Upcoming Tasks */}
        <section className="dashboard-panel upcoming-panel">
          <div className="panel-heading">
            <div>
              <h3>Upcoming Deadlines</h3>
              <p>Your next tasks that need attention</p>
            </div>
          </div>

          {dashboardLoading ? (
            <p className="dashboard-message">
              Loading upcoming tasks...
            </p>
          ) : summary?.upcomingTasks.length ? (
            <div className="upcoming-list">
              {summary.upcomingTasks.map((task) => (
                <div className="upcoming-task" key={task.taskId}>
                  <div className="upcoming-task-main">
                    <div className="upcoming-task-icon">
                      <CalendarDays size={18} />
                    </div>

                    <div>
                      <strong>{task.title}</strong>
                      <p>{task.projectName}</p>
                    </div>
                  </div>

                  <div className="upcoming-task-meta">
                    <span
                      className={`priority-label ${task.priority.toLowerCase()}`}
                    >
                      {task.priority}
                    </span>

                    <span className="upcoming-date">
                      {formatDate(task.dueDateUtc)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="dashboard-message">
              No upcoming deadlines.
            </p>
          )}
        </section>
      </div>

      {/* Projects */}
      <section className="projects-section">
        <div className="projects-heading">
          <div>
            <h2>Your Projects</h2>
            <p>Projects you own or collaborate on</p>
          </div>

          <button
            className="text-button"
            onClick={() => setShowCreateForm(true)}
          >
            <Plus size={16} />
            New Project
          </button>
        </div>

        {loading ? (
          <p className="dashboard-message">Loading projects...</p>
        ) : projects.length === 0 ? (
          <div className="empty-projects">
            <div className="empty-project-icon">
              <FolderKanban size={35} />
            </div>

            <h3>No projects yet</h3>
            <p>
              Create your first project to start collaborating.
            </p>

            <button
              className="btn-primary"
              onClick={() => setShowCreateForm(true)}
            >
              <Plus size={16} />
              Create Project
            </button>
          </div>
        ) : (
          <div className="projects-grid">
            {projects.map((project) => (
              <div
                className="project-card"
                key={project.id}
                onClick={() => navigate(`/projects/${project.id}`)}
              >
                <div className="project-card-header">
                  <div className="project-icon">
                    <FolderKanban size={20} />
                  </div>

                  <ArrowRight size={18} className="project-arrow" />
                </div>

                <h3>{project.name}</h3>

                <p>
                  {project.description || "No description provided."}
                </p>

                <div className="project-card-footer">
                  <span>Created</span>
                  <span>{formatDate(project.createdAtUtc)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

    </div>
  );
};

export default DashboardPage;
