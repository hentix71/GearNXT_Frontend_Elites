import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import CustomerAutocomplete from "../../components/CustomerAutocomplete";
import DataTable from "../../components/DataTable";
import KpiCard from "../../components/KpiCard";
import { getCustomers } from "../../services/customerService";
import { getParts } from "../../services/partService";
import {
  calculateLoyaltyDiscount,
  canEmailCustomer,
  createSalesInvoice,
  getSalesInvoices,
  getSalesLoyaltyRules,
  sendInvoiceEmail,
} from "../../services/salesService";

function fmt(value) {
  return `NPR ${Number(value || 0).toLocaleString("en-US")}`;
}

function SalesInvoice() {
  const [customers, setCustomers] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [availableParts, setAvailableParts] = useState([]);
  const [loyaltyRules, setLoyaltyRules] = useState({
    threshold: 5000,
    percent: 10,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [actionError, setActionError] = useState("");
  const [custId, setCustId] = useState("");
  const [lines, setLines] = useState([{ partId: "", partQuery: "", quantity: 1 }]);
  const [payStatus, setPayStatus] = useState("Paid");
  const [creditPaidAmount, setCreditPaidAmount] = useState("");
  const [activePartDropdown, setActivePartDropdown] = useState(null);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setLoadError("");
    try {
      const [customerData, invoiceData, partData, rules] = await Promise.all([
        getCustomers(),
        getSalesInvoices(),
        getParts(),
        getSalesLoyaltyRules(),
      ]);

      setCustomers(customerData);
      setInvoices(invoiceData);
      setLoyaltyRules(rules);
      setAvailableParts(
        partData
          .filter((part) => part.status !== "Inactive")
          .map((part) => ({
            id: part.id,
            name: part.name,
            price: part.sellingPrice,
            stock: part.currentStock,
            brand: part.vendor,
            category: part.category,
          })),
      );

      // Do not auto-select the first customer. Let the user choose from the dropdown.
    } catch (error) {
      setCustomers([]);
      setInvoices([]);
      setAvailableParts([]);
      setLoadError(
        error?.message || "Unable to load sales invoice workspace.",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!successMessage) {
      return undefined;
    }
    const timer = window.setTimeout(() => setSuccessMessage(""), 4000);
    return () => window.clearTimeout(timer);
  }, [successMessage]);

  const subtotal = useMemo(() => {
    return lines.reduce((sum, line) => {
      const part = availableParts.find((item) => item.id === Number(line.partId));
      return sum + (part ? part.price * Number(line.quantity || 0) : 0);
    }, 0);
  }, [lines, availableParts]);

  const loyalty = useMemo(
    () =>
      calculateLoyaltyDiscount(
        subtotal,
        loyaltyRules.threshold,
        loyaltyRules.percent,
      ),
    [subtotal, loyaltyRules],
  );

  const discountMessage = useMemo(() => {
    const hasSelectedLineItem = lines.some((line) => Boolean(line.partId));
    if (!hasSelectedLineItem) {
      return "";
    }
    if (subtotal > loyaltyRules.threshold) {
      return `Congratulations — ${loyaltyRules.percent}% loyalty discount applied.`;
    }
    const remaining = Math.max(1, loyaltyRules.threshold - subtotal + 1);
    return `Spend ${fmt(remaining)} more to unlock ${loyaltyRules.percent}% OFF.`;
  }, [subtotal, lines, loyaltyRules]);

  const selectedCustomer = useMemo(
    () => customers.find((customer) => Number(customer.id) === Number(custId)),
    [customers, custId],
  );

  function addLine() {
    setLines((previous) => [
      ...previous,
      { partId: "", partQuery: "", quantity: 1 },
    ]);
  }

  function removeLine(index) {
    setLines((previous) => previous.filter((_, idx) => idx !== index));
  }

  function updateLine(index, field, value) {
    setLines((previous) =>
      previous.map((line, idx) =>
        idx === index ? { ...line, [field]: value } : line,
      ),
    );
  }

  function handlePartInput(index, value) {
    setActivePartDropdown(index);
    setLines((previous) =>
      previous.map((line, idx) =>
        idx === index
          ? { ...line, partQuery: value, partId: value ? line.partId : "" }
          : line,
      ),
    );
  }

  function updateLinePart(index, part) {
    setLines((previous) =>
      previous.map((line, idx) =>
        idx === index ? { ...line, partId: part.id, partQuery: part.name } : line,
      ),
    );
    setActivePartDropdown(null);
  }

  function handlePartBlur(index) {
    window.setTimeout(() => {
      setActivePartDropdown((current) => (current === index ? null : current));
    }, 120);
  }

  function handleCustomerSelect(customer) {
    setCustId(customer ? String(customer.id) : "");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setActionError("");
    setSuccessMessage("");

    if (!custId || !selectedCustomer) {
      setActionError("Please select a customer.");
      return;
    }

    const validLines = lines.filter((line) => line.partId);
    if (validLines.length === 0) {
      setActionError("Add at least one part to the invoice.");
      return;
    }

    const partIds = validLines.map((line) => String(line.partId));
    if (new Set(partIds).size !== partIds.length) {
      setActionError("Each part can only appear once on the invoice.");
      return;
    }

    for (const line of validLines) {
      const part = availableParts.find((item) => item.id === Number(line.partId));
      if (!part) {
        setActionError("Please select a valid part for each line item.");
        return;
      }
      if (Number(line.quantity) <= 0) {
        setActionError("Quantity must be greater than zero.");
        return;
      }
      if (Number(line.quantity) > part.stock) {
        setActionError(`Cannot sell more than available stock for ${part.name}.`);
        return;
      }
    }

    // validate credit partial payment when applicable
    const grandTotal = Number(loyalty.grandTotal || 0);
    const paidNow = Number(creditPaidAmount || 0);

    if (payStatus === "Credit") {
      if (!Number.isFinite(paidNow) || paidNow < 0) {
        setActionError("Enter a valid amount paid now (0 or greater).");
        return;
      }
      if (paidNow > grandTotal) {
        setActionError("Amount paid cannot exceed the invoice total.");
        return;
      }
    }

    const payload = {
      customerId: selectedCustomer.id,
      paymentStatus: payStatus,
      paidAmount: payStatus === "Paid" ? grandTotal : Math.max(0, paidNow),
      remainingAmount:
        payStatus === "Paid" ? 0 : Math.max(0, grandTotal - (Number.isFinite(paidNow) ? paidNow : 0)),
      items: validLines.map((line) => {
        const part = availableParts.find((item) => item.id === Number(line.partId));
        return {
          partId: Number(line.partId),
          partName: part?.name || "",
          quantity: Number(line.quantity),
          unitPrice: part?.price || 0,
        };
      }),
    };

    setIsSaving(true);

    try {
      await createSalesInvoice(payload);
      setSuccessMessage("Sales invoice created successfully.");
      setLines([{ partId: "", partQuery: "", quantity: 1 }]);
      setPayStatus("Paid");
      setCreditPaidAmount("");
      await loadData();
    } catch (error) {
      setActionError(
        error?.message || "Unable to create sales invoice. Please try again.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleEmail(id, customerEmail) {
    if (!canEmailCustomer(customerEmail)) {
      setActionError(
        "This customer has no valid email on file. Update their profile first.",
      );
      return;
    }

    setActionError("");
    try {
      await sendInvoiceEmail(id);
      setInvoices((previous) =>
        previous.map((invoice) =>
          invoice.id === id ? { ...invoice, emailSent: true } : invoice,
        ),
      );
      setSuccessMessage("Invoice email sent successfully.");
    } catch (error) {
      setActionError(error?.message || "Unable to send invoice email.");
    }
  }

  const todayKey = new Date().toISOString().slice(0, 10);

  const invoicesToday = useMemo(
    () => invoices.filter((invoice) => invoice.date === todayKey).length,
    [invoices, todayKey],
  );

  const totalRev = useMemo(
    () => invoices.reduce((sum, invoice) => sum + invoice.grandTotal, 0),
    [invoices],
  );

  const creditsTotal = useMemo(
    () =>
      invoices
        .filter((invoice) => invoice.paymentStatus === "Credit")
        .reduce((sum, invoice) => sum + Number(invoice.grandTotal || 0), 0),
    [invoices],
  );

  const rows = invoices.map((invoice) => {
    const customer = customers.find(
      (item) => Number(item.id) === Number(invoice.customerId),
    );
    const emailAllowed = canEmailCustomer(customer?.email);

    return [
      invoice.invoiceNumber,
      invoice.date,
      invoice.customerName,
      invoice.items.map((item) => `${item.partName} ×${item.quantity}`).join(", "),
      fmt(invoice.subtotal),
      invoice.discountApplied
        ? `−${fmt(invoice.discount)} (${loyaltyRules.percent}%)`
        : "—",
      fmt(invoice.grandTotal),
      <span
        key={`status-${invoice.id}`}
        style={{
          color: invoice.paymentStatus === "Credit" ? "#b45309" : "#15803d",
          fontWeight: 550,
        }}
      >
        {invoice.paymentStatus}
      </span>,
      <div key={`actions-${invoice.id}`} className="row-actions">
        <Link
          to={`/staff/invoice-preview/${invoice.id}`}
          className="row-button"
          style={{ marginRight: "0.4rem" }}
        >
          Preview
        </Link>
        {!invoice.emailSent ? (
          <button
            type="button"
            className="row-button"
            onClick={() => handleEmail(invoice.id, customer?.email)}
            disabled={!emailAllowed}
            title={
              emailAllowed
                ? "Send invoice by email"
                : "Customer has no valid email"
            }
          >
            Email
          </button>
        ) : (
          <span className="muted-text" style={{ fontSize: "0.78rem" }}>
            Sent
          </span>
        )}
      </div>,
    ];
  });

  return (
    <>
      <section className="page-header">
        <p className="eyebrow-text">Staff · Sales</p>
        <h1>Sales &amp; Invoicing</h1>
        <p className="muted-text">
          Sell vehicle parts, create invoices, and email them to customers.
        </p>
        <div className="page-meta-chips">
          <span>{customers.length} customers</span>
          <span>{availableParts.length} sellable parts</span>
          <span>{invoices.length} invoices recorded</span>
        </div>
      </section>

      <section className="kpi-grid kpi-grid-compact-four">
        <KpiCard
          title="Invoices Today"
          value={`${invoicesToday}`}
          hint="Created today"
        />
        <KpiCard
          title="Total Invoices"
          value={`${invoices.length}`}
          hint="All sales invoices"
        />
        <KpiCard title="Total Revenue" value={fmt(totalRev)} hint="After discounts" />
        <KpiCard
          title="Credits Given"
          value={fmt(creditsTotal)}
          hint="Outstanding credit sales"
        />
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

      {isLoading ? (
        <article className="surface-card section-card">
          <p className="muted-text">Loading sales invoice workspace...</p>
        </article>
      ) : (
        <article className="surface-card section-card">
          <div className="section-head section-head-tight">
            <h2>Create Sales Invoice</h2>
          </div>
          <form onSubmit={handleSubmit}>
            <div className="form-grid form-grid-four">
              <CustomerAutocomplete
                customers={customers}
                selectedId={custId}
                onSelect={handleCustomerSelect}
                disabled={isSaving}
              />
              <label className="field-wrap">
                Payment Status
                <select
                  className="field-input"
                  value={payStatus}
                  onChange={(event) => setPayStatus(event.target.value)}
                  disabled={isSaving}
                >
                  <option value="Paid">Paid</option>
                  <option value="Credit">Credit</option>
                </select>
              </label>
            </div>

            {payStatus === "Credit" && (
              <div style={{ marginTop: "0.5rem" }}>
                <p className="muted-text">
                  Record this invoice as credit. Optionally enter the cash the
                  customer is paying now.
                </p>
                <label className="field-wrap" style={{ maxWidth: "360px" }}>
                  Amount paid now
                  <input
                    className="field-input"
                    type="number"
                    min="0"
                    step="1"
                    value={creditPaidAmount}
                    onChange={(e) => setCreditPaidAmount(e.target.value)}
                    disabled={isSaving}
                    placeholder="0"
                  />
                </label>
                <div style={{ marginTop: "0.5rem" }}>
                  <small className="muted-text">
                    {(() => {
                      const paid = Number(creditPaidAmount || 0);
                      const grand = Number(loyalty.grandTotal || 0);
                      const remaining = Math.max(0, grand - (Number.isFinite(paid) ? paid : 0));
                      return (
                        <>
                          Paid now: {fmt(Number.isFinite(paid) ? paid : 0)} — Remaining: {fmt(remaining)}
                        </>
                      );
                    })()}
                  </small>
                </div>
              </div>
            )}

            <div
              className="section-head section-head-tight"
              style={{ paddingTop: "1.2rem" }}
            >
              <h2>Line Items</h2>
            </div>
            {discountMessage && (
              <p
                className="muted-text"
                style={{
                  marginBottom: "0.8rem",
                  color: subtotal > loyaltyRules.threshold ? "#15803d" : "#9a3412",
                  fontWeight: 550,
                }}
              >
                {discountMessage}
              </p>
            )}

            {lines.map((item, index) => {
              const selectedPart = availableParts.find(
                (part) => part.id === Number(item.partId),
              );
              const partQuery = (item.partQuery || "").trim().toLowerCase();
              const partMatches =
                activePartDropdown === index
                  ? availableParts
                      .filter((part) => {
                        if (!partQuery) {
                          return true;
                        }
                        return `${part.name} ${part.brand} ${part.category}`
                          .toLowerCase()
                          .includes(partQuery);
                      })
                      .slice(0, 6)
                  : [];

              return (
                <div key={index} className="line-item-row">
                  <label className="field-wrap">
                    Part
                    <input
                      className="field-input"
                      value={item.partQuery || ""}
                      onChange={(event) =>
                        handlePartInput(index, event.target.value)
                      }
                      onFocus={() => setActivePartDropdown(index)}
                      onBlur={() => handlePartBlur(index)}
                      placeholder="Search or select part..."
                      autoComplete="off"
                      disabled={isSaving}
                    />
                    {activePartDropdown === index && partMatches.length > 0 && (
                      <div className="suggestions-list suggestions-list-floating">
                        {partMatches.map((part) => (
                          <button
                            key={part.id}
                            type="button"
                            className="suggestion-item"
                            onMouseDown={(event) => {
                              event.preventDefault();
                              updateLinePart(index, part);
                            }}
                          >
                            {part.name} · {fmt(part.price)} · Stock {part.stock}
                          </button>
                        ))}
                      </div>
                    )}
                  </label>
                  <label className="field-wrap">
                    Quantity
                    <input
                      className="field-input"
                      type="number"
                      min="1"
                      value={item.quantity}
                      onChange={(event) =>
                        updateLine(index, "quantity", event.target.value)
                      }
                      disabled={isSaving}
                    />
                  </label>
                  <div className="field-wrap">
                    <span className="field-label-inline">Unit Price</span>
                    <div className="field-value-inline">
                      {fmt(selectedPart?.price || 0)}
                    </div>
                    <div className="field-hint-inline">
                      {selectedPart
                        ? `Available: ${selectedPart.stock}`
                        : "Select a part"}
                    </div>
                  </div>
                  <div className="field-wrap line-item-actions-wrap">
                    {lines.length > 1 ? (
                      <button
                        type="button"
                        className="app-button app-button-secondary line-item-remove"
                        onClick={() => removeLine(index)}
                        disabled={isSaving}
                      >
                        Remove
                      </button>
                    ) : (
                      <span />
                    )}
                  </div>
                </div>
              );
            })}

            <div style={{ padding: "0.5rem 0" }}>
              <button
                type="button"
                className="app-button app-button-secondary"
                onClick={addLine}
                disabled={isSaving}
              >
                + Add Line Item
              </button>
            </div>

            <div className="invoice-summary surface-card">
              <div className="summary-row">
                <span>Subtotal</span>
                <span>{fmt(subtotal)}</span>
              </div>
              {loyalty.applied && (
                <div className="summary-row summary-discount">
                  <span>
                    Loyalty Discount ({loyaltyRules.percent}% — above{" "}
                    {fmt(loyaltyRules.threshold)})
                  </span>
                  <span>−{fmt(loyalty.discount)}</span>
                </div>
              )}
              <div className="summary-row summary-total">
                <span>Grand Total</span>
                <span>{fmt(loyalty.grandTotal)}</span>
              </div>
            </div>

            <button
              type="submit"
              className="app-button"
              style={{ marginTop: "0.75rem" }}
              disabled={isSaving}
            >
              {isSaving ? "Creating..." : "Create Invoice"}
            </button>
          </form>
        </article>
      )}

      {!isLoading && (
        rows.length === 0 ? (
          <article className="surface-card section-card">
            <div className="section-head section-head-tight">
              <h2>Sales Invoice History</h2>
            </div>
            <section className="panel-state-empty">
              <h3>No invoices yet</h3>
              <p className="muted-text">Create the first invoice to start building sales history.</p>
            </section>
          </article>
        ) : (
          <DataTable
            title="Sales Invoice History"
            columns={[
              "Invoice #",
              "Date",
              "Customer",
              "Items",
              "Subtotal",
              "Discount",
              "Total",
              "Status",
              "Actions",
            ]}
            rows={rows}
          />
        )
      )}
    </>
  );
}

export default SalesInvoice;
