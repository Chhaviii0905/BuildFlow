
import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Users, UserPlus, Mail, ShieldCheck, RefreshCw, CheckCircle2, AlertCircle } from "lucide-react";

import { addProjectMember,  getProjectMembers } from "../../../services/projectMemberService";
import { ProjectRole, type ProjectMember } from "../../../types/projectMember";

import "./ProjectTeamMembers.css";

interface ProjectTeamMembersProps {
    projectId: string;
    members: ProjectMember[];
    loading: boolean;
    onMembersChanged: () => Promise<void>;
}

function getErrorMessage(err: unknown, fallback: string) {
  const apiError = err as {
    response?: { data?: { message?: string } };
    message?: string;
  };

  return (
    apiError.response?.data?.message ||
    apiError.message ||
    fallback
  );
}

function getInitials(fullName: string) {
  return fullName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

function ProjectTeamMembers({ projectId, members, loading, onMembersChanged }: ProjectTeamMembersProps) {
  const [submitting, setSubmitting] = useState(false);

  const [email, setEmail] = useState("");
  const [role, setRole] = useState<ProjectRole>(ProjectRole.Member);

  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const handleAddMember = async (
    event: FormEvent<HTMLFormElement>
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
      setSuccessMessage("Team member added successfully.");

      await onMembersChanged();
    } catch (err: unknown) {
      setError(
        getErrorMessage(
          err,
          "Something went wrong while adding the member."
        )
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
        <div className="team-heading">
          <div className="team-heading-icon">
            <Users size={20} />
          </div>

          <div>
            <h2>Team Members</h2>
            <p>Manage the people collaborating on this project.</p>
          </div>
        </div>

        <span className="team-count">
          {members.length}
          <span>{members.length === 1 ? "Member" : "Members"}</span>
        </span>
      </div>

      {error && (
        <div className="team-message team-error">
          <AlertCircle size={17} />
          <span>{error}</span>
        </div>
      )}

      {successMessage && (
        <div className="team-message team-success">
          <CheckCircle2 size={17} />
          <span>{successMessage}</span>
        </div>
      )}

      <div className="add-member-card">
        <div className="add-member-heading">
          <div className="add-member-icon">
            <UserPlus size={19} />
          </div>

          <div>
            <h3>Add a team member</h3>
            <p>Invite an existing BuildFlow user to collaborate.</p>
          </div>
        </div>

        <form onSubmit={handleAddMember}>
          <div className="add-member-fields">
            <div className="member-input-group">
              <label htmlFor="memberEmail">Email address</label>

              <div className="member-input-wrapper">
                <Mail size={17} />

                <input
                  id="memberEmail"
                  type="email"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  disabled={submitting}
                  required
                />
              </div>
            </div>

            <div className="member-input-group">
              <label htmlFor="memberRole">Project role</label>

              <div className="member-select-wrapper">
                <ShieldCheck size={17} />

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
            </div>

            <button
              type="submit"
              className="add-member-button"
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <RefreshCw size={16} className="button-spinner" />
                  Adding...
                </>
              ) : (
                <>
                  <UserPlus size={16} />
                  Add member
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      <div className="team-list-heading">
        <h3>People in this project</h3>
        {!loading && (
          <span>{members.length} total</span>
        )}
      </div>

      <div className="team-members-list">
        {loading ? (
          <div className="team-loading">
            <RefreshCw size={18} className="button-spinner" />
            Loading team members...
          </div>
        ) : members.length === 0 ? (
          <div className="team-empty-state">
            <div className="team-empty-icon">
              <Users size={24} />
            </div>
            <h4>No team members yet</h4>
            <p>Add someone using their registered email address.</p>
          </div>
        ) : (
          members.map((member) => (
            <div className="team-member-card" key={member.id}>
              <div className="member-avatar">
                {getInitials(member.fullName)}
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
