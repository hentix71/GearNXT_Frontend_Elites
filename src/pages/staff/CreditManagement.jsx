import { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import { getCustomers } from "../../services/customerService";
import {
  getOutstandingCredits,
  getOverdueCredits,
  recordCreditPayment,
  sendCreditReminder,
} from "../../services/creditService";
import { canEmailCustomer } from "../../services/salesService";

function findCustomer(customers, id) {
  return customers.find((c) => Number(c.id) === Number(id)) || null;
}

function getRemaining(invoice) {
  return Number(
    invoice.remainingAmount ??
      Math.max(0, Number(invoice.grandTotal || 0) - Number(invoice.paidAmount || 0)),
  );
}

function formatCurrency(value) {
  return `NPR ${Number(value || 0).toLocaleString("en-US")}`;
}

function formatDateKey(value) {
  if (!value) return "—";
  return new Date(value).toISOString().slice(0, 10);
}

function escapeCsv(value) {
  const text = String(value ?? "");
  return `"${text.replace(/"/g, '""')}"`;
}

export default function CreditManagement() {
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith("/admin");
  const [customers, setCustomers] = useState([]);
  const [credits, setCredits] = useState([]);
  const [overdueIds, setOverdueIds] = useState(new Set());
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [paymentInvoice, setPaymentInvoice] = useState(null);
  const [paymentInput, setPaymentInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [saving, setSaving] = useState(false);

  async function loadData() {
    setLoading(true);
    setLoadError("");
    try {
      const [customerData, outstanding, overdue] = await Promise.all([
        getCustomers(),
        getOutstandingCredits(),
        getOverdueCredits(),
      ]);
      setCustomers(customerData);
      setCredits(outstanding);
      setOverdueIds(new Set(overdue.map((invoice) => Number(invoice.id))));
    } catch (err) {
      setCustomers([]);
      setCredits([]);
      setOverdueIds(new Set());
      setLoadError(err.message || "Failed to load credit records.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const customerMap = useMemo(
    () => new Map(customers.map((customer) => [Number(customer.id), customer])),
    [customers],
  );

  const totalOutstanding = useMemo(
    () => credits.reduce((sum, invoice) => sum + getRemaining(invoice), 0),
    [credits],
  );

  const overdueCredits = useMemo(
    () => credits.filter((invoice) => overdueIds.has(Number(invoice.id))),
    [credits, overdueIds],
  );

  const today = formatDateKey(new Date());
  const selectedCustomer = selectedInvoice
    ? customerMap.get(Number(selectedInvoice.customerId))
    : null;
  const selectedCustomerName =
    selectedCustomer?.fullName || selectedInvoice?.customerName || "Unknown";

  const paymentRemaining = paymentInvoice ? getRemaining(paymentInvoice) : 0;
  const paymentGrandTotal = Number(paymentInvoice?.grandTotal || 0);
  const paymentPaidAmount = Number(paymentInvoice?.paidAmount || 0);
  const paymentNow = Number(paymentInput || 0);
  const paymentNextPaid = Math.min(paymentGrandTotal, paymentPaidAmount + paymentNow);
  const paymentNextRemaining = Math.max(0, paymentGrandTotal - paymentNextPaid);

  async function sendReminder(inv) {
    const customer = findCustomer(customers, inv.customerId);
    if (!canEmailCustomer(customer?.email)) {
      setActionError("This customer does not have a deliverable email address.");
      return;
    }

    setActionError("");
    setSuccessMessage("");
    setSaving(true);

    try {
      const result = await sendCreditReminder(inv.id);
      if (result?.count > 0) {
        setSuccessMessage(`Reminder sent for ${inv.invoiceNumber}.`);
      } else {
        setActionError(result?.message || "Reminder could not be sent.");
      }
    } catch (err) {
      setActionError(err.message || "Unable to send reminder.");
    } finally {
      setSaving(false);
    }
  }

  function openUpdate(inv) {
    const remaining = getRemaining(inv);
    setActionError("");
    setPaymentInvoice(inv);
    setPaymentInput(String(remaining));
  }

  function closePaymentModal() {
    setPaymentInvoice(null);
    setPaymentInput("");
  }

  async function submitPaymentUpdate(event) {
    event.preventDefault();
    if (!paymentInvoice) return;

    const remaining = getRemaining(paymentInvoice);
    const paid = Number(paymentInput || 0);

    if (!Number.isFinite(paid) || paid <= 0) {
      setActionError("Please enter a valid payment amount greater than zero.");
      return;
    }
    if (paid > remaining) {
      setActionError(
        `Payment cannot exceed remaining balance of ${formatCurrency(remaining)}.`,
      );
      return;
    }

    setActionError("");
    setSuccessMessage("");
    setSaving(true);

    try {
      await recordCreditPayment(paymentInvoice.id, paid);
      await loadData();
      if (selectedInvoice?.id === paymentInvoice.id) {
        setSelectedInvoice(null);
      }
      closePaymentModal();
      setSuccessMessage(
        paid >= remaining
          ? `Invoice ${paymentInvoice.invoiceNumber} marked as paid.`
          : `Payment of ${formatCurrency(paid)} recorded for ${paymentInvoice.invoiceNumber}.`,
      );
    } catch (err) {
      setActionError(err.message || "Unable to record payment.");
    } finally {
      setSaving(false);
    }
  }

  function exportCsv() {
    const headers = [
      "Customer",
      "Email",
      "Phone",
      "Invoice #",
      "Purchase Date",
      "Due Date",
      "Subtotal",
      "Paid",
      "Remaining",
      "Status",
    ];

    const rows = credits.map((invoice) => {
      const customer = customerMap.get(Number(invoice.customerId));
      const isOverdue = overdueIds.has(Number(invoice.id));
      return [
        customer?.fullName || invoice.customerName || "Unknown",
        customer?.email || "",
        customer?.phone || "",
        invoice.invoiceNumber,
        invoice.date,
        invoice.dueDate || "",
        invoice.subtotal ?? 0,
        invoice.paidAmount ?? 0,
        getRemaining(invoice),
        isOverdue ? "Overdue" : "Due",
      ];
    });

    const csv = [headers, ...rows]
      .map((row) => row.map(escapeCsv).join(","))
      .join("\r\n");

    const blob = new Blob([`\ufeff${csv}`], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `credit-management-${formatDateKey(new Date())}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <>
      <section className="page-header credit-hero surface-card">
        <p className="eyebrow-text">
          {isAdminRoute ? "Admin" : "Staff"} · Credits
        </p>
        <h1>Credit Management</h1>
        <p className="muted-text">
          Track outstanding balances, open customer records, and keep payments moving.
        </p>
        <div className="credit-hero-meta">
          <span>{credits.length} active credit invoices</span>
          <span>{overdueCredits.length} overdue items</span>
          <span>{formatCurrency(totalOutstanding)} outstanding</span>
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

      <section className="credit-summary-grid">
        <article className="surface-card credit-summary-card">
          <span className="credit-summary-label">Outstanding Balance</span>
          <strong>{formatCurrency(totalOutstanding)}</strong>
          <span className="credit-summary-hint">Across all active credit invoices</span>
        </article>
        <article className="surface-card credit-summary-card">
          <span className="credit-summary-label">Open Credits</span>
          <strong>{credits.length}</strong>
          <span className="credit-summary-hint">Invoices currently on credit</span>
        </article>
        <article className="surface-card credit-summary-card credit-summary-card-warning">
          <span className="credit-summary-label">Overdue</span>
          <strong>{overdueCredits.length}</strong>
          <span className="credit-summary-hint">Require follow-up today</span>
        </article>
      </section>

      <article className="surface-card section-card">
        <div className="section-head section-head-row credit-section-head">
          <h2>Outstanding Credits</h2>
          <div className="credit-toolbar">
            <button
              type="button"
              className="app-button app-button-secondary credit-toolbar-button"
              onClick={exportCsv}
            >
              Export as CSV
            </button>
          </div>
        </div>

        {loading ? (
          <p className="muted-text credit-empty-state">Loading credit records…</p>
        ) : credits.length === 0 ? (
          <p className="muted-text credit-empty-state">No outstanding credit records.</p>
        ) : (
          <div className="table-wrap credit-table-wrap" role="region" aria-label="Outstanding credits table">
            <table className="credit-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Invoice</th>
                  <th>Total</th>
                  <th>Paid / Total</th>
                  <th>Remaining</th>
                  <th>Purchase Date</th>
                  <th>Due Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {credits.map((inv) => {
                  const customer = findCustomer(customers, inv.customerId);
                  const isOverdue = overdueIds.has(Number(inv.id));
                  const remaining = getRemaining(inv);
                  return (
                    <tr
                      key={inv.id}
                      className={isOverdue ? "credit-row credit-row-overdue" : "credit-row"}
                    >
                      <td>
                        <button
                          type="button"
                          className="credit-name-button"
                          onClick={() => setSelectedInvoice(inv)}
                        >
                          <span className="credit-name-button-title">
                            {customer?.fullName || inv.customerName || "Unknown"}
                          </span>
                          <span className="credit-name-button-subtitle">
                            {customer?.phone || "No phone"}
                            {customer?.email ? ` · ${customer.email}` : ""}
                          </span>
                        </button>
                      </td>
                      <td>{inv.invoiceNumber}</td>
                      <td>{formatCurrency(inv.grandTotal)}</td>
                      <td>
                        <span className="credit-ratio-text">
                          {formatCurrency(inv.paidAmount || 0)} / {formatCurrency(inv.grandTotal)}
                        </span>
                      </td>
                      <td>
                        <span
                          className={
                            isOverdue ? "credit-amount credit-amount-warning" : "credit-amount"
                          }
                        >
                          {formatCurrency(remaining)}
                        </span>
                      </td>
                      <td>{inv.date}</td>
                      <td>{inv.dueDate || "—"}</td>
                      <td>
                        <span
                          className={
                            isOverdue
                              ? "credit-badge credit-badge-warning"
                              : "credit-badge credit-badge-neutral"
                          }
                        >
                          {isOverdue ? "Overdue" : "Due"}
                        </span>
                      </td>
                      <td>
                        <div className="row-actions credit-row-actions">
                          <button
                            type="button"
                            className="credit-action-button credit-action-primary"
                            disabled={saving}
                            onClick={() => openUpdate(inv)}
                          >
                            Update Payment
                          </button>
                          <button
                            type="button"
                            className="credit-action-button credit-action-secondary"
                            disabled={saving}
                            onClick={() => sendReminder(inv)}
                          >
                            Send Reminder
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </article>

      {selectedInvoice && (
        <div
          className="modal-overlay credit-modal-overlay"
          role="presentation"
          onClick={() => setSelectedInvoice(null)}
        >
          <article
            className="modal-card credit-modal-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="credit-customer-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="section-head section-head-row credit-modal-head">
              <div>
                <p className="eyebrow-text">Customer Details</p>
                <h2 id="credit-customer-title">{selectedCustomerName}</h2>
                <p className="muted-text">
                  Credit invoice {selectedInvoice.invoiceNumber} ·{" "}
                  {selectedInvoice.paymentStatus}
                </p>
              </div>
              <button
                type="button"
                className="credit-modal-close"
                onClick={() => setSelectedInvoice(null)}
                aria-label="Close customer details"
              >
                Close
              </button>
            </div>

            <div className="credit-modal-grid">
              <section className="credit-modal-panel">
                <h3>Contact Information</h3>
                <div className="detail-list credit-detail-list">
                  <div className="detail-row">
                    <span className="detail-label">Email</span>
                    <span>{selectedCustomer?.email || "—"}</span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Phone</span>
                    <span>{selectedCustomer?.phone || "—"}</span>
                  </div>
                </div>
              </section>

              <section className="credit-modal-panel">
                <h3>Credit Details</h3>
                <div className="detail-list credit-detail-list">
                  <div className="detail-row">
                    <span className="detail-label">Due Date</span>
                    <span>{selectedInvoice.dueDate || "—"}</span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Paid / Total</span>
                    <span style={{ fontWeight: 700 }}>
                      {formatCurrency(selectedInvoice.paidAmount || 0)} / {formatCurrency(selectedInvoice.grandTotal || 0)}
                    </span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Remaining</span>
                    <span style={{ fontWeight: 700 }}>
                      {formatCurrency(getRemaining(selectedInvoice))}
                    </span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Status</span>
                    <span>
                      {overdueIds.has(Number(selectedInvoice.id)) ? "Overdue" : "Due"}
                    </span>
                  </div>
                </div>
              </section>
            </div>
          </article>
        </div>
      )}

      {paymentInvoice && (
        <div
          className="modal-overlay credit-modal-overlay"
          role="presentation"
          onClick={closePaymentModal}
        >
          <article
            className="modal-card credit-modal-card credit-payment-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="credit-payment-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="section-head section-head-row credit-modal-head">
              <div>
                <p className="eyebrow-text">Record Payment</p>
                <h2 id="credit-payment-title">Invoice {paymentInvoice.invoiceNumber}</h2>
                <p className="muted-text">
                  Paid {formatCurrency(paymentInvoice.paidAmount || 0)} / {formatCurrency(paymentInvoice.grandTotal || 0)} · Remaining {formatCurrency(paymentRemaining)}
                </p>
              </div>
              <button
                type="button"
                className="credit-modal-close"
                onClick={closePaymentModal}
                aria-label="Close payment update"
              >
                Close
              </button>
            </div>

            <form className="credit-payment-form" onSubmit={submitPaymentUpdate}>
              <label className="field-wrap field-wrap-wide">
                Amount paying now
                <input
                  className="field-input"
                  type="number"
                  min="0.01"
                  step="0.01"
                  max={String(paymentRemaining)}
                  value={paymentInput}
                  onChange={(event) => setPaymentInput(event.target.value)}
                  required
                />
              </label>

              <div className="credit-payment-preview">
                <p className="muted-text">After this payment</p>
                <p className="credit-ratio-text">
                  {formatCurrency(paymentNextPaid)} / {formatCurrency(paymentGrandTotal)} paid
                </p>
                <p className="credit-payment-remaining">{formatCurrency(paymentNextRemaining)} remaining</p>
              </div>

              <div className="row-actions">
                <button type="button" className="row-button" onClick={closePaymentModal}>
                  Cancel
                </button>
                <button type="submit" className="app-button" disabled={saving}>
                  {saving ? "Saving…" : "Update Payment"}
                </button>
              </div>
            </form>
          </article>
        </div>
      )}
    </>
  );
}
