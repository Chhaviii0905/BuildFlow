
import type { ReactNode } from "react";
import {
    Layers3,
    FolderKanban,
    CircleCheck,
    Users,
    Plus,
    MoreHorizontal
} from "lucide-react";

import "./AuthLayout.css";

interface AuthLayoutProps {
    children: ReactNode;
}

function AuthLayout({ children }: AuthLayoutProps) {
    return (
        <div className="auth-page">
            <div className="auth-card">
                <aside className="auth-brand-panel">
                    <div className="auth-brand-top">
                        <div className="auth-logo-icon">
                            <Layers3 size={22} />
                        </div>
                        <span>BuildFlow</span>
                    </div>

                    <div className="auth-brand-message">
                        <span className="auth-eyebrow">
                            YOUR TEAM. YOUR WORKSPACE.
                        </span>

                        <h1>
                            Make progress,
                            <span> together.</span>
                        </h1>

                        <p>
                            Everything your team needs to plan work,
                            stay organized and deliver great results.
                        </p>
                    </div>

                    <div className="auth-preview">
                        <div className="preview-topbar">
                            <div className="preview-project-name">
                                <FolderKanban size={15} />
                                <span>Website Redesign</span>
                            </div>

                            <MoreHorizontal size={18} />
                        </div>

                        <div className="preview-project-info">
                            <div>
                                <strong>Project overview</strong>
                                <span>Keep your work moving</span>
                            </div>

                            <div className="preview-progress">
                                <CircleCheck size={15} />
                                <span>68%</span>
                            </div>
                        </div>

                        <div className="preview-progress-track">
                            <div />
                        </div>

                        <div className="preview-task-heading">
                            <span>YOUR TASKS</span>
                            <button type="button" aria-label="Add task">
                                <Plus size={14} />
                            </button>
                        </div>

                        <div className="preview-task">
                            <span className="preview-task-dot purple" />
                            <span>Design landing page</span>
                            <small>In progress</small>
                        </div>

                        <div className="preview-task">
                            <span className="preview-task-dot green" />
                            <span>Review API integration</span>
                            <small>Completed</small>
                        </div>

                        <div className="preview-task">
                            <span className="preview-task-dot orange" />
                            <span>Prepare project demo</span>
                            <small>To do</small>
                        </div>

                        <div className="preview-team">
                            <div className="preview-avatars">
                                <span>A</span>
                                <span>J</span>
                                <span>M</span>
                            </div>
                            <span><Users size={13} /> Team collaboration</span>
                        </div>
                    </div>

                    <div className="auth-brand-footer">
                        A better way to work, together.
                    </div>
                </aside>

                <main className="auth-form-panel">
                    <div className="auth-form-content">
                        {children}
                    </div>
                </main>
            </div>
        </div>
    );
}

export default AuthLayout;
