import { useCallback, useEffect, useMemo, useState } from "react";
import DataTable from "../../components/DataTable";
import {
  createVendor,
  deactivateVendor,
  getVendors,
  updateVendor,
} from "../../services/vendorService";

const EMPTY_FORM = {
  name: "",
  contactPerson: "",
  phone: "",
  email: "",
  address: "",
  city: "",
};

function validateForm(form) {
  const errors = {};

  if (!form.name.trim()) {
    errors.name = "Company / vendor name is required.";
  }
  if (!form.contactPerson.trim()) {
    errors.contactPerson = "Primary contact name is required.";
  }
  if (!form.phone.trim()) {
    errors.phone = "Primary phone is required.";
  }
  if (!form.email.trim()) {
    errors.email = "Business email is required.";
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
    errors.email = "Enter a valid email address.";
  }
  if (!form.address.trim()) {
    errors.address = "Street address is required.";
  }
  if (!form.city.trim()) {
    errors.city = "City is required.";
  }

  return errors;
}

function formatLocation(vendor) {
  return [vendor.city, vendor.district, vendor.country].filter(Boolean).join(", ");
}

export default function VendorManagement() {
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [actionError, setActionError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState({});

  const loadVendors = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const data = await getVendors();
      setVendors(data);
    } catch (error) {
      setVendors([]);
      setLoadError(
        error?.message ||
          "Unable to load vendors from the server. Please try again later.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadVendors();
  }, [loadVendors]);

  useEffect(() => {
    if (!successMessage) {
      return undefined;
    }
    const timer = window.setTimeout(() => setSuccessMessage(""), 4000);
    return () => window.clearTimeout(timer);
  }, [successMessage]);

  const filteredVendors = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) {
      return vendors;
    }
    return vendors.filter((item) => {
      const haystack = [
        item.name,
        item.vendorCode,
        item.contactPerson,
        item.phone,
        item.email,
        item.city,
        item.district,
        item.panNumber,
        item.productCategories,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [vendors, searchQuery]);

  function openAddModal() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFieldErrors({});
    setActionError("");
    setModalOpen(true);
  }

  function openEditModal(item) {
    setEditingId(item.id);
    setForm({
      name: item.name || "",
      contactPerson: item.contactPerson || "",
      phone: item.phone || "",
      email: item.email || "",
      address: item.address || "",
      city: item.city || "",
    });
    setFieldErrors({});
    setActionError("");
    setModalOpen(true);
  }

  function closeModal() {
    setModalOpen(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFieldErrors({});
    setActionError("");
  }

  function handleChange(field, value) {
    setForm((previous) => ({ ...previous, [field]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const errors = validateForm(form);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }

    const currentVendor = editingId
      ? vendors.find((vendor) => vendor.id === editingId)
      : null;

    const payload = {
      name: form.name.trim(),
      contactPerson: form.contactPerson.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      address: form.address.trim(),
      city: form.city.trim(),
      vendorCode: currentVendor?.vendorCode || undefined,
      contactTitle: currentVendor?.contactTitle || undefined,
      alternatePhone: currentVendor?.alternatePhone || undefined,
      website: currentVendor?.website || undefined,
      district: currentVendor?.district || undefined,
      country: currentVendor?.country || "Nepal",
      panNumber: currentVendor?.panNumber || undefined,
      paymentTerms: currentVendor?.paymentTerms || undefined,
      bankName: currentVendor?.bankName || undefined,
      bankAccount: currentVendor?.bankAccount || undefined,
      productCategories: currentVendor?.productCategories || undefined,
      notes: currentVendor?.notes || undefined,
    };

    setIsSaving(true);
    setActionError("");

    try {
      if (editingId) {
        await updateVendor(editingId, payload);
        setSuccessMessage("Vendor updated successfully.");
      } else {
        await createVendor(payload);
        setSuccessMessage("Vendor added successfully.");
      }
      await loadVendors();
      closeModal();
    } catch (error) {
      setActionError(
        error?.message || "Unable to save vendor. Please try again.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDeactivate(item) {
    const confirmed = window.confirm(
      `Deactivate ${item.name}? This vendor will be marked inactive.`,
    );
    if (!confirmed) {
      return;
    }

    setIsSaving(true);
    setActionError("");

    try {
      await deactivateVendor(item.id);
      await loadVendors();
      setSuccessMessage(`${item.name} has been deactivated.`);
    } catch (error) {
      setActionError(
        error?.message || `Unable to deactivate ${item.name}. Please try again.`,
      );
    } finally {
      setIsSaving(false);
    }
  }

  const rows = filteredVendors.map((item) => [
    item.name,
    item.vendorCode || "—",
    item.contactPerson || "—",
    item.phone || "—",
    item.email || "—",
    formatLocation(item) || "—",
    item.panNumber || "—",
    item.paymentTerms || "—",
    item.status,
    <div key={`vendor-actions-${item.id}`} className="row-actions">
      <button
        type="button"
        className="app-button app-button-secondary"
        onClick={() => openEditModal(item)}
        disabled={isSaving}
      >
        Edit
      </button>
      <button
        type="button"
        className="app-button app-button-secondary"
        style={{ color: "#b42318", borderColor: "rgba(180, 35, 24, 0.25)" }}
        onClick={() => handleDeactivate(item)}
        disabled={isSaving || item.status === "Inactive"}
      >
        Deactivate
      </button>
    </div>,
  ]);

  return (
    <>
      <section className="page-header">
        <div className="section-head-row" style={{ alignItems: "flex-start" }}>
          <div>
            <p className="eyebrow-text">Admin</p>
            <h1>Manage Vendors</h1>
            <p className="muted-text">
              Register suppliers with full business, contact, tax, and payment
              details for purchase orders and invoicing.
            </p>
          </div>
          <button
            type="button"
            className="app-button"
            onClick={openAddModal}
            disabled={loading || isSaving}
          >
            Add Vendor
          </button>
        </div>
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
        <div className="section-head section-head-tight section-head-row">
          <h2>Vendor Registry</h2>
          <label className="field-wrap" style={{ minWidth: "240px", margin: 0 }}>
            Search
            <input
              className="field-input"
              type="search"
              aria-label="Search vendors"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Name, code, contact, city, PAN…"
            />
          </label>
        </div>
      </article>

      {loading ? (
        <article className="surface-card section-card">
          <p className="muted-text">Loading vendors...</p>
        </article>
      ) : vendors.length === 0 ? (
        <article className="surface-card section-card">
          <p className="muted-text">No vendors yet. Use Add Vendor to create one.</p>
        </article>
      ) : filteredVendors.length === 0 ? (
        <article className="surface-card section-card">
          <p className="muted-text">No vendors match your search.</p>
        </article>
      ) : (
        <DataTable
          title="Vendors"
          columns={[
            "Company",
            "Code",
            "Contact",
            "Phone",
            "Email",
            "Location",
            "PAN",
            "Payment",
            "Status",
            "Actions",
          ]}
          rows={rows}
        />
      )}

      {modalOpen && (
        <div
          className="modal-overlay"
          role="presentation"
          onClick={closeModal}
        >
          <div
            className="modal-card modal-card-scroll vendor-modal surface-card"
            role="dialog"
            aria-modal="true"
            aria-label={editingId ? "Edit vendor" : "Add vendor"}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="section-head section-head-tight section-head-row">
              <div>
                <h2>{editingId ? "Edit Vendor" : "Add Vendor"}</h2>
                <p className="muted-text vendor-form-intro">
                  Add only the essential supplier details needed for vendor
                  management and purchase workflows.
                </p>
              </div>
              <button type="button" className="row-button" onClick={closeModal}>
                Close
              </button>
            </div>

            <form className="vendor-form" onSubmit={handleSubmit}>
              <div className="form-grid form-grid-two">
                <label className="field-wrap">
                  Company / vendor name <span className="required">*</span>
                  <input
                    className="field-input"
                    value={form.name}
                    onChange={(event) => handleChange("name", event.target.value)}
                    placeholder="e.g. Atlas Auto Supplies"
                    disabled={isSaving}
                  />
                  {fieldErrors.name && (
                    <span className="auth-error">{fieldErrors.name}</span>
                  )}
                </label>

                <label className="field-wrap">
                  Contact person <span className="required">*</span>
                  <input
                    className="field-input"
                    value={form.contactPerson}
                    onChange={(event) =>
                      handleChange("contactPerson", event.target.value)
                    }
                    placeholder="Full name"
                    disabled={isSaving}
                  />
                  {fieldErrors.contactPerson && (
                    <span className="auth-error">{fieldErrors.contactPerson}</span>
                  )}
                </label>

                <label className="field-wrap">
                  Phone <span className="required">*</span>
                  <input
                    className="field-input"
                    type="tel"
                    value={form.phone}
                    onChange={(event) => handleChange("phone", event.target.value)}
                    placeholder="98XXXXXXXX"
                    disabled={isSaving}
                  />
                  {fieldErrors.phone && (
                    <span className="auth-error">{fieldErrors.phone}</span>
                  )}
                </label>

                <label className="field-wrap">
                  Business email <span className="required">*</span>
                  <input
                    className="field-input"
                    type="email"
                    value={form.email}
                    onChange={(event) => handleChange("email", event.target.value)}
                    placeholder="orders@vendor.com"
                    disabled={isSaving}
                  />
                  {fieldErrors.email && (
                    <span className="auth-error">{fieldErrors.email}</span>
                  )}
                </label>
              </div>

              <div className="form-grid form-grid-two">
                <label className="field-wrap field-wrap-wide">
                  Street address <span className="required">*</span>
                  <textarea
                    className="field-input"
                    rows="3"
                    value={form.address}
                    onChange={(event) => handleChange("address", event.target.value)}
                    placeholder="Ward, street, building"
                    disabled={isSaving}
                  />
                  {fieldErrors.address && (
                    <span className="auth-error">{fieldErrors.address}</span>
                  )}
                </label>

                <label className="field-wrap">
                  City <span className="required">*</span>
                  <input
                    className="field-input"
                    value={form.city}
                    onChange={(event) => handleChange("city", event.target.value)}
                    placeholder="e.g. Kathmandu"
                    disabled={isSaving}
                  />
                  {fieldErrors.city && (
                    <span className="auth-error">{fieldErrors.city}</span>
                  )}
                </label>
              </div>

              {actionError && <p className="auth-error">{actionError}</p>}

              <div className="row-actions" style={{ marginTop: "1rem" }}>
                <button type="submit" className="app-button" disabled={isSaving}>
                  {isSaving
                    ? "Saving..."
                    : editingId
                      ? "Update Vendor"
                      : "Create Vendor"}
                </button>
                <button
                  type="button"
                  className="app-button app-button-secondary"
                  onClick={closeModal}
                  disabled={isSaving}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
