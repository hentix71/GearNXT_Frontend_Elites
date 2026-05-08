import { useEffect, useMemo, useState } from "react";
import KpiCard from "../../components/KpiCard";
import { useCustomerPortal } from "../../hooks/useCustomerPortal";
import {
  computePurchaseTotals,
  downloadCustomerPurchasePdf,
  flattenPurchasesFromInvoices,
  formatCurrency,
  getCustomerPortalProfile,
  getCustomerPurchases,
  getCustomerVehicles,
} from "../../services/customerPortalService";

function formatLongDate(value) {
  if (!value) return "-";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function PurchaseHistory() {
  const { ready, error: portalError } = useCustomerPortal();
  const [invoices, setInvoices] = useState([]);
  const [profile, setProfile] = useState(null);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [errorBanner, setErrorBanner] = useState("");
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  useEffect(() => {
    if (!ready) return;

    async function load() {
      setLoading(true);
      setLoadError("");
      try {
        const [purchaseData, profileData, vehicleData] = await Promise.all([
          getCustomerPurchases(),
          getCustomerPortalProfile(),
          getCustomerVehicles(),
        ]);
        setInvoices(purchaseData);
        setProfile(profileData);
        setVehicles(vehicleData);
      } catch (err) {
        setLoadError(err.message || "Failed to load purchase history.");
        setInvoices([]);
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [ready]);

  const purchases = useMemo(() => flattenPurchasesFromInvoices(invoices), [invoices]);
  const totals = useMemo(() => computePurchaseTotals(invoices), [invoices]);
  const primaryVehicle = vehicles[0] || null;

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  const filtered = useMemo(() => {
    const tokens = debounced.toLowerCase().split(/\s+/).filter(Boolean);

    return purchases.filter((p) => {
      try {
        const pd = p.purchaseDate ? new Date(p.purchaseDate) : null;
        if (startDate && pd) {
          const sd = new Date(startDate);
          sd.setHours(0, 0, 0, 0);
          if (pd < sd) return false;
        }
        if (endDate && pd) {
          const ed = new Date(endDate);
          ed.setHours(23, 59, 59, 999);
          if (pd > ed) return false;
        }
      } catch {
        // ignore parse errors
      }

      if (tokens.length === 0) return true;

      return tokens.every(
        (token) =>
          String(p.productName || "").toLowerCase().includes(token) ||
          String(p.invoiceNumber || "").toLowerCase().includes(token) ||
          String(p.paymentStatus || "").toLowerCase().includes(token) ||
          String(p.purchaseDate || "").toLowerCase().includes(token),
      );
    });
  }, [purchases, debounced, startDate, endDate]);

  const totalAmount = filtered.reduce((s, it) => s + Number(it.totalPrice || 0), 0);

  function openInvoice(invoiceNumber) {
    const inv = invoices.find(
      (i) => i.invoiceNumber === invoiceNumber || String(i.id) === String(invoiceNumber),
    );
    if (inv) setSelectedInvoice(inv);
  }

  async function downloadInvoice() {
    if (!selectedInvoice?.id) return;
    setErrorBanner("");
    setDownloadingPdf(true);
    try {
      await downloadCustomerPurchasePdf(
        selectedInvoice.id,
        `invoice_${selectedInvoice.invoiceNumber || selectedInvoice.id}.pdf`,
      );
    } catch (err) {
      setErrorBanner(err.message || "Failed to download invoice PDF.");
    } finally {
      setDownloadingPdf(false);
    }
  }

  if (!ready || loading) {
    return (
      <section className="page-header">
        <p className="muted-text">{portalError || loadError || "Loading purchase history…"}</p>
      </section>
    );
  }

  return (
    <>
      <section className="page-header">
        <p className="eyebrow-text">Customer</p>
        <h1>Purchase History</h1>
        <p className="muted-text">Vehicle parts purchase records only.</p>
      </section>

      {loadError && (
        <section className="sync-banner sync-banner-warn">
          <p>{loadError}</p>
        </section>
      )}

      <section className="kpi-grid">
        <KpiCard title="Total Purchases" value={`${totals.totalPurchases}`} hint="Part purchase invoices" />
        <KpiCard title="Total Spent" value={formatCurrency(totalAmount)} hint="Filtered total" />
        <KpiCard title="Discount Received" value={formatCurrency(totals.totalDiscount)} hint="Applied on eligible purchases" />
        <KpiCard title="Records" value={`${filtered.length}`} hint="Matching records" />
      </section>

      <section className="surface-card section-card">
        <div className="section-head section-head-tight">
          <h2>Purchase Records</h2>
          <p className="muted-text">View invoice details and download receipts.</p>
        </div>

        <div className="filter-toolbar">
          <label className="field-wrap filter-toolbar-grow">
            Search Purchases
            <input
              className="field-input"
              placeholder="Search purchases, invoice#, status, product..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          <div className="filter-date-group">
            <label className="field-wrap">
              From
              <input type="date" className="field-input" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            </label>
            <label className="field-wrap">
              To
              <input type="date" className="field-input" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
            </label>
          </div>
        </div>

        {filtered.length === 0 ? (
          <p className="muted-text reviews-empty">
            {search || startDate || endDate
              ? "No matching records for the selected filters."
              : "No purchase records found."}
          </p>
        ) : (
          <div className="table-wrap" role="region" aria-label="Purchase history">
            <table>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Quantity</th>
                  <th>Price</th>
                  <th>Purchase Date</th>
                  <th>Payment Status</th>
                  <th>Invoice</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {filtered.map((purchase) => (
                  <tr key={purchase.id}>
                    <td className="table-cell-strong">{purchase.productName}</td>
                    <td>{purchase.quantity}</td>
                    <td className="table-cell-price">{formatCurrency(purchase.totalPrice)}</td>
                    <td>{purchase.purchaseDate}</td>
                    <td><span className="profile-chip">{purchase.paymentStatus}</span></td>
                    <td className="table-cell-mono">{purchase.invoiceNumber}</td>
                    <td>
                      <button type="button" className="app-button app-button-outline" onClick={() => openInvoice(purchase.invoiceNumber)}>
                        View Invoice
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {errorBanner && (
          <div className="sync-banner sync-banner-warn sync-banner-spaced">
            <p>{errorBanner}</p>
          </div>
        )}
      </section>

      {selectedInvoice && profile && (
        <div className="modal-overlay" role="presentation" onClick={() => setSelectedInvoice(null)}>
          <div className="modal-card modal-card-wide surface-card" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <div className="section-head section-head-tight section-head-row">
              <div>
                <h2>Invoice {selectedInvoice.invoiceNumber}</h2>
                <p className="muted-text">{formatLongDate(selectedInvoice.date)}</p>
              </div>
              <div className="modal-card-actions">
                <button type="button" className="app-button" onClick={downloadInvoice} disabled={downloadingPdf}>
                  {downloadingPdf ? "Downloading…" : "Download PDF"}
                </button>
                <button type="button" className="row-button" onClick={() => setSelectedInvoice(null)}>Close</button>
              </div>
            </div>

            <div className="detail-list">
              <div className="detail-row">
                <span className="detail-label">Invoice Number</span>
                <span>{selectedInvoice.invoiceNumber}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Purchase Date</span>
                <span>{formatLongDate(selectedInvoice.date)}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Customer Details</span>
                <span>{profile.fullName} · {profile.email || "-"}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Vehicle Details</span>
                <span>
                  {primaryVehicle
                    ? `${primaryVehicle.brand || ""} ${primaryVehicle.model || "Vehicle"} · ${primaryVehicle.licensePlate || "No plate"}`
                    : "No vehicle linked"}
                </span>
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr><th>Purchased Parts</th><th>Quantity</th><th>Unit Price</th><th className="right">Total Amount</th></tr>
                  </thead>
                  <tbody>
                    {selectedInvoice.items.map((it, idx) => (
                      <tr key={idx}>
                        <td>{it.partName || "Item"}</td>
                        <td>{it.quantity || 1}</td>
                        <td>{formatCurrency(it.unitPrice || 0)}</td>
                        <td className="right">{formatCurrency(it.total || (it.quantity * (it.unitPrice || 0)))}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="detail-row">
                <span className="detail-label">Discount</span>
                <span>{formatCurrency(selectedInvoice.discount || 0)}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Payment Status</span>
                <span>{selectedInvoice.paymentStatus}</span>
              </div>
              <div className="detail-row detail-row-total">
                <span className="detail-label">Total Amount</span>
                <span>{formatCurrency(selectedInvoice.grandTotal || selectedInvoice.total)}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default PurchaseHistory;
