
import { Outlet, useNavigate } from "react-router-dom";
import { LogOut, LayoutDashboard } from "lucide-react";
import { useAuth } from "../context/useAuth";
import { confirmAction } from "../utils/swal";
import NotificationBell from "../components/common/NotificationBell";
import "./DashboardLayout.css";

function DashboardLayout() {
    const { auth, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = async () => {
        const result = await confirmAction(
            "Logout?",
            "Are you sure you want to log out?",
            "Yes, logout"
        );

        if (!result.isConfirmed) return;

        await logout();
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

                    {/* Brand */}
                    <div className="dashboard-brand">
                        <div className="dashboard-brand-icon">
                            <img
                                src="/favicon.svg"
                                alt=""
                                aria-hidden="true"
                            />
                        </div>

                        <div className="dashboard-brand-text">
                            <h1>BuildFlow</h1>
                            <span>Project workspace</span>
                        </div>
                    </div>

                    {/* Main navigation */}
                    <nav
                        className="dashboard-nav"
                        aria-label="Main navigation"
                    >
                        <button
                            type="button"
                            className="dashboard-nav-link active"
                            onClick={() => navigate("/dashboard")}
                        >
                            <LayoutDashboard size={17} />
                            <span>Workspace</span>
                        </button>
                    </nav>

                    {/* User actions */}
                    <div className="dashboard-user-section">
                        <div className="dashboard-notification-wrapper">
                            <NotificationBell />
                        </div>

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

            <main className="dashboard-main">
                <Outlet />
            </main>
        </div>
    );
}

export default DashboardLayout;
