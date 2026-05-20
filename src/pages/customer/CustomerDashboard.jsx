import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { useCustomerPortal } from "../../hooks/useCustomerPortal";
import {
  computePurchaseTotals,
  flattenPurchasesFromInvoices,
  formatNumber,
  getCustomerAppointments,
  getCustomerPortalProfile,
  getCustomerPurchases,
  getCustomerVehicles,
  getRecentAppointments,
  getUpcomingAppointments,
} from "../../services/customerPortalService";

const quickActions = [
  {
    to: "/customer/appointments",
    label: "Book service",
    desc: "Schedule maintenance",
    icon: "calendar",
  },
  {
    to: "/customer/add-vehicle",
    label: "Add vehicle",
    desc: "Register a new car",
    icon: "car",
  },
  {
    to: "/customer/parts-request",
    label: "Request parts",
    desc: "Order hard-to-find items",
    icon: "parts",
  },
  {
    to: "/customer/history",
    label: "View purchases",
    desc: "Invoices & receipts",
    icon: "receipt",
  },
];

function QuickActionIcon({ name }) {
  const stroke = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "1.75",
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
  };

  switch (name) {
    case "calendar":
      return (
        <svg {...stroke}>
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <path d="M16 2v4M8 2v4M3 10h18" />
        </svg>
      );
    case "car":
      return (
        <svg {...stroke}>
          <path d="M5 17h14M6 17l1-5h10l1 5M7 12l1.5-4h7L17 12" />
          <circle cx="7.5" cy="17" r="1.5" />
          <circle cx="16.5" cy="17" r="1.5" />
        </svg>
      );
    case "parts":
      return (
        <svg {...stroke}>
          <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
        </svg>
      );
    default:
      return (
        <svg {...stroke}>
          <path d="M6 2h12v20l-3-2-3 2-3-2-3 2V2z" />
          <path d="M9 7h6M9 11h6" />
        </svg>
      );
  }
}

function formatGreetingDate() {
  return new Date().toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatShortDate(value) {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function appointmentStatusClass(status) {
  const normalized = String(status || "").toLowerCase();
  if (normalized === "completed") return "status-chip status-chip-available";
  if (normalized === "rejected" || normalized === "cancelled") {
    return "status-chip status-chip-cancelled";
  }
  if (normalized === "pending") return "status-chip status-chip-sourcing";
  return "status-chip status-chip-pending";
}

function DashboardSkeleton() {
  return (
    <div className="customer-dashboard customer-dashboard-apple">
      <div className="customer-dashboard-hero customer-dashboard-hero-skeleton" />
      <div className="customer-quick-actions customer-quick-actions-skeleton">
        {[1, 2, 3, 4].map((id) => (
          <div key={id} className="customer-skeleton-card customer-skeleton-quick" />
        ))}
      </div>
    </div>
  );
}

function CustomerDashboard() {
  const { currentUser } = useAuth();
  const { ready, error: portalError } = useCustomerPortal();
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [vehicles, setVehicles] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    if (!ready) return;

    async function load() {
      setLoading(true);
      setLoadError("");
      try {
        const [profileData, vehicleData, purchaseData, appointmentData] = await Promise.all([
          getCustomerPortalProfile(),
          getCustomerVehicles(),
          getCustomerPurchases(),
          getCustomerAppointments(),
        ]);
        setProfile(profileData);
        setVehicles(vehicleData);
        setInvoices(purchaseData);
        setAppointments(appointmentData);
      } catch (err) {
        setProfile(null);
        setVehicles([]);
        setInvoices([]);
        setAppointments([]);
        setLoadError(err.message || "Failed to load dashboard.");
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [ready]);

  const purchases = useMemo(() => flattenPurchasesFromInvoices(invoices), [invoices]);
  const totals = useMemo(() => computePurchaseTotals(invoices), [invoices]);
  const upcomingAppointments = useMemo(
    () => getUpcomingAppointments(appointments),
    [appointments],
  );
  const recentAppointments = useMemo(
    () => getRecentAppointments(appointments, 5),
    [appointments],
  );

  const dashboardAppointments = useMemo(() => {
    const seenIds = new Set();
    return [...upcomingAppointments, ...recentAppointments]
      .filter((appointment) => {
        if (seenIds.has(appointment.id)) return false;
        seenIds.add(appointment.id);
        return true;
      })
      .slice(0, 5);
  }, [recentAppointments, upcomingAppointments]);

  const displayName = currentUser?.fullName || profile?.fullName || "there";

  if (!ready || loading) {
    return (
      <DashboardSkeleton />
    );
  }

  if (loadError) {
    return (
      <section className="sync-banner sync-banner-warn">
        <p>{portalError || loadError}</p>
      </section>
    );
  }

  return (
    <div className="customer-dashboard customer-dashboard-apple">
      <section className="customer-dashboard-hero customer-apple-hero">
        <div className="customer-dashboard-hero-main">
          <div>
            <p className="eyebrow-text">Customer workspace</p>
            <h1 className="customer-dashboard-title">Welcome back, {displayName}</h1>
            <p className="customer-dashboard-subtitle">{formatGreetingDate()}</p>
          </div>
        </div>
        <div className="customer-dashboard-hero-meta">
          <div className="customer-hero-stat">
            <span className="customer-hero-stat-label">Total vehicles</span>
            <span className="customer-hero-stat-value numeric-text">
              {formatNumber(vehicles.length)}
            </span>
          </div>
          <div className="customer-hero-stat">
            <span className="customer-hero-stat-label">Upcoming appointments</span>
            <span className="customer-hero-stat-value numeric-text">
              {formatNumber(upcomingAppointments.length)}
            </span>
          </div>
          <div className="customer-hero-stat">
            <span className="customer-hero-stat-label">Total purchases</span>
            <span className="customer-hero-stat-value numeric-text">
              {formatNumber(totals.totalPurchases)}
            </span>
          </div>
          <div className="customer-hero-stat">
            <span className="customer-hero-stat-label">Total spent</span>
            <span className="customer-hero-stat-value customer-hero-stat-currency">
              <span className="currency-prefix">NPR</span>
              <span className="numeric-text">{formatNumber(totals.totalSpent)}</span>
            </span>
          </div>
          <div className="customer-hero-stat">
            <span className="customer-hero-stat-label">Loyalty savings</span>
            <span className="customer-hero-stat-value customer-hero-stat-currency">
              <span className="currency-prefix">NPR</span>
              <span className="numeric-text">{formatNumber(totals.totalDiscount)}</span>
            </span>
          </div>
        </div>
      </section>

      <section className="customer-quick-actions" aria-label="Quick actions">
        {quickActions.map((action) => (
          <Link key={action.to} to={action.to} className="customer-quick-action-card">
            <span className="customer-quick-action-icon" aria-hidden="true">
              <QuickActionIcon name={action.icon} />
            </span>
            <span className="customer-quick-action-copy">
              <span className="customer-quick-action-label">{action.label}</span>
              <span className="customer-quick-action-desc">{action.desc}</span>
            </span>
            <span className="customer-quick-action-chevron" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="m9 6 6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
          </Link>
        ))}
      </section>

      <section className="dashboard-grid customer-dashboard-grid">
        <article className="customer-apple-panel section-card customer-panel">
          <div className="section-head section-head-tight section-head-row">
            <div>
              <h2>Recent purchases</h2>
              <p className="muted-text">Latest parts from your invoices</p>
            </div>
            <button
              type="button"
              className="app-button app-button-outline"
              onClick={() => navigate("/customer/history")}
            >
              View all
            </button>
          </div>

          {purchases.length === 0 ? (
            <div className="customer-empty-state">
              <p className="muted-text">No purchases yet.</p>
              <button
                type="button"
                className="app-button"
                onClick={() => navigate("/customer/parts-request")}
              >
                Request a part
              </button>
            </div>
          ) : (
            <div className="compact-list">
              {purchases.slice(0, 5).map((purchase) => (
                <div key={purchase.id} className="compact-row customer-apple-row">
                  <div>
                    <p className="compact-row-title">{purchase.productName}</p>
                    <p className="muted-text compact-row-subtext">
                      Qty {purchase.quantity} · {formatShortDate(purchase.purchaseDate)}
                    </p>
                  </div>
                  <div className="compact-row-right">
                    <p className="compact-row-value numeric-text">
                      <span className="currency-prefix">NPR</span>{" "}
                      <span className="currency-amount">{formatNumber(purchase.totalPrice)}</span>
                    </p>
                    <span className="profile-chip">{purchase.paymentStatus}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </article>

        <article className="customer-apple-panel section-card customer-panel">
          <div className="section-head section-head-tight section-head-row">
            <div>
              <h2>Your vehicles</h2>
              <p className="muted-text">Tap a vehicle for full details</p>
            </div>
            <button
              type="button"
              className="app-button"
              onClick={() => navigate("/customer/add-vehicle")}
            >
              Add vehicle
            </button>
          </div>

          {vehicles.length === 0 ? (
            <div className="customer-empty-state">
              <p className="muted-text">No vehicles saved yet.</p>
              <button
                type="button"
                className="app-button"
                onClick={() => navigate("/customer/add-vehicle")}
              >
                Add your first vehicle
              </button>
            </div>
          ) : (
            <div className="compact-vehicle-grid">
              {vehicles.map((vehicle) => (
                <button
                  key={vehicle.id}
                  type="button"
                  className="compact-vehicle-card customer-apple-vehicle-card"
                  onClick={() =>
                    navigate("/customer/profile-vehicles", { state: { vehicleId: vehicle.id } })
                  }
                >
                  <div>
                    <p className="compact-vehicle-title">
                      {vehicle.brand ? `${vehicle.brand} ` : ""}
                      {vehicle.model || "Vehicle"}
                    </p>
                    <p className="muted-text compact-vehicle-meta">
                      {vehicle.licensePlate || "No plate"}
                    </p>
                  </div>
                  <span className="profile-chip">View</span>
                </button>
              ))}
            </div>
          )}
        </article>
      </section>

      <section className="customer-apple-panel section-card customer-panel">
        <div className="section-head section-head-tight section-head-row">
          <div>
            <h2>Appointments</h2>
            <p className="muted-text">Upcoming and recent service bookings</p>
          </div>
          <button
            type="button"
            className="app-button"
            onClick={() => navigate("/customer/appointments")}
          >
            Book appointment
          </button>
        </div>

        {dashboardAppointments.length === 0 ? (
          <div className="customer-empty-state">
            <p className="muted-text">No appointments scheduled.</p>
            <button
              type="button"
              className="app-button"
              onClick={() => navigate("/customer/appointments")}
            >
              Schedule service
            </button>
          </div>
        ) : (
          <div className="compact-list">
            {dashboardAppointments.map((appointment) => (
              <div
                key={appointment.id}
                className="compact-row compact-row-clickable customer-apple-row"
                onClick={() => navigate("/customer/appointments")}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === "Enter" && navigate("/customer/appointments")}
              >
                <div>
                  <p className="compact-row-title">{appointment.type}</p>
                  <p className="muted-text compact-row-subtext">
                    {formatShortDate(appointment.date)} ·{" "}
                    {appointment.slotLabel || appointment.slotStart}
                  </p>
                </div>
                <div className="compact-row-right">
                  <span className={appointmentStatusClass(appointment.status)}>
                    {appointment.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default CustomerDashboard;
