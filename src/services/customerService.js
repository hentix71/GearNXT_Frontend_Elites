import { apiRequest, toArray } from "./apiClient";

function normalizeVehicle(source) {
  if (!source) {
    return {
      id: null,
      make: "",
      model: "",
      year: 0,
      registrationNumber: "",
      vin: "",
      color: "",
      fuelType: "",
    };
  }

  return {
    id: source.id ?? null,
    make: source.make || source.brand || "",
    model: source.model || "",
    year: Number(source.year || source.manufacturingYear || 0),
    registrationNumber:
      source.registrationNumber || source.licensePlate || "",
    vin: source.vin || source.vehicleNumber || "",
    color: source.color || "",
    fuelType: source.fuelType || "",
  };
}

function normalizeCustomerVehicles(item) {
  const rawVehicles = Array.isArray(item.vehicles)
    ? item.vehicles
    : item.vehicle
      ? [item.vehicle]
      : [];

  return rawVehicles.map(normalizeVehicle);
}

function normalizeCustomer(item) {
  const vehicles = normalizeCustomerVehicles(item);
  const primaryVehicle = vehicles[0] || normalizeVehicle(item.vehicle || null);
  const rawLastVisit = item.lastVisit || item.lastActivity || "";
  const lastVisit =
    rawLastVisit && !String(rawLastVisit).startsWith("0001")
      ? String(rawLastVisit).slice(0, 10)
      : "";

  const rawRegistered =
    item.registeredDate ||
    (item.createdAt ? String(item.createdAt).slice(0, 10) : "");

  return {
    id: item.id,
    fullName: item.fullName || item.name || "",
    email: item.email || "",
    phone: item.phone || item.contact || "",
    address: item.address || "",
    registeredDate: rawRegistered,
    totalSpend: Number(item.totalSpend ?? item.totalSpent ?? 0),
    creditBalance: Number(item.creditBalance ?? 0),
    lastVisit,
    vehicle: primaryVehicle,
    vehicles,
  };
}

export async function getCustomerVehicles(customerId) {
  const payload = await apiRequest(`/customers/${customerId}/vehicles`);
  return toArray(payload).map(normalizeVehicle);
}

export async function getCustomers() {
  const payload = await apiRequest("/customers");
  return toArray(payload).map(normalizeCustomer);
}

function mapVehiclePayload(vehicle) {
  if (!vehicle) {
    return null;
  }

  const color = String(vehicle.color || "").trim();
  const fuelType = String(vehicle.fuelType || "").trim();

  return {
    make: String(vehicle.make || vehicle.brand || "").trim(),
    model: String(vehicle.model || "").trim(),
    year: Number(vehicle.year || vehicle.manufacturingYear) || undefined,
    registrationNumber: String(
      vehicle.registrationNumber || vehicle.licensePlate || "",
    ).trim(),
    vin: String(vehicle.vin || vehicle.vehicleNumber || "").trim() || undefined,
    color: color || undefined,
    fuelType: fuelType || undefined,
  };
}

export async function getCustomerById(id) {
  const payload = await apiRequest(`/customers/${id}`);
  return normalizeCustomer(payload?.data || payload);
}

export async function addCustomerVehicle(customerId, vehicle) {
  const mapped = mapVehiclePayload(vehicle);
  if (!mapped?.registrationNumber) {
    throw new Error("Vehicle registration number is required.");
  }

  await apiRequest(`/customers/${customerId}/vehicles`, {
    method: "POST",
    body: JSON.stringify(mapped),
  });
}

export async function createCustomer(data) {
  const payload = await apiRequest("/customers", {
    method: "POST",
    body: JSON.stringify({
      fullName: data.fullName || data.name,
      email: data.email,
      phone: data.phone,
      address: data.address,
      vehicle: mapVehiclePayload(data.vehicle),
      // include optional password fields when provided (staff/admin flows)
      ...(data.password ? { password: data.password } : {}),
      ...(data.confirmPassword ? { confirmPassword: data.confirmPassword } : {}),
    }),
  });
  return normalizeCustomer(payload?.data || payload);
}

export async function createCustomerWithVehicles(data) {
  const vehicles = Array.isArray(data.vehicles)
    ? data.vehicles
    : data.vehicle
      ? [data.vehicle]
      : [];

  const [firstVehicle, ...additionalVehicles] = vehicles;

  const created = await createCustomer({
    fullName: data.fullName,
    email: data.email,
    phone: data.phone,
    address: data.address,
    vehicle: firstVehicle,
    password: data.password,
    confirmPassword: data.confirmPassword,
  });

  for (const vehicle of additionalVehicles) {
    await addCustomerVehicle(created.id, vehicle);
  }

  if (additionalVehicles.length > 0) {
    return getCustomerById(created.id);
  }

  return created;
}

export async function updateCustomer(id, data) {
  const payload = await apiRequest(`/customers/${id}`, {
    method: "PUT",
    body: JSON.stringify({
      fullName: data.fullName || data.name,
      email: data.email,
      phone: data.phone,
      address: data.address,
    }),
  });
  return normalizeCustomer(payload?.data || payload);
}

export async function deleteCustomer(id) {
  await apiRequest(`/customers/${id}`, { method: "DELETE" });
}

export async function searchCustomers(query, searchType) {
  const payload = await apiRequest(
    `/customers/search?q=${encodeURIComponent(query)}&type=${searchType}`,
  );
  return toArray(payload).map(normalizeCustomer);
}

function normalizeHistoryEntry(item) {
  const rawDate = item.date || item.invoiceDate || "";
  const date =
    rawDate && !String(rawDate).startsWith("0001")
      ? String(rawDate).slice(0, 10)
      : "";

  return {
    id: item.id,
    invoiceNumber: item.invoiceNumber || `INV-${item.id}`,
    date,
    type: item.type || "Purchase",
    item: item.item || "",
    amount: Number(item.amount ?? item.grandTotal ?? 0),
    grandTotal: Number(item.grandTotal ?? item.amount ?? 0),
    status: item.status || item.paymentStatus || "—",
    paymentStatus: item.paymentStatus || item.status || "",
    discountApplied: Boolean(item.discountApplied),
    items: Array.isArray(item.items) ? item.items : [],
  };
}

export async function getCustomerHistory(customerId) {
  const payload = await apiRequest(`/customers/${customerId}/history`);
  return toArray(payload).map(normalizeHistoryEntry);
}
