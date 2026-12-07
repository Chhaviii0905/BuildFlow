import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

function DashboardPage() {
  const { auth, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="dashboard-container">
      <header className="dashboard-header">
        <div>
          <h1>Welcome to BuildFlow</h1>
          <p>Hello, {auth?.user.fullName}!</p>
        </div>

        <button onClick={handleLogout}>
          Logout
        </button>
      </header>

      <main>
        <h2>Your Workspace</h2>
        <p>Your projects and tasks will appear here.</p>
      </main>
    </div>
  );
}

export default DashboardPage;