import { useCallback, useEffect, useState } from "react";

import {
  addProjectMember,
  getProjectMembers
} from "../../../services/projectMemberService";

import {
  ProjectRole,
  type ProjectMember
} from "../../../types/projectMember";

import "./ProjectTeamMembers.css";

interface ProjectTeamMembersProps {
  projectId: string;
}

function ProjectTeamMembers({
  projectId
}: ProjectTeamMembersProps) {
  const [members, setMembers] = useState<ProjectMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [email, setEmail] = useState("");
  const [role, setRole] = useState<ProjectRole>(ProjectRole.Member);

  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const fetchMembers = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getProjectMembers(projectId);

      if (!response.success || !response.data) {
        throw new Error(
          response.message || "Unable to fetch project members."
        );
      }

      setMembers(response.data);
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
        err.message ||
        "Something went wrong while fetching members."
      );
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    fetchMembers();
  }, [fetchMembers]);

  const handleAddMember = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    setError("");
    setSuccessMessage("");

    if (!email.trim()) {
      setError("Please enter an email address.");
      return;
    }

    try {
      setSubmitting(true);

      const response = await addProjectMember(projectId, {
        email: email.trim(),
        role
      });

      if (!response.success || !response.data) {
        throw new Error(
          response.message || "Unable to add project member."
        );
      }

      setEmail("");
      setRole(ProjectRole.Member);
      setSuccessMessage("Member added successfully.");

      // Refresh the team list after adding a member.
      await fetchMembers();
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
        err.message ||
        "Something went wrong while adding the member."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const getRoleName = (memberRole: ProjectRole) => {
    switch (memberRole) {
      case ProjectRole.Admin:
        return "Admin";
      case ProjectRole.Member:
        return "Member";
      case ProjectRole.Viewer:
        return "Viewer";
      default:
        return "Unknown";
    }
  };

  return (
    <section className="project-team-section">
      <div className="team-section-header">
        <div>
          <h2>Team Members</h2>
          <p>
            Manage the people collaborating on this project.
          </p>
        </div>

        <span className="team-count">
          {members.length} {members.length === 1 ? "Member" : "Members"}
        </span>
      </div>

      {error && (
        <div className="team-message team-error">
          {error}
        </div>
      )}

      {successMessage && (
        <div className="team-message team-success">
          {successMessage}
        </div>
      )}

      <div className="add-member-card">
        <h3>Add a team member</h3>

        <form onSubmit={handleAddMember}>
          <div className="add-member-fields">
            <div className="member-input-group">
              <label htmlFor="memberEmail">
                Email address
              </label>

              <input
                id="memberEmail"
                type="email"
                placeholder="Enter registered user's email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                disabled={submitting}
              />
            </div>

            <div className="member-input-group">
              <label htmlFor="memberRole">
                Role
              </label>

              <select
                id="memberRole"
                value={role}
                onChange={(event) =>
                  setRole(Number(event.target.value) as ProjectRole)
                }
                disabled={submitting}
              >
                <option value={ProjectRole.Member}>Member</option>
                <option value={ProjectRole.Viewer}>Viewer</option>
              </select>
            </div>

            <button
              type="submit"
              className="add-member-button"
              disabled={submitting}
            >
              {submitting ? "Adding..." : "Add Member"}
            </button>
          </div>
        </form>
      </div>

      <div className="team-members-list">
        {loading ? (
          <p className="team-empty-message">
            Loading team members...
          </p>
        ) : members.length === 0 ? (
          <p className="team-empty-message">
            No team members found.
          </p>
        ) : (
          members.map((member) => (
            <div className="team-member-card" key={member.id}>
              <div className="member-avatar">
                {member.fullName.charAt(0).toUpperCase()}
              </div>

              <div className="member-info">
                <h4>{member.fullName}</h4>
                <p>{member.email}</p>
              </div>

              <span
                className={`member-role role-${getRoleName(member.role).toLowerCase()}`}
              >
                {getRoleName(member.role)}
              </span>
            </div>
          ))
        )}
      </div>
    </section>
  );
}

export default ProjectTeamMembers;