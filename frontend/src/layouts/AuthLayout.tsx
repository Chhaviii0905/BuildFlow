
import type { ReactNode } from "react";
import "./AuthLayout.css";

interface AuthLayoutProps {
  children: ReactNode;
}

function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <div className="auth-container">
      <div className="auth-brand-panel">
        <div className="brand-content">
          <h1>BuildFlow</h1>
          <h2>Bring your team's work together.</h2>
          <p>
            Plan projects, organize tasks, collaborate with
            your team, and keep everything moving forward.
          </p>
        </div>

        <div className="brand-footer">
          © 2026 BuildFlow. All rights reserved.
        </div>
      </div>

      <div className="auth-form-panel">
        <div className="auth-form-content">
          {children}
        </div>
      </div>
    </div>
  );
}

export default AuthLayout;
