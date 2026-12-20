
import { Outlet, useNavigate } from "react-router-dom";
import { Layers3, LogOut, LayoutDashboard } from "lucide-react";

import { useAuth } from "../context/AuthContext";
import NotificationBell from "../components/common/NotificationBell";

import "./DashboardLayout.css";

function DashboardLayout() {
    const { auth, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate("/login", { replace: true });
    };

    const fullName = auth?.user.fullName ?? "User";
    const initials = fullName
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0].toUpperCase())
        .join("");

    return (
        <div className="dashboard-container">
            <header className="dashboard-header">
                <div className="dashboard-header-inner">
                    <div className="dashboard-brand">
                        <div className="dashboard-brand-icon">
                            <Layers3 size={22} />
                        </div>

                        <div className="dashboard-brand-text">
                            <h1>BuildFlow</h1>
                            <span>Project workspace</span>
                        </div>
                    </div>

                    <nav className="dashboard-nav">
                        <button
                            type="button"
                            className="dashboard-nav-link active"
                            onClick={() => navigate("/dashboard")}
                        >
                            <LayoutDashboard size={16} />
                            <span>Workspace</span>
                        </button>
                    </nav>

                    <div className="dashboard-user-section">
                        <NotificationBell />

                        <div className="dashboard-user-divider" />

                        <div className="dashboard-user-profile">
                            <div className="dashboard-user-avatar">
                                {initials || "U"}
                            </div>

                            <div className="dashboard-user-details">
                                <strong>{fullName}</strong>
                                <span>Workspace member</span>
                            </div>
                        </div>

                        <button
                            type="button"
                            className="dashboard-logout-button"
                            onClick={handleLogout}
                            title="Sign out"
                            aria-label="Sign out"
                        >
                            <LogOut size={17} />
                        </button>
                    </div>
                </div>
            </header>

            <Outlet />
        </div>
    );
}

export default DashboardLayout;
