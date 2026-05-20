import { apiRequest, toArray } from "./apiClient";

function normalizeCreditInvoice(item) {
  const remaining = Number(
    item.remainingAmount ??
      Math.max(0, Number(item.grandTotal ?? 0) - Number(item.paidAmount ?? 0)),
  );

  return {
    id: item.id,
    invoiceNumber: item.invoiceNumber || `INV-${item.id}`,
    customerId: item.customerId,
    customerName: item.customerName || "",
    subtotal: Number(item.subtotal ?? 0),
    grandTotal: Number(item.grandTotal ?? 0),
    paidAmount: Number(item.paidAmount ?? 0),
    remainingAmount: remaining,
    paymentStatus: item.paymentStatus || "Credit",
    date: item.date || "",
    dueDate: item.dueDate || "",
    isOverdue: Boolean(item.isOverdue),
  };
}

export async function getOutstandingCredits() {
  const payload = await apiRequest("/credits/outstanding");
  return toArray(payload).map(normalizeCreditInvoice);
}

export async function getOverdueCredits() {
  const payload = await apiRequest("/credits/overdue");
  return toArray(payload).map(normalizeCreditInvoice);
}

export async function recordCreditPayment(invoiceId, amount) {
  const payload = await apiRequest(`/credits/${invoiceId}/record-payment`, {
    method: "POST",
    body: JSON.stringify({ amount }),
  });
  return normalizeCreditInvoice(payload);
}

export async function sendCreditReminder(invoiceId) {
  return apiRequest("/credits/send-reminders", {
    method: "POST",
    body: JSON.stringify({ invoiceId }),
  });
}

export async function sendCreditReminders() {
  return apiRequest("/credits/send-reminders", { method: "POST" });
}
