import { Link } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import KpiCard from "../../components/KpiCard";
import LowStockAlerts from "../../components/LowStockAlerts";
import {
  getAdminDashboard,
  getAdminDashboardExtras,
} from "../../services/dashboardService";

const quickLinks = [
  { to: "/admin/vendors", label: "Vendor Management" },
  { to: "/admin/parts", label: "Parts Inventory" },
  { to: "/admin/invoices", label: "Purchase Invoices" },
];

function formatCurrency(value) {
  return `NPR ${Number(value || 0).toLocaleString("en-US")}`;
}

function AdminDashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [auditLogs, setAuditLogs] = useState([]);
  const [lowStockParts, setLowStockParts] = useState([]);
  const [chartFilter, setChartFilter] = useState("6m");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    setLoadError("");

    try {
      const [dashboardData, extras] = await Promise.all([
        getAdminDashboard(),
        getAdminDashboardExtras(),
      ]);
      setDashboard(dashboardData);
      setAuditLogs(extras.auditLogs);
      setLowStockParts(extras.lowStockParts);
    } catch (err) {
      setDashboard(null);
      setAuditLogs([]);
      setLowStockParts([]);
      setLoadError(err.message || "Failed to load dashboard data.");
    } finally {
      setLoading(false);
    }
  }

  const chartData = useMemo(() => {
    if (!dashboard?.monthlyTrend?.length) {
      return { rows: [] };
    }

    const months = chartFilter === "6m" ? 6 : 12;
    const rows = dashboard.monthlyTrend.slice(-months);
    return { rows };
  }, [dashboard, chartFilter]);

  if (!dashboard && !loading) {
    return (
      <>
        <section className="page-header">
          <p className="eyebrow-text">Admin</p>
          <h1>Dashboard</h1>
        </section>
        {loadError && (
          <section className="sync-banner sync-banner-warn">
            <p>{loadError}</p>
          </section>
        )}
      </>
    );
  }

  return (
    <>
      <section className="page-header">
        <p className="eyebrow-text">Admin</p>
        <h1>Dashboard</h1>
        <p className="muted-text">
          Business overview with quick access to all operational tools.
        </p>
      </section>

      {loadError && (
        <section className="sync-banner sync-banner-warn">
          <p>{loadError}</p>
        </section>
      )}

      {loading && (
        <p className="muted-text" style={{ padding: "0.5rem 0" }}>
          Loading dashboard…
        </p>
      )}

      {!loading && dashboard && (
        <>
          <section className="kpi-grid">
            <KpiCard
              title="Total Revenue"
              value={formatCurrency(dashboard.totalRevenue)}
              hint="All-time sales invoices"
            />
            <KpiCard
              title="Customers"
              value={`${dashboard.customerCount}`}
              hint="Registered in system"
            />
            <KpiCard
              title="Low Stock Alerts"
              value={`${dashboard.lowStockCount}`}
              hint="Below reorder level"
            />
            <KpiCard
              title="Pending Credits"
              value={`${dashboard.pendingCreditCustomers}`}
              hint={`${formatCurrency(dashboard.pendingCreditAmount)} outstanding`}
            />
          </section>

          <section className="dashboard-grid">
            <article className="surface-card section-card">
              <div className="section-head section-head-tight">
                <h2>Quick Actions</h2>
              </div>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))",
                  gap: "0.75rem",
                }}
              >
                {quickLinks.map((link) => (
                  <Link
                    key={link.to}
                    to={link.to}
                    className="quick-link-card surface-card"
                    style={{
                      padding: "1rem",
                      textAlign: "center",
                      borderRadius: "8px",
                      border: "1px solid var(--border-soft)",
                      textDecoration: "none",
                      color: "inherit",
                    }}
                  >
                    <span style={{ fontSize: "0.8rem", fontWeight: 500 }}>{link.label}</span>
                  </Link>
                ))}
              </div>
            </article>

            {dashboard.lowStockCount > 0 && (
              <article
                className="surface-card section-card"
                style={{
                  backgroundColor: "rgba(245, 158, 11, 0.06)",
                  borderLeft: "4px solid #f59e0b",
                }}
              >
                <h3 style={{ margin: "0 0 0.5rem 0", color: "#b45309" }}>Low Stock Alert</h3>
                <p style={{ margin: "0 0 0.75rem 0", fontSize: "2rem", fontWeight: 600 }}>
                  {dashboard.lowStockCount}
                </p>
                <p className="muted-text" style={{ margin: 0, marginBottom: "1rem" }}>
                  parts below reorder level
                </p>
                <Link to="/admin/parts" className="app-button app-button-small">
                  View Details
                </Link>
              </article>
            )}

            <article className="surface-card section-card">
              <h3 style={{ margin: "0 0 1rem 0" }}>Pending Credits</h3>
              <p style={{ fontSize: "1.75rem", fontWeight: 600, margin: "0.5rem 0" }}>
                {formatCurrency(dashboard.pendingCreditAmount)}
              </p>
              <p className="muted-text" style={{ margin: 0 }}>
                from {dashboard.pendingCreditCustomers} customers
              </p>
            </article>

            <article className="surface-card section-card">
              <h3 style={{ margin: "0 0 1rem 0" }}>Loyalty Discounts</h3>
              <p style={{ fontSize: "1.75rem", fontWeight: 600, margin: "0.5rem 0" }}>
                {formatCurrency(dashboard.loyalty.totalDiscounts)}
              </p>
              <p className="muted-text" style={{ margin: 0 }}>
                given to {dashboard.loyalty.totalBeneficiaries} customers
              </p>
            </article>
          </section>

          <section className="surface-card section-card">
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "1.5rem",
              }}
            >
              <h2 style={{ margin: 0 }}>Sales & Profit Trend</h2>
              <div style={{ display: "flex", gap: "0.5rem" }}>
                <button
                  type="button"
                  onClick={() => setChartFilter("6m")}
                  className={chartFilter === "6m" ? "segment-button segment-button-active" : "segment-button"}
                >
                  6 Months
                </button>
                <button
                  type="button"
                  onClick={() => setChartFilter("12m")}
                  className={chartFilter === "12m" ? "segment-button segment-button-active" : "segment-button"}
                >
                  12 Months
                </button>
              </div>
            </div>
            <div style={{ overflowX: "auto", minHeight: "200px" }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ borderBottom: "1px solid var(--border-soft)" }}>
                    <th style={{ textAlign: "left", padding: "0.75rem", fontWeight: 600 }}>Month</th>
                    <th style={{ textAlign: "right", padding: "0.75rem", fontWeight: 600 }}>Revenue</th>
                    <th style={{ textAlign: "right", padding: "0.75rem", fontWeight: 600 }}>Purchases</th>
                    <th style={{ textAlign: "right", padding: "0.75rem", fontWeight: 600 }}>Profit</th>
                  </tr>
                </thead>
                <tbody>
                  {chartData.rows.map((row) => (
                    <tr key={row.label} style={{ borderBottom: "1px solid var(--border-soft)" }}>
                      <td style={{ padding: "0.75rem" }}>{row.label}</td>
                      <td style={{ textAlign: "right", padding: "0.75rem" }}>
                        {formatCurrency(row.revenue)}
                      </td>
                      <td style={{ textAlign: "right", padding: "0.75rem" }}>
                        {formatCurrency(row.purchases)}
                      </td>
                      <td style={{ textAlign: "right", padding: "0.75rem" }}>
                        {formatCurrency(row.profit)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {dashboard.topSellingParts.length > 0 && (
            <section className="surface-card section-card">
              <h2 style={{ margin: "0 0 1.5rem 0" }}>Top Selling Parts (Year)</h2>
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <thead>
                    <tr style={{ borderBottom: "1px solid var(--border-soft)" }}>
                      <th style={{ textAlign: "left", padding: "0.75rem", fontWeight: 600 }}>Part Name</th>
                      <th style={{ textAlign: "right", padding: "0.75rem", fontWeight: 600 }}>Qty Sold</th>
                      <th style={{ textAlign: "right", padding: "0.75rem", fontWeight: 600 }}>Revenue</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dashboard.topSellingParts.map((part) => (
                      <tr key={part.name} style={{ borderBottom: "1px solid var(--border-soft)" }}>
                        <td style={{ padding: "0.75rem" }}>{part.name}</td>
                        <td style={{ textAlign: "right", padding: "0.75rem" }}>{part.quantity}</td>
                        <td style={{ textAlign: "right", padding: "0.75rem" }}>
                          {formatCurrency(part.revenue)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {auditLogs.length > 0 && (
            <section className="surface-card section-card">
              <h2 style={{ margin: "0 0 1.5rem 0" }}>Recent Activity</h2>
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <thead>
                    <tr style={{ borderBottom: "1px solid var(--border-soft)" }}>
                      <th style={{ textAlign: "left", padding: "0.75rem", fontWeight: 600 }}>Action</th>
                      <th style={{ textAlign: "left", padding: "0.75rem", fontWeight: 600 }}>Target</th>
                      <th style={{ textAlign: "left", padding: "0.75rem", fontWeight: 600 }}>User</th>
                      <th style={{ textAlign: "left", padding: "0.75rem", fontWeight: 600 }}>Time</th>
                    </tr>
                  </thead>
                  <tbody>
                    {auditLogs.slice(0, 5).map((log) => (
                      <tr key={log.id} style={{ borderBottom: "1px solid var(--border-soft)" }}>
                        <td style={{ padding: "0.75rem" }}>{log.action}</td>
                        <td style={{ padding: "0.75rem", fontSize: "0.875rem" }}>{log.target}</td>
                        <td style={{ padding: "0.75rem", fontSize: "0.875rem" }}>{log.user}</td>
                        <td style={{ padding: "0.75rem", fontSize: "0.875rem", color: "var(--text-secondary)" }}>
                          {log.timestamp}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {dashboard.upcomingAppointments.length > 0 && (
            <section className="surface-card section-card">
              <h2 style={{ margin: "0 0 1.5rem 0" }}>Upcoming Appointments (7 days)</h2>
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <thead>
                    <tr style={{ borderBottom: "1px solid var(--border-soft)" }}>
                      <th style={{ textAlign: "left", padding: "0.75rem", fontWeight: 600 }}>Customer</th>
                      <th style={{ textAlign: "left", padding: "0.75rem", fontWeight: 600 }}>Vehicle</th>
                      <th style={{ textAlign: "left", padding: "0.75rem", fontWeight: 600 }}>Date & Time</th>
                      <th style={{ textAlign: "left", padding: "0.75rem", fontWeight: 600 }}>Service</th>
                      <th style={{ textAlign: "left", padding: "0.75rem", fontWeight: 600 }}>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dashboard.upcomingAppointments.map((apt) => (
                      <tr key={apt.id} style={{ borderBottom: "1px solid var(--border-soft)" }}>
                        <td style={{ padding: "0.75rem" }}>{apt.customerName}</td>
                        <td style={{ padding: "0.75rem", fontSize: "0.875rem" }}>
                          {apt.vehicleInfo || "—"}
                        </td>
                        <td style={{ padding: "0.75rem", fontSize: "0.875rem" }}>
                          {apt.date} {apt.time}
                        </td>
                        <td style={{ padding: "0.75rem", fontSize: "0.875rem" }}>
                          {apt.type || apt.service}
                        </td>
                        <td style={{ padding: "0.75rem" }}>
                          <span
                            style={{
                              display: "inline-block",
                              padding: "0.25rem 0.75rem",
                              borderRadius: "999px",
                              fontSize: "0.75rem",
                              fontWeight: 600,
                              backgroundColor: "rgba(22, 163, 74, 0.12)",
                              color: "#15803d",
                            }}
                          >
                            {apt.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          <LowStockAlerts parts={lowStockParts} skipFetch />
        </>
      )}
    </>
  );
}

export default AdminDashboard;
