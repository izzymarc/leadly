import { Link } from "react-router-dom";

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link to="/" className={`logo-mark${light ? " logo-mark--light" : ""}`}>
      <span className="logo-icon" aria-hidden>
        <svg width="28" height="28" viewBox="0 0 32 32" fill="none">
          <rect width="32" height="32" rx="8" fill="currentColor" />
          <path
            d="M9 10h14v2.5H13v9H9V10zm4 5h10v2.5H13V15z"
            fill={light ? "#0F4C3A" : "#fff"}
          />
        </svg>
      </span>
      <span className="logo-text">Leadly</span>
    </Link>
  );
}
