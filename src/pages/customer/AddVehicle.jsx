import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import VehicleFormFields from "../../components/customer/VehicleFormFields";
import { formToVehiclePayload, VEHICLE_FORM_EMPTY } from "../../constants/vehicleForm";
import { useCustomerPortal } from "../../hooks/useCustomerPortal";
import { addCustomerVehicle } from "../../services/customerPortalService";

function AddVehicle() {
  const { ready, error: portalError } = useCustomerPortal();
  const navigate = useNavigate();
  const [form, setForm] = useState(VEHICLE_FORM_EMPTY);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function handleChange(field, value) {
    setForm((previous) => ({ ...previous, [field]: value }));
    setError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (!form.model.trim() || !form.licensePlate.trim()) {
      setError("Vehicle model and license plate are required.");
      return;
    }

    setSubmitting(true);
    try {
      await addCustomerVehicle(formToVehiclePayload(form));
      navigate("/customer/profile-vehicles", {
        state: { message: "Vehicle added successfully." },
      });
    } catch (err) {
      setError(err.message || "Failed to add vehicle.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!ready) {
    return (
      <section className="page-header">
        <p className="muted-text">{portalError || "Loading…"}</p>
      </section>
    );
  }

  return (
    <>
      <section className="page-header">
        <p className="eyebrow-text">Customer</p>
        <h1>Add Vehicle</h1>
        <p className="muted-text">
          Register a car or bike on your account. You will use it when requesting parts or booking
          service.
        </p>
      </section>

      <section className="surface-card section-card add-vehicle-card">
        <div className="section-head section-head-tight">
          <h2>Vehicle details</h2>
          <p className="muted-text section-head-sub">License plate and model are required</p>
        </div>

        <form className="profile-form add-vehicle-form" onSubmit={handleSubmit}>
          <div className="add-vehicle-form-grid">
            <VehicleFormFields form={form} onChange={handleChange} idPrefix="add-vehicle" />
          </div>

          <div className="row-actions row-actions-space-between add-vehicle-actions add-vehicle-actions-modern">
            <button
              type="button"
              className="app-button app-button-secondary"
              onClick={() => navigate("/customer/profile-vehicles")}
            >
              Cancel
            </button>
            <button type="submit" className="app-button add-vehicle-submit" disabled={submitting}>
              {submitting ? "Saving…" : "Save vehicle"}
            </button>
          </div>
        </form>

        {error && <p className="auth-error">{error}</p>}
      </section>

      <p className="muted-text add-vehicle-footer-hint">
        <Link to="/customer/profile-vehicles">Back to Profile & Vehicles</Link>
      </p>
    </>
  );
}

export default AddVehicle;
