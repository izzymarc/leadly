import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const navItems = [
  { to: "/dashboard", label: "Home", icon: "📊" },
  { to: "/leads", label: "Leads", icon: "👥" },
  { to: "/invoices", label: "Invoices", icon: "🧾" },
  { to: "/import", label: "Import", icon: "📥" },
  { to: "/settings", label: "Settings", icon: "⚙️" },
];

export function Layout() {
  const { business, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="app-shell">
      <header className="app-header">
        <div>
          <p className="business-name">{business?.name ?? "Leadly"}</p>
          <p className="plan-badge">{business?.plan ?? "free"} plan</p>
        </div>
        <button
          type="button"
          className="btn-text"
          onClick={() => {
            logout();
            navigate("/");
          }}
        >
          Log out
        </button>
      </header>

      <main className="app-main">
        <Outlet />
      </main>

      <nav className="bottom-nav">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) => `nav-item${isActive ? " active" : ""}`}
          >
            <span className="nav-icon">{item.icon}</span>
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
