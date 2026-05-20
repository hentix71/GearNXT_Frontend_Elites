import { useEffect, useMemo, useState } from "react";
import { useCustomerPortal } from "../../hooks/useCustomerPortal";
import { buildPreferredDateTime, getCustomerAppointments, getCustomerPortalProfile, getCustomerVehicles } from "../../services/customerPortalService";
import { getAppointmentSlots, createAppointment } from "../../services/appointmentService";

const serviceTypes = [
  "Full Vehicle Service",
  "Oil Change",
  "Brake Inspection",
  "Wheel Alignment",
  "AC Service",
  "Battery Check",
  "Engine Tune-up",
  "Suspension Repair",
  "Transmission Service",
  "Tire Rotation",
];

function formatLongDate(value) {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function Appointments() {
  const { ready, error: portalError } = useCustomerPortal();
  const [appointments, setAppointments] = useState([]);
  const [customer, setCustomer] = useState(null);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [form, setForm] = useState({ type: "", date: "", slotStart: "", notes: "" });
  const [slots, setSlots] = useState([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsError, setSlotsError] = useState("");
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [historyStatusFilter, setHistoryStatusFilter] = useState("all");
  const [historyDateFilter, setHistoryDateFilter] = useState("");

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const minDate = tomorrow.toISOString().slice(0, 10);

  useEffect(() => {
    if (!ready) return;

    async function load() {
      setLoading(true);
      setLoadError("");
      try {
        const [appointmentData, profileData, vehicleData] = await Promise.all([
          getCustomerAppointments(),
          getCustomerPortalProfile(),
          getCustomerVehicles(),
        ]);
        setAppointments(appointmentData);
        setCustomer(profileData);
        setVehicles(vehicleData);
      } catch (err) {
        setLoadError(err.message || "Failed to load appointments.");
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [ready]);

  useEffect(() => {
    async function loadSlots() {
      if (!form.date) {
        setSlots([]);
        setSlotsError("");
        return;
      }
      setSlotsLoading(true);
      setSlotsError("");
      try {
        const data = await getAppointmentSlots(form.date);
        // transform payload time (HH:mm) to display label and value (hh:mm AM/PM)
        const mapped = data.map((s) => {
          const [hh, mm] = (s.time || "").split(":");
          if (!hh) return { raw: s };
          let hour = Number(hh);
          const isPm = hour >= 12;
          const displayHour = hour % 12 === 0 ? 12 : hour % 12;
          const ampm = isPm ? "PM" : "AM";
          const value = `${String(displayHour).padStart(2, "0")}:${mm} ${ampm}`;
          return {
            time: s.time,
            value,
            label: `${value} — ${s.bookedCount}/${s.capacity} booked`,
            bookedCount: s.bookedCount,
            capacity: s.capacity,
            isFull: s.isFull,
          };
        });
        setSlots(mapped);
      } catch (err) {
        setSlots([]);
        setSlotsError(err.message || "Unable to load slots for this date.");
      } finally {
        setSlotsLoading(false);
      }
    }

    loadSlots();
  }, [form.date]);

  const primaryVehicle = vehicles[0] || null;

  const filteredAppointments = useMemo(() => {
    const normalizeStatus = (appointment) => {
      const raw = String(appointment.status || "").toLowerCase();
      if (!raw || raw === "upcoming") {
        if (appointment.date) {
          const slot = /^\d{2}:\d{2}$/.test(appointment.slotStart || "")
            ? `${appointment.slotStart}:00`
            : "23:59:00";
          const parsed = new Date(`${appointment.date}T${slot}`);
          if (!Number.isNaN(parsed.getTime()) && parsed.getTime() < Date.now()) {
            return "completed";
          }
        }
        return "upcoming";
      }
      return raw;
    };

    return appointments.filter((appointment) => {
      const status = normalizeStatus(appointment);
      if (historyStatusFilter !== "all" && status !== historyStatusFilter) {
        return false;
      }
      if (historyDateFilter && appointment.date !== historyDateFilter) {
        return false;
      }
      return true;
    });
  }, [appointments, historyDateFilter, historyStatusFilter]);

  function handleChange(field, value) {
    setForm((previous) => ({ ...previous, [field]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSuccess("");
    setError("");

    if (!form.type || !form.date || !form.slotStart) {
      setError("Please select service type, date, and time.");
      return;
    }

    const preferredDate = buildPreferredDateTime(form.date, form.slotStart);
    if (!preferredDate) {
      setError("Invalid appointment time.");
      return;
    }

    setSubmitting(true);
    try {
      const created = await createAppointment({
        serviceType: form.type,
        preferredDate,
        notes: form.notes,
      });
      setAppointments((previous) => [created, ...previous]);
      setSuccess(`Appointment booked for ${form.date} at ${form.slotStart}`);
      setForm((previous) => ({ ...previous, slotStart: "", notes: "" }));
      // refresh slots immediately
      try {
        const refreshed = await getAppointmentSlots(form.date);
        const mapped = refreshed.map((s) => {
          const [hh, mm] = (s.time || "").split(":");
          let hour = Number(hh);
          const isPm = hour >= 12;
          const displayHour = hour % 12 === 0 ? 12 : hour % 12;
          const ampm = isPm ? "PM" : "AM";
          const value = `${String(displayHour).padStart(2, "0")}:${mm} ${ampm}`;
          return {
            time: s.time,
            value,
            label: `${value} — ${s.bookedCount}/${s.capacity} booked`,
            bookedCount: s.bookedCount,
            capacity: s.capacity,
            isFull: s.isFull,
          };
        });
        setSlots(mapped);
      } catch {}
    } catch (err) {
      setError(err.message || "Failed to book appointment.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!ready || loading) {
    return (
      <section className="page-header">
        <p className="muted-text">{portalError || "Loading appointments…"}</p>
      </section>
    );
  }

  return (
    <>
      <section className="page-header">
        <p className="eyebrow-text">Customer</p>
        <h1>Service Appointments</h1>
        <p className="muted-text">Book a service slot and review your appointment history.</p>
      </section>

      {loadError && (
        <section className="sync-banner sync-banner-warn">
          <p>{loadError}</p>
        </section>
      )}

      <section className="surface-card section-card">
        <div className="section-head section-head-tight">
          <h2>Book New Appointment</h2>
        </div>

        <form className="appointment-form" onSubmit={handleSubmit}>
          <label className="field-wrap">
            Service Type
            <select
              className="field-input"
              value={form.type}
              onChange={(e) => handleChange("type", e.target.value)}
              required
            >
              <option value="">Select service…</option>
              {serviceTypes.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </label>

          <label className="field-wrap">
            Appointment Date
            <input
              className="field-input"
              type="date"
              value={form.date}
              min={minDate}
              onChange={(e) => handleChange("date", e.target.value)}
              required
            />
          </label>

          <label className="field-wrap">
            Time Slot
            <select
              className="field-input"
              value={form.slotStart}
              onChange={(e) => handleChange("slotStart", e.target.value)}
              required
              disabled={!form.date || slotsLoading || slots.length === 0}
            >
              <option value="">
                {!form.date
                  ? "Select a date first…"
                  : slotsLoading
                    ? "Loading slots…"
                    : slots.length === 0
                      ? "No slots available"
                      : "Select time…"}
              </option>
              {slots.map((slot) => (
                <option key={slot.value} value={slot.value} disabled={slot.isFull}>
                  {slot.label}
                </option>
              ))}
            </select>
          </label>

          {slotsError && (
            <section className="sync-banner sync-banner-warn sync-banner-spaced">
              <p>{slotsError}</p>
            </section>
          )}

          <label className="field-wrap field-wrap-wide">
            Notes (optional)
            <input
              className="field-input"
              value={form.notes}
              onChange={(e) => handleChange("notes", e.target.value)}
            />
          </label>

          <div className="row-actions">
            <button type="submit" className="app-button" disabled={submitting}>
              {submitting ? "Booking…" : "Book Appointment"}
            </button>
          </div>
        </form>

        {error && (
          <section className="sync-banner sync-banner-warn sync-banner-spaced">
            <p>{error}</p>
          </section>
        )}
        {success && (
          <section className="sync-banner sync-banner-ok sync-banner-spaced">
            <p>{success}</p>
          </section>
        )}
      </section>

      <section className="surface-card section-card">
        <div className="section-head section-head-tight">
          <h2>Appointment History</h2>
        </div>

        <div className="appointment-history-filters">
          <label className="field-wrap">
            Filter By Date
            <input
              className="field-input"
              type="date"
              value={historyDateFilter}
              onChange={(e) => setHistoryDateFilter(e.target.value)}
            />
          </label>
          <label className="field-wrap">
            Filter By Status
            <select
              className="field-input"
              value={historyStatusFilter}
              onChange={(e) => setHistoryStatusFilter(e.target.value)}
            >
              <option value="all">All</option>
              <option value="upcoming">Upcoming</option>
              <option value="pending">Pending</option>
              <option value="accepted">Accepted</option>
              <option value="completed">Completed</option>
              <option value="rejected">Rejected</option>
            </select>
          </label>
        </div>

        {filteredAppointments.length === 0 ? (
          <p className="muted-text">No appointments found.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Service</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {filteredAppointments.map((appointment) => (
                  <tr key={appointment.id}>
                    <td>{formatLongDate(appointment.date)}</td>
                    <td>{appointment.type}</td>
                    <td>
                      <span className="profile-chip">{appointment.status || "Upcoming"}</span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="app-button app-button-outline"
                        onClick={() => setSelectedAppointment(appointment)}
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selectedAppointment && (
        <div className="modal-overlay" role="presentation" onClick={() => setSelectedAppointment(null)}>
          <div
            className="modal-card surface-card"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <h2>Appointment Details</h2>
            <div className="detail-list">
              <div className="detail-row">
                <span className="detail-label">Customer</span>
                <span>{customer?.fullName}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Vehicle</span>
                <span>
                  {primaryVehicle
                    ? `${primaryVehicle.brand} ${primaryVehicle.model} · ${primaryVehicle.licensePlate}`
                    : "—"}
                </span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Service</span>
                <span>{selectedAppointment.type}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Date</span>
                <span>{formatLongDate(selectedAppointment.date)}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Time</span>
                <span>{selectedAppointment.slotLabel || selectedAppointment.slotStart}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Status</span>
                <span>{selectedAppointment.status}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Notes</span>
                <span>{selectedAppointment.notes || "—"}</span>
              </div>
            </div>
            <button type="button" className="app-button" onClick={() => setSelectedAppointment(null)}>
              Close
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export default Appointments;
