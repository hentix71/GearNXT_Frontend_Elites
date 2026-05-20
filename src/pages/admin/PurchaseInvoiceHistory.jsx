import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import DataTable from "../../components/DataTable";
import {
  deactivatePurchaseInvoice,
  formatInvoiceLabel,
  getPurchaseInvoiceDetails,
  getPurchaseInvoices,
} from "../../services/purchaseInvoiceService";

function formatCurrency(value) {
  return `NPR ${Number(value || 0).toLocaleString("en-US")}`;
}

function isCancelledStatus(status) {
  const normalized = String(status || "").toLowerCase();
  return (
    normalized === "cancelled" ||
    normalized === "inactive" ||
    normalized === "canceled"
  );
}

function PurchaseInvoiceHistory() {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [actionError, setActionError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const [detailsOpen, setDetailsOpen] = useState(false);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState(null);

  const loadInvoices = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const data = await getPurchaseInvoices();
      setInvoices(data);
    } catch (error) {
      setInvoices([]);
      setLoadError(
        error?.message ||
          "Unable to load purchase invoices. Please try again later.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInvoices();
  }, [loadInvoices]);

  useEffect(() => {
    if (!successMessage) {
      return undefined;
    }
    const timer = window.setTimeout(() => setSuccessMessage(""), 4000);
    return () => window.clearTimeout(timer);
  }, [successMessage]);

  const filteredInvoices = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) {
      return invoices;
    }
    return invoices.filter((invoice) => {
      const haystack = [
        formatInvoiceLabel(invoice),
        String(invoice.id),
        invoice.vendorName || invoice.vendor,
        invoice.date || invoice.purchaseDate,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [invoices, searchQuery]);

  async function openDetails(invoice) {
    setDetailsOpen(true);
    setDetailsLoading(true);
    setActionError("");
    setSelectedInvoice(invoice);

    try {
      const details = await getPurchaseInvoiceDetails(invoice.id);
      setSelectedInvoice(details);
    } catch {
      const fallback = invoices.find(
        (item) => Number(item.id) === Number(invoice.id),
      );
      setSelectedInvoice(fallback || invoice);
    } finally {
      setDetailsLoading(false);
    }
  }

  function closeDetails() {
    setDetailsOpen(false);
    setSelectedInvoice(null);
    setDetailsLoading(false);
  }

  async function handleDeactivate(invoice) {
    const confirmed = window.confirm(
      `Cancel purchase invoice ${formatInvoiceLabel(invoice)}?`,
    );
    if (!confirmed) {
      return;
    }

    setIsSaving(true);
    setActionError("");

    try {
      const updated = await deactivatePurchaseInvoice(invoice.id);
      await loadInvoices();
      if (Number(selectedInvoice?.id) === Number(invoice.id)) {
        setSelectedInvoice(updated);
      }
      setSuccessMessage(
        `${formatInvoiceLabel(invoice)} has been cancelled.`,
      );
    } catch (error) {
      setActionError(
        error?.message ||
          `Unable to cancel ${formatInvoiceLabel(invoice)}. Please try again.`,
      );
    } finally {
      setIsSaving(false);
    }
  }

  const rows = filteredInvoices.map((invoice) => [
    formatInvoiceLabel(invoice),
    invoice.vendorName || invoice.vendor,
    invoice.date || invoice.purchaseDate,
    formatCurrency(invoice.grandTotal),
    invoice.status,
    <div key={`invoice-actions-${invoice.id}`} className="row-actions">
      <button
        type="button"
        className="row-button"
        onClick={() => openDetails(invoice)}
        disabled={isSaving}
      >
        Details
      </button>
      <button
        type="button"
        className="row-button row-button-danger"
        onClick={() => handleDeactivate(invoice)}
        disabled={isSaving || isCancelledStatus(invoice.status)}
      >
        Cancel
      </button>
    </div>,
  ]);

  return (
    <>
      <section className="page-header">
        <div className="section-head-row" style={{ alignItems: "flex-start" }}>
          <div>
            <p className="eyebrow-text">Admin</p>
            <h1>Purchase Invoice History</h1>
            <p className="muted-text">
              Review past purchase invoices, view line items, and cancel when
              needed.
            </p>
          </div>
          <Link to="/admin/invoices" className="app-button">
            Create Invoice
          </Link>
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

      <article className="surface-card section-card">
        <div className="section-head section-head-tight section-head-row">
          <h2>Invoice Registry</h2>
          <label className="field-wrap" style={{ minWidth: "260px", margin: 0 }}>
            Search
            <input
              className="field-input"
              type="search"
              aria-label="Search invoices by vendor, number, or date"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search vendor, invoice #, or date"
            />
          </label>
        </div>
      </article>

      {loading ? (
        <article className="surface-card section-card">
          <p className="muted-text">Loading purchase invoices...</p>
        </article>
      ) : invoices.length === 0 ? (
        <article className="surface-card section-card">
          <p className="muted-text">
            No purchase invoices yet.{" "}
            <Link to="/admin/invoices">Create a purchase invoice</Link>.
          </p>
        </article>
      ) : filteredInvoices.length === 0 ? (
        <article className="surface-card section-card">
          <p className="muted-text">No invoices match your search.</p>
        </article>
      ) : (
        <DataTable
          title="Purchase Invoices"
          columns={[
            "Invoice Number/ID",
            "Vendor",
            "Purchase Date",
            "Total Amount",
            "Status",
            "Actions",
          ]}
          rows={rows}
        />
      )}

      {detailsOpen && selectedInvoice && (
        <div
          className="modal-overlay"
          role="presentation"
          onClick={closeDetails}
        >
          <div
            className="modal-card surface-card"
            role="dialog"
            aria-modal="true"
            aria-label="Purchase invoice details"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="section-head section-head-tight section-head-row">
              <div>
                <h2>Invoice Details</h2>
                <p className="muted-text">
                  {formatInvoiceLabel(selectedInvoice)}
                </p>
              </div>
              <button type="button" className="row-button" onClick={closeDetails}>
                Close
              </button>
            </div>

            {detailsLoading ? (
              <p className="muted-text">Loading invoice details...</p>
            ) : (
              <>
                <div className="detail-list">
                  <div className="detail-row">
                    <span className="detail-label">Vendor</span>
                    <span>{selectedInvoice.vendorName || selectedInvoice.vendor || "-"}</span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Purchase Date</span>
                    <span>{selectedInvoice.date || selectedInvoice.purchaseDate || "-"}</span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Status</span>
                    <span>{selectedInvoice.status}</span>
                  </div>
                </div>

                <div className="table-wrap" style={{ marginTop: "1rem" }}>
                  <table>
                    <thead>
                      <tr>
                        <th>Item</th>
                        <th>Qty</th>
                        <th>Unit Price</th>
                        <th>Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(selectedInvoice.items || []).length === 0 ? (
                        <tr>
                          <td colSpan={4}>No line items recorded.</td>
                        </tr>
                      ) : (
                        selectedInvoice.items.map((item, index) => (
                          <tr key={`${selectedInvoice.id}-item-${index}`}>
                            <td>{item.partName}</td>
                            <td>{item.quantity}</td>
                            <td>{formatCurrency(item.unitPrice)}</td>
                            <td>{formatCurrency(item.totalPrice)}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                <div
                  className="section-head section-head-tight section-head-row"
                  style={{ marginTop: "1rem" }}
                >
                  <h3>Grand Total</h3>
                  <strong>{formatCurrency(selectedInvoice.grandTotal)}</strong>
                </div>

                {!isCancelledStatus(selectedInvoice.status) && (
                  <div className="row-actions" style={{ marginTop: "1rem" }}>
                    <button
                      type="button"
                      className="row-button row-button-danger"
                      onClick={() => handleDeactivate(selectedInvoice)}
                      disabled={isSaving}
                    >
                      Cancel Invoice
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}

export default PurchaseInvoiceHistory;
