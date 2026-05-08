import { Link } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import KpiCard from "../../components/KpiCard";
import { useAuth } from "../../hooks/useAuth";
import { getCustomers } from "../../services/customerService";
import { getSalesInvoices } from "../../services/salesService";
import { getUpcomingAppointments } from "../../services/appointmentService";
import { getAllPartRequests } from "../../services/partRequestService";
import {
  getOutstandingCredits,
  getOverdueCredits,
} from "../../services/creditService";

const quickLinks = [
  {
    to: "/staff/register",
    label: "Register Customer",
    hint: "Create profile and vehicle record",
    icon: "customer",
    tone: "#0ea5e9",
  },
  {
    to: "/staff/sales-invoice",
    label: "New Sale",
    hint: "Prepare invoice and collect payment",
    icon: "sale",
    tone: "#16a34a",
  },
  {
    to: "/staff/appointments",
    label: "Manage Appointments",
    hint: "Review and schedule service slots",
    icon: "appointment",
    tone: "#4f46e5",
  },
  {
    to: "/staff/part-requests",
    label: "Manage Part Requests",
    hint: "Track sourcing and status updates",
    icon: "parts",
    tone: "#ea580c",
  },
  {
    to: "/staff/credits",
    label: "Credit Management",
    hint: "Follow up and record repayments",
    icon: "credit",
    tone: "#b45309",
  },
  {
    to: "/staff/inventory",
    label: "Browse Inventory",
    hint: "Check stock and price details",
    icon: "inventory",
    tone: "#0891b2",
  },
  {
    to: "/staff/customer-reports",
    label: "Customer Reports",
    hint: "View spend and payment insights",
    icon: "reports",
    tone: "#7c3aed",
  },
];

function QuickActionGlyph({ icon }) {
  if (icon === "customer") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 13c2.76 0 5-2.24 5-5s-2.24-5-5-5-5 2.24-5 5 2.24 5 5 5Zm0 2c-3.87 0-7 2.24-7 5v1h14v-1c0-2.76-3.13-5-7-5Z" />
      </svg>
    );
  }

  if (icon === "sale") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 2 4 6v6c0 5.05 3.41 9.73 8 11 4.59-1.27 8-5.95 8-11V6l-8-4Zm1 15h-2v-2H9v-2h2v-2h2v2h2v2h-2v2Z" />
      </svg>
    );
  }

  if (icon === "appointment") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M7 2h2v2h6V2h2v2h3v18H4V4h3V2Zm11 8H6v10h12V10Zm-6 1 4 4-1.41 1.41L11 12.83l1-1.83Z" />
      </svg>
    );
  }

  if (icon === "parts") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M14.7 6.3a1 1 0 0 1 1.4 0l1.6 1.6a1 1 0 0 1 0 1.4l-1.3 1.3 1.6 1.6 1.3-1.3a1 1 0 0 1 1.4 0l1.6 1.6a1 1 0 0 1 0 1.4l-6.3 6.3a2 2 0 0 1-2.83 0l-7.1-7.1a2 2 0 0 1 0-2.83L14.7 6.3Z" />
      </svg>
    );
  }

  if (icon === "credit") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M3 6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6Zm2 3h14V7H5v2Zm0 4h6v3H5v-3Z" />
      </svg>
    );
  }

  if (icon === "inventory") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M3 7 12 2l9 5v10l-9 5-9-5V7Zm9 12 7-3.89V8.24L12 12 5 8.24v6.87L12 19Zm0-9 6.95-3.86L12 3.07 5.05 6.14 12 10Z" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 5h14v14H5V5Zm2 10h10v2H7v-2Zm0-4h10v2H7v-2Zm0-4h6v2H7V7Z" />
    </svg>
  );
}

function formatCurrency(value) {
  return `NPR ${Number(value || 0).toLocaleString("en-US")}`;
}

function StaffDashboard() {
  const { currentUser } = useAuth();
  const [customers, setCustomers] = useState([]);
  const [salesInvoices, setSalesInvoices] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [partRequests, setPartRequests] = useState([]);
  const [outstandingCredits, setOutstandingCredits] = useState([]);
  const [overdueCredits, setOverdueCredits] = useState([]);

  useEffect(() => {
    async function load() {
      try {
        const [
          customerData,
          invoiceData,
          appointmentData,
          requestData,
          outstanding,
          overdue,
        ] = await Promise.all([
          getCustomers(),
          getSalesInvoices(),
          getUpcomingAppointments(7),
          getAllPartRequests(),
          getOutstandingCredits(),
          getOverdueCredits(),
        ]);
        setCustomers(customerData);
        setSalesInvoices(invoiceData);
        setAppointments(appointmentData);
        setPartRequests(requestData);
        setOutstandingCredits(outstanding);
        setOverdueCredits(overdue);
      } catch {
        setCustomers([]);
        setSalesInvoices([]);
        setAppointments([]);
        setPartRequests([]);
        setOutstandingCredits([]);
        setOverdueCredits([]);
      }
    }

    load();
  }, []);

  const today = new Date().toISOString().slice(0, 10);

  const todaySales = useMemo(() => {
    return salesInvoices.filter((inv) => {
      if (inv.date !== today) return false;
      if (currentUser?.role === "staff" && currentUser?.id) {
        return Number(inv.staffId) === Number(currentUser.id);
      }
      return true;
    });
  }, [salesInvoices, today, currentUser]);

  const todayRevenue = useMemo(
    () => todaySales.reduce((sum, inv) => sum + inv.grandTotal, 0),
    [todaySales],
  );

  const totalCreditOutstanding = useMemo(
    () =>
      outstandingCredits.reduce(
        (sum, inv) =>
          sum +
          Number(
            inv.remainingAmount ??
              Math.max(0, Number(inv.grandTotal || 0) - Number(inv.paidAmount || 0)),
          ),
        0,
      ),
    [outstandingCredits],
  );

  const recentActivity = useMemo(() => {
    return [...salesInvoices]
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 6)
      .map((inv) => ({
        label: `Invoice ${inv.invoiceNumber} — ${inv.customerName}`,
        detail: formatCurrency(inv.grandTotal),
        date: inv.date,
        status: inv.paymentStatus,
      }));
  }, [salesInvoices]);

  const pendingTodayAppointments = useMemo(
    () =>
      appointments.filter(
        (a) =>
          a.date === today &&
          (a.status === "Upcoming" || a.status === "Pending"),
      ).length,
    [appointments, today],
  );

  return (
    <>
      <section className="page-header">
        <p className="eyebrow-text">Staff Panel</p>
        <h1>Dashboard</h1>
        <p className="muted-text">
          Quick overview of customer operations and sales activity.
        </p>
      </section>

      <section className="kpi-grid">
        <KpiCard
          title="Today's Sales"
          value={`${todaySales.length}`}
          hint={formatCurrency(todayRevenue)}
        />
        <KpiCard
          title="Total Customers"
          value={`${customers.length}`}
          hint="Registered in system"
        />
        <KpiCard
          title="Pending Credits"
          value={`${outstandingCredits.length}`}
          hint={`${formatCurrency(totalCreditOutstanding)} outstanding`}
        />
        <KpiCard
          title="Pending Appointments Today"
          value={`${pendingTodayAppointments}`}
          hint="Pending for today"
        />
      </section>

      <section className="dashboard-grid">
        <article className="surface-card section-card">
          <div className="section-head section-head-tight">
            <h2>Quick Actions</h2>
          </div>
          <div className="quick-links-grid">
            {quickLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className="quick-link-card surface-card"
                style={{ "--quick-link-accent": link.tone }}
              >
                <span className="quick-link-icon" aria-hidden="true">
                  <QuickActionGlyph icon={link.icon} />
                </span>
                <span className="quick-link-copy">
                  <span className="quick-link-label">{link.label}</span>
                  <span className="quick-link-hint">{link.hint}</span>
                </span>
              </Link>
            ))}
          </div>
        </article>

        <article className="surface-card section-card">
          <div className="section-head section-head-tight">
            <h2>Recent Sales Activity</h2>
          </div>
          <div className="activity-list">
            {recentActivity.map((item, index) => (
              <div key={index} className="activity-row">
                <div>
                  <p className="activity-label">{item.label}</p>
                  <p className="muted-text" style={{ fontSize: "0.8rem" }}>
                    {item.date} ·{" "}
                    <span
                      style={{
                        color:
                          item.status === "Credit" ? "#b45309" : "#15803d",
                      }}
                    >
                      {item.status}
                    </span>
                  </p>
                </div>
                <p className="activity-amount">{item.detail}</p>
              </div>
            ))}
            {recentActivity.length === 0 && (
              <p className="muted-text">No recent sales activity.</p>
            )}
          </div>
        </article>
      </section>

      <section className="dashboard-grid">
        <article className="surface-card section-card">
          <div className="section-head section-head-tight">
            <h2>Pending Part Requests</h2>
          </div>
          <div className="activity-list">
            {partRequests
              .filter((r) => r.status === "Pending")
              .slice(0, 6)
              .map((r) => (
                <div key={r.id} className="activity-row">
                  <div>
                    <p className="activity-label">
                      {customers.find((c) => c.id === r.customerId)?.fullName ||
                        r.customerName ||
                        "Unknown"}
                    </p>
                    <p className="muted-text" style={{ fontSize: "0.8rem" }}>
                      {r.partName} · {r.requestDate}
                    </p>
                  </div>
                  <p style={{ fontSize: "0.84rem", fontWeight: 550 }}>{r.status}</p>
                </div>
              ))}
            {partRequests.filter((r) => r.status === "Pending").length === 0 && (
              <p className="muted-text">No pending part requests.</p>
            )}
          </div>
        </article>

        <article className="surface-card section-card">
          <div className="section-head section-head-tight">
            <h2>Overdue Payments</h2>
          </div>
          <div className="activity-list">
            {overdueCredits.slice(0, 6).map((inv) => (
              <div
                key={inv.id}
                className="activity-row"
                style={{ background: "#fff4e5" }}
              >
                <div>
                  <p className="activity-label">{inv.customerName}</p>
                  <p className="muted-text" style={{ fontSize: "0.8rem" }}>
                    Invoice {inv.invoiceNumber} · due {inv.dueDate}
                  </p>
                </div>
                <div style={{ textAlign: "right" }}>
                  <p style={{ fontSize: "0.84rem", fontWeight: 700, color: "#b45309" }}>
                    {formatCurrency(inv.remainingAmount ?? inv.grandTotal)}
                  </p>
                </div>
              </div>
            ))}
            {overdueCredits.length === 0 && (
              <p className="muted-text">No overdue payments.</p>
            )}
          </div>
        </article>
      </section>
    </>
  );
}

export default StaffDashboard;
