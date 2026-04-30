import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import DataTable from "../../components/DataTable";
import KpiCard from "../../components/KpiCard";
import { getAllUsers, toggleUserActive } from "../../services/userService";

const ROLE_FILTERS = ["All", "Admin", "Staff", "Customer"];

function roleBadgeClass(role) {
  switch (role) {
    case "admin":
      return "badge-approved";
    case "staff":
      return "badge-pending";
    default:
      return "badge-rejected";
  }
}

export default function UserManagement() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("All");
  const [saving, setSaving] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const roleParam =
        roleFilter === "All" ? undefined : roleFilter;
      const data = await getAllUsers(roleParam);
      setUsers(data);
    } catch (err) {
      setUsers([]);
      setLoadError(err.message || "Failed to load users.");
    } finally {
      setLoading(false);
    }
  }, [roleFilter]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  useEffect(() => {
    if (!successMessage) return undefined;
    const timer = window.setTimeout(() => setSuccessMessage(""), 4000);
    return () => window.clearTimeout(timer);
  }, [successMessage]);

  const filteredUsers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return users;
    return users.filter((user) => {
      const haystack = [user.name, user.email, user.phone, user.role, user.employeeNumber]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [users, searchQuery]);

  const counts = useMemo(
    () => ({
      admin: users.filter((u) => u.role === "admin").length,
      staff: users.filter((u) => u.role === "staff").length,
      customer: users.filter((u) => u.role === "customer").length,
    }),
    [users],
  );

  async function handleToggleActive(user) {
    setActionError("");
    setSuccessMessage("");
    const nextStateLabel = user.isActive ? "deactivate" : "activate";
    const confirmed = window.confirm(`Are you sure you want to ${nextStateLabel} ${user.name}?`);
    if (!confirmed) return;
    setSaving(true);
    try {
      await toggleUserActive(user.id);
      await loadUsers();
      setSuccessMessage(
        `${user.name} is now ${user.isActive ? "inactive" : "active"}.`,
      );
    } catch (err) {
      setActionError(err.message || "Unable to update user status.");
    } finally {
      setSaving(false);
    }
  }

  const tableRows = filteredUsers.map((user) => [
    user.name,
    user.email,
    user.phone || "—",
    user.roleLabel,
    user.employeeNumber || "—",
    user.status,
    <div key={`user-actions-${user.id}`} className="row-actions">
      {user.role === "staff" && (
        <Link to="/admin/staff" className="row-button">
          Manage Staff
        </Link>
      )}
      <button
        type="button"
        className="row-button row-button-danger"
        disabled={saving || user.role === "admin"}
        onClick={() => handleToggleActive(user)}
        title={user.role === "admin" ? "Admin accounts cannot be deactivated here" : undefined}
      >
        {user.isActive ? "Deactivate" : "Activate"}
      </button>
    </div>,
  ]);

  return (
    <>
      <section className="page-header">
        <p className="eyebrow-text">Admin · Users</p>
        <h1>User Management</h1>
        <p className="muted-text">
          View all system accounts. Manage staff from{" "}
          <Link to="/admin/staff">Staff Management</Link>.
        </p>
      </section>

      {loadError && (
        <section className="sync-banner sync-banner-warn">
          <p>{loadError}</p>
        </section>
      )}

      {successMessage && (
        <section className="sync-banner sync-banner-ok">
          <p>{successMessage}</p>
        </section>
      )}

      {actionError && <p className="auth-error">{actionError}</p>}

      <section className="kpi-grid">
        <KpiCard title="Admins" value={String(counts.admin)} hint="System administrators" />
        <KpiCard title="Staff" value={String(counts.staff)} hint="Operational users" />
        <KpiCard title="Customers" value={String(counts.customer)} hint="Portal accounts" />
      </section>

      <article className="surface-card section-card">
        <div className="section-head section-head-row credit-section-head">
          <h2>All Users</h2>
          <div className="credit-toolbar">
            <input
              type="search"
              className="app-input"
              placeholder="Search name, email, phone…"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              aria-label="Search users"
            />
            <select
              className="app-input"
              value={roleFilter}
              onChange={(event) => setRoleFilter(event.target.value)}
              aria-label="Filter by role"
            >
              {ROLE_FILTERS.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <p className="muted-text credit-empty-state">Loading users…</p>
        ) : filteredUsers.length === 0 ? (
          <p className="muted-text credit-empty-state">No users match your filters.</p>
        ) : (
          <DataTable
            title="User Accounts"
            columns={["Name", "Email", "Phone", "Role", "Employee #", "Status", "Actions"]}
            rows={tableRows}
          />
        )}
      </article>
    </>
  );
}
