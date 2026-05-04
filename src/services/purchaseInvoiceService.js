import { apiRequest, toArray } from "./apiClient";
import { getParts, normalizePart } from "./partService";

function normalizePurchaseInvoice(item) {
  const vendorName = item.vendorName || item.vendor || "";
  const rawDate = item.date || item.invoiceDate;
  const rawDateString = rawDate ? String(rawDate) : "";
  const date =
    rawDateString && !rawDateString.startsWith("0001")
      ? rawDateString.slice(0, 10)
      : "";

  const items = Array.isArray(item.items)
    ? item.items.map((line) => ({
        partId: line.partId,
        partName: line.partName || "",
        quantity: Number(line.quantity ?? 0),
        unitPrice: Number(line.unitPrice ?? 0),
        totalPrice: Number(
          line.totalPrice ?? Number(line.quantity ?? 0) * Number(line.unitPrice ?? 0),
        ),
      }))
    : [];

  return {
    id: item.id,
    invoiceNumber: item.invoiceNumber || `PI-${item.id}`,
    vendorId: item.vendorId,
    vendorName,
    vendor: vendorName,
    items,
    subtotal: Number(item.subtotal ?? item.totalAmount ?? 0),
    tax: Number(item.tax ?? 0),
    grandTotal: Number(item.grandTotal ?? item.totalAmount ?? 0),
    status: item.status || "Active",
    date,
    purchaseDate: date,
    notes: item.notes || "",
  };
}

export function formatInvoiceLabel(invoice) {
  return invoice.invoiceNumber || `PI-${invoice.id}`;
}

export async function getPartsByVendor(vendorId, vendorName = "") {
  try {
    const payload = await apiRequest(`/vendors/${vendorId}/parts`);
    const parts = toArray(payload).map(normalizePart);
    if (parts.length) {
      return parts;
    }
  } catch {
    // Fall back to filtering all parts when vendor parts endpoint is unavailable.
  }

  const all = await getParts();
  return all.filter(
    (part) =>
      String(part.vendorId) === String(vendorId) ||
      (vendorName && part.vendor === vendorName),
  );
}

export async function createPurchaseInvoice(data) {
  const purchaseDate = data.purchaseDate || data.invoiceDate;
  const invoiceDate = purchaseDate
    ? new Date(`${purchaseDate}T12:00:00`).toISOString()
    : new Date().toISOString();

  const payload = await apiRequest("/purchase-invoices", {
    method: "POST",
    body: JSON.stringify({
      vendorId: Number(data.vendorId),
      invoiceDate,
      items: (data.items || []).map((item) => ({
        partId: Number(item.partId),
        quantity: Number(item.quantity),
        unitPrice: Number(item.unitPrice),
      })),
    }),
  });
  return normalizePurchaseInvoice(payload?.data || payload);
}

export async function getPurchaseInvoices() {
  const payload = await apiRequest("/purchase-invoices?page=1&pageSize=500");
  return toArray(payload).map(normalizePurchaseInvoice);
}

export async function getPurchaseInvoiceDetails(id) {
  const payload = await apiRequest(`/purchase-invoices/${id}`);
  return normalizePurchaseInvoice(payload?.data || payload);
}

export async function deactivatePurchaseInvoice(id) {
  const payload = await apiRequest(`/purchase-invoices/${id}/cancel`, {
    method: "PATCH",
  });
  return normalizePurchaseInvoice(payload?.data || payload);
}
