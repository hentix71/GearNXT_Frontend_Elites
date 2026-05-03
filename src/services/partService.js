import { apiRequest, toArray } from "./apiClient";

export const PART_CATEGORIES = [
  "Engine",
  "Brakes",
  "Electrical",
  "Suspension",
  "Transmission",
  "Exhaust",
  "Body",
  "Interior",
  "Lighting",
  "Tires",
  "Fluids",
  "General",
];

const LOW_STOCK_THRESHOLD = 10;

function resolveCategory(category) {
  const trimmed = String(category || "").trim();
  if (PART_CATEGORIES.includes(trimmed)) {
    return trimmed;
  }
  return "General";
}

function toApiPayload(data) {
  const price = Number(
    data.sellingPrice ?? data.costPrice ?? data.price ?? 0,
  );
  const stockQuantity = Number(
    data.currentStock ?? data.initialStock ?? data.stockQuantity ?? 0,
  );
  const vendorId = Number(data.vendorId);
  const sku = String(data.partNumber || data.sku || "").trim();

  return {
    name: String(data.name || "").trim(),
    sku: sku || null,
    category: resolveCategory(data.category),
    description: data.description?.trim() || null,
    price,
    stockQuantity,
    vendorId,
  };
}

export function normalizePart(item) {
  const currentStock = Number(
    item.currentStock ?? item.stockQuantity ?? item.stock ?? item.quantity ?? 0,
  );
  const price = Number(
    item.sellingPrice ?? item.price ?? item.costPrice ?? item.unitCost ?? 0,
  );
  const reorderLevel = Number(item.reorderLevel ?? LOW_STOCK_THRESHOLD);

  return {
    id: item.id,
    partNumber: item.partNumber || item.sku || (item.id ? `P-${item.id}` : ""),
    name: item.name || item.partName || "",
    category:
      item.category && String(item.category).trim()
        ? String(item.category).trim()
        : "General",
    vendor: item.vendor?.name || item.vendor || item.vendorName || "",
    vendorId: item.vendorId ?? item.vendor?.id ?? null,
    description: item.description || "",
    costPrice: Number(item.costPrice ?? item.cost ?? price),
    sellingPrice: price,
    currentStock,
    reorderLevel,
    status:
      item.isActive === false || item.status === "Inactive"
        ? "Inactive"
        : item.status || "Active",
  };
}

function filterLowStock(parts) {
  return parts.filter(
    (part) =>
      part.status !== "Inactive" && part.currentStock <= part.reorderLevel,
  );
}

export async function getParts() {
  const payload = await apiRequest("/parts");
  return toArray(payload).map(normalizePart);
}

export async function createPart(data) {
  const payload = await apiRequest("/parts", {
    method: "POST",
    body: JSON.stringify(toApiPayload(data)),
  });
  return normalizePart(payload?.data || payload);
}

export async function updatePart(id, data) {
  await apiRequest(`/parts/${id}`, {
    method: "PUT",
    body: JSON.stringify(toApiPayload(data)),
  });
  const parts = await getParts();
  return (
    parts.find((part) => Number(part.id) === Number(id)) ||
    normalizePart({ id, ...data })
  );
}

export async function deactivatePart(id) {
  await apiRequest(`/parts/${id}`, { method: "DELETE" });
  return { id, status: "Inactive" };
}

export async function getLowStockParts() {
  try {
    const payload = await apiRequest("/parts/low-stock");
    return toArray(payload).map(normalizePart);
  } catch {
    const parts = await getParts();
    return filterLowStock(parts);
  }
}
