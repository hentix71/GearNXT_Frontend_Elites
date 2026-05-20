import { apiRequest, toArray } from "./apiClient";
import { emitNotificationUpdates } from "./notificationEvents";

function normalizeAppointment(item) {
  const service = item.type || item.service || item.serviceType || "";
  return {
    id: item.id,
    customerId: item.customerId,
    customerName: item.customerName || "",
    vehicleInfo: item.vehicleInfo || "",
    type: service,
    service,
    date: item.date || "",
    time: item.time || "",
    status: item.status || "Upcoming",
    notes: item.notes || "",
  };
}

export async function getUpcomingAppointments(days = 7) {
  const payload = await apiRequest(`/appointments/upcoming?days=${days}`);
  return toArray(payload).map(normalizeAppointment);
}

export async function getAllAppointments() {
  const payload = await apiRequest("/appointments");
  return toArray(payload).map(normalizeAppointment);
}

export async function getAppointmentById(id) {
  const payload = await apiRequest(`/appointments/${id}`);
  return normalizeAppointment(payload);
}

export async function updateAppointment(id, { status, notes, preferredDate }) {
  const body = {};
  if (status) body.status = status;
  if (notes) body.notes = notes;
  if (preferredDate) body.preferredDate = preferredDate;

  const payload = await apiRequest(`/appointments/${id}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
  emitNotificationUpdates();
  const normalized = normalizeAppointment(payload);
  // include email result fields if backend provided them
  if (payload && typeof payload === "object") {
    normalized.emailSent = payload.emailSent === undefined ? true : Boolean(payload.emailSent);
    normalized.emailError = payload.emailError || null;
  }
  return normalized;
}

export async function getAppointmentSlots(date) {
  if (!date) throw new Error("Date required (YYYY-MM-DD)");
  const tz = new Date().getTimezoneOffset();
  const payload = await apiRequest(`/appointments/slots?date=${date}&tzOffset=${tz}`);
  // payload expected: [{ time: "09:00", bookedCount: 1, capacity: 5, isFull: false }, ...]
  return Array.isArray(payload) ? payload : [];
}

export async function createAppointment({ serviceType, preferredDate, notes, customerId }) {
  const body = { serviceType, preferredDate, notes };
  if (customerId) body.customerId = customerId;
  // include timezone offset so server can validate local hour and count correctly
  body.timezoneOffsetMinutes = new Date().getTimezoneOffset();
  const payload = await apiRequest(`/appointments`, {
    method: "POST",
    body: JSON.stringify(body),
  });
  emitNotificationUpdates();
  return normalizeAppointment(payload);
}
