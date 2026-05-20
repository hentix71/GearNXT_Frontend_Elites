import { apiRequest, downloadFile, toArray } from "./apiClient";
import { getLoyaltyReport } from "./loyaltyService";
import { emitNotificationUpdates } from "./notificationEvents";

function normalizeInvoice(item) {
  const rawDate = item.date || item.invoiceDate || "";
  const date =
    rawDate && !String(rawDate).startsWith("0001")
      ? String(rawDate).slice(0, 10)
      : new Date().toISOString().slice(0, 10);

  const items = Array.isArray(item.items)
    ? item.items.map((line) => ({
        id: line.id,
        partId: line.partId,
        partName: line.partName || "",
        quantity: Number(line.quantity ?? 0),
        unitPrice: Number(line.unitPrice ?? 0),
        total: Number(line.total ?? Number(line.quantity ?? 0) * Number(line.unitPrice ?? 0)),
      }))
    : [];

  return {
    id: item.id,
    invoiceNumber: item.invoiceNumber || `INV-${item.id}`,
    customerId: item.customerId,
    customerName: item.customerName || "",
    items,
    subtotal: Number(item.subtotal ?? item.totalAmount ?? 0),
    discount: Number(item.discount ?? item.discountAmount ?? 0),
    discountApplied: Boolean(item.discountApplied),
    grandTotal: Number(item.grandTotal ?? 0),
    paymentStatus: item.paymentStatus || "Paid",
    paidAmount: Number(item.paidAmount ?? 0),
    remainingAmount: Number(
      item.remainingAmount ??
        Math.max(
          0,
          Number(item.grandTotal ?? 0) - Number(item.paidAmount ?? 0),
        ),
    ),
    date,
    emailSent: Boolean(item.emailSent),
    staffId: item.staffId ?? null,
    staffName: item.staffName || "",
  };
}

export async function getSalesInvoices() {
  const payload = await apiRequest("/sales/invoices");
  return toArray(payload).map(normalizeInvoice);
}

export async function createSalesInvoice(data) {
  const payload = await apiRequest("/sales/invoices", {
    method: "POST",
    body: JSON.stringify(data),
  });
  emitNotificationUpdates();
  return normalizeInvoice(payload?.data || payload);
}

export async function sendInvoiceEmail(invoiceId) {
  return apiRequest(`/sales/invoices/${invoiceId}/email`, { method: "POST" });
}

function safePdfFilename(invoiceNumber, invoiceId) {
  const label = String(invoiceNumber || `INV-${invoiceId}`).replace(
    /[^\w.-]+/g,
    "_",
  );
  return `invoice_${label}.pdf`;
}

export async function downloadSalesInvoicePdf(invoiceId, invoiceNumber) {
  await downloadFile(
    `/admin/invoices/${invoiceId}/pdf`,
    safePdfFilename(invoiceNumber, invoiceId),
  );
}

export async function getSalesLoyaltyRules() {
  const report = await getLoyaltyReport();
  return {
    threshold: Number(report.loyaltyThreshold ?? 0),
    percent: Number(report.loyaltyDiscountPercent ?? 0),
  };
}

export function calculateLoyaltyDiscount(subtotal, threshold, percent) {
  if (!threshold || !percent) {
    return {
      applied: false,
      discount: 0,
      grandTotal: subtotal,
    };
  }

  if (subtotal > threshold) {
    const discount = Math.round((subtotal * percent) / 100);
    return {
      applied: true,
      discount,
      grandTotal: subtotal - discount,
    };
  }

  return {
    applied: false,
    discount: 0,
    grandTotal: subtotal,
  };
}

export function canEmailCustomer(email) {
  const value = String(email || "").trim().toLowerCase();
  return value.length > 0 && !value.endsWith("@gearnxt.local");
}
