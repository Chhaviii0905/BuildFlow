
import { useEffect, useMemo, useState } from "react";
import { AlertCircle, CalendarDays, CheckCircle2, Circle, Clock3, ListTodo, RefreshCw, UserRound, Plus, Pencil } from "lucide-react";
import { getProjectTasks, updateTaskStatus } from "../../../services/taskService";
import { TaskPriority, TaskStatus } from "../../../types/task";
import type { TaskResponse } from "../../../types/task";
import { getProjectMembers } from "../../../services/projectMemberService";
import type { ProjectMember } from "../../../types/projectMember";
import ProjectTaskModal from "./ProjectTaskModal";

import "./ProjectTasks.css";
import { formatDate } from "../../../utils/dateUtils";

interface ProjectTasksProps {
    projectId: string;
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

function ProjectTasks({ projectId, members }: ProjectTasksProps) {
    const [tasks, setTasks] = useState<TaskResponse[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [retryCount, setRetryCount] = useState(0);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [selectedTask, setSelectedTask] = useState<TaskResponse | null>(null);

    useEffect(() => {
        const fetchTasks = async () => {
            try {
                setLoading(true);
                setError("");

                const response = await getProjectTasks(projectId);
                setTasks(response);
            } catch (err: unknown) {
                setError(getErrorMessage(err));
            } finally {
                setLoading(false);
            }
        };

        fetchTasks();
    }, [projectId, retryCount]);

    const taskCounts = useMemo(() => ({
        total: tasks.length,
        todo: tasks.filter(task => task.status === TaskStatus.Todo).length,
        inProgress: tasks.filter(task => task.status === TaskStatus.InProgress).length,
        inReview: tasks.filter(task => task.status === TaskStatus.InReview).length,
        completed: tasks.filter(task => task.status === TaskStatus.Completed).length
    }), [tasks]);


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

    const handleTaskCreated = (newTask: TaskResponse) => {
        setTasks(currentTasks => [newTask, ...currentTasks]);
    };

    const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);

    const handleTaskUpdated = (updatedTask: TaskResponse) => {
        setTasks(currentTasks =>
            currentTasks.map(task =>
                task.id === updatedTask.id ? updatedTask : task
            )
        );

        setSelectedTask(null);
    };

    const handleStatusChange = async (
        taskId: string,
        newStatus: TaskStatus
    ) => {
        try {
            setUpdatingTaskId(taskId);

            const updatedTask = await updateTaskStatus(taskId, {
                status: newStatus
            });

            setTasks(currentTasks =>
                currentTasks.map(task =>
                    task.id === taskId ? updatedTask : task
                )
            );
        } catch (err: unknown) {
            setError(getErrorMessage(err));
        } finally {
            setUpdatingTaskId(null);
        }
    };


    return (
        <section className="project-tasks-section">
            <div className="tasks-section-heading">
                <div>
                    <h2>Tasks</h2>
                    <p>Track work and monitor progress across your project.</p>
                </div>

                <button
                    className="tasks-create-button"
                    onClick={() => setShowCreateModal(true)}
                >
                    <Plus size={16} />
                    Create task
                </button>
            </div>

            {loading ? (
                <div className="tasks-state">
                    <RefreshCw className="tasks-spinner" size={20} />
                    <span>Loading tasks...</span>
                </div>
            ) : error ? (
                <div className="tasks-state tasks-error-state">
                    <AlertCircle size={21} />
                    <p>{error}</p>
                    <button
                        className="tasks-retry-button"
                        onClick={() => setRetryCount(count => count + 1)}
                    >
                        <RefreshCw size={15} />
                        Try again
                    </button>
                </div>
            ) : (
                <>
                    <div className="task-summary-grid">
                        {summaryCards.map(card => {
                            const Icon = card.icon;

                            return (
                                <div className="task-summary-card" key={card.label}>
                                    <div className={`task-summary-icon ${card.className}`}>
                                        <Icon size={19} />
                                    </div>

                                    <div>
                                        <strong>{card.count}</strong>
                                        <span>{card.label}</span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    <div className="tasks-list-card">
                        <div className="tasks-list-heading">
                            <div>
                                <h3>All tasks</h3>
                                <p>Your project's tasks and their current status.</p>
                            </div>
                        </div>

                        {tasks.length === 0 ? (
                            <div className="tasks-empty-state">
                                <div className="tasks-empty-icon">
                                    <ListTodo size={25} />
                                </div>
                                <h3>No tasks yet</h3>
                                <p>
                                    Tasks created for this project will appear here.
                                </p>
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
                                                >
                                                    {Object.entries(statusLabels).map(([value, label]) => (
                                                        <option key={value} value={Number(value)}>
                                                            {label}
                                                        </option>
                                                    ))}
                                                </select>
                                                <button
                                                    type="button"
                                                    className="task-edit-button"
                                                    onClick={() => setSelectedTask(task)}
                                                    title="Edit task">
                                                    <Pencil size={14} />
                                                    Edit
                                                </button>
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
                                    </article>
                                ))}
                            </div>
                        )}
                    </div>
                </>
            )}
            {showCreateModal && (
                <ProjectTaskModal
                    projectId={projectId}
                    members={members}
                    onClose={() => setShowCreateModal(false)}
                    onTaskCreated={handleTaskCreated}
                />
            )}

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
