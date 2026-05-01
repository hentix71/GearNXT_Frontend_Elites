import { apiRequest, toArray } from "./apiClient";

export function normalizeVendor(item) {
  return {
    id: item.id,
    name: item.name || item.vendorName || "",
    vendorCode: item.vendorCode || "",
    contactPerson: item.contactPerson || item.contactName || "",
    contactTitle: item.contactTitle || "",
    phone: item.phone || item.contactPhone || "",
    alternatePhone: item.alternatePhone || "",
    email: item.email || "",
    website: item.website || "",
    address: item.address || "",
    city: item.city || "",
    district: item.district || "",
    country: item.country || "Nepal",
    panNumber: item.panNumber || "",
    paymentTerms: item.paymentTerms || "",
    bankName: item.bankName || "",
    bankAccount: item.bankAccount || "",
    productCategories: item.productCategories || "",
    notes: item.notes || "",
    status: item.isActive === false ? "Inactive" : item.status || "Active",
  };
}

function mapVendorPayload(data) {
  return {
    name: data.name,
    vendorCode: data.vendorCode || undefined,
    contactPerson: data.contactPerson,
    contactTitle: data.contactTitle || undefined,
    email: data.email,
    phone: data.phone,
    alternatePhone: data.alternatePhone || undefined,
    website: data.website || undefined,
    address: data.address,
    city: data.city,
    district: data.district || undefined,
    country: data.country || "Nepal",
    panNumber: data.panNumber || undefined,
    paymentTerms: data.paymentTerms || undefined,
    bankName: data.bankName || undefined,
    bankAccount: data.bankAccount || undefined,
    productCategories: data.productCategories || undefined,
    notes: data.notes || undefined,
  };
}

export async function getVendors() {
  const payload = await apiRequest("/vendors");
  return toArray(payload).map(normalizeVendor);
}

export async function getActiveVendors() {
  try {
    const payload = await apiRequest("/vendors/active");
    const active = toArray(payload).map(normalizeVendor);
    if (active.length) {
      return active;
    }
  } catch {
    // Fall back to filtering all vendors when active endpoint is unavailable.
  }

  const all = await getVendors();
  return all.filter((vendor) => vendor.status === "Active");
}

export async function createVendor(data) {
  const payload = await apiRequest("/vendors/register", {
    method: "POST",
    body: JSON.stringify(mapVendorPayload(data)),
  });
  return normalizeVendor(payload?.data || payload);
}

export async function updateVendor(id, data) {
  const payload = await apiRequest(`/vendors/${id}/update`, {
    method: "PATCH",
    body: JSON.stringify({
      ...mapVendorPayload(data),
      isActive: data.status !== "Inactive",
    }),
  });
  return normalizeVendor({ id, ...payload });
}

export async function deactivateVendor(id) {
  await apiRequest(`/vendors/${id}/toggle-active`, { method: "PATCH" });
  const vendors = await getVendors();
  return (
    vendors.find((vendor) => Number(vendor.id) === Number(id)) || {
      id,
      status: "Inactive",
    }
  );
}
