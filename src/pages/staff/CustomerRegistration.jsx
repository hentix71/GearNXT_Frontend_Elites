import { useCallback, useEffect, useMemo, useState } from "react";
import KpiCard from "../../components/KpiCard";
import CustomerSearch from "./CustomerSearch";
import {
  createCustomerWithVehicles,
  getCustomers,
} from "../../services/customerService";

function currentMonthKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function emptyVehicle() {
  return {
    id: Date.now() + Math.random(),
    brand: "",
    model: "",
    year: "",
    registrationNumber: "",
    color: "",
    fuelType: "",
    vin: "",
    collapsed: false,
  };
}

function CustomerRegistration() {
  const [customers, setCustomers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [actionError, setActionError] = useState("");
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    address: "",
    vehicles: [emptyVehicle()],
    password: "",
    confirmPassword: "",
  });

  const monthKey = currentMonthKey();

  const loadCustomers = useCallback(async () => {
    setIsLoading(true);
    setLoadError("");
    try {
      const data = await getCustomers();
      setCustomers(data);
    } catch (error) {
      setCustomers([]);
      setLoadError(error?.message || "Unable to load customers.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  useEffect(() => {
    if (!successMessage) {
      return undefined;
    }
    const timer = window.setTimeout(() => setSuccessMessage(""), 4000);
    return () => window.clearTimeout(timer);
  }, [successMessage]);

  const newThisMonth = useMemo(
    () =>
      customers.filter((customer) =>
        (customer.registeredDate || "").startsWith(monthKey),
      ).length,
    [customers, monthKey],
  );

  const withVehicles = useMemo(
    () =>
      customers.filter((customer) => customer.vehicle?.registrationNumber)
        .length,
    [customers],
  );

  function clearForm() {
    setForm({
      fullName: "",
      email: "",
      phone: "",
      address: "",
      vehicles: [emptyVehicle()],
      password: "",
      confirmPassword: "",
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setActionError("");
    setSuccessMessage("");

    if (!form.fullName.trim() || !form.phone.trim()) {
      setActionError("Full name and phone are required.");
      return;
    }

    if (!form.vehicles.length) {
      setActionError("At least one vehicle is required.");
      return;
    }

    const plates = form.vehicles.map((vehicle) =>
      (vehicle.registrationNumber || "").trim().toLowerCase(),
    );
    if (plates.some((plate) => !plate)) {
      setActionError("Each vehicle requires a license plate.");
      return;
    }

    const duplicateInForm = plates.find(
      (plate, index) => plates.indexOf(plate) !== index,
    );
    if (duplicateInForm) {
      setActionError(
        `Duplicate vehicle entries detected: ${duplicateInForm.toUpperCase()}`,
      );
      return;
    }

    const existingPlates = customers
      .map((customer) => customer.vehicle?.registrationNumber)
      .filter(Boolean)
      .map((plate) => plate.toLowerCase());
    const conflict = plates.find((plate) => existingPlates.includes(plate));
    if (conflict) {
      setActionError(
        `License plate already exists in system: ${conflict.toUpperCase()}`,
      );
      return;
    }

    const payload = {
      fullName: form.fullName.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      address: form.address.trim(),
      vehicles: form.vehicles.map((vehicle) => ({
        brand: vehicle.brand.trim(),
        model: vehicle.model.trim(),
        year: Number(vehicle.year) || undefined,
        registrationNumber: vehicle.registrationNumber.trim(),
        vin: vehicle.vin.trim() || undefined,
        color: vehicle.color.trim() || undefined,
        fuelType: vehicle.fuelType.trim() || undefined,
      })),
      password: form.password?.trim() || undefined,
      confirmPassword: form.confirmPassword?.trim() || undefined,
    };

    setIsSaving(true);

    try {
      // require password when staff registers a customer
      if (!payload.password || payload.password.length < 8) {
        setActionError("Set a temporary password of at least 8 characters.");
        setIsSaving(false);
        return;
      }
      if (payload.password !== payload.confirmPassword) {
        setActionError("Passwords do not match.");
        setIsSaving(false);
        return;
      }

      await createCustomerWithVehicles(payload);
      setSuccessMessage("Customer registered successfully.");
      clearForm();
      await loadCustomers();
    } catch (error) {
      setActionError(
        error?.message || "Unable to register customer. Please try again.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  function handleChange(field, value) {
    setForm((previous) => ({ ...previous, [field]: value }));
  }

  function addVehicle() {
    setForm((previous) => ({
      ...previous,
      vehicles: [...previous.vehicles, emptyVehicle()],
    }));
  }

  function removeVehicle(vehicleId) {
    setForm((previous) => ({
      ...previous,
      vehicles:
        previous.vehicles.length > 1
          ? previous.vehicles.filter((vehicle) => vehicle.id !== vehicleId)
          : previous.vehicles,
    }));
  }

  function toggleVehicle(vehicleId) {
    setForm((previous) => ({
      ...previous,
      vehicles: previous.vehicles.map((vehicle) =>
        vehicle.id === vehicleId
          ? { ...vehicle, collapsed: !vehicle.collapsed }
          : vehicle,
      ),
    }));
  }

  function updateVehicle(vehicleId, field, value) {
    setForm((previous) => ({
      ...previous,
      vehicles: previous.vehicles.map((vehicle) =>
        vehicle.id === vehicleId ? { ...vehicle, [field]: value } : vehicle,
      ),
    }));
  }

  return (
    <>
      <section className="page-header">
        <p className="eyebrow-text">Staff · Customers</p>
        <h1>Customer Registration</h1>
        <p className="muted-text">
          Register new customers with their vehicle details.
        </p>
        <div className="page-meta-chips">
          <span>{customers.length} total customers</span>
          <span>{newThisMonth} added this month</span>
          <span>{form.vehicles.length} vehicle form{form.vehicles.length > 1 ? "s" : ""}</span>
        </div>
      </section>

      <section className="kpi-grid kpi-grid-three">
        <KpiCard
          title="Total Customers"
          value={`${customers.length}`}
          hint="Registered in system"
        />
        <KpiCard
          title="New This Month"
          value={`${newThisMonth}`}
          hint={new Date().toLocaleString("en-US", {
            month: "long",
            year: "numeric",
          })}
        />
        <KpiCard
          title="With Vehicles"
          value={`${withVehicles}`}
          hint="Vehicle details on file"
        />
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

      <article className="surface-card section-card">
        <form onSubmit={handleSubmit}>
          <div className="section-head section-head-tight">
            <h2>Register New Customer</h2>
          </div>

          <div className="form-grid form-grid-four">
            <label className="field-wrap">
              Full Name *
              <input
                className="field-input"
                value={form.fullName}
                onChange={(event) => handleChange("fullName", event.target.value)}
                placeholder="Customer full name"
                required
                disabled={isSaving}
              />
            </label>
            <label className="field-wrap">
              Email
              <input
                className="field-input"
                type="email"
                value={form.email}
                onChange={(event) => handleChange("email", event.target.value)}
                placeholder="customer@email.com"
                disabled={isSaving}
              />
            </label>
            <label className="field-wrap">
              Temporary Password *
              <input
                className="field-input"
                type="password"
                value={form.password}
                onChange={(event) => handleChange("password", event.target.value)}
                placeholder="Set temporary password"
                required
                disabled={isSaving}
              />
            </label>
            <label className="field-wrap">
              Confirm Password *
              <input
                className="field-input"
                type="password"
                value={form.confirmPassword}
                onChange={(event) => handleChange("confirmPassword", event.target.value)}
                placeholder="Confirm temporary password"
                required
                disabled={isSaving}
              />
            </label>
            <label className="field-wrap">
              Phone *
              <input
                className="field-input"
                value={form.phone}
                onChange={(event) => handleChange("phone", event.target.value)}
                placeholder="98xxxxxxxx"
                required
                disabled={isSaving}
              />
            </label>
            <label className="field-wrap">
              Address
              <input
                className="field-input"
                value={form.address}
                onChange={(event) => handleChange("address", event.target.value)}
                placeholder="City, Area"
                disabled={isSaving}
              />
            </label>
          </div>

          <div className="vehicle-section-head">
            <div>
              <h2>Vehicle Details</h2>
              <p className="muted-text">
                Add one or more vehicles for the same customer.
              </p>
            </div>
            <button
              type="button"
              className="app-button app-button-secondary"
              onClick={addVehicle}
              disabled={isSaving}
            >
              + Add Another Vehicle
            </button>
          </div>

          <div className="vehicle-list">
            {form.vehicles.map((vehicle, index) => (
              <article key={vehicle.id} className="vehicle-card">
                <div className="vehicle-card-head">
                  <h3>Vehicle {index + 1}</h3>
                  <div className="vehicle-card-actions">
                    {form.vehicles.length > 1 && (
                      <button
                        type="button"
                        className="app-button app-button-secondary"
                        onClick={() => removeVehicle(vehicle.id)}
                        disabled={isSaving}
                      >
                        Remove
                      </button>
                    )}
                    <button
                      type="button"
                      className="app-button"
                      onClick={() => toggleVehicle(vehicle.id)}
                      disabled={isSaving}
                    >
                      {vehicle.collapsed ? "Expand" : "Collapse"}
                    </button>
                  </div>
                </div>

                {!vehicle.collapsed && (
                  <>
                    <div className="form-grid form-grid-two vehicle-grid-top">
                      <label className="field-wrap">
                        Brand
                        <input
                          className="field-input"
                          value={vehicle.brand}
                          onChange={(event) =>
                            updateVehicle(vehicle.id, "brand", event.target.value)
                          }
                          placeholder="e.g. Toyota"
                          disabled={isSaving}
                        />
                      </label>
                      <label className="field-wrap">
                        Model
                        <input
                          className="field-input"
                          value={vehicle.model}
                          onChange={(event) =>
                            updateVehicle(vehicle.id, "model", event.target.value)
                          }
                          placeholder="e.g. Corolla"
                          disabled={isSaving}
                        />
                      </label>
                      <label className="field-wrap">
                        Year
                        <input
                          className="field-input"
                          type="number"
                          min="1990"
                          max="2030"
                          value={vehicle.year}
                          onChange={(event) =>
                            updateVehicle(vehicle.id, "year", event.target.value)
                          }
                          placeholder="2024"
                          disabled={isSaving}
                        />
                      </label>
                      <label className="field-wrap">
                        License Plate *
                        <input
                          className="field-input"
                          value={vehicle.registrationNumber}
                          onChange={(event) =>
                            updateVehicle(
                              vehicle.id,
                              "registrationNumber",
                              event.target.value,
                            )
                          }
                          placeholder="BA-1-PA-1234"
                          required
                          disabled={isSaving}
                        />
                      </label>
                    </div>

                    <div className="form-grid form-grid-two vehicle-grid-bottom">
                      <label className="field-wrap">
                        Color
                        <input
                          className="field-input"
                          value={vehicle.color}
                          onChange={(event) =>
                            updateVehicle(vehicle.id, "color", event.target.value)
                          }
                          placeholder="e.g. White"
                          disabled={isSaving}
                        />
                      </label>
                      <label className="field-wrap">
                        Fuel Type
                        <input
                          className="field-input"
                          value={vehicle.fuelType}
                          onChange={(event) =>
                            updateVehicle(
                              vehicle.id,
                              "fuelType",
                              event.target.value,
                            )
                          }
                          placeholder="e.g. Petrol"
                          disabled={isSaving}
                        />
                      </label>
                      <label className="field-wrap">
                        VIN
                        <input
                          className="field-input"
                          value={vehicle.vin}
                          onChange={(event) =>
                            updateVehicle(vehicle.id, "vin", event.target.value)
                          }
                          placeholder="Vehicle identification number"
                          disabled={isSaving}
                        />
                      </label>
                    </div>
                  </>
                )}
              </article>
            ))}
          </div>

          <div className="register-submit-row">
            <button
              type="button"
              className="app-button app-button-secondary"
              onClick={clearForm}
              disabled={isSaving}
            >
              Reset Form
            </button>
            <button
              type="submit"
              className="app-button register-submit-button"
              disabled={isSaving || isLoading}
            >
              {isSaving ? "Registering..." : "Register Customer"}
            </button>
          </div>
        </form>
      </article>

      <CustomerSearch refreshKey={customers.length} />
    </>
  );
}

export default CustomerRegistration;
