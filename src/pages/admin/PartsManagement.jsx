import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import DataTable from "../../components/DataTable";
import {
  createPart,
  deactivatePart,
  getLowStockParts,
  getParts,
  PART_CATEGORIES,
  updatePart,
} from "../../services/partService";
import { getActiveVendors } from "../../services/vendorService";


const EMPTY_FORM = {
  partNumber: "",
  name: "",
  category: "General",
  vendorId: "",
  description: "",
  costPrice: "",
  sellingPrice: "",
  initialStock: "",
  reorderLevel: "",
  status: "Active",
};

function formatCurrency(value) {
  return `NPR ${Number(value || 0).toLocaleString("en-US")}`;
}

function isLowStock(part) {
  return part.status !== "Inactive" && part.currentStock <= part.reorderLevel;
}

function validateForm(form, isEditing) {
  const errors = {};
  if (!form.partNumber.trim()) {
    errors.partNumber = "Part number is required.";
  }
  if (!form.name.trim()) {
    errors.name = "Part name is required.";
  }
  if (!form.category) {
    errors.category = "Category is required.";
  }
  if (!form.vendorId) {
    errors.vendorId = "Vendor is required.";
  }
  if (form.costPrice === "" || Number(form.costPrice) < 0) {
    errors.costPrice = "Valid cost price is required.";
  }
  if (form.sellingPrice === "" || Number(form.sellingPrice) <= 0) {
    errors.sellingPrice = "Selling price must be greater than 0.";
  }
  if (form.initialStock === "" || Number(form.initialStock) < 0) {
    errors.initialStock = isEditing
      ? "Valid current stock is required."
      : "Valid initial stock is required.";
  }
  if (form.reorderLevel === "" || Number(form.reorderLevel) < 0) {
    errors.reorderLevel = "Valid reorder level is required.";
  }
  return errors;
}

function PartsManagement() {
  const navigate = useNavigate();
  const [parts, setParts] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [actionError, setActionError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [lowStockOpen, setLowStockOpen] = useState(false);
  const [lowStockParts, setLowStockParts] = useState([]);
  const [lowStockLoading, setLowStockLoading] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState({});

  const loadParts = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const data = await getParts();
      setParts(data);
    } catch (error) {
      setParts([]);
      setLoadError(
        error?.message ||
          "Unable to load parts from the server. Please try again later.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const loadVendors = useCallback(async () => {
    try {
      const data = await getActiveVendors();
      setVendors(data);
    } catch (error) {
      setVendors([]);
    }
  }, []);

  useEffect(() => {
    loadParts();
    loadVendors();
  }, [loadParts, loadVendors]);

  useEffect(() => {
    if (!successMessage) {
      return undefined;
    }
    const timer = window.setTimeout(() => setSuccessMessage(""), 4000);
    return () => window.clearTimeout(timer);
  }, [successMessage]);

  const filteredParts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) {
      return parts;
    }
    return parts.filter((item) => {
      const haystack = [
        item.partNumber,
        item.name,
        item.category,
        item.vendor,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [parts, searchQuery]);

  const localLowStockCount = useMemo(
    () => parts.filter(isLowStock).length,
    [parts],
  );

  function openAddModal() {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      vendorId: vendors[0]?.id ? String(vendors[0].id) : "",
    });
    setFieldErrors({});
    setActionError("");
    setModalOpen(true);
  }

  function openEditModal(item) {
    const matchedVendor = vendors.find(
      (vendor) =>
        vendor.id === item.vendorId ||
        vendor.name === item.vendor,
    );
    setEditingId(item.id);
    const category =
      item.category && String(item.category).trim()
        ? item.category
        : "General";
    setForm({
      partNumber: item.partNumber,
      name: item.name,
      category,
      vendorId: String(item.vendorId || matchedVendor?.id || ""),
      description: item.description || "",
      costPrice: String(item.costPrice),
      sellingPrice: String(item.sellingPrice),
      initialStock: String(item.currentStock),
      reorderLevel: String(item.reorderLevel),
      status: item.status || "Active",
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

  async function openLowStockModal() {
    setLowStockOpen(true);
    setLowStockLoading(true);
    try {
      const data = await getLowStockParts();
      setLowStockParts(data);
    } catch {
      setLowStockParts(parts.filter(isLowStock));
    } finally {
      setLowStockLoading(false);
    }
  }

  function closeLowStockModal() {
    setLowStockOpen(false);
    setLowStockParts([]);
  }

  function handleOrder(part) {
    navigate("/admin/invoices", {
      state: {
        purchaseOrder: {
          vendor: part.vendor,
          vendorId: part.vendorId,
          part: part.name,
          partId: part.id,
          unitCost: part.costPrice,
        },
      },
    });
    closeLowStockModal();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const errors = validateForm(form, Boolean(editingId));
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }

    const payload = {
      partNumber: form.partNumber.trim(),
      name: form.name.trim(),
      category: form.category.trim(),
      vendorId: Number(form.vendorId),
      description: form.description.trim(),
      costPrice: Number(form.costPrice),
      sellingPrice: Number(form.sellingPrice),
      currentStock: Number(form.initialStock),
      reorderLevel: Number(form.reorderLevel),
      status: form.status,
    };

    setIsSaving(true);
    setActionError("");

    try {
      if (editingId) {
        await updatePart(editingId, payload);
        setSuccessMessage("Part updated successfully.");
      } else {
        await createPart(payload);
        setSuccessMessage("Part added successfully.");
      }
      await loadParts();
      closeModal();
    } catch (error) {
      setActionError(
        error?.message || "Unable to save part. Please try again.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDeactivate(item) {
    const confirmed = window.confirm(
      `Deactivate ${item.name}? This part will be marked inactive.`,
    );
    if (!confirmed) {
      return;
    }

    setIsSaving(true);
    setActionError("");

    try {
      await deactivatePart(item.id);
      await loadParts();
      setSuccessMessage(`${item.name} has been removed from inventory.`);
    } catch (error) {
      setActionError(
        error?.message || `Unable to deactivate ${item.name}. Please try again.`,
      );
    } finally {
      setIsSaving(false);
    }
  }

  const rows = filteredParts.map((item) => [
    item.partNumber,
    item.name,
    item.category,
    item.vendor,
    formatCurrency(item.costPrice),
    formatCurrency(item.sellingPrice),
    `${item.currentStock}`,
    `${item.reorderLevel}`,
    isLowStock(item) ? "Low Stock" : item.status,
    <div key={`part-actions-${item.id}`} className="row-actions">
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
            <h1>Parts Management</h1>
            <p className="muted-text">
              Manage inventory, pricing, and reorder levels for vehicle parts.
            </p>
          </div>
          <div className="row-actions">
            <button
              type="button"
              className="app-button app-button-secondary"
              onClick={openLowStockModal}
              disabled={loading || isSaving}
            >
              Low Stock Alerts ({localLowStockCount})
            </button>
            <button
              type="button"
              className="app-button"
              onClick={openAddModal}
              disabled={loading || isSaving || vendors.length === 0}
              title={vendors.length === 0 ? "Add a vendor before creating parts" : undefined}
            >
              Add New Part
            </button>
          </div>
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

      {!loading && vendors.length === 0 && (
        <section className="sync-banner sync-banner-warn">
          <p>
            No active vendors found. Add a vendor in Manage Vendors before
            creating parts.
          </p>
        </section>
      )}

      <article className="surface-card section-card">
        <div className="section-head section-head-tight section-head-row">
          <h2>Parts Inventory</h2>
          <label className="field-wrap" style={{ minWidth: "240px", margin: 0 }}>
            Search
            <input
              className="field-input"
              type="search"
              aria-label="Search parts by number, name, category, or vendor"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search number, name, category, vendor"
            />
          </label>
        </div>
      </article>

      {loading ? (
        <article className="surface-card section-card">
          <p className="muted-text">Loading parts...</p>
        </article>
      ) : parts.length === 0 ? (
        <article className="surface-card section-card">
          <p className="muted-text">No parts yet. Use Add New Part to create one.</p>
        </article>
      ) : filteredParts.length === 0 ? (
        <article className="surface-card section-card">
          <p className="muted-text">No parts match your search.</p>
        </article>
      ) : (
        <DataTable
          title="Parts Registry"
          columns={[
            "Part Number",
            "Part Name",
            "Category",
            "Vendor",
            "Cost Price",
            "Selling Price",
            "Current Stock",
            "Reorder Level",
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
            className="modal-card surface-card"
            role="dialog"
            aria-modal="true"
            aria-label={editingId ? "Edit part" : "Add part"}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="section-head section-head-tight section-head-row">
              <h2>{editingId ? "Edit Part" : "Add New Part"}</h2>
              <button type="button" className="row-button" onClick={closeModal}>
                Close
              </button>
            </div>

            <form className="form-grid form-grid-two" onSubmit={handleSubmit}>
              <label className="field-wrap">
                Part Number
                <input
                  className="field-input"
                  value={form.partNumber}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      partNumber: event.target.value,
                    }))
                  }
                  placeholder="e.g. BP-204"
                />
                {fieldErrors.partNumber && (
                  <span className="auth-error">{fieldErrors.partNumber}</span>
                )}
              </label>
              <label className="field-wrap">
                Part Name
                <input
                  className="field-input"
                  value={form.name}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      name: event.target.value,
                    }))
                  }
                  placeholder="Part name"
                />
                {fieldErrors.name && (
                  <span className="auth-error">{fieldErrors.name}</span>
                )}
              </label>
              <label className="field-wrap">
                Category
                <select
                  className="field-input"
                  value={form.category}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      category: event.target.value,
                    }))
                  }
                >
                  {PART_CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
                {fieldErrors.category && (
                  <span className="auth-error">{fieldErrors.category}</span>
                )}
              </label>
              <label className="field-wrap">
                Vendor
                <select
                  className="field-input"
                  value={form.vendorId}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      vendorId: event.target.value,
                    }))
                  }
                >
                  <option value="">Select vendor</option>
                  {vendors.map((vendor) => (
                    <option key={vendor.id} value={vendor.id}>
                      {vendor.name}
                    </option>
                  ))}
                </select>
                {fieldErrors.vendorId && (
                  <span className="auth-error">{fieldErrors.vendorId}</span>
                )}
              </label>
              <label className="field-wrap" style={{ gridColumn: "1 / -1" }}>
                Part Description
                <textarea
                  className="field-input"
                  rows={3}
                  value={form.description}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      description: event.target.value,
                    }))
                  }
                  placeholder="Optional description"
                />
              </label>
              <label className="field-wrap">
                Cost Price (NPR)
                <input
                  className="field-input"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.costPrice}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      costPrice: event.target.value,
                    }))
                  }
                />
                {fieldErrors.costPrice && (
                  <span className="auth-error">{fieldErrors.costPrice}</span>
                )}
              </label>
              <label className="field-wrap">
                Selling Price (NPR)
                <input
                  className="field-input"
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={form.sellingPrice}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      sellingPrice: event.target.value,
                    }))
                  }
                />
                <span className="muted-text" style={{ fontSize: "0.78rem" }}>
                  Saved as the part price in inventory.
                </span>
                {fieldErrors.sellingPrice && (
                  <span className="auth-error">{fieldErrors.sellingPrice}</span>
                )}
              </label>
              <label className="field-wrap">
                {editingId ? "Current Stock" : "Initial Stock"}
                <input
                  className="field-input"
                  type="number"
                  min="0"
                  value={form.initialStock}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      initialStock: event.target.value,
                    }))
                  }
                />
                {fieldErrors.initialStock && (
                  <span className="auth-error">{fieldErrors.initialStock}</span>
                )}
              </label>
              <label className="field-wrap">
                Reorder Level
                <input
                  className="field-input"
                  type="number"
                  min="0"
                  value={form.reorderLevel}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      reorderLevel: event.target.value,
                    }))
                  }
                />
                {fieldErrors.reorderLevel && (
                  <span className="auth-error">{fieldErrors.reorderLevel}</span>
                )}
              </label>

              <div className="row-actions" style={{ gridColumn: "1 / -1" }}>
                <button type="submit" className="app-button" disabled={isSaving}>
                  {isSaving
                    ? "Saving..."
                    : editingId
                      ? "Update Part"
                      : "Save Part"}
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

      {lowStockOpen && (
        <div
          className="modal-overlay"
          role="presentation"
          onClick={closeLowStockModal}
        >
          <div
            className="modal-card surface-card modal-card-wide"
            role="dialog"
            aria-modal="true"
            aria-label="Low stock alerts"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="section-head section-head-tight section-head-row">
              <h2>Low Stock Alerts</h2>
              <button
                type="button"
                className="row-button"
                onClick={closeLowStockModal}
              >
                Close
              </button>
            </div>

            {lowStockLoading ? (
              <p className="muted-text">Loading low stock parts...</p>
            ) : lowStockParts.length === 0 ? (
              <p className="muted-text">No parts are at or below reorder level.</p>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Part Name</th>
                      <th>Current Stock</th>
                      <th>Reorder Level</th>
                      <th>Vendor</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lowStockParts.map((part) => (
                      <tr key={part.id}>
                        <td>{part.name}</td>
                        <td>{part.currentStock}</td>
                        <td>{part.reorderLevel}</td>
                        <td>{part.vendor}</td>
                        <td>
                          <button
                            type="button"
                            className="row-button"
                            onClick={() => handleOrder(part)}
                          >
                            Order
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

export default PartsManagement;
