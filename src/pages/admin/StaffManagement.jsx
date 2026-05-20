import { useCallback, useEffect, useMemo, useState } from "react";
import DataTable from "../../components/DataTable";
import {
  createStaff,
  deactivateStaff,
  getStaff,
  resetStaffPassword,
  updateStaff,
} from "../../services/staffService";

const EMPTY_FORM = {
  name: "",
  email: "",
  phone: "",
  role: "Staff",
  status: "Active",
  password: "",
  confirmPassword: "",
};

function generateStaffPassword() {
  const chars =
    "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$";
  let password = "";
  for (let i = 0; i < 12; i += 1) {
    password += chars[Math.floor(Math.random() * chars.length)];
  }
  return password;
}

function validateForm(form, isEditing) {
  const errors = {};
  if (!form.name.trim()) {
    errors.name = "Name is required.";
  }
  if (!form.email.trim()) {
    errors.email = "Email is required.";
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
    errors.email = "Enter a valid email address.";
  }
  if (!form.phone.trim()) {
    errors.phone = "Phone is required.";
  }

  if (!isEditing) {
    if (!form.password.trim()) {
      errors.password = "Set a temporary password (min. 8 characters).";
    } else if (form.password.trim().length < 8) {
      errors.password = "Password must be at least 8 characters.";
    }
    if (form.password.trim() !== form.confirmPassword.trim()) {
      errors.confirmPassword = "Passwords do not match.";
    }
  } else if (form.password.trim() || form.confirmPassword.trim()) {
    if (form.password.trim().length < 8) {
      errors.password = "Password must be at least 8 characters.";
    }
    if (form.password.trim() !== form.confirmPassword.trim()) {
      errors.confirmPassword = "Passwords do not match.";
    }
  }

  return errors;
}

function StaffManagement() {
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [actionError, setActionError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [credentialsModal, setCredentialsModal] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);

  const loadStaff = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const data = await getStaff();
      setStaff(data);
    } catch (error) {
      setStaff([]);
      setLoadError(
        error?.message ||
          "Unable to load staff from the server. Please try again later.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStaff();
  }, [loadStaff]);

  useEffect(() => {
    if (!successMessage) {
      return undefined;
    }
    const timer = window.setTimeout(() => setSuccessMessage(""), 5000);
    return () => window.clearTimeout(timer);
  }, [successMessage]);

  const filteredStaff = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) {
      return staff;
    }
    return staff.filter((item) => {
      const haystack = [
        item.name,
        item.email,
        item.phone,
        item.role,
        item.username,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [staff, searchQuery]);

  function openAddModal() {
    const generated = generateStaffPassword();
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      password: generated,
      confirmPassword: generated,
    });
    setFieldErrors({});
    setActionError("");
    setShowPassword(true);
    setModalOpen(true);
  }

  function openEditModal(item) {
    setEditingId(item.id);
    setForm({
      name: item.name,
      email: item.email,
      phone: item.phone || "",
      role: item.role || "Staff",
      status: item.status || "Active",
      password: "",
      confirmPassword: "",
    });
    setFieldErrors({});
    setActionError("");
    setShowPassword(false);
    setModalOpen(true);
  }

  function closeModal() {
    setModalOpen(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFieldErrors({});
    setActionError("");
    setShowPassword(false);
  }

  function handleGeneratePassword() {
    const generated = generateStaffPassword();
    setForm((previous) => ({
      ...previous,
      password: generated,
      confirmPassword: generated,
    }));
    setShowPassword(true);
  }

  async function copyCredentials() {
    if (!credentialsModal) return;
    const text = `GearNXT staff login\nEmail: ${credentialsModal.email}\nPassword: ${credentialsModal.password}\nSign in at the GearNXT login page.`;
    try {
      await navigator.clipboard.writeText(text);
      setSuccessMessage("Login details copied to clipboard.");
    } catch {
      setActionError("Could not copy automatically. Please copy the details manually.");
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const errors = validateForm(form, Boolean(editingId));
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }

    const payload = {
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      role: form.role,
      status: form.status,
      password: form.password.trim(),
      confirmPassword: form.confirmPassword.trim(),
    };

    setIsSaving(true);
    setActionError("");

    try {
      if (editingId) {
        const updated = await updateStaff(editingId, payload);
        if (payload.password) {
          await resetStaffPassword(
            editingId,
            payload.password,
            payload.confirmPassword,
          );
          setCredentialsModal({
            name: updated.name,
            email: updated.email,
            password: payload.password,
            isReset: true,
          });
        }
        setStaff((previous) =>
          previous.map((item) => (item.id === editingId ? updated : item)),
        );
        setSuccessMessage(
          payload.password
            ? "Staff updated and new login password set."
            : "Staff member updated successfully.",
        );
        closeModal();
      } else {
        const { staff: created, credentials } = await createStaff(payload);
        setStaff((previous) => [created, ...previous]);
        setCredentialsModal({
          name: created.name,
          email: credentials.email,
          password: credentials.password,
          isReset: false,
        });
        closeModal();
      }
    } catch (error) {
      setActionError(
        error?.message || "Unable to save staff member. Please try again.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDeactivate(item) {
    const confirmed = window.confirm(
      `Deactivate ${item.name}? They will no longer be marked as active.`,
    );
    if (!confirmed) {
      return;
    }

    setIsSaving(true);
    setActionError("");

    try {
      await deactivateStaff(item.id);
      await loadStaff();
      setSuccessMessage(`${item.name} has been deactivated.`);
    } catch (error) {
      setActionError(
        error?.message || `Unable to deactivate ${item.name}. Please try again.`,
      );
    } finally {
      setIsSaving(false);
    }
  }

  const rows = filteredStaff.map((item) => [
    item.name,
    item.email,
    item.phone || "-",
    item.role,
    item.username || "-",
    item.status,
    <div key={`staff-actions-${item.id}`} className="row-actions">
      <button
        type="button"
        className="row-button"
        onClick={() => openEditModal(item)}
        disabled={isSaving}
      >
        Edit
      </button>
      <button
        type="button"
        className="row-button row-button-danger"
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
            <h1>Manage Staff</h1>
            <p className="muted-text">
              Add staff with a login email and password, then share those
              credentials securely so they can sign in.
            </p>
          </div>
          <button
            type="button"
            className="app-button"
            onClick={openAddModal}
            disabled={loading || isSaving}
          >
            Add Staff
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
          <h2>Staff Registry</h2>
          <label className="field-wrap" style={{ minWidth: "240px", margin: 0 }}>
            Search
            <input
              className="field-input"
              type="search"
              aria-label="Search staff by name, email, phone, or role"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search name, email, phone, or role"
            />
          </label>
        </div>
      </article>

      {loading ? (
        <article className="surface-card section-card">
          <p className="muted-text">Loading staff...</p>
        </article>
      ) : staff.length === 0 ? (
        <article className="surface-card section-card">
          <p className="muted-text">No staff members yet. Use Add Staff to create one.</p>
        </article>
      ) : filteredStaff.length === 0 ? (
        <article className="surface-card section-card">
          <p className="muted-text">No staff match your search.</p>
        </article>
      ) : (
        <DataTable
          title="Staff Members"
          columns={[
            "Name",
            "Email",
            "Phone",
            "Role",
            "Username",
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
            aria-label={editingId ? "Edit staff member" : "Add staff member"}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="section-head section-head-tight section-head-row">
              <h2>{editingId ? "Edit Staff Member" : "Add Staff Member"}</h2>
              <button type="button" className="row-button" onClick={closeModal}>
                Close
              </button>
            </div>

            <p className="muted-text staff-credentials-hint">
              {editingId
                ? "Update contact details below. To change login access, set a new password at the bottom."
                : "Set a temporary password and share it with the staff member. They sign in using their email and this password."}
            </p>

            <form className="form-grid form-grid-two" onSubmit={handleSubmit}>
              <label className="field-wrap">
                Name
                <input
                  className="field-input"
                  value={form.name}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      name: event.target.value,
                    }))
                  }
                  placeholder="Full name"
                />
                {fieldErrors.name && (
                  <span className="auth-error">{fieldErrors.name}</span>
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
                  placeholder="name@gearnxt.com"
                />
                {fieldErrors.email && (
                  <span className="auth-error">{fieldErrors.email}</span>
                )}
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
                  placeholder="98XXXXXXXX"
                />
                {fieldErrors.phone && (
                  <span className="auth-error">{fieldErrors.phone}</span>
                )}
              </label>

              <div
                className="staff-password-section"
                style={{ gridColumn: "1 / -1" }}
              >
                <div className="section-head section-head-tight section-head-row">
                  <h3>
                    {editingId ? "Reset login password (optional)" : "Login password"}
                  </h3>
                  <button
                    type="button"
                    className="row-button"
                    onClick={handleGeneratePassword}
                  >
                    Generate password
                  </button>
                </div>

                <div className="form-grid form-grid-two">
                  <label className="field-wrap">
                    {editingId ? "New password" : "Temporary password"}
                    <input
                      className="field-input"
                      type={showPassword ? "text" : "password"}
                      value={form.password}
                      onChange={(event) =>
                        setForm((previous) => ({
                          ...previous,
                          password: event.target.value,
                        }))
                      }
                      placeholder="Min. 8 characters"
                      autoComplete="new-password"
                    />
                    {fieldErrors.password && (
                      <span className="auth-error">{fieldErrors.password}</span>
                    )}
                  </label>
                  <label className="field-wrap">
                    Confirm password
                    <input
                      className="field-input"
                      type={showPassword ? "text" : "password"}
                      value={form.confirmPassword}
                      onChange={(event) =>
                        setForm((previous) => ({
                          ...previous,
                          confirmPassword: event.target.value,
                        }))
                      }
                      placeholder="Re-enter password"
                      autoComplete="new-password"
                    />
                    {fieldErrors.confirmPassword && (
                      <span className="auth-error">
                        {fieldErrors.confirmPassword}
                      </span>
                    )}
                  </label>
                </div>

                <label className="staff-show-password">
                  <input
                    type="checkbox"
                    checked={showPassword}
                    onChange={(event) => setShowPassword(event.target.checked)}
                  />
                  Show password
                </label>
              </div>

              {actionError && <p className="auth-error">{actionError}</p>}

              <div className="row-actions" style={{ gridColumn: "1 / -1" }}>
                <button type="submit" className="app-button" disabled={isSaving}>
                  {isSaving
                    ? "Saving..."
                    : editingId
                      ? "Update Staff"
                      : "Create & show login details"}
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

      {credentialsModal && (
        <div
          className="modal-overlay"
          role="presentation"
          onClick={() => setCredentialsModal(null)}
        >
          <div
            className="modal-card surface-card staff-credentials-card"
            role="dialog"
            aria-modal="true"
            aria-label="Staff login credentials"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="section-head section-head-tight">
              <p className="eyebrow-text">Share with staff member</p>
              <h2>
                {credentialsModal.isReset
                  ? "New login password"
                  : "Staff account created"}
              </h2>
              <p className="muted-text">
                Copy these details and send them through a secure channel (in
                person, phone, or encrypted message). Passwords are not emailed
                automatically.
              </p>
            </div>

            <div className="staff-credentials-box">
              <div className="detail-row">
                <span className="detail-label">Name</span>
                <span>{credentialsModal.name}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Login email</span>
                <span style={{ fontWeight: 600 }}>{credentialsModal.email}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Password</span>
                <span
                  className="staff-credentials-password"
                  style={{ fontFamily: "monospace" }}
                >
                  {credentialsModal.password}
                </span>
              </div>
            </div>

            <div className="row-actions">
              <button type="button" className="app-button" onClick={copyCredentials}>
                Copy login details
              </button>
              <button
                type="button"
                className="app-button app-button-secondary"
                onClick={() => {
                  setCredentialsModal(null);
                  setSuccessMessage(
                    `${credentialsModal.name} can now sign in at the login page.`,
                  );
                }}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default StaffManagement;
