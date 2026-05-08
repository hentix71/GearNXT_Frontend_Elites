import { NavLink, useLocation } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { useNotificationCount } from "../hooks/useNotificationCount";
import GearNxtLogo from "./GearNxtLogo";

function SidebarIcon({ icon }) {
  const common = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "1.8",
    strokeLinecap: "round",
    strokeLinejoin: "round",
  };

  switch (icon) {
    case "home":
      return (
        <svg {...common}>
          <path d="M3 10.5 12 3l9 7.5" />
          <path d="M5 9.8V21h14V9.8" />
        </svg>
      );
    case "dashboard":
      return (
        <svg {...common}>
          <rect x="3" y="3" width="8" height="8" />
          <rect x="13" y="3" width="8" height="5" />
          <rect x="13" y="10" width="8" height="11" />
          <rect x="3" y="13" width="8" height="8" />
        </svg>
      );
    case "report":
      return (
        <svg {...common}>
          <path d="M4 21V7" />
          <path d="M4 7h16" />
          <path d="m8 16 3-3 3 2 4-5" />
        </svg>
      );
    case "staff":
      return (
        <svg {...common}>
          <circle cx="9" cy="8" r="3" />
          <path d="M3.5 19a5.5 5.5 0 0 1 11 0" />
          <circle cx="17" cy="9" r="2" />
          <path d="M14.5 19a4.5 4.5 0 0 1 6 0" />
        </svg>
      );
    case "vendor":
      return (
        <svg {...common}>
          <path d="M3 20h18" />
          <path d="M5 20V8l7-4 7 4v12" />
          <path d="M9 11h1" />
          <path d="M14 11h1" />
        </svg>
      );
    case "parts":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1 1 0 0 0 .2 1.1l.1.1a2 2 0 0 1-2.8 2.8l-.1-.1a1 1 0 0 0-1.1-.2 1 1 0 0 0-.6.9V20a2 2 0 1 1-4 0v-.2a1 1 0 0 0-.6-.9 1 1 0 0 0-1.1.2l-.1.1a2 2 0 0 1-2.8-2.8l.1-.1a1 1 0 0 0 .2-1.1 1 1 0 0 0-.9-.6H4a2 2 0 1 1 0-4h.2a1 1 0 0 0 .9-.6 1 1 0 0 0-.2-1.1l-.1-.1a2 2 0 0 1 2.8-2.8l.1.1a1 1 0 0 0 1.1.2h.1a1 1 0 0 0 .6-.9V4a2 2 0 1 1 4 0v.2a1 1 0 0 0 .6.9 1 1 0 0 0 1.1-.2l.1-.1a2 2 0 0 1 2.8 2.8l-.1.1a1 1 0 0 0-.2 1.1v.1a1 1 0 0 0 .9.6H20a2 2 0 1 1 0 4h-.2a1 1 0 0 0-.9.6Z" />
        </svg>
      );
    case "invoice":
      return (
        <svg {...common}>
          <path d="M7 3h8l4 4v14H7z" />
          <path d="M15 3v4h4" />
          <path d="M10 12h6" />
          <path d="M10 16h6" />
        </svg>
      );
    case "register":
      return (
        <svg {...common}>
          <circle cx="10" cy="8" r="3" />
          <path d="M4 20a6 6 0 0 1 12 0" />
          <path d="M19 8v6" />
          <path d="M16 11h6" />
        </svg>
      );
    case "sales":
      return (
        <svg {...common}>
          <path d="M3 6h18" />
          <path d="M5 6v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V6" />
          <path d="M12 10v6" />
          <path d="M9 13h6" />
        </svg>
      );
    case "history":
      return (
        <svg {...common}>
          <path d="M3 12a9 9 0 1 0 3-6.7" />
          <path d="M3 3v6h6" />
          <path d="M12 7v5l3 2" />
        </svg>
      );
    case "search":
      return (
        <svg {...common}>
          <circle cx="11" cy="11" r="7" />
          <path d="m21 21-4.3-4.3" />
        </svg>
      );
    case "customer-report":
      return (
        <svg {...common}>
          <path d="M4 20h16" />
          <path d="M7 16V9" />
          <path d="M12 16V5" />
          <path d="M17 16v-3" />
        </svg>
      );
    case "login":
      return (
        <svg {...common}>
          <path d="M10 17v-1a4 4 0 0 1 4-4h6" />
          <path d="m17 14 3-3-3-3" />
          <path d="M3 21h10" />
          <circle cx="8" cy="7" r="4" />
        </svg>
      );
    case "appointment":
      return (
        <svg {...common}>
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <path d="M16 2v4" />
          <path d="M8 2v4" />
          <path d="M3 10h18" />
          <path d="M8 14h.01" />
          <path d="M12 14h.01" />
          <path d="M16 14h.01" />
        </svg>
      );
    case "star":
      return (
        <svg {...common}>
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
        </svg>
      );
    case "reviews":
      return (
        <svg {...common}>
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h11" />
          <path d="m8 9 2 2 4-4" />
        </svg>
      );
    case "financial":
      return (
        <svg {...common}>
          <path d="M4 20V10" />
          <path d="M10 20V4" />
          <path d="M16 20v-6" />
          <path d="M22 20V8" />
          <path d="M3 20h18" />
        </svg>
      );
    case "loyalty":
      return (
        <svg {...common}>
          <rect x="3" y="9" width="18" height="12" rx="1" />
          <path d="M12 9v12" />
          <path d="M3 13h18" />
          <path d="M12 9c-2-2.5-5-2.5-5 0s3 2.5 5 0 5-2.5 5 0-5-2.5-5 0" />
        </svg>
      );
    case "car":
      return (
        <svg {...common}>
          <path d="M7 17a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z" />
          <path d="M17 17a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z" />
          <path d="M5 9l2-4h10l2 4" />
          <path d="M3 13h18v-2a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v2Z" />
          <path d="M3 13v4h3" />
          <path d="M18 17h3v-4" />
        </svg>
      );
    case "ai":
      return (
        <svg {...common}>
          <path d="M12 2a4 4 0 0 1 4 4v2a4 4 0 0 1-8 0V6a4 4 0 0 1 4-4Z" />
          <path d="M6 10v1a6 6 0 0 0 12 0v-1" />
          <path d="M12 17v4" />
          <path d="M8 21h8" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
        </svg>
      );
  }
}

function getSidebarSections(role, isAuthenticated) {
  if (!isAuthenticated) {
    return [
      {
        title: "Pages",
        items: [
          { to: "/login", label: "Login", icon: "login" },
          { to: "/register", label: "Register", icon: "register" },
        ],
      },
    ];
  }

  const sections = [];

  if (role === "admin") {
    sections.push(
      {
        title: "Pages",
        items: [
          {
            to: "/admin",
            label: "Admin Dashboard",
            end: true,
            icon: "dashboard",
          },
        ],
      },
      {
        title: "Admin Module",
        items: [
          { to: "/admin/reports", label: "Financial Reports", icon: "financial" },
          { to: "/admin/loyalty", label: "Loyalty Reports", icon: "loyalty" },
          { to: "/admin/reviews", label: "Review Moderation", icon: "reviews" },
          { to: "/admin/staff", label: "Staff Management", icon: "staff" },
          { to: "/admin/users", label: "User Management", icon: "staff" },
          { to: "/admin/audit-logs", label: "Audit Logs", icon: "history" },
          { to: "/admin/vendors", label: "Vendor Management", icon: "vendor" },
          { to: "/admin/parts", label: "Parts Inventory", icon: "parts" },
          {
            to: "/admin/invoices",
            label: "Purchase Invoices",
            icon: "invoice",
          },
        ],
      },
      {
        title: "Customer Operations",
        items: [
          {
            to: "/admin/customers/register",
            label: "Customer Registration",
            icon: "register",
          },
          {
            to: "/admin/customers/sales",
            label: "Sales & Invoicing",
            icon: "sales",
          },
          {
            to: "/admin/customers/history",
            label: "Customer Search",
            icon: "search",
          },
          {
            to: "/admin/customers/reports",
            label: "Customer Reports",
            icon: "customer-report",
          },
        ],
      },
      {
        title: "Operations",
        items: [
          {
            to: "/admin/appointments",
            label: "Appointment Management",
            icon: "appointment",
          },
          {
            to: "/admin/part-requests",
            label: "Manage Part Requests",
            icon: "parts",
          },
          {
            to: "/admin/credits",
            label: "Credit Management",
            icon: "invoice",
          },
        ],
      },
    );
  }

  if (role === "staff") {
    sections.push(
      {
        title: "Pages",
        items: [
          {
            to: "/staff",
            label: "Staff Dashboard",
            end: true,
            icon: "dashboard",
          },
        ],
      },
      {
        title: "Customer Operations",
        items: [
          {
            to: "/staff/register",
            label: "Register Customer",
            icon: "register",
          },
          {
            to: "/staff/sales-invoice",
            label: "Sales & Invoicing",
            icon: "sales",
          },
          {
            to: "/staff/appointments",
            label: "Appointment Management",
            icon: "appointment",
          },
          {
            to: "/staff/part-requests",
            label: "Manage Part Requests",
            icon: "parts",
          },
          {
            to: "/staff/credits",
            label: "Credit Management",
            icon: "invoice",
          },
          {
            to: "/staff/inventory",
            label: "Inventory Browse",
            icon: "parts",
          },
        ],
      },
      {
        title: "Reports",
        items: [
          {
            to: "/staff/customer-reports",
            label: "Customer Reports",
            icon: "customer-report",
          },
        ],
      },
    );
  }

  if (role === "customer") {
    sections.push(
      {
        title: "Pages",
        items: [
          {
            to: "/customer",
            label: "My Dashboard",
            end: true,
            icon: "dashboard",
          },
        ],
      },
      {
        title: "My Account",
        collapsible: true,
        openByDefault: true,
        items: [
          {
            to: "/customer/profile-vehicles",
            label: "Profile & Vehicles",
            icon: "car",
          },
          {
            to: "/customer/add-vehicle",
            label: "Add Vehicle",
            icon: "register",
          },
        ],
      },
      {
        title: "Records",
        items: [
          {
            to: "/customer/history",
            label: "Purchase History",
            icon: "history",
          },
          {
            to: "/customer/parts-request",
            label: "Parts Request",
            icon: "parts",
          },
              {
                to: "/customer/reviews",
                label: "Reviews",
                icon: "star",
              },
          {
            to: "/customer/appointments",
            label: "Appointments",
            icon: "appointment",
          },
        ],
      },
    );
  }

  return sections;
}

function getRoleBadgeClass(role) {
  if (role === "admin") return "role-badge role-badge-admin";
  if (role === "staff") return "role-badge role-badge-staff";
  return "role-badge role-badge-customer";
}

function formatBadgeCount(count) {
  if (count > 99) return "99+";
  return String(count);
}

function AppShell({ children }) {
  const location = useLocation();
  const { isAuthenticated, currentUser, logout } = useAuth();
  const { unreadCount } = useNotificationCount(isAuthenticated);
  const profileTarget = currentUser?.role === "customer" ? "/customer/profile-vehicles" : "/profile";
  const sidebarSections = getSidebarSections(
    currentUser?.role,
    isAuthenticated,
  );

  const isAuthRoute =
    location.pathname === "/login" || location.pathname === "/register";

  if (isAuthRoute) {
    return <div className="auth-shell">{children}</div>;
  }

  return (
    <div className="app-frame">
      <aside className="workspace-sidebar">
        <div className="workspace-brand">
          <GearNxtLogo className="workspace-logo" size={28} />
          <div>
            <p className="workspace-title">GearNXT</p>
            <p className="workspace-subtitle">Vehicle Parts Suite</p>
          </div>
        </div>

        <nav aria-label="Workspace navigation" className="workspace-nav">
          {sidebarSections.map((section) => {
            if (section.collapsible) {
              return (
                <details
                  key={section.title}
                  className="workspace-nav-group workspace-nav-group-collapsible"
                  open={section.openByDefault}
                >
                  <summary className="workspace-nav-heading workspace-nav-summary">
                    {section.title}
                  </summary>
                  <div className="workspace-nav-subitems">
                    {section.items.map((item) => (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        end={item.end || false}
                        className={({ isActive }) =>
                          isActive
                            ? "workspace-nav-link workspace-nav-link-active"
                            : "workspace-nav-link"
                        }
                      >
                        <span className="workspace-nav-icon" aria-hidden="true">
                          <SidebarIcon icon={item.icon} />
                        </span>
                        <span>{item.label}</span>
                      </NavLink>
                    ))}
                  </div>
                </details>
              );
            }

            return (
              <section key={section.title} className="workspace-nav-group">
                <p className="workspace-nav-heading">{section.title}</p>
                {section.items.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end || false}
                    className={({ isActive }) =>
                      isActive
                        ? "workspace-nav-link workspace-nav-link-active"
                        : "workspace-nav-link"
                    }
                  >
                    <span className="workspace-nav-icon" aria-hidden="true">
                      <SidebarIcon icon={item.icon} />
                    </span>
                    <span>{item.label}</span>
                  </NavLink>
                ))}
              </section>
            );
          })}
        </nav>

        {isAuthenticated && (
          <div className="workspace-sidebar-footer">
            <div className="workspace-session">
              <div className="session-info">
                <p className="session-name">{currentUser.fullName}</p>
                <span className={getRoleBadgeClass(currentUser.role)}>
                  {currentUser.role}
                </span>
              </div>
              <button
                type="button"
                className="workspace-logout"
                onClick={logout}
              >
                Log out
              </button>
            </div>
          </div>
        )}
      </aside>

      <section className="workspace-content">
        {isAuthenticated && (
          <div className="workspace-utility-row">
            <NavLink
              to="/notifications"
              className={({ isActive }) =>
                isActive ? "utility-link utility-link-active" : "utility-link"
              }
            >
              <span className="utility-icon" aria-hidden="true">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M15 17h5l-1.4-1.4A2 2 0 0 1 18 14.2V11a6 6 0 1 0-12 0v3.2a2 2 0 0 1-.6 1.4L4 17h5" />
                  <path d="M10 17a2 2 0 0 0 4 0" />
                </svg>
              </span>
              Notifications
              {unreadCount > 0 ? (
                <span className="utility-badge" aria-label={`${unreadCount} unread notifications`}>
                  {formatBadgeCount(unreadCount)}
                </span>
              ) : null}
            </NavLink>

            <NavLink
              to={profileTarget}
              className={({ isActive }) =>
                isActive ? "utility-link utility-link-active" : "utility-link"
              }
            >
              <span className="utility-icon" aria-hidden="true">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="12" cy="8" r="3" />
                  <path d="M5 20a7 7 0 0 1 14 0" />
                </svg>
              </span>
              Profile
            </NavLink>
          </div>
        )}

        <main className="page-wrap">{children}</main>
      </section>
    </div>
  );
}

export default AppShell;
