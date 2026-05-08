import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import KpiCard from "../../components/KpiCard";
import { getAdminDashboard } from "../../services/dashboardService";

const quickLinks = [
  { to: "/admin", label: "Full Dashboard", icon: "📊" },
  { to: "/admin/reports", label: "Financial Reports", icon: "📈" },
  { to: "/admin/customers/reports", label: "Customer Reports", icon: "👥" },
  { to: "/admin/parts", label: "Parts Inventory", icon: "🔧" },
  { to: "/admin/invoices", label: "Purchase Invoices", icon: "📦" },
  { to: "/admin/reviews", label: "Review Moderation", icon: "⭐" },
];

function formatCurrency(value) {
  return `NPR ${Number(value || 0).toLocaleString("en-US")}`;
}

function AdminOverview() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    async function load() {
      setLoading(true);
      setLoadError("");
      try {
        const data = await getAdminDashboard();
        setDashboard(data);
      } catch (err) {
        setDashboard(null);
        setLoadError(err.message || "Failed to load overview.");
      } finally {
        setLoading(false);
      }
    }

    load();
  }, []);

  return (
    <>
      <section className="page-header">
        <p className="eyebrow-text">Admin</p>
        <h1>Overview</h1>
        <p className="muted-text">
          At-a-glance business health and shortcuts into admin tools.
        </p>
      </section>

      {loadError && (
        <section className="sync-banner sync-banner-warn">
          <p>{loadError}</p>
        </section>
      )}

      {loading ? (
        <p className="muted-text">Loading overview…</p>
      ) : dashboard ? (
        <>
          <section className="kpi-grid">
            <KpiCard
              title="Today's Revenue"
              value={
                dashboard.daily.todayRevenueFormatted ||
                formatCurrency(dashboard.daily.todayRevenue)
              }
              hint="Sales invoices today"
            />
            <KpiCard
              title="Today's Profit"
              value={
                dashboard.daily.netDailyProfitFormatted ||
                formatCurrency(dashboard.daily.netDailyProfit)
              }
              hint="Revenue minus purchases today"
            />
            <KpiCard
              title="Customers"
              value={`${dashboard.customerCount}`}
              hint="Registered in system"
            />
            <KpiCard
              title="Low Stock"
              value={`${dashboard.lowStockCount}`}
              hint="Parts below reorder level"
            />
          </section>

          <section className="kpi-grid">
            <KpiCard
              title="This Month"
              value={
                dashboard.monthly.revenueFormatted ||
                formatCurrency(dashboard.monthly.revenue)
              }
              hint="Month-to-date revenue"
            />
            <KpiCard
              title="Outstanding Credit"
              value={formatCurrency(dashboard.pendingCreditAmount)}
              hint={`${dashboard.pendingCreditCustomers} customers`}
            />
            <KpiCard
              title="Loyalty Savings"
              value={formatCurrency(dashboard.loyalty.totalDiscounts)}
              hint={`${dashboard.loyalty.totalBeneficiaries} beneficiaries`}
            />
            <KpiCard
              title="Upcoming Appointments"
              value={`${dashboard.upcomingAppointments.length}`}
              hint="Next 7 days"
            />
          </section>
        </>
      ) : null}

      <article className="surface-card section-card">
        <div className="section-head section-head-tight">
          <h2>Quick Access</h2>
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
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
              <span style={{ fontSize: "1.75rem", display: "block", marginBottom: "0.5rem" }}>
                {link.icon}
              </span>
              <span style={{ fontSize: "0.8rem", fontWeight: 500 }}>{link.label}</span>
            </Link>
          ))}
        </div>
      </article>
    </>
  );
}

export default AdminOverview;
