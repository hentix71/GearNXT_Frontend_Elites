import { useEffect, useState } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import {
  getAppointmentById,
  updateAppointment,
} from "../../services/appointmentService";
import { buildPreferredDateTime } from "../../services/customerPortalService";
import { getCustomers } from "../../services/customerService";
import AppointmentActionModal from "../../components/AppointmentActionModal";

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

export default function AppointmentDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const appointmentsListPath = location.pathname.startsWith("/admin")
    ? "/admin/appointments"
    : "/staff/appointments";
  const [appointment, setAppointment] = useState(null);
  const [customer, setCustomer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [modalAction, setModalAction] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    async function load() {
      setLoading(true);
      setLoadError("");
      try {
        const [appointmentData, customerData] = await Promise.all([
          getAppointmentById(id),
          getCustomers(),
        ]);
        setAppointment(appointmentData);
        const matched = customerData.find(
          (c) => Number(c.id) === Number(appointmentData.customerId)
        );
        setCustomer(matched || null);
      } catch (err) {
        setAppointment(null);
        setCustomer(null);
        setLoadError(err.message || "Failed to load appointment.");
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [id]);

  if (loading) {
    return (
      <section className="page-header">
        <p className="muted-text">Loading appointment…</p>
      </section>
    );
  }

  if (loadError || !appointment) {
    return (
      <div className="page-header">
        <h1>Appointment Not Found</h1>
        {loadError && <p className="auth-error">{loadError}</p>}
        <button className="app-button" onClick={() => navigate(appointmentsListPath)}>
          Back to Appointments
        </button>
      </div>
    );
  }

  function handleActionClick(action) {
    setModalAction(action);
    setShowModal(true);
    setError("");
    setSuccessMessage("");
  }

  async function handleActionSubmit(data) {
    if (!data.notes.trim()) {
      setError("Notes are required");
      return;
    }

    if (data.action === "Reschedule" && (!data.newDate || !data.newTime)) {
      setError("Date and time are required for reschedule");
      return;
    }

    setSaving(true);
    setError("");

    try {
      const payload = {
        status: data.action,
        notes: data.notes.trim(),
      };

      if (data.action === "Reschedule") {
        payload.status = "Reschedule";
        payload.preferredDate = buildPreferredDateTime(data.newDate, data.newTime);
      }

      const updated = await updateAppointment(appointment.id, payload);
      setAppointment(updated);
      setShowModal(false);
      setModalAction(null);
      setSuccessMessage(`Appointment ${updated.status.toLowerCase()} successfully.`);
      if (updated.emailError) {
        setError(`Email failed: ${updated.emailError}`);
      }
    } catch (err) {
      setError(err.message || "Failed to update appointment.");
    } finally {
      setSaving(false);
    }
  }

  const formattedDate = new Date(appointment.date).toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const vehicleLabel =
    appointment.vehicleInfo ||
    (customer?.vehicle
      ? `${customer.vehicle.make || ""} ${customer.vehicle.model || ""}`.trim()
      : "—");

  const isEditable = ["Upcoming", "Pending", "Rescheduled"].includes(
    appointment.status
  );
  const canComplete = appointment.status === "Accepted";

  return (
    <>
      <section className="page-header">
        <button
          className="back-button"
          onClick={() => navigate(appointmentsListPath)}
          title="Go back to appointments"
        >
          ← Go Back
        </button>
        <p className="eyebrow-text">Staff · Appointments · Details</p>
        <h1>Appointment Details</h1>
        <div className="page-meta-chips">
          <span>ID #{appointment.id}</span>
          <span>{appointment.type || appointment.service}</span>
          <span>Status: {appointment.status}</span>
        </div>
      </section>

      {successMessage && (
        <section className="sync-banner sync-banner-ok">
          <p>{successMessage}</p>
        </section>
      )}

      {error && (
        <section className="sync-banner sync-banner-error">
          <p>{error}</p>
        </section>
      )}

      <div className="appointment-details-container">
        <article className="surface-card section-card appointment-details-card">
          <div className="section-head">
            <h2>Appointment Information</h2>
          </div>

          <div className="details-grid">
            <div className="detail-item">
              <label className="detail-label">Appointment ID</label>
              <p className="detail-value">{appointment.id}</p>
            </div>

            <div className="detail-item">
              <label className="detail-label">Status</label>
              <span
                className="status-badge"
                style={{
                  backgroundColor: STATUS_BADGE_BG[appointment.status],
                  color: STATUS_COLORS[appointment.status],
                }}
              >
                {appointment.status}
              </span>
            </div>

            <div className="detail-item">
              <label className="detail-label">Customer Name</label>
              <p className="detail-value">
                {appointment.customerName || customer?.fullName || "—"}
              </p>
            </div>

            {customer && (
              <>
                <div className="detail-item">
                  <label className="detail-label">Customer Contact</label>
                  <p className="detail-value">
                    {customer.phone ? (
                      <a href={`tel:${customer.phone}`}>{customer.phone}</a>
                    ) : (
                      "—"
                    )}
                  </p>
                </div>

                <div className="detail-item">
                  <label className="detail-label">Email</label>
                  <p className="detail-value">
                    {customer.email ? (
                      <a href={`mailto:${customer.email}`}>{customer.email}</a>
                    ) : (
                      "—"
                    )}
                  </p>
                </div>
              </>
            )}

            <div className="detail-item">
              <label className="detail-label">Vehicle</label>
              <p className="detail-value">{vehicleLabel}</p>
            </div>

            {customer?.vehicle?.registrationNumber && (
              <div className="detail-item">
                <label className="detail-label">Registration Number</label>
                <p className="detail-value">{customer.vehicle.registrationNumber}</p>
              </div>
            )}

            {customer?.vehicle?.vin && (
              <div className="detail-item">
                <label className="detail-label">VIN</label>
                <p className="detail-value">{customer.vehicle.vin}</p>
              </div>
            )}

            <div className="detail-item">
              <label className="detail-label">Service Type</label>
              <p className="detail-value">{appointment.type || appointment.service}</p>
            </div>

            <div className="detail-item">
              <label className="detail-label">Appointment Date</label>
              <p className="detail-value">{formattedDate}</p>
            </div>

            <div className="detail-item">
              <label className="detail-label">Appointment Time</label>
              <p className="detail-value">{appointment.time}</p>
            </div>

            <div className="detail-item full-width">
              <label className="detail-label">Notes</label>
              <p className="detail-value">{appointment.notes || "No notes provided"}</p>
            </div>
          </div>
        </article>

        {(isEditable || canComplete) && (
          <article className="surface-card section-card appointment-actions-card">
            <div className="section-head">
              <h2>Actions</h2>
            </div>

            <p className="muted-text" style={{ marginBottom: "1rem" }}>
              Manage this appointment by confirming, rescheduling, rejecting, or marking it as completed.
            </p>

            <div className="actions-grid">
              {isEditable && (
                <>
                  <button
                    className="action-button action-button-confirm"
                    onClick={() => handleActionClick("Confirm")}
                    disabled={saving}
                  >
                    Confirm
                  </button>

                  <button
                    className="action-button action-button-reschedule"
                    onClick={() => handleActionClick("Reschedule")}
                    disabled={saving}
                  >
                    Reschedule
                  </button>

                  <button
                    className="action-button action-button-reject"
                    onClick={() => handleActionClick("Reject")}
                    disabled={saving}
                  >
                    Reject
                  </button>
                </>
              )}

              {canComplete && (
                <button
                  className="action-button action-button-confirm"
                  onClick={() => handleActionClick("Complete")}
                  disabled={saving}
                >
                  Mark Completed
                </button>
              )}
            </div>
          </article>
        )}

        {!isEditable && (
          <article className="surface-card section-card">
            <div className="section-head">
              <h2>Appointment Status</h2>
            </div>
            <p className="muted-text">
              This appointment has already been {appointment.status.toLowerCase()}. No
              further actions are available.
            </p>
          </article>
        )}
      </div>

      {showModal && (
        <AppointmentActionModal
          action={modalAction}
          onSubmit={handleActionSubmit}
          onClose={() => {
            setShowModal(false);
            setModalAction(null);
            setError("");
          }}
          error={error}
        />
      )}
    </>
  );
}
