import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import InvoicePreviewContent from "../../components/InvoicePreviewContent";
import { getCustomers } from "../../services/customerService";
import { getSalesInvoices } from "../../services/salesService";

function InvoicePreview() {
  const { id } = useParams();
  const [invoices, setInvoices] = useState([]);
  const [customers, setCustomers] = useState([]);

  useEffect(() => {
    async function load() {
      try {
        const [invoiceData, customerData] = await Promise.all([
          getSalesInvoices(),
          getCustomers(),
        ]);
        setInvoices(invoiceData);
        setCustomers(customerData);
      } catch {
        setInvoices([]);
        setCustomers([]);
      }
    }

    load();
  }, []);

  const invoice = useMemo(
    () => invoices.find((inv) => inv.id === Number(id)),
    [invoices, id],
  );

  const customer = useMemo(
    () => customers.find((c) => c.id === invoice?.customerId),
    [customers, invoice],
  );

  function handleEmailSent(sentId) {
    setInvoices((previous) =>
      previous.map((inv) =>
        inv.id === sentId ? { ...inv, emailSent: true } : inv,
      ),
    );
  }

  if (!invoice) {
    return (
      <>
        <section className="page-header">
          <p className="eyebrow-text">Staff · Invoice</p>
          <h1>Invoice Not Found</h1>
          <p className="muted-text">No invoice found with ID: {id}</p>
        </section>
        <Link
          to="/staff/sales-invoice"
          className="app-button"
          style={{ width: "fit-content" }}
        >
          ← Back to Sales
        </Link>
      </>
    );
  }

  return (
    <InvoicePreviewContent
      invoice={invoice}
      customer={customer}
      backTo="/staff/sales-invoice"
      backLabel="← Back to Sales"
      eyebrow="Staff · Invoice Preview"
      onEmailSent={handleEmailSent}
    />
  );
}

export default InvoicePreview;
