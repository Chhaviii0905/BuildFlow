
import { useEffect, useMemo, useState } from "react";
import {
    AlertCircle,
    CalendarDays,
    CheckCircle2,
    Circle,
    Clock3,
    ListTodo,
    RefreshCw,
    UserRound,
    Plus,
    Pencil,
    Trash2,
    Search,
    X,
    MessageCircle
} from "lucide-react";

import {
    deleteTask,
    getProjectTasks,
    updateTaskStatus
} from "../../../services/taskService";

import { TaskPriority, TaskStatus } from "../../../types/task";
import type { TaskResponse } from "../../../types/task";
import type { TaskFilters } from "../../../services/taskService";
import type { ProjectMember } from "../../../types/projectMember";

import TaskComments from "./TaskComments";
import ProjectTaskModal from "./ProjectTaskModal";

import { formatDate } from "../../../utils/dateUtils";
import { useAuth } from "../../../context/AuthContext";
import { confirmAction, showError, showToast } from "../../../utils/swal";

import "./ProjectTasks.css";

interface ProjectTasksProps {
    projectId: string;
    ownerId: string;
    members: ProjectMember[];
}

const statusLabels: Record<TaskStatus, string> = {
    [TaskStatus.Todo]: "To Do",
    [TaskStatus.InProgress]: "In Progress",
    [TaskStatus.InReview]: "In Review",
    [TaskStatus.Completed]: "Completed"
};

const priorityLabels: Record<TaskPriority, string> = {
    [TaskPriority.Low]: "Low",
    [TaskPriority.Medium]: "Medium",
    [TaskPriority.High]: "High",
    [TaskPriority.Critical]: "Critical"
};

const getErrorMessage = (err: unknown) => {
    const apiError = err as {
        response?: { data?: { message?: string } };
        message?: string;
    };

    return (
        apiError.response?.data?.message ||
        apiError.message ||
        "Unable to load project tasks."
    );
};

function ProjectTasks({ projectId, ownerId, members }: ProjectTasksProps) {
    const { auth } = useAuth();
    const isProjectOwner = auth?.user.id === ownerId;

    const [tasks, setTasks] = useState<TaskResponse[]>([]);
    const [allTasks, setAllTasks] = useState<TaskResponse[]>([]);

    const [loading, setLoading] = useState(true);
    const [filterLoading, setFilterLoading] = useState(false);
    const [retryCount, setRetryCount] = useState(0);

    const [search, setSearch] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("");
    const [priorityFilter, setPriorityFilter] = useState("");
    const [assigneeFilter, setAssigneeFilter] = useState("");

    const [showCreateModal, setShowCreateModal] = useState(false);
    const [selectedTask, setSelectedTask] = useState<TaskResponse | null>(null);
    const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);

    const [expandedCommentsTaskId, setExpandedCommentsTaskId] =
        useState<string | null>(null);

    const filters: TaskFilters = useMemo(() => ({
        ...(debouncedSearch.trim() && { search: debouncedSearch.trim() }),
        ...(statusFilter && { status: Number(statusFilter) as TaskStatus }),
        ...(priorityFilter && { priority: Number(priorityFilter) as TaskPriority }),
        ...(assigneeFilter && { assignedToUserId: assigneeFilter })
    }), [debouncedSearch, statusFilter, priorityFilter, assigneeFilter]);

    const hasActiveFilters = Object.keys(filters).length > 0;

    // Debounce title search.
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(search);
        }, 350);

        return () => clearTimeout(timer);
    }, [search]);

    // Load all tasks for summary counts.
    useEffect(() => {
        let cancelled = false;

        const fetchAllTasks = async () => {
            try {
                setLoading(true);

                const response = await getProjectTasks(projectId);

                if (!cancelled) {
                    setAllTasks(response);

                    if (!hasActiveFilters) {
                        setTasks(response);
                    }
                }
            } catch (err: unknown) {
                if (!cancelled) {
                    showError("Unable to load tasks", getErrorMessage(err));
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        fetchAllTasks();

        return () => {
            cancelled = true;
        };
    }, [projectId, retryCount]);

    // Fetch filtered tasks from the backend.
    useEffect(() => {
        let cancelled = false;

        const fetchFilteredTasks = async () => {
            if (!hasActiveFilters) {
                setTasks(allTasks);
                return;
            }

            try {
                setFilterLoading(true);

                const response = await getProjectTasks(projectId, filters);

                if (!cancelled) {
                    setTasks(response);
                }
            } catch (err: unknown) {
                if (!cancelled) {
                    showError("Unable to filter tasks", getErrorMessage(err));
                }
            } finally {
                if (!cancelled) {
                    setFilterLoading(false);
                }
            }
        };

        fetchFilteredTasks();

        return () => {
            cancelled = true;
        };
    }, [projectId, filters, hasActiveFilters, retryCount]);

    const clearFilters = () => {
        setSearch("");
        setDebouncedSearch("");
        setStatusFilter("");
        setPriorityFilter("");
        setAssigneeFilter("");
    };

    const taskCounts = useMemo(() => ({
        total: allTasks.length,
        todo: allTasks.filter(task => task.status === TaskStatus.Todo).length,
        inProgress: allTasks.filter(task => task.status === TaskStatus.InProgress).length,
        inReview: allTasks.filter(task => task.status === TaskStatus.InReview).length,
        completed: allTasks.filter(task => task.status === TaskStatus.Completed).length
    }), [allTasks]);

    const summaryCards = [
        {
            label: "To Do",
            count: taskCounts.todo,
            icon: Circle,
            className: "summary-todo"
        },
        {
            label: "In Progress",
            count: taskCounts.inProgress,
            icon: Clock3,
            className: "summary-progress"
        },
        {
            label: "In Review",
            count: taskCounts.inReview,
            icon: AlertCircle,
            className: "summary-review"
        },
        {
            label: "Completed",
            count: taskCounts.completed,
            icon: CheckCircle2,
            className: "summary-completed"
        }
    ];

    const handleTaskCreated = () => {
        setShowCreateModal(false);
        setRetryCount(count => count + 1);
    };

    const handleTaskUpdated = () => {
        setSelectedTask(null);
        setRetryCount(count => count + 1);
    };

    const handleDeleteTask = async (task: TaskResponse) => {
        const result = await confirmAction(
            "Delete task?",
            `Are you sure you want to delete "${task.title}"?`,
            "Yes, delete it",
            "#dc3545"
        );

        if (!result.isConfirmed) return;

        try {
            await deleteTask(task.id);
            setRetryCount(count => count + 1);
            showToast("Task deleted successfully.");
        } catch (err: unknown) {
            showError("Unable to delete task", getErrorMessage(err));
        }
    };

    const handleStatusChange = async (
        taskId: string,
        newStatus: TaskStatus
    ) => {
        try {
            setUpdatingTaskId(taskId);

            await updateTaskStatus(taskId, { status: newStatus });

            setRetryCount(count => count + 1);
            showToast("Task status updated successfully.");
        } catch (err: unknown) {
            showError("Unable to update task status", getErrorMessage(err));
        } finally {
            setUpdatingTaskId(null);
        }
    };

    return (
        <section className="project-tasks-section">
            {/* Section heading */}
            <div className="tasks-section-heading">
                <div>
                    <span className="tasks-eyebrow">PROJECT WORKSPACE</span>
                    <h2>Tasks</h2>
                    <p>Track work and monitor progress across your project.</p>
                </div>

                <button
                    type="button"
                    className="tasks-create-button"
                    onClick={() => setShowCreateModal(true)}
                >
                    <Plus size={17} />
                    Create task
                </button>
            </div>

            {loading ? (
                <div className="tasks-state">
                    <RefreshCw className="tasks-spinner" size={20} />
                    <span>Loading tasks...</span>
                </div>
            ) : (
                <>
                    {/* Task summary */}
                    <div className="task-summary-grid">
                        {summaryCards.map(card => {
                            const Icon = card.icon;

                            return (
                                <div
                                    className={`task-summary-card ${card.className}`}
                                    key={card.label}
                                >
                                    <div className={`task-summary-icon ${card.className}`}>
                                        <Icon size={19} />
                                    </div>

                                    <div className="task-summary-content">
                                        <strong>{card.count}</strong>
                                        <span>{card.label}</span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* Task list */}
                    <div className="tasks-list-card">
                        <div className="tasks-list-heading">
                            <div>
                                <h3>All tasks</h3>
                                <p>
                                    Manage and follow up on your project's work.
                                </p>
                            </div>

                            <span className="tasks-total-label">
                                {taskCounts.total} total
                            </span>
                        </div>

                        {/* Filters */}
                        <div className="tasks-filter-bar">
                            <div className="tasks-search">
                                <Search size={16} />

                                <input
                                    type="text"
                                    placeholder="Search tasks..."
                                    value={search}
                                    onChange={event => setSearch(event.target.value)}
                                    aria-label="Search tasks"
                                />
                            </div>

                            <select
                                value={statusFilter}
                                onChange={event => setStatusFilter(event.target.value)}
                                aria-label="Filter by status"
                            >
                                <option value="">All statuses</option>
                                {Object.entries(statusLabels).map(([value, label]) => (
                                    <option key={value} value={value}>
                                        {label}
                                    </option>
                                ))}
                            </select>

                            <select
                                value={priorityFilter}
                                onChange={event => setPriorityFilter(event.target.value)}
                                aria-label="Filter by priority"
                            >
                                <option value="">All priorities</option>
                                {Object.entries(priorityLabels).map(([value, label]) => (
                                    <option key={value} value={value}>
                                        {label}
                                    </option>
                                ))}
                            </select>

                            <select
                                value={assigneeFilter}
                                onChange={event => setAssigneeFilter(event.target.value)}
                                aria-label="Filter by assignee"
                            >
                                <option value="">All assignees</option>
                                <option value="unassigned">Unassigned</option>

                                {members.map(member => (
                                    <option key={member.userId} value={member.userId}>
                                        {member.fullName}
                                    </option>
                                ))}
                            </select>

                            {hasActiveFilters && (
                                <button
                                    type="button"
                                    className="tasks-clear-filters"
                                    onClick={clearFilters}
                                >
                                    <X size={14} />
                                    Clear
                                </button>
                            )}
                        </div>

                        {/* Results */}
                        {filterLoading ? (
                            <div className="tasks-state">
                                <RefreshCw className="tasks-spinner" size={18} />
                                <span>Applying filters...</span>
                            </div>
                        ) : tasks.length === 0 ? (
                            <div className="tasks-empty-state">
                                <div className="tasks-empty-icon">
                                    <ListTodo size={25} />
                                </div>

                                <h3>
                                    {hasActiveFilters
                                        ? "No matching tasks"
                                        : "No tasks yet"}
                                </h3>

                                <p>
                                    {hasActiveFilters
                                        ? "Try changing your filters or clearing them."
                                        : "Tasks created for this project will appear here."}
                                </p>

                                {hasActiveFilters && (
                                    <button
                                        type="button"
                                        className="tasks-empty-clear"
                                        onClick={clearFilters}
                                    >
                                        Clear filters
                                    </button>
                                )}
                            </div>
                        ) : (
                            <div className="tasks-list">
                                {tasks.map(task => (
                                    <article className="task-item" key={task.id}>
                                        <div className="task-item-main">
                                            <div className="task-item-title-row">
                                                <h4>{task.title}</h4>

                                                <select
                                                    className={`task-status-select status-${task.status}`}
                                                    value={task.status}
                                                    disabled={updatingTaskId === task.id}
                                                    onChange={event =>
                                                        handleStatusChange(
                                                            task.id,
                                                            Number(event.target.value) as TaskStatus
                                                        )
                                                    }
                                                    aria-label={`Change status for ${task.title}`}
                                                >
                                                    {Object.entries(statusLabels).map(([value, label]) => (
                                                        <option
                                                            key={value}
                                                            value={Number(value)}
                                                        >
                                                            {label}
                                                        </option>
                                                    ))}
                                                </select>

                                                <button
                                                    type="button"
                                                    className="task-edit-button"
                                                    onClick={() => setSelectedTask(task)}
                                                    title="Edit task"
                                                >
                                                    <Pencil size={14} />
                                                    Edit
                                                </button>

                                                {isProjectOwner && (
                                                    <button
                                                        type="button"
                                                        className="task-delete-button"
                                                        onClick={() => handleDeleteTask(task)}
                                                        title="Delete task"
                                                    >
                                                        <Trash2 size={14} />
                                                        Delete
                                                    </button>
                                                )}
                                            </div>

                                            {task.description && (
                                                <p className="task-description">
                                                    {task.description}
                                                </p>
                                            )}

                                            <div className="task-item-meta">
                                                <span className={`task-priority priority-${task.priority}`}>
                                                    <span className="priority-dot" />
                                                    {priorityLabels[task.priority] ?? "Unknown"}
                                                </span>

                                                <span className="task-assignee">
                                                    <UserRound size={14} />
                                                    {task.assignedToUserName || "Unassigned"}
                                                </span>

                                                {task.dueDateUtc && (
                                                    <span className="task-due-date">
                                                        <CalendarDays size={14} />
                                                        Due {formatDate(task.dueDateUtc)}
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        {/* Comments */}
                                        <div className="task-comments-toggle">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setExpandedCommentsTaskId(
                                                        expandedCommentsTaskId === task.id
                                                            ? null
                                                            : task.id
                                                    )
                                                }
                                                aria-expanded={expandedCommentsTaskId === task.id}
                                            >
                                                <MessageCircle size={15} />

                                                {expandedCommentsTaskId === task.id
                                                    ? "Hide comments"
                                                    : "Comments"}
                                            </button>
                                        </div>

                                        {expandedCommentsTaskId === task.id && (
                                            <TaskComments
                                                taskId={task.id}
                                                currentUserId={auth?.user.id ?? ""}
                                            />
                                        )}
                                    </article>
                                ))}
                            </div>
                        )}
                    </div>
                </>
            )}

            {/* Create task modal */}
            {showCreateModal && (
                <ProjectTaskModal
                    projectId={projectId}
                    members={members}
                    onClose={() => setShowCreateModal(false)}
                    onTaskCreated={handleTaskCreated}
                />
            )}

            {/* Edit task modal */}
            {selectedTask && (
                <ProjectTaskModal
                    projectId={projectId}
                    members={members}
                    task={selectedTask}
                    onClose={() => setSelectedTask(null)}
                    onTaskCreated={handleTaskCreated}
                    onTaskUpdated={handleTaskUpdated}
                />
            )}
        </section>
    );
}

export default ProjectTasks;
