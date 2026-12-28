
import { useState } from "react";
import type { FormEvent } from "react";
import {
  X,
  Plus,
  Pencil,
  CalendarDays,
  Flag,
  UserRound,
  AlignLeft,
  Sparkles
} from "lucide-react";

import { createTask, updateTask } from "../../../services/taskService";

import { TaskPriority } from "../../../types/task";
import type { TaskResponse } from "../../../types/task";
import type { ProjectMember } from "../../../types/projectMember";

import "./ProjectTaskModal.css";
import { formatDateForInput } from "../../../utils/dateUtils";
import { showError, showToast } from "../../../utils/swal";

interface ProjectTaskModalProps {
  projectId: string;
  members: ProjectMember[];
  task?: TaskResponse;
  onClose: () => void;
  onTaskCreated: (task: TaskResponse) => void;
  onTaskUpdated?: (task: TaskResponse) => void;
}

function ProjectTaskModal({
  projectId,
  members,
  task,
  onClose,
  onTaskCreated,
  onTaskUpdated
}: ProjectTaskModalProps) {
  const isEditMode = Boolean(task);

  const [title, setTitle] = useState(task?.title ?? "");
  const [description, setDescription] = useState(task?.description ?? "");
  const [assignedToUserId, setAssignedToUserId] = useState(
    task?.assignedToUserId ?? ""
  );

  const [priority, setPriority] = useState<TaskPriority>(
    task?.priority ?? TaskPriority.Medium
  );

  const [dueDate, setDueDate] = useState(
    formatDateForInput(task?.dueDateUtc)
  );

  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (title.trim().length < 3) {
      showError(
        "Invalid task title",
        "Task title must contain at least 3 characters."
      );
      return;
    }

    try {
      setSubmitting(true);

      const payload = {
        title: title.trim(),
        description: description.trim(),
        assignedToUserId: assignedToUserId || null,
        priority,
        dueDateUtc: dueDate
          ? `${dueDate}T00:00:00.000Z`
          : null
      };

      if (isEditMode && task) {
        const updatedTask = await updateTask(task.id, payload);
        onTaskUpdated?.(updatedTask);
      } else {
        const createdTask = await createTask({
          projectId,
          ...payload
        });

        onTaskCreated(createdTask);
      }

      showToast(
        isEditMode
          ? "Task updated successfully."
          : "Task created successfully."
      );

      onClose();
    } catch (err: unknown) {
      const apiError = err as {
        response?: { data?: { message?: string } };
        message?: string;
      };

      showError(
        isEditMode ? "Unable to update task" : "Unable to create task",
        apiError.response?.data?.message ||
          apiError.message ||
          `Unable to ${isEditMode ? "update" : "create"} task. Please try again.`
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="task-modal-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !submitting) {
          onClose();
        }
      }}
    >
      <div
        className="task-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-modal-title"
      >
        <div className="task-modal-header">
          <div className="task-modal-heading">
            <div className="task-modal-icon">
              {isEditMode ? <Pencil size={19} /> : <Sparkles size={19} />}
            </div>

            <div>
              <span className="task-modal-eyebrow">
                PROJECT WORKSPACE
              </span>

              <h2 id="task-modal-title">
                {isEditMode ? "Edit task" : "Create a task"}
              </h2>

              <p>
                {isEditMode
                  ? "Update task details and assignments."
                  : "Add a new task and assign it to your team."}
              </p>
            </div>
          </div>

          <button
            type="button"
            className="task-modal-close"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close modal"
          >
            <X size={19} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="task-modal-body">
            <div className="task-form-group">
              <label htmlFor="taskTitle">
                Task title <span>*</span>
              </label>

              <input
                id="taskTitle"
                type="text"
                placeholder="e.g. Design the dashboard"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                maxLength={150}
                minLength={3}
                required
                disabled={submitting}
                autoFocus
              />

              <small>Keep it short and descriptive.</small>
            </div>

            <div className="task-form-group">
              <label htmlFor="taskDescription">
                <AlignLeft size={15} />
                Description
              </label>

              <textarea
                id="taskDescription"
                placeholder="Describe what needs to be done..."
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                maxLength={2000}
                rows={4}
                disabled={submitting}
              />
            </div>

            <div className="task-form-row">
              <div className="task-form-group">
                <label htmlFor="taskAssignee">
                  <UserRound size={15} />
                  Assign to
                </label>

                <select
                  id="taskAssignee"
                  value={assignedToUserId}
                  onChange={(event) =>
                    setAssignedToUserId(event.target.value)
                  }
                  disabled={submitting}
                >
                  <option value="">Unassigned</option>

                  {members.map((member) => (
                    <option key={member.id} value={member.userId}>
                      {member.fullName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="task-form-group">
                <label htmlFor="taskPriority">
                  <Flag size={15} />
                  Priority
                </label>

                <select
                  id="taskPriority"
                  value={priority}
                  onChange={(event) =>
                    setPriority(Number(event.target.value) as TaskPriority)
                  }
                  disabled={submitting}
                >
                  <option value={TaskPriority.Low}>Low</option>
                  <option value={TaskPriority.Medium}>Medium</option>
                  <option value={TaskPriority.High}>High</option>
                  <option value={TaskPriority.Critical}>Critical</option>
                </select>
              </div>
            </div>

            <div className="task-form-group">
              <label htmlFor="taskDueDate">
                <CalendarDays size={15} />
                Due date
              </label>

              <input
                id="taskDueDate"
                type="date"
                value={dueDate}
                onChange={(event) => setDueDate(event.target.value)}
                disabled={submitting}
              />
            </div>
          </div>

          <div className="task-modal-footer">
            <button
              type="button"
              className="task-modal-cancel"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="task-modal-submit"
              disabled={submitting}
            >
              {submitting ? (
                isEditMode ? "Saving..." : "Creating..."
              ) : (
                <>
                  {isEditMode ? (
                    <Pencil size={16} />
                  ) : (
                    <Plus size={17} />
                  )}

                  {isEditMode ? "Save changes" : "Create task"}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ProjectTaskModal;
