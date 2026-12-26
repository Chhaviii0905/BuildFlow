import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import {
    createProjectSchema,
    type CreateProjectFormData
} from "./createProjectSchema";

import { createProject } from "../../services/projectService";
import type { Project } from "../../types/project";
import { showError, showToast } from "../../utils/swal";

interface CreateProjectFormProps {
    onSuccess: (project: Project) => void;
    onCancel: () => void;
}

function CreateProjectForm({ onSuccess, onCancel }: CreateProjectFormProps) {
    const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<CreateProjectFormData>({
        resolver: zodResolver(createProjectSchema),
        defaultValues: {
            name: "",
            description: ""
        }
    });

    const onSubmit = async (data: CreateProjectFormData) => {
        try {
            const response = await createProject(data);

            if (!response.success || !response.data) {
                throw new Error(
                    response.message || "Unable to create project."
                );
            }

            onSuccess(response.data);
            showToast("Project created successfully.");
        } catch (error: unknown) {
            const apiError = error as {
                response?: { data?: { message?: string } };
                message?: string;
            };
            const message =
                apiError.response?.data?.message ||
                apiError.message ||
                "Something went wrong while creating the project.";

            showError("Unable to create project", message);
        }
    };

    return (
        <form
            className="create-project-form"
            onSubmit={handleSubmit(onSubmit)}
        >
            <div className="form-group">
                <label htmlFor="projectName">Project Name</label>

                <input
                    id="projectName"
                    type="text"
                    placeholder="e.g. BuildFlow"
                    autoFocus
                    {...register("name")}
                />

                {errors.name && (
                    <span className="field-error">
                        {errors.name.message}
                    </span>
                )}
            </div>

            <div className="form-group">
                <label htmlFor="projectDescription">
                    Description
                </label>

                <textarea
                    id="projectDescription"
                    rows={4}
                    placeholder="Describe what this project is about..."
                    {...register("description")}
                />

                {errors.description && (
                    <span className="field-error">
                        {errors.description.message}
                    </span>
                )}
            </div>

            <div className="form-actions">
                <button
                    type="button"
                    className="btn-secondary"
                    onClick={onCancel}
                    disabled={isSubmitting}
                >
                    Cancel
                </button>

                <button
                    type="submit"
                    className="btn-primary"
                    disabled={isSubmitting}
                >
                    {isSubmitting ? "Creating..." : "Create Project"}
                </button>
            </div>
        </form>
    );
}

export default CreateProjectForm;