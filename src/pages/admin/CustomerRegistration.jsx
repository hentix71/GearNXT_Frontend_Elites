import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import DataTable from "../../components/DataTable";
import KpiCard from "../../components/KpiCard";
import { createCustomer, getCustomers } from "../../services/customerService";

function currentMonthKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function CustomerRegistration() {
  const [customers, setCustomers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [syncMessage, setSyncMessage] = useState("");
  const [actionError, setActionError] = useState("");
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    address: "",
    vehicleMake: "",
    vehicleModel: "",
    vehicleYear: "",
    vehicleRegNo: "",
    vehicleVin: "",
    vehicleColor: "",
    vehicleFuelType: "",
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
    if (!syncMessage) {
      return undefined;
    }
    const timer = window.setTimeout(() => setSyncMessage(""), 4000);
    return () => window.clearTimeout(timer);
  }, [syncMessage]);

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
      vehicleMake: "",
      vehicleModel: "",
      vehicleYear: "",
      vehicleRegNo: "",
      vehicleVin: "",
      vehicleColor: "",
      vehicleFuelType: "",
      password: "",
      confirmPassword: "",
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!form.fullName.trim() || !form.phone.trim() || !form.vehicleRegNo.trim()) {
      setActionError("Full name, phone, and vehicle registration are required.");
      return;
    }

    const payload = {
      fullName: form.fullName.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      address: form.address.trim(),
      vehicle: {
        make: form.vehicleMake.trim(),
        model: form.vehicleModel.trim(),
        year: Number(form.vehicleYear) || undefined,
        registrationNumber: form.vehicleRegNo.trim(),
        vin: form.vehicleVin.trim() || undefined,
        color: form.vehicleColor.trim() || undefined,
        fuelType: form.vehicleFuelType.trim() || undefined,
      },
      password: form.password?.trim() || undefined,
      confirmPassword: form.confirmPassword?.trim() || undefined,
    };

    setActionError("");
    setSyncMessage("");
    setIsSaving(true);

    try {
      // require password when admin registers a customer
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

      await createCustomer(payload);
      setSyncMessage("Customer registered successfully.");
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

  const rows = customers.map((customer) => [
    customer.fullName || "—",
    customer.phone || "—",
    customer.email || "—",
    customer.vehicle?.registrationNumber || "—",
    `${customer.vehicle?.make || ""} ${customer.vehicle?.model || ""}`.trim() ||
      "—",
    customer.registeredDate || "—",
    <Link
      key={`view-${customer.id}`}
      to={`/admin/customers/${customer.id}`}
      state={{ from: "/admin/customers/register" }}
      className="row-button-view-details"
    >
      View Details
    </Link>,
  ]);

  return (
    <>
      <section className="page-header">
        <p className="eyebrow-text">Customers</p>
        <h1>Customer Registration</h1>
        <p className="muted-text">
          Register new customers with vehicle details.
        </p>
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

      {syncMessage && (
        <section className="sync-banner sync-banner-ok">
          <p>{syncMessage}</p>
        </section>
      )}

      {actionError && <p className="auth-error">{actionError}</p>}

      <article className="surface-card section-card">
        <div className="section-head section-head-tight">
          <h2>Register New Customer</h2>
        </div>
        <form className="form-grid form-grid-four" onSubmit={handleSubmit}>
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
          <div
            className="section-head section-head-tight"
            style={{ paddingTop: "1.2rem", gridColumn: "1 / -1" }}
          >
            <h2>Vehicle Details</h2>
          </div>
          <label className="field-wrap">
            Make
            <input
              className="field-input"
              value={form.vehicleMake}
              onChange={(event) =>
                handleChange("vehicleMake", event.target.value)
              }
              placeholder="e.g. Honda"
              disabled={isSaving}
            />
          </label>
          <label className="field-wrap">
            Model
            <input
              className="field-input"
              value={form.vehicleModel}
              onChange={(event) =>
                handleChange("vehicleModel", event.target.value)
              }
              placeholder="e.g. Toyota"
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
              value={form.vehicleYear}
              onChange={(event) =>
                handleChange("vehicleYear", event.target.value)
              }
              placeholder="2024"
              disabled={isSaving}
            />
          </label>
          <label className="field-wrap">
            Registration No. *
            <input
              className="field-input"
              value={form.vehicleRegNo}
              onChange={(event) =>
                handleChange("vehicleRegNo", event.target.value)
              }
              placeholder="BA-1-PA-1234"
              required
              disabled={isSaving}
            />
          </label>
          <label className="field-wrap">
            VIN
            <input
              className="field-input"
              value={form.vehicleVin}
              onChange={(event) =>
                handleChange("vehicleVin", event.target.value)
              }
              placeholder="Vehicle Identification Number"
              disabled={isSaving}
            />
          </label>
          <label className="field-wrap">
            Color
            <input
              className="field-input"
              value={form.vehicleColor}
              onChange={(event) =>
                handleChange("vehicleColor", event.target.value)
              }
              placeholder="e.g. White"
              disabled={isSaving}
            />
          </label>
          <label className="field-wrap">
            Fuel Type
            <input
              className="field-input"
              value={form.vehicleFuelType}
              onChange={(event) =>
                handleChange("vehicleFuelType", event.target.value)
              }
              placeholder="e.g. Petrol"
              disabled={isSaving}
            />
          </label>
          <button type="submit" className="app-button" disabled={isSaving}>
            {isSaving ? "Registering..." : "Register Customer"}
          </button>
        </form>
      </article>

      {isLoading ? (
        <article className="surface-card section-card">
          <p className="muted-text">Loading registered customers...</p>
        </article>
      ) : (
        <DataTable
          title="Registered Customers"
          columns={[
            "Name",
            "Phone",
            "Email",
            "Vehicle No.",
            "Vehicle",
            "Registered",
            "Actions",
          ]}
          rows={rows}
        />
      )}
    </>
  );
}

export default CustomerRegistration;
