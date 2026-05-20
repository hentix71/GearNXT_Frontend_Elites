import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import CustomerDetailsContent from "../../components/CustomerDetailsContent";
import {
  deleteCustomer,
  getCustomerById,
  getCustomerHistory,
  updateCustomer,
} from "../../services/customerService";
import { getSalesInvoices } from "../../services/salesService";

const EMPTY_FORM = {
  fullName: "",
  email: "",
  phone: "",
  address: "",
};

function AdminCustomerDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const customerId = Number(id);
  const backTo =
    location.state?.from === "/admin/customers/register"
      ? "/admin/customers/register"
      : "/admin/customers/history";
  const backLabel =
    location.state?.from === "/admin/customers/register"
      ? "← Back to Registration"
      : "← Back to Search";

  const [customer, setCustomer] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [serviceHistory, setServiceHistory] = useState([]);
  const [salesInvoices, setSalesInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const loadData = useCallback(async () => {
    if (!customerId) {
      setLoadError("Invalid customer ID.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setLoadError("");
    try {
      const [customerData, historyData, invoiceData] = await Promise.all([
        getCustomerById(customerId),
        getCustomerHistory(customerId),
        getSalesInvoices(),
      ]);

      setCustomer(customerData);
      setForm({
        fullName: customerData.fullName || "",
        email: customerData.email || "",
        phone: customerData.phone || "",
        address: customerData.address || "",
      });
      setServiceHistory(historyData);
      setSalesInvoices(
        invoiceData.filter((inv) => Number(inv.customerId) === customerId),
      );
    } catch (error) {
      setCustomer(null);
      setServiceHistory([]);
      setSalesInvoices([]);
      setLoadError(error?.message || "Unable to load customer.");
    } finally {
      setLoading(false);
    }
  }, [customerId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!successMessage) {
      return undefined;
    }
    const timer = window.setTimeout(() => setSuccessMessage(""), 4000);
    return () => window.clearTimeout(timer);
  }, [successMessage]);

  const fieldErrors = useMemo(() => {
    const errors = {};
    if (!form.fullName.trim()) {
      errors.fullName = "Full name is required.";
    }
    if (!form.phone.trim()) {
      errors.phone = "Phone is required.";
    }
    return errors;
  }, [form]);

  async function handleSave(event) {
    event.preventDefault();
    setActionError("");
    setSuccessMessage("");

    if (Object.keys(fieldErrors).length > 0) {
      setActionError("Please fix the highlighted fields.");
      return;
    }

    setSaving(true);
    try {
      const updated = await updateCustomer(customerId, form);
      setCustomer(updated);
      setSuccessMessage("Customer profile updated.");
    } catch (error) {
      setActionError(error?.message || "Unable to update customer.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    const confirmed = window.confirm(
      "Delete this customer? This action cannot be undone.",
    );
    if (!confirmed) {
      return;
    }

    setActionError("");
    setSaving(true);
    try {
      await deleteCustomer(customerId);
      navigate("/admin/customers/history", {
        replace: true,
        state: { message: "Customer removed successfully." },
      });
    } catch (error) {
      setActionError(
        error?.message ||
          "Unable to delete customer. They may have linked invoices or records.",
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <article className="surface-card section-card">
        <p className="muted-text">Loading customer…</p>
      </article>
    );
  }

  if (!customer) {
    return (
      <>
        <section className="page-header">
          <p className="eyebrow-text">Admin · Customers</p>
          <h1>Customer Not Found</h1>
        </section>
        {loadError && (
          <section className="sync-banner sync-banner-warn">
            <p>{loadError}</p>
          </section>
        )}
        <Link
          to={backTo}
          className="app-button app-button-secondary"
          style={{ width: "fit-content" }}
        >
          {backLabel}
        </Link>
      </>
    );
  }

  return (
    <>
      <section className="page-header">
        <p className="eyebrow-text">Admin · Customers</p>
        <h1>Edit Customer</h1>
        <p className="muted-text">
          Update contact details or remove the customer when no longer needed.
        </p>
      </section>

      {successMessage && (
        <section className="sync-banner">
          <p>{successMessage}</p>
        </section>
      )}

      {actionError && (
        <section className="sync-banner sync-banner-warn">
          <p>{actionError}</p>
        </section>
      )}

      <article className="surface-card section-card">
        <form className="form-grid form-grid-two" onSubmit={handleSave}>
          <label className="field-wrap">
            Full Name
            <input
              className="field-input"
              value={form.fullName}
              onChange={(event) =>
                setForm((previous) => ({
                  ...previous,
                  fullName: event.target.value,
                }))
              }
            />
            {fieldErrors.fullName && (
              <span className="auth-error">{fieldErrors.fullName}</span>
            )}
          </label>
          <label className="field-wrap">
            Email
            <input
              className="field-input"
              type="email"
              value={form.email}
              onChange={(event) =>
                setForm((previous) => ({
                  ...previous,
                  email: event.target.value,
                }))
              }
            />
          </label>
          <label className="field-wrap">
            Phone
            <input
              className="field-input"
              value={form.phone}
              onChange={(event) =>
                setForm((previous) => ({
                  ...previous,
                  phone: event.target.value,
                }))
              }
            />
            {fieldErrors.phone && (
              <span className="auth-error">{fieldErrors.phone}</span>
            )}
          </label>
          <label className="field-wrap">
            Address
            <input
              className="field-input"
              value={form.address}
              onChange={(event) =>
                setForm((previous) => ({
                  ...previous,
                  address: event.target.value,
                }))
              }
            />
          </label>
          <div className="form-actions" style={{ gridColumn: "1 / -1" }}>
            <button
              type="submit"
              className="app-button"
              disabled={saving}
            >
              {saving ? "Saving…" : "Save Changes"}
            </button>
            <button
              type="button"
              className="app-button app-button-danger"
              onClick={handleDelete}
              disabled={saving}
            >
              Delete Customer
            </button>
            <Link to={backTo} className="app-button app-button-secondary">
              {backLabel}
            </Link>
          </div>
        </form>
      </article>

      <CustomerDetailsContent
        customer={customer}
        serviceHistory={serviceHistory}
        salesInvoices={salesInvoices}
        moduleLabel="Admin · Customer Details"
        backTo={backTo}
        backLabel={backLabel}
      />
    </>
  );
}

export default AdminCustomerDetails;
