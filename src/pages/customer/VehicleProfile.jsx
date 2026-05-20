import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useLocation } from "react-router-dom";
import VehicleFormFields from "../../components/customer/VehicleFormFields";
import {
  formToVehiclePayload,
  vehicleToForm,
  VEHICLE_FORM_EMPTY,
} from "../../constants/vehicleForm";
import { NEPAL_DISTRICTS, PREFERRED_CONTACT_METHODS } from "../../constants/nepalProfile";
import { useAuth } from "../../hooks/useAuth";
import { useCustomerPortal } from "../../hooks/useCustomerPortal";
import {
  deleteCustomerVehicle,
  getCustomerPortalProfile,
  getCustomerVehicles,
  setCustomerPrimaryVehicle,
  updateCustomerPortalProfile,
  updateCustomerVehicle,
} from "../../services/customerPortalService";

function formatLongDate(value) {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "—";
  return parsed.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function profileInitials(name) {
  const parts = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function VehicleCard({
  vehicle,
  highlighted,
  expanded,
  onToggleExpand,
  cardRef,
  onEdit,
  onDelete,
  onSetPrimary,
  settingPrimary,
}) {
  const year = vehicle.manufacturingYear || vehicle.year;
  const makeModel = [vehicle.brand, vehicle.model].filter(Boolean).join(" ") || "Unnamed vehicle";
  const specLine = [year, vehicle.fuelType, vehicle.color].filter(Boolean).join(" · ");

  return (
    <article
      ref={cardRef}
      className={`profile-vehicle-row${highlighted ? " profile-vehicle-row-highlight" : ""}${vehicle.isPrimary ? " profile-vehicle-row-primary" : ""}`}
    >
      <div className="profile-vehicle-row-top">
        <div className="profile-vehicle-row-info">
          <div className="profile-vehicle-title-row">
            <p className="profile-vehicle-plate">{vehicle.licensePlate || "—"}</p>
            {vehicle.isPrimary ? <span className="profile-vehicle-badge">Primary</span> : null}
          </div>
          <p className="profile-vehicle-model">{makeModel}</p>
          {specLine ? <p className="muted-text profile-vehicle-spec">{specLine}</p> : null}
          {vehicle.vin ? <p className="muted-text profile-vehicle-vin">VIN {vehicle.vin}</p> : null}
        </div>
        <div className="profile-vehicle-row-actions">
          {!vehicle.isPrimary ? (
            <button type="button" className="row-button" onClick={() => onSetPrimary(vehicle.id)} disabled={settingPrimary}>
              {settingPrimary ? "Setting…" : "Set as primary"}
            </button>
          ) : null}
          <button type="button" className="row-button" onClick={onToggleExpand}>
            {expanded ? "Less" : "More"}
          </button>
          <button type="button" className="row-button" onClick={onEdit}>Edit</button>
          <button type="button" className="row-button row-button-danger" onClick={onDelete}>Delete</button>
        </div>
      </div>
      {expanded ? (
        <div className="profile-vehicle-row-details">
          {vehicle.notes ? (
            <p className="muted-text">{vehicle.notes}</p>
          ) : (
            <p className="muted-text">No additional notes for this vehicle.</p>
          )}
          <Link
            to="/customer/parts-request"
            state={{ vehicleId: vehicle.id }}
            className="profile-vehicle-link"
          >
            Request a part for this vehicle →
          </Link>
        </div>
      ) : null}
    </article>
  );
}

function VehicleProfile() {
  const { currentUser, updateProfileDetails } = useAuth();
  const { ready, error: portalError } = useCustomerPortal();
  const location = useLocation();
  const vehicleRefs = useRef({});
  const [highlightedVehicleId, setHighlightedVehicleId] = useState(null);
  const [expandedVehicleId, setExpandedVehicleId] = useState(null);
  const [vehicleSearch, setVehicleSearch] = useState("");
  const [settingPrimaryId, setSettingPrimaryId] = useState(null);

  const [profile, setProfile] = useState(null);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [editingProfile, setEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({
    fullName: "",
    phone: "",
    email: "",
    addressLine: "",
    city: "",
    district: "",
    preferredContactMethod: "",
  });
  const [profileError, setProfileError] = useState("");
  const [profileSuccess, setProfileSuccess] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  const [editingVehicleId, setEditingVehicleId] = useState(null);
  const [vehicleForm, setVehicleForm] = useState(VEHICLE_FORM_EMPTY);
  const [vehicleError, setVehicleError] = useState("");
  const [vehicleSuccess, setVehicleSuccess] = useState("");
  const [savingVehicle, setSavingVehicle] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const vehicleToDelete = useMemo(
    () => vehicles.find((v) => v.id === confirmDeleteId),
    [vehicles, confirmDeleteId],
  );

  const filteredVehicles = useMemo(() => {
    const query = vehicleSearch.trim().toLowerCase();
    if (!query) return vehicles;
    return vehicles.filter((vehicle) => {
      const haystack = [
        vehicle.licensePlate,
        vehicle.brand,
        vehicle.model,
        vehicle.color,
        vehicle.fuelType,
        vehicle.vin,
        vehicle.notes,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [vehicles, vehicleSearch]);

  useEffect(() => {
    if (!ready) return;

    async function load() {
      setLoading(true);
      setLoadError("");
      try {
        const [profileData, vehicleData] = await Promise.all([
          getCustomerPortalProfile(),
          getCustomerVehicles(),
        ]);
        setProfile(profileData);
        setVehicles(vehicleData);
        setProfileForm({
          fullName: profileData.fullName || currentUser?.fullName || "",
          phone: profileData.phone || currentUser?.phone || "",
          email: profileData.email || currentUser?.email || "",
          addressLine: profileData.addressLine || "",
          city: profileData.city || "",
          district: profileData.district || "",
          preferredContactMethod: profileData.preferredContactMethod || "Phone",
        });
      } catch (err) {
        setLoadError(err.message || "Failed to load profile.");
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [ready]);

  useEffect(() => {
    const modalOpen = Boolean(editingVehicleId || confirmDeleteId);
    if (!modalOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [editingVehicleId, confirmDeleteId]);

  useEffect(() => {
    const vehicleId = location.state?.vehicleId;
    if (!vehicleId || vehicles.length === 0) return;

    const id = Number(vehicleId);
    if (!vehicles.some((v) => v.id === id)) return;

    setHighlightedVehicleId(id);
    setExpandedVehicleId(id);
    vehicleRefs.current[id]?.scrollIntoView?.({ behavior: "smooth", block: "center" });

    const timer = window.setTimeout(() => setHighlightedVehicleId(null), 3000);
    return () => window.clearTimeout(timer);
  }, [location.state, vehicles]);

  function startEditProfile() {
    setProfileForm({
      fullName: profile?.fullName || "",
      phone: profile?.phone || "",
      email: profile?.email || "",
      addressLine: profile?.addressLine || "",
      city: profile?.city || "",
      district: profile?.district || "",
      preferredContactMethod: profile?.preferredContactMethod || "Phone",
    });
    setProfileError("");
    setProfileSuccess("");
    setEditingProfile(true);
  }

  async function saveProfile(e) {
    e.preventDefault();
    setProfileError("");
    setProfileSuccess("");

    if (!profileForm.fullName.trim()) {
      setProfileError("Full name is required.");
      return;
    }

    setSavingProfile(true);
    try {
      const updated = await updateCustomerPortalProfile({
        fullName: profileForm.fullName.trim(),
        phone: profileForm.phone.trim(),
        email: profileForm.email.trim().toLowerCase(),
        addressLine: profileForm.addressLine.trim(),
        city: profileForm.city.trim(),
        district: profileForm.district,
        preferredContactMethod: profileForm.preferredContactMethod,
      });
      setProfile(updated);
      setProfileForm({
        fullName: updated.fullName || "",
        phone: updated.phone || "",
        email: updated.email || "",
        addressLine: updated.addressLine || "",
        city: updated.city || "",
        district: updated.district || "",
        preferredContactMethod: updated.preferredContactMethod || "Phone",
      });
      const authResult = await updateProfileDetails({
        fullName: updated.fullName,
        phone: updated.phone,
        email: updated.email,
      });
      if (!authResult.ok) {
        setProfileError(authResult.message || "Profile saved but session refresh failed.");
        return;
      }
      setProfileSuccess("Profile updated successfully.");
      setEditingProfile(false);
    } catch (err) {
      setProfileError(err.message || "Could not update profile.");
    } finally {
      setSavingProfile(false);
    }
  }

  function startEditVehicle(vehicle) {
    setVehicleError("");
    setVehicleSuccess("");
    setEditingVehicleId(vehicle.id);
    setVehicleForm(vehicleToForm(vehicle));
  }

  function cancelEditVehicle() {
    setEditingVehicleId(null);
    setVehicleError("");
  }

  function handleVehicleFormChange(field, value) {
    setVehicleForm((prev) => ({ ...prev, [field]: value }));
    setVehicleError("");
  }

  async function handleSetPrimary(vehicleId) {
    setSettingPrimaryId(vehicleId);
    setVehicleError("");
    try {
      const updated = await setCustomerPrimaryVehicle(vehicleId);
      setVehicles((prev) =>
        prev.map((vehicle) => ({
          ...vehicle,
          isPrimary: vehicle.id === updated.id,
        })),
      );
      setVehicleSuccess("Primary vehicle updated.");
    } catch (err) {
      setVehicleError(err.message || "Failed to set primary vehicle.");
    } finally {
      setSettingPrimaryId(null);
    }
  }

  async function saveVehicle(e) {
    e.preventDefault();
    setVehicleError("");
    setVehicleSuccess("");

    if (!vehicleForm.model.trim() || !vehicleForm.licensePlate.trim()) {
      setVehicleError("Model and license plate are required.");
      return;
    }

    setSavingVehicle(true);
    try {
      const updated = await updateCustomerVehicle(editingVehicleId, formToVehiclePayload(vehicleForm));
      setVehicles((prev) => prev.map((v) => (v.id === updated.id ? updated : v)));
      setVehicleSuccess("Vehicle updated.");
      setEditingVehicleId(null);
    } catch (err) {
      setVehicleError(err.message || "Failed to save vehicle.");
    } finally {
      setSavingVehicle(false);
    }
  }

  async function doDelete() {
    if (!confirmDeleteId) return;
    setVehicleError("");
    try {
      await deleteCustomerVehicle(confirmDeleteId);
      setVehicles((prev) => prev.filter((v) => v.id !== confirmDeleteId));
      setConfirmDeleteId(null);
      setVehicleSuccess("Vehicle removed from your account.");
    } catch (err) {
      setVehicleError(err.message || "Failed to delete vehicle.");
      setConfirmDeleteId(null);
    }
  }

  if (!ready || loading) {
    return (
      <section className="page-header">
        <p className="muted-text">{portalError || "Loading profile…"}</p>
      </section>
    );
  }

  if (!profile) {
    return (
      <section className="page-header">
        <p className="muted-text">{loadError || "Profile not available."}</p>
      </section>
    );
  }

  const vehicleCount = vehicles.length || profile.vehicleCount || 0;
  const successMessage = location.state?.message;
  const addressSummary = [profile.addressLine, profile.city, profile.district]
    .filter(Boolean)
    .join(", ");

  return (
    <>
      <section className="page-header">
        <p className="eyebrow-text">Customer</p>
        <h1>Profile & Vehicles</h1>
        <p className="muted-text">
          Update your contact details and manage vehicles linked to your account.
        </p>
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

      <section className="profile-summary-bar surface-card section-card">
          <span className="profile-account-avatar" aria-hidden>
            {profileInitials(profile.fullName)}
          </span>
          <div className="profile-summary-text">
            <h2 className="profile-summary-name">{profile.fullName}</h2>
            <p className="muted-text">{profile.email}</p>
            <p className="muted-text profile-summary-meta">
              {profile.accountNumber} · Member since{" "}
              {formatLongDate(currentUser?.createdAt || profile.createdAt)}
            </p>
          </div>
          {!editingProfile ? (
            <button type="button" className="app-button app-button-outline" onClick={startEditProfile}>
              Edit profile
            </button>
          ) : null}
      </section>

      <article className="surface-card section-card profile-section-card">
          <div className="section-head section-head-tight section-head-row">
            <div>
              <h2>My profile</h2>
              <p className="muted-text section-head-sub">Contact and delivery details for invoices</p>
            </div>
            {editingProfile ? (
              <button type="button" className="row-button" onClick={() => setEditingProfile(false)}>
                Cancel
              </button>
            ) : null}
          </div>

          {!editingProfile ? (
            <>
            <div className="profile-subsection profile-subsection-first">
              <h3 className="profile-subsection-title">Contact</h3>
                <div className="detail-list profile-detail-list">
              <div className="detail-row">
                <span className="detail-label">Full name</span>
                <span>{profile.fullName}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Phone</span>
                <span>{profile.phone || "—"}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Email</span>
                <span>{profile.email}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Preferred contact</span>
                <span>{profile.preferredContactMethod || "—"}</span>
              </div>
              </div>
            </div>
              <div className="profile-subsection">
                <h3 className="profile-subsection-title">Address</h3>
                <div className="detail-list profile-detail-list">
                  {profile.addressLine ? (
                    <div className="detail-row">
                      <span className="detail-label">Street</span>
                      <span>{profile.addressLine}</span>
                    </div>
                  ) : null}
                  {profile.city ? (
                    <div className="detail-row">
                      <span className="detail-label">City</span>
                      <span>{profile.city}</span>
                    </div>
                  ) : null}
                  {profile.district ? (
                    <div className="detail-row">
                      <span className="detail-label">District</span>
                      <span>{profile.district}</span>
                    </div>
                  ) : null}
                  {!addressSummary ? (
                    <p className="muted-text profile-subsection-empty">No address saved yet.</p>
                  ) : null}
                </div>
              </div>
            </>
          ) : (
            <form className="profile-form" onSubmit={saveProfile}>
              <label className="field-wrap">
                Full name
                <input
                  className="field-input"
                  value={profileForm.fullName}
                  onChange={(e) => setProfileForm((p) => ({ ...p, fullName: e.target.value }))}
                  required
                />
              </label>
              <label className="field-wrap">
                Phone
                <input
                  className="field-input"
                  type="tel"
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm((p) => ({ ...p, phone: e.target.value }))}
                  placeholder="e.g. 98XXXXXXXX"
                />
              </label>
              <label className="field-wrap">
                Email
                <input
                  className="field-input"
                  type="email"
                  value={profileForm.email}
                  onChange={(e) => setProfileForm((p) => ({ ...p, email: e.target.value }))}
                  required
                />
              </label>
              <label className="field-wrap">
                Preferred contact
                <select
                  className="field-input"
                  value={profileForm.preferredContactMethod}
                  onChange={(e) =>
                    setProfileForm((p) => ({ ...p, preferredContactMethod: e.target.value }))
                  }
                >
                  {PREFERRED_CONTACT_METHODS.map((method) => (
                    <option key={method} value={method}>
                      {method}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field-wrap field-wrap-wide">
                Street address
                <input
                  className="field-input"
                  value={profileForm.addressLine}
                  onChange={(e) => setProfileForm((p) => ({ ...p, addressLine: e.target.value }))}
                  placeholder="Tole, ward, street"
                />
              </label>
              <label className="field-wrap">
                City
                <input
                  className="field-input"
                  value={profileForm.city}
                  onChange={(e) => setProfileForm((p) => ({ ...p, city: e.target.value }))}
                />
              </label>
              <label className="field-wrap">
                District
                <select
                  className="field-input"
                  value={profileForm.district}
                  onChange={(e) => setProfileForm((p) => ({ ...p, district: e.target.value }))}
                >
                  <option value="">Select district…</option>
                  {NEPAL_DISTRICTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </label>
              <div className="detail-row">
                <span className="detail-label">Account number</span>
                <span>{profile.accountNumber}</span>
              </div>
              
              <div className="row-actions">
                <button type="submit" className="app-button" disabled={savingProfile}>
                  {savingProfile ? "Saving…" : "Save profile"}
                </button>
              </div>
            </form>
          )}

          {profileError && <p className="auth-error">{profileError}</p>}
          {profileSuccess && (
            <section className="sync-banner sync-banner-ok sync-banner-spaced">
              <p>{profileSuccess}</p>
            </section>
          )}
      </article>

      <article className="surface-card section-card profile-section-card profile-vehicles-section">
          <div className="section-head section-head-tight section-head-row">
            <div>
              <h2>My vehicles</h2>
              <p className="muted-text section-head-sub">
                {vehicleCount === 0
                  ? "Add at least one vehicle to request parts"
                  : `${vehicleCount} vehicle${vehicleCount === 1 ? "" : "s"} on file`}
              </p>
            </div>
            <Link to="/customer/add-vehicle" className="app-button">
              Add vehicle
            </Link>
          </div>

          {vehicles.length === 0 ? (
            <div className="customer-empty-state profile-vehicles-empty">
              <p className="muted-text">
                No vehicles saved yet. Add your car or bike so we can help with the right parts and
                service.
              </p>
              <Link to="/customer/add-vehicle" className="app-button">
                Add your first vehicle
              </Link>
            </div>
          ) : (
            <>
              {vehicles.length > 2 && (
                <label className="field-wrap field-wrap-wide profile-vehicle-search">
                  Search vehicles
                  <input
                    className="field-input"
                    type="search"
                    value={vehicleSearch}
                    onChange={(e) => setVehicleSearch(e.target.value)}
                    placeholder="Plate, make, model, color…"
                  />
                </label>
              )}
              <p className="muted-text profile-vehicles-hint-inline">
                Mark one vehicle as primary — it will be pre-selected when you request parts.
              </p>
              <div className="profile-vehicle-list">
                {filteredVehicles.map((vehicle) => (
                  <VehicleCard
                    key={vehicle.id}
                    vehicle={vehicle}
                    highlighted={highlightedVehicleId === vehicle.id}
                    expanded={expandedVehicleId === vehicle.id}
                    onToggleExpand={() =>
                      setExpandedVehicleId((id) => (id === vehicle.id ? null : vehicle.id))
                    }
                    cardRef={(node) => {
                      if (node) vehicleRefs.current[vehicle.id] = node;
                    }}
                    onEdit={() => startEditVehicle(vehicle)}
                    onDelete={() => setConfirmDeleteId(vehicle.id)}
                    onSetPrimary={handleSetPrimary}
                    settingPrimary={settingPrimaryId === vehicle.id}
                  />
                ))}
              </div>
              {filteredVehicles.length === 0 && vehicleSearch.trim() && (
                <p className="muted-text">No vehicles match your search.</p>
              )}
            </>
          )}

          {vehicleError && !editingVehicleId && <p className="auth-error">{vehicleError}</p>}
          {vehicleSuccess && !editingVehicleId && (
            <section className="sync-banner sync-banner-ok sync-banner-spaced">
              <p>{vehicleSuccess}</p>
            </section>
          )}
      </article>

      <p className="profile-page-footer muted-text">
        <Link to="/customer/reviews">View your reviews</Link>
        {" · "}
        Need help? Quote account <strong>{profile.accountNumber}</strong> when you visit the store.
      </p>


      {editingVehicleId &&
        createPortal(
          <div className="modal-overlay" role="presentation" onClick={cancelEditVehicle}>
            <div
              className="modal-card modal-card-scroll modal-card-wide"
              role="dialog"
              aria-modal="true"
              aria-labelledby="edit-vehicle-title"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="section-head section-head-tight section-head-row">
                <h2 id="edit-vehicle-title">Edit vehicle</h2>
                <button type="button" className="row-button" onClick={cancelEditVehicle}>
                  Close
                </button>
              </div>
              <form className="profile-form vehicle-edit-form" onSubmit={saveVehicle}>
                <div className="vehicle-edit-form-grid">
                  <VehicleFormFields
                    form={vehicleForm}
                    onChange={handleVehicleFormChange}
                    idPrefix="edit-vehicle"
                  />
                </div>
                {vehicleError && <p className="auth-error">{vehicleError}</p>}
                <div className="row-actions row-actions-space-between vehicle-edit-form-actions">
                  <button
                    type="button"
                    className="app-button app-button-secondary"
                    onClick={cancelEditVehicle}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="app-button" disabled={savingVehicle}>
                    {savingVehicle ? "Saving…" : "Save vehicle"}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body,
        )}

      {confirmDeleteId &&
        createPortal(
          <div className="modal-overlay" role="presentation" onClick={() => setConfirmDeleteId(null)}>
            <div
              className="modal-card"
              role="dialog"
              aria-modal="true"
              aria-labelledby="confirm-delete-title"
              onClick={(e) => e.stopPropagation()}
            >
              <h2 id="confirm-delete-title">Remove vehicle?</h2>
              <p className="muted-text">
                {vehicleToDelete
                  ? `Remove ${vehicleToDelete.licensePlate || "this vehicle"} (${[vehicleToDelete.brand, vehicleToDelete.model].filter(Boolean).join(" ")}) from your account? This cannot be undone.`
                  : "Are you sure you want to delete this vehicle?"}
              </p>
              <div className="row-actions row-actions-space-between">
                <button type="button" className="row-button" onClick={() => setConfirmDeleteId(null)}>
                  Cancel
                </button>
                <button type="button" className="app-button row-button-danger-fill" onClick={doDelete}>
                  Yes, remove
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}

export default VehicleProfile;
