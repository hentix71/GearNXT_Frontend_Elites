import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useCustomerPortal } from "../../hooks/useCustomerPortal";
import {
  cancelCustomerPartRequest,
  createCustomerPartRequest,
  formatVehicleLabel,
  getCustomerPartRequests,
  getCustomerVehicles,
} from "../../services/customerPortalService";

const PART_CATEGORIES = [
  "Engine",
  "Brakes",
  "Electrical",
  "Suspension",
  "Transmission",
  "Body & Exterior",
  "Interior",
  "Filters & Fluids",
  "Tyres & Wheels",
  "Other",
];

const URGENCY_OPTIONS = ["Routine", "Needed for repair", "Urgent"];

const STATUS_HELP = {
  Pending: "We received your request and will review it shortly.",
  Sourcing: "Our team is checking suppliers for this part.",
  Available: "The part is available — visit the store or call us to complete your order.",
  Rejected: "We could not source this part. See the shop note below for details.",
  Cancelled: "You cancelled this request.",
};

function statusClass(status) {
  const key = String(status || "").toLowerCase();
  if (key === "available") return "status-chip status-chip-available";
  if (key === "sourcing") return "status-chip status-chip-sourcing";
  if (key === "rejected") return "status-chip status-chip-rejected";
  if (key === "cancelled") return "status-chip status-chip-cancelled";
  return "status-chip status-chip-pending";
}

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

const EMPTY_FORM = {
  vehicleId: "",
  partName: "",
  partNumber: "",
  quantity: "1",
  category: "",
  urgency: "Routine",
  notes: "",
};

function ProcessStep({ n, title, text }) {
  return (
    <div className="parts-request-step">
      <span className="parts-request-step-num">{n}</span>
      <div>
        <p className="parts-request-step-title">{title}</p>
        <p className="muted-text parts-request-step-text">{text}</p>
      </div>
    </div>
  );
}

function PartsRequest() {
  const { ready, error: portalError } = useCustomerPortal();
  const [requests, setRequests] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [form, setForm] = useState(EMPTY_FORM);
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [expandedId, setExpandedId] = useState(null);
  const [statusFilter, setStatusFilter] = useState("all");

  useEffect(() => {
    if (!ready) return;

    async function load() {
      setLoading(true);
      setLoadError("");
      try {
        const [requestData, vehicleData] = await Promise.all([
          getCustomerPartRequests(),
          getCustomerVehicles(),
        ]);
        setRequests(requestData);
        setVehicles(vehicleData);
        if (vehicleData.length === 1) {
          setForm((prev) => ({
            ...prev,
            vehicleId: prev.vehicleId || String(vehicleData[0].id),
          }));
        }
      } catch (err) {
        setLoadError(err.message || "Failed to load part requests.");
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [ready]);

  const filteredRequests = useMemo(() => {
    if (statusFilter === "all") return requests;
    return requests.filter(
      (r) => String(r.status).toLowerCase() === statusFilter.toLowerCase(),
    );
  }, [requests, statusFilter]);

  function handleChange(field, value) {
    setForm((p) => ({ ...p, [field]: value }));
    setSuccess("");
    setActionError("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSuccess("");
    setActionError("");

    if (!form.vehicleId) {
      setActionError("Please select the vehicle this part is for.");
      return;
    }
    if (!form.partName.trim()) {
      setActionError("Please enter a part name or description.");
      return;
    }

    setSubmitting(true);
    try {
      const created = await createCustomerPartRequest({
        vehicleId: form.vehicleId,
        partName: form.partName.trim(),
        partNumber: form.partNumber.trim(),
        quantity: form.quantity,
        category: form.category,
        urgency: form.urgency,
        description: form.notes.trim(),
      });
      setRequests((prev) => [created, ...prev]);
      setForm({
        ...EMPTY_FORM,
        vehicleId: vehicles.length === 1 ? String(vehicles[0].id) : "",
      });
      setSuccess(`Request #${created.id} submitted for "${created.partName}".`);
    } catch (err) {
      setActionError(err.message || "Failed to submit request.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCancel(id) {
    setActionError("");
    try {
      const updated = await cancelCustomerPartRequest(id);
      setRequests((prev) => prev.map((r) => (r.id === id ? updated : r)));
    } catch (err) {
      setActionError(err.message || "Failed to cancel request.");
    }
  }

  if (!ready || loading) {
    return (
      <section className="page-header">
        <p className="muted-text">{portalError || "Loading part requests…"}</p>
      </section>
    );
  }

  return (
    <>
      <section className="page-header">
        <p className="eyebrow-text">Customer</p>
        <h1>Request Parts</h1>
        <p className="muted-text">
          If we do not stock a part you need, submit a request here. Our team will source it and
          update you on this page.
        </p>
      </section>

      <section className="parts-request-process surface-card section-card">
        <div className="parts-request-steps">
          <ProcessStep n="1" title="Submit" text="Tell us the part and which vehicle it is for." />
          <ProcessStep n="2" title="We review" text="Status moves from Pending to Sourcing." />
          <ProcessStep
            n="3"
            title="Get updated"
            text="Available to order, or Rejected with a note from staff."
          />
        </div>
      </section>

      {loadError && (
        <section className="sync-banner sync-banner-warn">
          <p>{loadError}</p>
        </section>
      )}
      {actionError && <p className="auth-error">{actionError}</p>}

      <section className="surface-card section-card">
        <div className="section-head section-head-tight">
          <h2>New Part Request</h2>
        </div>
        {vehicles.length === 0 ? (
          <div className="customer-empty-state">
            <p className="muted-text">
              Add a vehicle to your profile before requesting parts — we need make, model, and
              registration to source the correct item.
            </p>
            <Link to="/customer/add-vehicle" className="app-button">
              Add vehicle
            </Link>
          </div>
        ) : (
          <form className="form-grid form-grid-four parts-request-form" onSubmit={handleSubmit}>
            <label className="field-wrap field-wrap-wide">
              Vehicle
              <select
                className="field-input"
                value={form.vehicleId}
                onChange={(e) => handleChange("vehicleId", e.target.value)}
                required
              >
                <option value="">Select vehicle…</option>
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {formatVehicleLabel(v)}
                  </option>
                ))}
              </select>
            </label>

            <label className="field-wrap field-wrap-wide">
              Part name or description
              <input
                className="field-input"
                value={form.partName}
                onChange={(e) => handleChange("partName", e.target.value)}
                placeholder="e.g. Front brake pads, headlight assembly"
                required
              />
            </label>

            <label className="field-wrap">
              Part / OEM number (optional)
              <input
                className="field-input"
                value={form.partNumber}
                onChange={(e) => handleChange("partNumber", e.target.value)}
                placeholder="If you have it"
              />
            </label>

            <label className="field-wrap">
              Quantity
              <input
                className="field-input"
                type="number"
                min="1"
                max="99"
                value={form.quantity}
                onChange={(e) => handleChange("quantity", e.target.value)}
                required
              />
            </label>

            <label className="field-wrap">
              Category
              <select
                className="field-input"
                value={form.category}
                onChange={(e) => handleChange("category", e.target.value)}
              >
                <option value="">Select category…</option>
                {PART_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </label>

            <label className="field-wrap">
              Urgency
              <select
                className="field-input"
                value={form.urgency}
                onChange={(e) => handleChange("urgency", e.target.value)}
              >
                {URGENCY_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </label>

            <label className="field-wrap field-wrap-wide">
              Additional notes (optional)
              <textarea
                className="field-input field-textarea"
                rows={3}
                value={form.notes}
                onChange={(e) => handleChange("notes", e.target.value)}
                placeholder="Side (L/R), trim level, workshop reference, etc."
              />
            </label>

            <div className="row-actions">
              <button type="submit" className="app-button" disabled={submitting}>
                {submitting ? "Submitting…" : "Submit Request"}
              </button>
            </div>
          </form>
        )}
        {success && (
          <section className="sync-banner sync-banner-ok sync-banner-spaced">
            <p>{success}</p>
          </section>
        )}
      </section>

      <section className="surface-card section-card">
        <div className="section-head section-head-tight">
          <h2>Your Requests</h2>
        </div>

        <div className="appointment-history-filters">
          <label className="field-wrap">
            Filter by status
            <select
              className="field-input"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All</option>
              <option value="pending">Pending</option>
              <option value="sourcing">Sourcing</option>
              <option value="available">Available</option>
              <option value="rejected">Rejected</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </label>
        </div>

        {filteredRequests.length === 0 ? (
          <p className="muted-text">
            {requests.length === 0
              ? "No part requests yet. Use the form above when something is not in stock."
              : "No requests match this filter."}
          </p>
        ) : (
          <div className="parts-request-list">
            {filteredRequests.map((r) => {
              const expanded = expandedId === r.id;
              return (
                <article key={r.id} className="parts-request-card">
                  <div className="parts-request-card-head">
                    <div>
                      <p className="parts-request-ref">Request #{r.id}</p>
                      <p className="compact-row-title">{r.partName}</p>
                      <p className="muted-text compact-row-subtext">
                        {r.vehicleInfo} · Qty {r.quantity}
                        {r.category ? ` · ${r.category}` : ""}
                        {r.urgency ? ` · ${r.urgency}` : ""}
                      </p>
                      <p className="muted-text compact-row-subtext">
                        Submitted {formatLongDate(r.requestDate)}
                      </p>
                    </div>
                    <div className="compact-row-right parts-request-card-actions">
                      <span className={statusClass(r.status)}>{r.status}</span>
                      <button
                        type="button"
                        className="row-button"
                        onClick={() => setExpandedId(expanded ? null : r.id)}
                      >
                        {expanded ? "Hide" : "Details"}
                      </button>
                      {r.status === "Pending" && (
                        <button
                          type="button"
                          className="row-button row-button-danger"
                          onClick={() => handleCancel(r.id)}
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="muted-text parts-request-status-help">
                    {STATUS_HELP[r.status] || ""}
                  </p>
                  {expanded && (
                    <div className="parts-request-card-details">
                      <dl className="parts-request-meta">
                        {r.partNumber && (
                          <>
                            <dt>Part number</dt>
                            <dd>{r.partNumber}</dd>
                          </>
                        )}
                        {r.notes && (
                          <>
                            <dt>Your notes</dt>
                            <dd>{r.notes}</dd>
                          </>
                        )}
                      </dl>
                      {r.staffComment && (
                        <div className="parts-request-staff-note">
                          <p className="parts-request-staff-note-label">Message from GearNXT</p>
                          <p>{r.staffComment}</p>
                        </div>
                      )}
                      {r.commentHistory.length > 0 && (
                        <div className="parts-request-history">
                          <h3 className="parts-request-history-title">Update history</h3>
                          <ul className="parts-request-history-list">
                            {r.commentHistory.map((entry, idx) => (
                              <li key={`${r.id}-hist-${idx}`} className="parts-request-history-item">
                                <span className="parts-request-history-date">
                                  {entry.timestamp}
                                </span>
                                <span className={statusClass(entry.status)}>{entry.status}</span>
                                <p>{entry.comment}</p>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}

export default PartsRequest;
