import { useEffect, useMemo, useState } from "react";
import { getAllAppointments } from "../../services/appointmentService";
import { getCustomers } from "../../services/customerService";
import KpiCard from "../../components/KpiCard";
import { useNavigate, useLocation } from "react-router-dom";

function findCustomerName(customers, id) {
  const c = customers.find((x) => x.id === id);
  return c ? c.fullName : "Unknown";
}

function findCustomerContact(customers, id) {
  const c = customers.find((x) => x.id === id);
  return c ? c.phone : "N/A";
}

function findCustomerVehicle(customers, id) {
  const c = customers.find((x) => x.id === id);
  return c ? `${c.vehicle?.make || ""} ${c.vehicle?.model || ""}`.trim() : "N/A";
}

function findCustomer(customers, id) {
  return customers.find((x) => x.id === id);
}

function getCustomerSearchText(customer) {
  if (!customer) return "";

  return [
    customer.fullName,
    customer.phone,
    customer.email,
    customer.vehicle?.registrationNumber,
    customer.vehicle?.make,
    customer.vehicle?.model,
    customer.vehicle?.vin,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

// Service type categories for filtering
const SERVICE_TYPES = [
  "Full Vehicle Service",
  "Brake Inspection",
  "Wheel Alignment",
  "Oil Change",
  "Battery Check",
  "Suspension Repair",
  "AC Service",
  "Engine Tune-up",
  "Tire Service",
  "Engine Repair",
  "General Maintenance",
];

const STATUS_COLORS = {
  Pending: "#f59e0b",
  Upcoming: "#3b82f6",
  Accepted: "#10b981",
  Completed: "#8b5cf6",
  Rejected: "#ef4444",
  Rescheduled: "#f97316",
};

const STATUS_BADGE_BG = {
  Pending: "rgba(245, 158, 11, 0.1)",
  Upcoming: "rgba(59, 130, 246, 0.1)",
  Accepted: "rgba(16, 185, 129, 0.1)",
  Completed: "rgba(139, 92, 246, 0.1)",
  Rejected: "rgba(239, 68, 68, 0.1)",
  Rescheduled: "rgba(249, 115, 22, 0.1)",
};

export default function AppointmentManagement() {
  const navigate = useNavigate();
  const location = useLocation();
  const appointmentsBasePath = location.pathname.startsWith("/admin")
    ? "/admin/appointments"
    : "/staff/appointments";
  const [appointments, setAppointments] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    async function load() {
      setLoading(true);
      setLoadError("");
      try {
        const [appointmentData, customerData] = await Promise.all([
          getAllAppointments(),
          getCustomers(),
        ]);
        setAppointments(appointmentData);
        setCustomers(customerData);
      } catch (err) {
        setAppointments([]);
        setCustomers([]);
        setLoadError(err.message || "Failed to load appointments.");
      } finally {
        setLoading(false);
      }
    }

    load();
  }, []);

  // Filter states
  const [statusFilter, setStatusFilter] = useState("");
  const [dateFromFilter, setDateFromFilter] = useState("");
  const [dateToFilter, setDateToFilter] = useState("");
  const [serviceTypeFilter, setServiceTypeFilter] = useState("");
  
  // Dynamic customer search states
  const [customerSearchQuery, setCustomerSearchQuery] = useState("");
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState(null);

  // Calculate statistics
  const stats = useMemo(() => {
    return {
      pending: appointments.filter(
        (a) => a.status === "Pending" || a.status === "Upcoming"
      ).length,
      completed: appointments.filter((a) => a.status === "Completed").length,
      confirmed: appointments.filter((a) => a.status === "Accepted").length,
      rejected: appointments.filter((a) => a.status === "Rejected").length,
    };
  }, [appointments]);

  // Generate customer suggestions based on search query
  const customerSuggestions = useMemo(() => {
    if (!showCustomerDropdown) return [];
    
    if (!customerSearchQuery.trim()) {
      return customers.slice(0, 8);
    }

    const q = customerSearchQuery.trim().toLowerCase();
    const filtered = customers.filter((c) => {
      return (
        c.fullName?.toLowerCase().includes(q) ||
        (c.phone || "").includes(q) ||
        (c.email || "").toLowerCase().includes(q) ||
        (c.vehicle?.registrationNumber || "").toLowerCase().includes(q)
      );
    });

    return filtered.slice(0, 8);
  }, [showCustomerDropdown, customerSearchQuery]);

  const normalizedCustomerQuery = customerSearchQuery.trim().toLowerCase();

  // Apply filters
  const filteredAppointments = useMemo(() => {
    return appointments.filter((appointment) => {
      const customer = findCustomer(customers, appointment.customerId);
      const customerSearchText = getCustomerSearchText(customer);

      if (
        selectedCustomerId &&
        Number(appointment.customerId) !== Number(selectedCustomerId)
      ) {
        return false;
      }

      const serviceType = (appointment.type || appointment.service || "").toLowerCase();

      if (
        normalizedCustomerQuery &&
        !customerSearchText.includes(normalizedCustomerQuery) &&
        !serviceType.includes(normalizedCustomerQuery) &&
        !String(appointment.id).includes(normalizedCustomerQuery)
      ) {
        return false;
      }

      // Status filter
      if (statusFilter) {
        if (statusFilter === "Pending" && !["Pending", "Upcoming"].includes(appointment.status)) {
          return false;
        }
        if (statusFilter === "Completed" && appointment.status !== "Completed") {
          return false;
        }
        if (statusFilter === "Accepted" && appointment.status !== "Accepted") {
          return false;
        }
        if (statusFilter === "Rejected" && appointment.status !== "Rejected") {
          return false;
        }
      }

      // Date filters
      if (dateFromFilter && new Date(appointment.date) < new Date(dateFromFilter)) {
        return false;
      }
      if (dateToFilter && new Date(appointment.date) > new Date(dateToFilter)) {
        return false;
      }

      if (
        serviceTypeFilter &&
        (appointment.type || appointment.service) !== serviceTypeFilter
      ) {
        return false;
      }

      return true;
    });
  }, [
    appointments,
    statusFilter,
    dateFromFilter,
    dateToFilter,
    serviceTypeFilter,
    selectedCustomerId,
    normalizedCustomerQuery,
  ]);

  function resetFilters() {
    setStatusFilter("");
    setDateFromFilter("");
    setDateToFilter("");
    setServiceTypeFilter("");
    setCustomerSearchQuery("");
    setSelectedCustomerId(null);
    setShowCustomerDropdown(false);
  }

  function handleCustomerSearchFocus() {
    setShowCustomerDropdown(true);
  }

  function handleCustomerSearchBlur() {
    window.setTimeout(() => {
      setShowCustomerDropdown(false);
    }, 120);
  }

  function selectCustomer(customer) {
    setSelectedCustomerId(customer.id);
    setCustomerSearchQuery(customer.fullName);
    setShowCustomerDropdown(false);
  }

  function handleCustomerSearchChange(value) {
    setCustomerSearchQuery(value);
    if (!value.trim()) {
      setSelectedCustomerId(null);
    }
  }

  function handleViewDetails(appointmentId) {
    navigate(`${appointmentsBasePath}/${appointmentId}`);
  }

  return (
    <>
      <section className="page-header">
        <p className="eyebrow-text">Staff · Appointments</p>
        <h1>Appointment Management</h1>
        <p className="muted-text">Manage incoming appointment requests from customers.</p>
        <div className="page-meta-chips">
          <span>{appointments.length} total requests</span>
          <span>{stats.pending} active queue</span>
          <span>{filteredAppointments.length} visible</span>
        </div>
      </section>

      {loadError && (
        <section className="sync-banner sync-banner-warn">
          <p>{loadError}</p>
        </section>
      )}

      {/* Statistics Cards */}
      <div className="kpi-grid kpi-grid-compact-four">
        <KpiCard
          title="Pending Appointments"
          value={stats.pending}
          hint="Awaiting confirmation"
        />
        <KpiCard
          title="Completed Appointments"
          value={stats.completed}
          hint="Successfully finished"
        />
        <KpiCard
          title="Confirmed Appointments"
          value={stats.confirmed}
          hint="Accepted by staff"
        />
        <KpiCard
          title="Cancelled/Rejected"
          value={stats.rejected}
          hint="Not proceeding"
        />
      </div>

      {/* Search & Filter Section */}
      <article className="surface-card section-card">
        <div className="section-head">
          <h2>Search & Filter Appointments</h2>
        </div>

        <div className="filter-container">
          {/* Dynamic Customer Search */}
          <div className="filter-group field-wrap-autocomplete">
            <label htmlFor="customer-search" className="filter-label">
              Customer Search
            </label>
            <input
              id="customer-search"
              type="text"
              className="field-input"
              placeholder="Search by name, phone, email, or vehicle number..."
              value={customerSearchQuery}
              onChange={(e) => handleCustomerSearchChange(e.target.value)}
              onFocus={handleCustomerSearchFocus}
              onBlur={handleCustomerSearchBlur}
              autoComplete="off"
            />
            {showCustomerDropdown && customerSuggestions.length > 0 && (
              <div className="suggestions-list suggestions-list-floating suggestions-list-customer">
                {customerSuggestions.map((customer) => (
                  <button
                    key={customer.id}
                    type="button"
                    className="suggestion-item"
                    onMouseDown={(event) => {
                      event.preventDefault();
                      selectCustomer(customer);
                    }}
                  >
                    <span className="suggestion-title">{customer.fullName}</span>
                    <span className="suggestion-subtitle">
                      {customer.phone}
                      {customer.vehicle?.registrationNumber ? ` · ${customer.vehicle.registrationNumber}` : ""}
                      {customer.email ? ` · ${customer.email}` : ""}
                      {customer.vehicle?.make ? ` · ${customer.vehicle.make} ${customer.vehicle.model}` : ""}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Status Filter */}
          <div className="filter-group">
            <label htmlFor="status" className="filter-label">
              Status
            </label>
            <select
              id="status"
              className="field-input"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Statuses</option>
              <option value="Pending">Pending/Upcoming</option>
              <option value="Completed">Completed</option>
              <option value="Accepted">Confirmed</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>

          {/* Service Type Filter */}
          <div className="filter-group">
            <label htmlFor="service-type" className="filter-label">
              Service Type
            </label>
            <select
              id="service-type"
              className="field-input"
              value={serviceTypeFilter}
              onChange={(e) => setServiceTypeFilter(e.target.value)}
            >
              <option value="">All Services</option>
              {SERVICE_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>

          {/* Date From Filter */}
          <div className="filter-group">
            <label htmlFor="date-from" className="filter-label">
              From Date
            </label>
            <input
              id="date-from"
              type="date"
              className="field-input"
              value={dateFromFilter}
              onChange={(e) => setDateFromFilter(e.target.value)}
            />
          </div>

          {/* Date To Filter */}
          <div className="filter-group">
            <label htmlFor="date-to" className="filter-label">
              To Date
            </label>
            <input
              id="date-to"
              type="date"
              className="field-input"
              value={dateToFilter}
              onChange={(e) => setDateToFilter(e.target.value)}
            />
          </div>

          {/* Filter Actions */}
          <div className="filter-actions">
            <button className="app-button" onClick={resetFilters}>
              Reset Filters
            </button>
          </div>
        </div>

        {selectedCustomerId && (
          <p className="filter-results-text" style={{ marginBottom: "0.5rem", color: "var(--brand)" }}>
            <strong>Filtered by:</strong> {customerSearchQuery}
          </p>
        )}

        <p className="filter-results-text">
          Showing {filteredAppointments.length} of {appointments.length} appointments
        </p>
      </article>

      {/* Appointments Table */}
      <article className="surface-card section-card">
        <div className="section-head">
          <h2>All Appointments</h2>
        </div>

        {loading ? (
          <p className="muted-text panel-state-text">Loading appointments…</p>
        ) : filteredAppointments.length === 0 ? (
          <section className="panel-state-empty">
            <h3>No matching appointments</h3>
            <p className="muted-text">Try changing status, date range, or customer query.</p>
            <button className="app-button app-button-secondary" onClick={resetFilters}>
              Clear Filters
            </button>
          </section>
        ) : (
          <div className="table-wrap">
            <table className="appointments-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Customer Name</th>
                  <th>Vehicle</th>
                  <th>Service Type</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredAppointments.map((appointment) => (
                  <tr key={appointment.id}>
                    <td>
                      <span className="date-cell">
                        {new Date(appointment.date).toLocaleDateString("en-US", {
                          weekday: "short",
                          month: "short",
                          day: "numeric",
                        })}{" "}
                        @ {appointment.time}
                      </span>
                    </td>
                    <td>
                      {appointment.customerName ||
                        findCustomerName(customers, appointment.customerId)}
                    </td>
                    <td>
                      {appointment.vehicleInfo ||
                        findCustomerVehicle(customers, appointment.customerId) ||
                        "—"}
                    </td>
                    <td>{appointment.type || appointment.service}</td>
                    <td>
                      <span
                        className="status-badge"
                        style={{
                          backgroundColor: STATUS_BADGE_BG[appointment.status],
                          color: STATUS_COLORS[appointment.status],
                        }}
                      >
                        {appointment.status}
                      </span>
                    </td>
                    <td>
                      <button
                        className="row-button-view-details"
                        onClick={() => handleViewDetails(appointment.id)}
                      >
                        View Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </article>
    </>
  );
}
