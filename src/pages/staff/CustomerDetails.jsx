import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import CustomerDetailsContent from "../../components/CustomerDetailsContent";
import { getCustomerHistory, getCustomers } from "../../services/customerService";
import { getSalesInvoices } from "../../services/salesService";

function CustomerDetails() {
  const { id } = useParams();
  const location = useLocation();
  const backTo = location.state?.from || "/staff/register";
  const backLabel =
    backTo === "/staff/register"
      ? "← Back to Registration"
      : "← Back";
  const [customers, setCustomers] = useState([]);
  const [serviceHistory, setServiceHistory] = useState([]);
  const [salesInvoices, setSalesInvoices] = useState([]);

  useEffect(() => {
    async function load() {
      try {
        const [customerData, invoiceData] = await Promise.all([
          getCustomers(),
          getSalesInvoices(),
        ]);
        setCustomers(customerData);
        setSalesInvoices(invoiceData);
        const history = await getCustomerHistory(Number(id));
        setServiceHistory(history);
      } catch {
        setCustomers([]);
        setServiceHistory([]);
        setSalesInvoices([]);
      }
    }

    load();
  }, [id]);

  const customer = useMemo(
    () => customers.find((entry) => entry.id === Number(id)),
    [customers, id],
  );

  const history = useMemo(
    () => serviceHistory,
    [serviceHistory],
  );

  const invoices = useMemo(
    () => salesInvoices.filter((inv) => inv.customerId === Number(id)),
    [salesInvoices, id],
  );

  if (!customer) {
    return (
      <>
        <section className="page-header">
          <p className="eyebrow-text">Staff · Customer Details</p>
          <h1>Customer Not Found</h1>
          <p className="muted-text">No customer found with this ID.</p>
        </section>
        <Link
          to={backTo}
          className="app-button app-button-secondary"
          style={{ width: "fit-content" }}
        >
          {backLabel}
        </Link>
      </>
    );
  }

  return (
    <CustomerDetailsContent
      customer={customer}
      serviceHistory={history}
      salesInvoices={invoices}
      backTo={backTo}
      backLabel={backLabel}
    />
  );
}

export default CustomerDetails;
