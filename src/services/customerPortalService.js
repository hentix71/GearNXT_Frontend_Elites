import { apiRequest, downloadFile, toArray } from "./apiClient";
import { emitNotificationUpdates } from "./notificationEvents";

export function formatCurrency(value) {
  return `NPR ${formatNumber(value)}`;
}

export function formatNumber(value) {
  return Number(value || 0).toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });
}

function normalizeVehicle(item) {
  return {
    id: item.id,
    customerId: item.customerId,
    model: item.model || "",
    brand: item.brand || item.make || "",
    make: item.make || item.brand || "",
    licensePlate: item.licensePlate || "",
    vin: item.vin || item.vehicleNumber || "",
    color: item.color || "",
    fuelType: item.fuelType || "",
    manufacturingYear: item.manufacturingYear ?? item.year ?? "",
    year: item.year ?? item.manufacturingYear ?? "",
    notes: item.notes || "",
    isPrimary: Boolean(item.isPrimary),
    createdAt: item.createdAt || "",
  };
}

function normalizeProfile(item) {
  const stats = item.stats || {};
  return {
    id: item.id,
    accountNumber: item.accountNumber || (item.id ? `GNXT-${String(item.id).padStart(5, "0")}` : ""),
    fullName: item.fullName || item.name || "",
    email: item.email || "",
    phone: item.phone || "",
    role: item.role || "customer",
    vehicleCount: Number(item.vehicleCount ?? stats.vehicleCount ?? 0),
    addressLine: item.addressLine || item.address || "",
    city: item.city || "",
    district: item.district || "",
    preferredContactMethod: item.preferredContactMethod || "",
    totalSpent: Number(item.totalSpent ?? 0),
    totalDiscountEarned: Number(item.totalDiscountEarned ?? 0),
    createdAt: item.createdAt || "",
    stats: {
      purchaseCount: Number(stats.purchaseCount ?? 0),
      upcomingAppointments: Number(stats.upcomingAppointments ?? 0),
      activePartRequests: Number(stats.activePartRequests ?? 0),
      reviewCount: Number(stats.reviewCount ?? 0),
      vehicleCount: Number(stats.vehicleCount ?? item.vehicleCount ?? 0),
    },
  };
}

function normalizeInvoice(item) {
  const items = Array.isArray(item.items)
    ? item.items.map((line, index) => ({
        id: `${item.id}-${index}`,
        partName: line.partName || line.name || "Part",
        quantity: Number(line.quantity ?? 1),
        unitPrice: Number(line.unitPrice ?? line.price ?? 0),
        total: Number(
          line.total ?? Number(line.quantity ?? 1) * Number(line.unitPrice ?? 0),
        ),
      }))
    : [];

  return {
    id: item.id,
    invoiceNumber: item.invoiceNumber || `INV-${item.id}`,
    customerId: item.customerId,
    items,
    subtotal: Number(item.subtotal ?? 0),
    discount: Number(item.discount ?? 0),
    discountApplied: Boolean(item.discountApplied),
    grandTotal: Number(item.grandTotal ?? 0),
    total: Number(item.grandTotal ?? 0),
    paymentStatus: item.paymentStatus || "Paid",
    date: item.date || "",
  };
}

export function flattenPurchasesFromInvoices(invoices) {
  const rows = [];

  invoices.forEach((invoice) => {
    if (invoice.items.length > 0) {
      invoice.items.forEach((item) => {
        rows.push({
          id: item.id,
          invoiceId: invoice.id,
          invoiceNumber: invoice.invoiceNumber,
          productName: item.partName,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          totalPrice: item.total,
          purchaseDate: invoice.date,
          paymentStatus: invoice.paymentStatus,
        });
      });
    } else {
      rows.push({
        id: String(invoice.id),
        invoiceId: invoice.id,
        invoiceNumber: invoice.invoiceNumber,
        productName: "Invoice total",
        quantity: 1,
        unitPrice: invoice.grandTotal,
        totalPrice: invoice.grandTotal,
        purchaseDate: invoice.date,
        paymentStatus: invoice.paymentStatus,
      });
    }
  });

  return rows;
}

export function computePurchaseTotals(invoices) {
  const flat = flattenPurchasesFromInvoices(invoices);
  return {
    totalPurchases: flat.length,
    totalSpent: invoices.reduce((sum, inv) => sum + Number(inv.grandTotal || 0), 0),
    totalDiscount: invoices.reduce((sum, inv) => sum + Number(inv.discount || 0), 0),
  };
}

function normalizeAppointment(item) {
  const rawDate = item.date || item.preferredDate || "";
  const date = typeof rawDate === "string"
    ? rawDate.slice(0, 10)
    : rawDate instanceof Date
      ? rawDate.toISOString().slice(0, 10)
      : "";

  let slotStart = item.slotStart || item.time || "";
  let slotLabel = item.slotLabel || item.slotStart || item.time || "";

  if (!slotStart && item.preferredDate) {
    const parsed = new Date(item.preferredDate);
    if (!Number.isNaN(parsed.getTime())) {
      slotStart = parsed.toLocaleTimeString("en-US", {
        hour12: false,
        hour: "2-digit",
        minute: "2-digit",
      });
      slotLabel = parsed.toLocaleTimeString("en-US", {
        hour12: true,
        hour: "2-digit",
        minute: "2-digit",
      });
    }
  }

  const slotTime = slotStart.match(/^(\d{1,2}):(\d{2})$/);
  const parsedSlot = slotTime
    ? `${String(slotTime[1]).padStart(2, "0")}:${slotTime[2]}:00`
    : "23:59:00";

  const parsedDate = date ? new Date(`${date}T${parsedSlot}`) : null;
  const isPast = parsedDate instanceof Date && !Number.isNaN(parsedDate.getTime())
    ? parsedDate.getTime() < Date.now()
    : false;

  const rawStatus = String(item.status || "").trim().toLowerCase();
  const status =
    rawStatus && rawStatus !== "upcoming"
      ? rawStatus
      : isPast
        ? "completed"
        : "upcoming";

  return {
    id: item.id,
    customerId: item.customerId,
    type: item.type || item.serviceType || item.service || "",
    serviceType: item.serviceType || item.type || item.service || "",
    date,
    slotStart,
    slotLabel: slotLabel || slotStart,
    status,
    notes: item.notes || "",
    preferredDate: item.preferredDate,
  };
}

export function formatVehicleLabel(vehicle) {
  if (!vehicle) return "—";
  const label = `${vehicle.brand || vehicle.make || ""} ${vehicle.model || ""}`.trim();
  const year = vehicle.manufacturingYear || vehicle.year;
  const yearStr = year ? ` (${year})` : "";
  const plate = vehicle.licensePlate ? ` — ${vehicle.licensePlate}` : "";
  return `${label}${yearStr}${plate}`.trim() || "—";
}

function normalizePartRequestHistory(entry) {
  if (!entry || typeof entry !== "object") return null;
  return {
    timestamp: entry.timestamp || "",
    status: entry.status || "",
    comment: entry.comment || "",
  };
}

function normalizePartRequest(item) {
  return {
    id: item.id,
    customerId: item.customerId,
    vehicleId: item.vehicleId ?? null,
    partName: item.partName || "",
    partNumber: item.partNumber || "",
    quantity: Number(item.quantity ?? 1),
    category: item.category || "",
    urgency: item.urgency || "",
    description: item.description || "",
    notes: item.description || item.customerNotes || "",
    customerNotes: item.customerNotes || item.description || "",
    status: item.status || "Pending",
    staffComment: item.staffComment || "",
    commentHistory: Array.isArray(item.commentHistory)
      ? item.commentHistory.map(normalizePartRequestHistory).filter(Boolean)
      : [],
    vehicleInfo: item.vehicleInfo || "—",
    requestDate: item.requestDate || item.createdAt?.split?.("T")?.[0] || "",
    createdAt: item.createdAt || "",
  };
}

function normalizeReview(item) {
  const rawDate = item.date || item.createdAt || "";
  return {
    id: item.id,
    customerId: item.customerId,
    customerName: item.customerName || "",
    rating: Number(item.rating ?? 0),
    comment: item.comment || "",
    date:
      typeof rawDate === "string"
        ? rawDate.slice(0, 10)
        : rawDate
          ? new Date(rawDate).toISOString().slice(0, 10)
          : "",
  };
}

export async function getCustomerPortalProfile() {
  const payload = await apiRequest("/customer-portal/profile");
  return normalizeProfile(payload);
}

export async function updateCustomerPortalProfile({
  fullName,
  email,
  phone,
  addressLine,
  city,
  district,
  preferredContactMethod,
}) {
  const payload = await apiRequest("/customer-portal/profile", {
    method: "PUT",
    body: JSON.stringify({
      fullName,
      email,
      phone,
      address: addressLine,
      addressLine,
      city,
      district,
      preferredContactMethod,
    }),
  });
  return normalizeProfile(payload);
}

export async function setCustomerPrimaryVehicle(vehicleId) {
  const payload = await apiRequest(`/customer-portal/vehicles/${vehicleId}/primary`, {
    method: "PATCH",
  });
  return normalizeVehicle(payload);
}

export async function getCustomerVehicles() {
  const payload = await apiRequest("/customer-portal/vehicles");
  return toArray(payload).map(normalizeVehicle);
}

export async function addCustomerVehicle(vehicle) {
  const payload = await apiRequest("/customer-portal/vehicles", {
    method: "POST",
    body: JSON.stringify({
      make: vehicle.brand || vehicle.make,
      model: vehicle.model,
      year: Number(vehicle.manufacturingYear || vehicle.year || 0) || null,
      registrationNumber: vehicle.licensePlate,
      vin: vehicle.vin,
      color: vehicle.color,
      fuelType: vehicle.fuelType,
      notes: vehicle.notes,
    }),
  });
  return normalizeVehicle(payload);
}

export async function updateCustomerVehicle(vehicleId, vehicle) {
  const payload = await apiRequest(`/customer-portal/vehicles/${vehicleId}`, {
    method: "PUT",
    body: JSON.stringify({
      make: vehicle.brand || vehicle.make,
      model: vehicle.model,
      year: Number(vehicle.manufacturingYear || vehicle.year || 0) || null,
      registrationNumber: vehicle.licensePlate,
      vin: vehicle.vin,
      color: vehicle.color,
      fuelType: vehicle.fuelType,
      notes: vehicle.notes,
    }),
  });
  return normalizeVehicle(payload);
}

export async function deleteCustomerVehicle(vehicleId) {
  await apiRequest(`/customer-portal/vehicles/${vehicleId}`, { method: "DELETE" });
}

export async function getCustomerPurchases() {
  const payload = await apiRequest("/customer-portal/purchases");
  return toArray(payload).map(normalizeInvoice);
}

export async function downloadCustomerPurchasePdf(invoiceId, filename) {
  const safeName =
    filename ||
    `invoice-${String(invoiceId).replace(/[^\w.-]+/g, "_")}.pdf`;
  await downloadFile(`/customer-portal/purchases/${invoiceId}/pdf`, safeName);
}

export async function getCustomerAppointments() {
  const payload = await apiRequest("/customer-portal/appointments");
  return toArray(payload).map(normalizeAppointment);
}

export async function createCustomerAppointment({ serviceType, preferredDate, notes }) {
  const body = { serviceType, preferredDate, notes };
  body.timezoneOffsetMinutes = new Date().getTimezoneOffset();
  const payload = await apiRequest("/customer-portal/appointments", {
    method: "POST",
    body: JSON.stringify(body),
  });
  emitNotificationUpdates();
  return normalizeAppointment(payload);
}

export async function getCustomerPartRequests() {
  const payload = await apiRequest("/customer-portal/part-requests");
  return toArray(payload).map(normalizePartRequest);
}

export async function createCustomerPartRequest({
  partName,
  description,
  vehicleId,
  partNumber,
  quantity,
  category,
  urgency,
}) {
  const payload = await apiRequest("/customer-portal/part-requests", {
    method: "POST",
    body: JSON.stringify({
      partName,
      description,
      vehicleId: vehicleId ? Number(vehicleId) : null,
      partNumber: partNumber || null,
      quantity: Number(quantity) > 0 ? Number(quantity) : 1,
      category: category || null,
      urgency: urgency || null,
    }),
  });
  emitNotificationUpdates();
  return normalizePartRequest(payload);
}

export async function cancelCustomerPartRequest(id) {
  const payload = await apiRequest(`/customer-portal/part-requests/${id}/cancel`, {
    method: "PUT",
  });
  return normalizePartRequest(payload);
}

export async function getCustomerReviews() {
  const payload = await apiRequest("/customer-portal/reviews");
  return toArray(payload).map(normalizeReview);
}

export async function getAllCustomerReviews() {
  const payload = await apiRequest("/customer-portal/reviews/all");
  return toArray(payload).map(normalizeReview);
}

export async function submitCustomerReview({ rating, comment }) {
  await apiRequest("/customer-portal/reviews", {
    method: "POST",
    body: JSON.stringify({ rating, comment }),
  });
  emitNotificationUpdates();
}

export const APPOINTMENT_TIME_SLOTS = [
  "09:00 AM",
  "10:00 AM",
  "11:00 AM",
  "12:00 PM",
  "01:00 PM",
  "02:00 PM",
  "03:00 PM",
  "04:00 PM",
];

export function buildPreferredDateTime(date, slotStart) {
  if (!date || !slotStart) {
    return null;
  }

  const match = slotStart.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) {
    return `${date}T09:00:00`;
  }

  let hour = Number.parseInt(match[1], 10);
  const minute = Number.parseInt(match[2], 10);
  const period = match[3].toUpperCase();

  if (period === "PM" && hour !== 12) hour += 12;
  if (period === "AM" && hour === 12) hour = 0;

  const hh = String(hour).padStart(2, "0");
  const mm = String(minute).padStart(2, "0");
  const localDateTime = new Date(`${date}T${hh}:${mm}:00`);
  if (Number.isNaN(localDateTime.getTime())) {
    return `${date}T${hh}:${mm}:00Z`;
  }

  return localDateTime.toISOString();
}

export function getUpcomingAppointments(appointments) {
  const today = new Date().toISOString().slice(0, 10);
  return appointments.filter(
    (appointment) =>
      appointment.date >= today &&
      !["Completed", "Rejected", "Cancelled"].includes(appointment.status),
  );
}

export function getRecentAppointments(appointments, limit = 5) {
  return [...appointments]
    .sort((a, b) => String(b.date).localeCompare(String(a.date)))
    .slice(0, limit);
}
