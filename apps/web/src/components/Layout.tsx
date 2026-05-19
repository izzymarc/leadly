import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  IconHome,
  IconReceipt,
  IconSettings,
  IconUpload,
  IconUsers,
} from "./Icons";
import { useAuth } from "../context/AuthContext";

const navItems = [
  { to: "/dashboard", label: "Home", Icon: IconHome },
  { to: "/leads", label: "Leads", Icon: IconUsers },
  { to: "/invoices", label: "Invoices", Icon: IconReceipt },
  { to: "/import", label: "Import", Icon: IconUpload },
  { to: "/settings", label: "Settings", Icon: IconSettings },
];

export function Layout() {
  const { business, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="app-shell">
      <header className="app-header">
        <div>
          <p className="business-name">{business?.name ?? "Leadly"}</p>
          <span className="plan-badge">{business?.plan ?? "free"} plan</span>
        </div>
        <button
          type="button"
          className="btn-ghost"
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

      <nav className="bottom-nav" aria-label="Main navigation">
        {navItems.map(({ to, label, Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) => `nav-item${isActive ? " active" : ""}`}
          >
            <Icon />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
