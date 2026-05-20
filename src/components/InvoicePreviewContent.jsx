import { useState } from "react";
import { Link } from "react-router-dom";
import {
  canEmailCustomer,
  downloadSalesInvoicePdf,
  sendInvoiceEmail,
} from "../services/salesService";

function fmt(v) {
  return `NPR ${Number(v || 0).toLocaleString("en-US")}`;
}

export default function InvoicePreviewContent({
  invoice,
  customer,
  backTo,
  backLabel = "← Back to Sales",
  eyebrow = "Invoice Preview",
  onEmailSent,
}) {
  const [syncMsg, setSyncMsg] = useState("");
  const [downloading, setDownloading] = useState(false);

  if (!invoice) {
    return null;
  }

  const paidAmount = Number(
    invoice.paidAmount ??
      (invoice.paymentStatus === "Credit" ? 0 : invoice.grandTotal ?? 0),
  );
  const remainingAmount = Number(
    invoice.remainingAmount ??
      Math.max(0, (invoice.grandTotal ?? 0) - paidAmount),
  );
  const emailAllowed = canEmailCustomer(customer?.email);

  async function handleEmail() {
    setSyncMsg("");
    try {
      await sendInvoiceEmail(invoice.id);
      onEmailSent?.(invoice.id);
      setSyncMsg(
        `Invoice emailed successfully to ${customer?.email || "customer"}.`,
      );
    } catch (err) {
      setSyncMsg(err?.message || "Failed to send invoice email.");
    }
  }

  async function handleDownload() {
    setSyncMsg("");
    setDownloading(true);
    try {
      await downloadSalesInvoicePdf(invoice.id, invoice.invoiceNumber);
      setSyncMsg("Invoice PDF downloaded.");
    } catch (err) {
      setSyncMsg(err?.message || "Failed to download invoice PDF.");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <>
      <section className="page-header">
        <p className="eyebrow-text">{eyebrow}</p>
        <h1>{invoice.invoiceNumber}</h1>
        <p className="muted-text">
          Preview invoice details, download PDF, or send to the customer.
        </p>
      </section>

      {syncMsg && (
        <section className="sync-banner sync-banner-warn">
          <p>{syncMsg}</p>
        </section>
      )}

      <article className="surface-card section-card invoice-preview-card">
        <div className="invoice-preview-header">
          <div>
            <h2 style={{ fontSize: "1.35rem", letterSpacing: "-0.02em" }}>
              GearNXT Vehicle Parts
            </h2>
            <p className="muted-text" style={{ fontSize: "0.82rem" }}>
              Vehicle Parts &amp; Service Center
            </p>
            <p className="muted-text" style={{ fontSize: "0.82rem" }}>
              Kathmandu, Nepal · contact@gearnxt.com
            </p>
          </div>
          <div style={{ textAlign: "right" }}>
            <p
              style={{
                fontSize: "1.1rem",
                fontWeight: 620,
                letterSpacing: "-0.015em",
              }}
            >
              {invoice.invoiceNumber}
            </p>
            <p className="muted-text" style={{ fontSize: "0.84rem" }}>
              Date: {invoice.date}
            </p>
            <p style={{ marginTop: "0.3rem" }}>
              <span
                style={{
                  padding: "0.18rem 0.55rem",
                  borderRadius: "999px",
                  fontSize: "0.72rem",
                  fontWeight: 600,
                  background:
                    invoice.paymentStatus === "Credit"
                      ? "rgba(245,158,11,0.14)"
                      : "rgba(22,163,74,0.12)",
                  color:
                    invoice.paymentStatus === "Credit" ? "#b45309" : "#15803d",
                }}
              >
                {invoice.paymentStatus}
              </span>
            </p>
          </div>
        </div>

        <div className="invoice-preview-divider" />

        <div className="invoice-preview-customer">
          <h3
            style={{
              fontSize: "0.78rem",
              textTransform: "uppercase",
              letterSpacing: "0.08em",
              color: "var(--text-secondary)",
              marginBottom: "0.4rem",
            }}
          >
            Bill To
          </h3>
          <p style={{ fontWeight: 560 }}>{invoice.customerName}</p>
          {customer && (
            <>
              <p className="muted-text" style={{ fontSize: "0.84rem" }}>
                {customer.email}
              </p>
              <p className="muted-text" style={{ fontSize: "0.84rem" }}>
                {customer.phone}
              </p>
              <p className="muted-text" style={{ fontSize: "0.84rem" }}>
                {customer.address}
              </p>
              {customer.vehicle && (
                <p
                  className="muted-text"
                  style={{ fontSize: "0.84rem", marginTop: "0.2rem" }}
                >
                  Vehicle: {customer.vehicle.make} {customer.vehicle.model} (
                  {customer.vehicle.year}) — {customer.vehicle.registrationNumber}
                </p>
              )}
            </>
          )}
        </div>

        <div className="invoice-preview-divider" />

        <div className="table-wrap" role="region" aria-label="Invoice items">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Part</th>
                <th>Qty</th>
                <th>Unit Price</th>
                <th style={{ textAlign: "right" }}>Total</th>
              </tr>
            </thead>
            <tbody>
              {invoice.items.map((item, idx) => (
                <tr key={idx}>
                  <td>{idx + 1}</td>
                  <td>{item.partName}</td>
                  <td>{item.quantity}</td>
                  <td>{fmt(item.unitPrice)}</td>
                  <td style={{ textAlign: "right", fontWeight: 550 }}>
                    {fmt(item.total)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="invoice-summary" style={{ marginTop: "0.75rem" }}>
          <div className="summary-row">
            <span>Subtotal</span>
            <span>{fmt(invoice.subtotal)}</span>
          </div>
          {invoice.discountApplied && (
            <div className="summary-row summary-discount">
              <span>
                Loyalty Discount
                {invoice.subtotal > 0
                  ? ` (${Math.round((Number(invoice.discount || 0) / Number(invoice.subtotal)) * 100)}%)`
                  : ""}
              </span>
              <span>−{fmt(invoice.discount)}</span>
            </div>
          )}
          <div className="summary-row summary-total">
            <span>Grand Total</span>
            <span>{fmt(invoice.grandTotal)}</span>
          </div>
          {invoice.paymentStatus === "Credit" && (
            <>
              <div className="summary-row">
                <span>Amount Paid</span>
                <span>{fmt(paidAmount)}</span>
              </div>
              <div className="summary-row">
                <span>Remaining Amount</span>
                <span>{fmt(remainingAmount)}</span>
              </div>
            </>
          )}
        </div>

        <div className="invoice-preview-divider" />

        <div className="invoice-preview-actions">
          <button
            type="button"
            className="app-button app-button-secondary"
            onClick={handleDownload}
            disabled={downloading}
          >
            {downloading ? "Downloading…" : "Download PDF"}
          </button>
          {!invoice.emailSent ? (
            <button
              type="button"
              className="app-button"
              onClick={handleEmail}
              disabled={!emailAllowed}
              title={
                emailAllowed
                  ? "Send invoice by email"
                  : "Customer has no valid email"
              }
            >
              Send Invoice via Email
            </button>
          ) : (
            <p style={{ color: "#15803d", fontWeight: 550, fontSize: "0.9rem" }}>
              Invoice emailed to {customer?.email || "customer"}
            </p>
          )}
          <Link to={backTo} className="app-button app-button-secondary">
            {backLabel}
          </Link>
        </div>
      </article>
    </>
  );
}
