import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import DataTable from "../../components/DataTable";
import {
  createPurchaseInvoice,
  getPartsByVendor,
  getPurchaseInvoices,
  getPurchaseInvoiceDetails,
} from "../../services/purchaseInvoiceService";
import { jsPDF } from "jspdf";
import html2canvas from "html2canvas";
import { getActiveVendors } from "../../services/vendorService";

function formatCurrency(value) {
  return `NPR ${Number(value || 0).toLocaleString("en-US")}`;
}

function createLineId() {
  return `line-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function PurchaseInvoices() {
  const location = useLocation();
  const purchaseOrder = location.state?.purchaseOrder;
  const prefillApplied = useRef(false);

  const [vendors, setVendors] = useState([]);
  const [vendorParts, setVendorParts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [partsLoading, setPartsLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [actionError, setActionError] = useState("");
  const [prefillNotice, setPrefillNotice] = useState("");

  const [selectedVendorId, setSelectedVendorId] = useState("");
  const [purchaseDate, setPurchaseDate] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [lineDraft, setLineDraft] = useState({
    partId: "",
    quantity: "",
    unitPrice: "",
  });
  const [lineItems, setLineItems] = useState([]);
  const [draftErrors, setDraftErrors] = useState({});
  const [submitErrors, setSubmitErrors] = useState({});
  const [purchaseHistory, setPurchaseHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState("");
  const [historySearch, setHistorySearch] = useState("");
  const [selectedInvoiceId, setSelectedInvoiceId] = useState(null);
  const [selectedInvoiceDetails, setSelectedInvoiceDetails] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const invoiceRef = useRef(null);

  const selectedVendor = useMemo(
    () => vendors.find((vendor) => String(vendor.id) === String(selectedVendorId)),
    [vendors, selectedVendorId],
  );

  const draftTotal = useMemo(() => {
    const quantity = Number(lineDraft.quantity);
    const unitPrice = Number(lineDraft.unitPrice);
    if (!Number.isFinite(quantity) || !Number.isFinite(unitPrice)) {
      return 0;
    }
    return quantity * unitPrice;
  }, [lineDraft.quantity, lineDraft.unitPrice]);

  const grandTotal = useMemo(
    () => lineItems.reduce((sum, item) => sum + item.totalPrice, 0),
    [lineItems],
  );

  const loadVendors = useCallback(async () => {
    try {
      const data = await getActiveVendors();
      setVendors(data);
      return data;
    } catch (error) {
      setVendors([]);
      setLoadError(
        error?.message ||
          "Unable to load vendors for purchase invoices. Please refresh.",
      );
      return [];
    }
  }, []);

  const loadVendorParts = useCallback(async (vendorId, vendorName) => {
    if (!vendorId) {
      setVendorParts([]);
      return;
    }

    setPartsLoading(true);
    try {
      const data = await getPartsByVendor(vendorId, vendorName);
      setVendorParts(data);
    } catch (error) {
      setVendorParts([]);
      setLoadError(
        error?.message ||
          "Unable to load parts for selected vendor. Please try again.",
      );
    } finally {
      setPartsLoading(false);
    }
  }, []);

  useEffect(() => {
    async function load() {
      setLoading(true);
      setLoadError("");
      try {
        await loadVendors();
      } catch (error) {
        setLoadError(
          error?.message ||
            "Unable to load purchase invoice data. Please refresh the page.",
        );
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [loadVendors]);

  useEffect(() => {
    if (!successMessage) {
      return undefined;
    }
    const timer = window.setTimeout(() => setSuccessMessage(""), 4000);
    return () => window.clearTimeout(timer);
  }, [successMessage]);

  useEffect(() => {
    if (!selectedVendorId) {
      setVendorParts([]);
      setLineDraft({ partId: "", quantity: "", unitPrice: "" });
      return;
    }

    loadVendorParts(selectedVendorId, selectedVendor?.name || "");
    setLineDraft((previous) => ({
      ...previous,
      partId: "",
      unitPrice: "",
    }));
  }, [selectedVendorId, selectedVendor?.name, loadVendorParts]);

  useEffect(() => {
    if (!purchaseOrder || prefillApplied.current || !vendors.length) {
      return;
    }

    const vendor =
      vendors.find((item) => String(item.id) === String(purchaseOrder.vendorId)) ||
      vendors.find((item) => item.name === purchaseOrder.vendor);
    if (vendor) {
      setSelectedVendorId(String(vendor.id));
      setPrefillNotice(
        "Prefilled from low stock alert: " + (purchaseOrder.part || "part") + " (" + (purchaseOrder.vendor || vendor.name) + ").",
      );
      prefillApplied.current = true;
    }
  }, [purchaseOrder, vendors]);

  useEffect(() => {
    if (!purchaseOrder || !vendorParts.length) {
      return;
    }

    const part =
      vendorParts.find((item) => String(item.id) === String(purchaseOrder.partId)) ||
      vendorParts.find((item) => item.name === purchaseOrder.part);
    if (!part) {
      return;
    }

    setLineDraft({
      partId: String(part.id),
      quantity: "1",
      unitPrice: String(
        purchaseOrder.unitCost != null ? purchaseOrder.unitCost : part.costPrice,
      ),
    });
  }, [purchaseOrder, vendorParts]);

  const loadPurchaseHistory = useCallback(async () => {
    setHistoryLoading(true);
    setHistoryError("");
    try {
      const data = await getPurchaseInvoices();
      setPurchaseHistory(data);
    } catch (error) {
      setPurchaseHistory([]);
      setHistoryError(
        error?.message ||
          "Unable to load purchase invoice history. Please refresh.",
      );
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  async function openInvoiceDetails(id) {
    setSelectedInvoiceId(id);
    setDetailsLoading(true);
    setSelectedInvoiceDetails(null);
    setActionError("");
    try {
      const details = await getPurchaseInvoiceDetails(id);
      setSelectedInvoiceDetails(details);
    } catch (err) {
      setActionError(err?.message || "Unable to load invoice details.");
      setSelectedInvoiceDetails(null);
    } finally {
      setDetailsLoading(false);
    }
  }

  function closeInvoiceDetails() {
    setSelectedInvoiceId(null);
    setSelectedInvoiceDetails(null);
    setDetailsLoading(false);
  }

  async function downloadInvoicePdf() {
    if (!selectedInvoiceDetails || !invoiceRef.current) return;
    try {
      const element = invoiceRef.current;
      const canvas = await html2canvas(element, { scale: 2 });
      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF({ unit: "pt", format: "a4" });
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const imgProps = pdf.getImageProperties(imgData);
      const imgWidth = pageWidth - 40; // margins
      const imgHeight = (imgProps.height * imgWidth) / imgProps.width;
      let position = 20;
      pdf.addImage(imgData, "PNG", 20, position, imgWidth, imgHeight);
      pdf.save(`${selectedInvoiceDetails.invoiceNumber || 'invoice'}.pdf`);
    } catch (err) {
      setActionError(err?.message || "Unable to generate PDF.");
    }
  }

  useEffect(() => {
    loadPurchaseHistory();
  }, [loadPurchaseHistory]);

  function handleVendorChange(event) {
    setSelectedVendorId(event.target.value);
    setSubmitErrors({});
  }

  function handlePartChange(event) {
    const partId = event.target.value;
    const part = vendorParts.find((item) => String(item.id) === partId);
    const autoPrice = part
      ? part.costPrice ?? part.unitPrice ?? part.price ?? part.sellingPrice
      : undefined;

    setLineDraft((previous) => ({
      ...previous,
      partId,
      unitPrice:
        autoPrice != null && autoPrice !== ""
          ? String(autoPrice)
          : "",
    }));
    setDraftErrors({});
  }

  function validateLineDraft() {
    const errors = {};
    if (!lineDraft.partId) {
      errors.partId = "Select a part.";
    }
    if (!lineDraft.quantity || Number(lineDraft.quantity) <= 0) {
      errors.quantity = "Enter a valid amount.";
    }
    if (lineDraft.unitPrice === "" || Number(lineDraft.unitPrice) <= 0) {
      errors.unitPrice = "Unit price must be greater than 0.";
    }
    return errors;
  }

  function handleAddItem() {
    const errors = validateLineDraft();
    setDraftErrors(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }

    if (lineItems.some((item) => String(item.partId) === String(lineDraft.partId))) {
      setActionError("This part is already on the invoice. Update quantity by removing and re-adding.");
      return;
    }

    const part = vendorParts.find(
      (item) => String(item.id) === String(lineDraft.partId),
    );
    const quantity = Number(lineDraft.quantity);
    const unitPrice = Number(lineDraft.unitPrice);

    setLineItems((previous) => [
      ...previous,
      {
        lineId: createLineId(),
        partId: part?.id ?? lineDraft.partId,
        partName: part?.name || "Part",
        partNumber: part?.partNumber || "",
        quantity,
        unitPrice,
        totalPrice: quantity * unitPrice,
      },
    ]);
    setLineDraft({ partId: "", quantity: "", unitPrice: "" });
    setDraftErrors({});
    setActionError("");
  }

  function handleRemoveItem(lineId) {
    setLineItems((previous) => previous.filter((item) => item.lineId !== lineId));
  }

  function resetForm() {
    setSelectedVendorId("");
    setPurchaseDate(new Date().toISOString().slice(0, 10));
    setLineDraft({ partId: "", quantity: "", unitPrice: "" });
    setLineItems([]);
    setDraftErrors({});
    setSubmitErrors({});
    setVendorParts([]);
  }

  function validateSubmit() {
    const errors = {};
    if (!selectedVendorId) {
      errors.vendor = "Select a vendor.";
    }
    if (!purchaseDate) {
      errors.purchaseDate = "Purchase date is required.";
    }
    if (lineItems.length === 0) {
      errors.items = "Add at least one purchase item.";
    }
    return errors;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const errors = validateSubmit();
    setSubmitErrors(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }

    const payload = {
      vendorId: Number(selectedVendorId),
      vendor: selectedVendor?.name || "",
      purchaseDate,
      items: lineItems.map((item) => ({
        partId: item.partId,
        partName: item.partName,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        totalPrice: item.totalPrice,
      })),
      grandTotal,
    };

    setIsSaving(true);
    setActionError("");

    try {
      await createPurchaseInvoice(payload);
      setSuccessMessage("Purchase invoice saved successfully.");
      resetForm();
      await loadPurchaseHistory();
    } catch (error) {
      setActionError(
        error?.message || "Unable to save purchase invoice. Please try again.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <>
      <section className="page-header">
        <div className="section-head-row" style={{ alignItems: "flex-start" }}>
          <div>
            <p className="eyebrow-text">Admin</p>
            <h1>Purchase Invoice</h1>
            <p className="muted-text">
              Record vendor purchases with multiple line items in one invoice.
            </p>
          </div>
        </div>
      </section>


      {loadError && (
        <section className="sync-banner sync-banner-warn">
          <p>{loadError}</p>
        </section>
      )}

      {prefillNotice && (
        <section className="sync-banner sync-banner-ok">
          <p>{prefillNotice}</p>
        </section>
      )}

      {successMessage && (
        <section className="sync-banner sync-banner-ok">
          <p>{successMessage}</p>
        </section>
      )}

      {actionError && <p className="auth-error">{actionError}</p>}

      {loading ? (
        <article className="surface-card section-card">
          <p className="muted-text">Loading purchase invoice workspace...</p>
        </article>
      ) : (<> 
        <form onSubmit={handleSubmit}>
          <article className="surface-card section-card">
            <div className="section-head section-head-tight">
              <h2>Purchase Info</h2>
            </div>
            <div className="form-grid form-grid-three">
              <label className="field-wrap">
                Select Vendor
                <select
                  className="field-input"
                  value={selectedVendorId}
                  onChange={handleVendorChange}
                  disabled={isSaving}
                >
                  <option value="">Select vendor</option>
                  {vendors.map((vendor) => (
                    <option key={vendor.id} value={vendor.id}>
                      {vendor.name}
                    </option>
                  ))}
                </select>
                {submitErrors.vendor && (
                  <span className="auth-error">{submitErrors.vendor}</span>
                )}
              </label>
              <label className="field-wrap">
                Purchase Date
                <input
                  className="field-input"
                  type="date"
                  value={purchaseDate}
                  onChange={(event) => setPurchaseDate(event.target.value)}
                  disabled={isSaving}
                />
                {submitErrors.purchaseDate && (
                  <span className="auth-error">{submitErrors.purchaseDate}</span>
                )}
              </label>
            </div>
          </article>

          <article className="surface-card section-card">
            <div className="section-head section-head-tight">
              <h2>Purchase Items</h2>
            </div>

            {!selectedVendorId ? (
              <p className="muted-text">Select a vendor to load available parts.</p>
            ) : partsLoading ? (
              <p className="muted-text">Loading parts for selected vendor...</p>
            ) : vendorParts.length === 0 ? (
              <p className="muted-text">No parts available for this vendor.</p>
            ) : (
              <>
                <div className="form-grid form-grid-four">
                  <label className="field-wrap">
                    Part Name
                    <select
                      className="field-input"
                      value={lineDraft.partId}
                      onChange={handlePartChange}
                      disabled={isSaving}
                    >
                      <option value="">Select part</option>
                      {vendorParts.map((part) => (
                        <option key={part.id} value={part.id}>
                          {part.partNumber ? part.partNumber + " — " + part.name : part.name}
                        </option>
                      ))}
                    </select>
                    {draftErrors.partId && (
                      <span className="auth-error">{draftErrors.partId}</span>
                    )}
                  </label>
                  <label className="field-wrap">
                    Amount / Quantity
                    <input
                      className="field-input"
                      type="number"
                      min="1"
                      value={lineDraft.quantity}
                      onChange={(event) =>
                        setLineDraft((previous) => ({
                          ...previous,
                          quantity: event.target.value,
                        }))
                      }
                      disabled={isSaving}
                    />
                    {draftErrors.quantity && (
                      <span className="auth-error">{draftErrors.quantity}</span>
                    )}
                  </label>
                  <label className="field-wrap">
                    Unit Price
                    <input
                      className="field-input"
                      type="text"
                      value={lineDraft.unitPrice}
                      readOnly
                      placeholder="Selected part cost"
                    />
                    {draftErrors.unitPrice && (
                      <span className="auth-error">{draftErrors.unitPrice}</span>
                    )}
                  </label>
                  <label className="field-wrap">
                    Total
                    <input
                      className="field-input"
                      value={formatCurrency(draftTotal)}
                      readOnly
                    />
                  </label>
                </div>
                <div className="row-actions" style={{ marginTop: "0.75rem" }}>
                  <button
                    type="button"
                    className="app-button app-button-secondary"
                    onClick={handleAddItem}
                    disabled={isSaving}
                  >
                    Add Item
                  </button>
                </div>
              </>
            )}

            {submitErrors.items && (
              <p className="auth-error" style={{ marginTop: "0.75rem" }}>
                {submitErrors.items}
              </p>
            )}

            {lineItems.length === 0 ? (
              <p className="muted-text" style={{ marginTop: "1rem" }}>
                No items added yet.
              </p>
            ) : (
              <div className="table-wrap" style={{ marginTop: "1rem" }}>
                <table>
                  <thead>
                    <tr>
                      <th>Part Name</th>
                      <th>Qty</th>
                      <th>Unit Price</th>
                      <th>Total</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lineItems.map((item) => (
                      <tr key={item.lineId}>
                        <td>
                          {item.partNumber
                            ? item.partNumber + " — " + item.partName
                            : item.partName}
                        </td>
                        <td>{item.quantity}</td>
                        <td>{formatCurrency(item.unitPrice)}</td>
                        <td>{formatCurrency(item.totalPrice)}</td>
                        <td>
                          <button
                            type="button"
                            className="row-button row-button-danger"
                            onClick={() => handleRemoveItem(item.lineId)}
                            disabled={isSaving}
                          >
                            Remove
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div
              className="section-head section-head-tight section-head-row"
              style={{ marginTop: "1rem" }}
            >
              <h3>Grand Total</h3>
              <strong>{formatCurrency(grandTotal)}</strong>
            </div>

            <button
              type="submit"
              className="app-button app-button-success"
              style={{ marginTop: "1rem" }}
              disabled={isSaving || lineItems.length === 0}
            >
              {isSaving ? "Saving..." : "Save Purchase Invoice"}
            </button>
          </article>
        </form>

        <article className="surface-card section-card" style={{ marginTop: "1rem" }}>
          <div className="section-head section-head-row">
            <h2>Purchase Invoice History</h2>
            <label className="field-wrap" style={{ minWidth: "220px", margin: 0 }}>
              Search
              <input
                className="field-input"
                type="search"
                value={historySearch}
                onChange={(event) => setHistorySearch(event.target.value)}
                placeholder="Search invoice, vendor, or date"
              />
            </label>
          </div>

          {historyLoading ? (
            <p className="muted-text">Loading invoice history...</p>
          ) : historyError ? (
            <section className="sync-banner sync-banner-warn">
              <p>{historyError}</p>
            </section>
          ) : purchaseHistory.length === 0 ? (
            <p className="muted-text">No purchase invoices recorded yet.</p>
          ) : (
            <DataTable
              title="Recent Purchase Invoices"
              columns={[
                "Invoice",
                "Vendor",
                "Date",
                "Total",
                "Status",
                "Actions",
              ]}
              rows={purchaseHistory
                .filter((invoice) => {
                  const query = historySearch.trim().toLowerCase();
                  if (!query) return true;
                  return [
                    invoice.invoiceNumber,
                    String(invoice.id),
                    invoice.vendorName || invoice.vendor,
                    invoice.date || invoice.purchaseDate,
                    invoice.status,
                  ]
                    .filter(Boolean)
                    .join(" ")
                    .toLowerCase()
                    .includes(query);
                })
                .map((invoice) => [
                  invoice.invoiceNumber || ("PI-" + invoice.id),
                  invoice.vendorName || invoice.vendor,
                  invoice.date || invoice.purchaseDate,
                  formatCurrency(invoice.grandTotal),
                  invoice.status,
                  <div className="row-actions" key={`actions-${invoice.id}`}>
                    <button
                      type="button"
                      className="row-button"
                      onClick={() => openInvoiceDetails(invoice.id)}
                    >
                      View
                    </button>
                  </div>,
                ])}
            />
          )}
        </article>
        </>) }
      {selectedInvoiceId && (
        <div
          className="modal-overlay"
          role="presentation"
          onClick={closeInvoiceDetails}
        >
          <div
            className="modal-card surface-card modal-card-wide"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: 920, margin: "2.5rem auto" }}
          >
            <div className="modal-header">
              <h2>Purchase Invoice Details</h2>
              <button className="modal-close-button" onClick={closeInvoiceDetails}>
                ×
              </button>
            </div>
            <div className="modal-body" ref={invoiceRef} style={{ padding: "1rem 1.25rem" }}>
              {detailsLoading ? (
                <p className="muted-text">Loading...</p>
              ) : selectedInvoiceDetails ? (
                <div>
                  <div className="detail-grid" style={{ marginBottom: "0.5rem", gridTemplateColumns: "1fr 1fr" }}>
                    <div>
                      <label>Invoice</label>
                      <p style={{ marginTop: 6 }}>{selectedInvoiceDetails.invoiceNumber}</p>
                    </div>
                    <div>
                      <label>Vendor</label>
                      <p style={{ marginTop: 6 }}>{selectedInvoiceDetails.vendorName}</p>
                    </div>
                    <div>
                      <label>Date</label>
                      <p style={{ marginTop: 6 }}>{selectedInvoiceDetails.purchaseDate || selectedInvoiceDetails.date}</p>
                    </div>
                    <div>
                      <label>Status</label>
                      <p style={{ marginTop: 6 }}>{selectedInvoiceDetails.status}</p>
                    </div>
                  </div>

                  <div style={{ overflow: "visible" }}>
                    <table style={{ width: "100%", tableLayout: "auto" }}>
                      <thead>
                        <tr>
                          <th style={{ textAlign: "left" }}>Part</th>
                          <th style={{ width: 80 }}>Qty</th>
                          <th style={{ width: 140 }}>Unit Price</th>
                          <th style={{ width: 140 }}>Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selectedInvoiceDetails.items.map((it, idx) => (
                          <tr key={idx}>
                            <td style={{ whiteSpace: "normal" }}>{it.partName}</td>
                            <td style={{ textAlign: "center" }}>{it.quantity}</td>
                            <td style={{ textAlign: "right" }}>{formatCurrency(it.unitPrice)}</td>
                            <td style={{ textAlign: "right" }}>{formatCurrency(it.totalPrice)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div style={{ marginTop: "0.75rem" }}>
                    <div className="summary-row">
                      <span>Subtotal</span>
                      <span>{formatCurrency(selectedInvoiceDetails.subtotal)}</span>
                    </div>
                    <div className="summary-row">
                      <span>Tax</span>
                      <span>{formatCurrency(selectedInvoiceDetails.tax)}</span>
                    </div>
                    <div className="summary-row summary-total" style={{ marginTop: "0.5rem" }}>
                      <strong>Grand Total</strong>
                      <strong>{formatCurrency(selectedInvoiceDetails.grandTotal)}</strong>
                    </div>
                    {selectedInvoiceDetails.notes && (
                      <div style={{ marginTop: "0.75rem" }}>
                        <label>Notes</label>
                        <p className="muted-text">{selectedInvoiceDetails.notes}</p>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <p className="muted-text">Unable to load invoice details.</p>
              )}
            </div>
            <div className="modal-actions" style={{ display: "flex", justifyContent: "flex-end", gap: 8, padding: "0.75rem 1.25rem" }}>
              <button type="button" className="app-button app-button-secondary" onClick={downloadInvoicePdf} disabled={detailsLoading || !selectedInvoiceDetails}>
                Download PDF
              </button>
              <button type="button" className="app-button" onClick={closeInvoiceDetails}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default PurchaseInvoices;
