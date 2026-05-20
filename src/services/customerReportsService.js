import { apiRequest, toArray } from "./apiClient";

function normalizeVehicle(source) {
  if (!source) {
    return {
      make: "",
      model: "",
      year: 0,
      registrationNumber: "",
      vin: "",
    };
  }

  return {
    make: source.make || "",
    model: source.model || "",
    year: Number(source.year || 0),
    registrationNumber:
      source.registrationNumber || source.licensePlate || "",
    vin: source.vin || source.vehicleNumber || "",
    color: source.color || "",
    fuelType: source.fuelType || "",
  };
}

function normalizeCustomer(item) {
  const primaryVehicle = item.vehicle || item.vehicles?.[0] || null;
  const rawLastVisit = item.lastVisit || item.lastActivity || "";
  const lastVisit =
    rawLastVisit && !String(rawLastVisit).startsWith("0001")
      ? String(rawLastVisit).slice(0, 10)
      : "";

  const rawRegistered =
    item.registeredDate ||
    (item.createdAt ? String(item.createdAt).slice(0, 10) : "");

  return {
    id: item.id,
    fullName: item.fullName || item.name || "",
    email: item.email || "",
    phone: item.phone || item.contact || "",
    address: item.address || "",
    registeredDate: rawRegistered,
    totalSpend: Number(item.totalSpend ?? item.totalSpent ?? 0),
    creditBalance: Number(item.creditBalance ?? 0),
    lastVisit,
    vehicle: normalizeVehicle(primaryVehicle),
  };
}

function normalizeServiceEntry(item) {
  const rawDate = item.date || item.createdAt || "";
  const date =
    rawDate && !String(rawDate).startsWith("0001")
      ? String(rawDate).slice(0, 10)
      : "";

  return {
    id: item.id,
    customerId: item.customerId,
    type: item.type || item.serviceType || "Purchase",
    item: item.item || item.description || item.invoiceNumber || "",
    amount: Number(item.amount ?? item.total ?? 0),
    date,
    status: item.status || item.paymentStatus || "—",
    invoiceNumber: item.invoiceNumber || item.referenceNumber || "",
  };
}

function normalizeInvoice(item) {
  const rawDate = item.date || item.invoiceDate || "";
  const date =
    rawDate && !String(rawDate).startsWith("0001")
      ? String(rawDate).slice(0, 10)
      : "";

  const grandTotal = Number(item.grandTotal ?? 0);
  const paidAmount = Number(item.paidAmount ?? 0);
  const isCredit =
    String(item.paymentStatus || "").toLowerCase() === "credit";

  return {
    id: item.id,
    invoiceNumber: item.invoiceNumber || `INV-${item.id}`,
    customerId: item.customerId,
    customerName: item.customerName || "",
    grandTotal,
    paidAmount,
    remainingAmount: Number(
      item.remainingAmount ?? (isCredit ? Math.max(0, grandTotal - paidAmount) : 0),
    ),
    paymentStatus: item.paymentStatus || "Paid",
    date,
  };
}

export function deriveCustomerMetrics(customers, serviceHistory, salesInvoices) {
  const todayKey = new Date().toISOString().slice(0, 10);

  return customers.map((customer) => {
    const customerServiceHistory = serviceHistory.filter(
      (entry) => Number(entry.customerId) === Number(customer.id),
    );
    const customerInvoices = salesInvoices.filter(
      (invoice) => Number(invoice.customerId) === Number(customer.id),
    );
    const purchaseEntries = [...customerServiceHistory, ...customerInvoices];
    const creditInvoices = customerInvoices.filter(
      (invoice) =>
        String(invoice.paymentStatus || "").toLowerCase() === "credit",
    );
    const overdueInvoices = creditInvoices.filter((invoice) => {
      if (!invoice.date) {
        return false;
      }
      const dueDate = new Date(invoice.date);
      dueDate.setDate(dueDate.getDate() + 30);
      return dueDate.toISOString().slice(0, 10) < todayKey;
    });

    const invoiceSpend = customerInvoices.reduce(
      (sum, invoice) => sum + Number(invoice.grandTotal || 0),
      0,
    );
    const creditBalance = creditInvoices.reduce(
      (sum, invoice) =>
        sum + Number(invoice.remainingAmount ?? invoice.grandTotal ?? 0),
      0,
    );

    const latestPurchaseDate = purchaseEntries.reduce((latest, entry) => {
      if (!entry.date) {
        return latest;
      }
      if (!latest) {
        return entry.date;
      }
      return entry.date > latest ? entry.date : latest;
    }, customer.lastVisit || customer.registeredDate || "");

    return {
      ...customer,
      totalSpend: Math.max(Number(customer.totalSpend || 0), invoiceSpend),
      creditBalance: Math.max(Number(customer.creditBalance || 0), creditBalance),
      purchaseCount: customerInvoices.length || purchaseEntries.length,
      latestPurchaseDate,
      creditInvoiceCount: creditInvoices.length,
      overdueBalance: overdueInvoices.reduce(
        (sum, invoice) =>
          sum + Number(invoice.remainingAmount ?? invoice.grandTotal ?? 0),
        0,
      ),
      overdueInvoiceCount: overdueInvoices.length,
      oldestDueDate:
        overdueInvoices.reduce((oldest, invoice) => {
          const dueDate = new Date(invoice.date);
          dueDate.setDate(dueDate.getDate() + 30);
          const dueDateKey = dueDate.toISOString().slice(0, 10);
          if (!oldest) {
            return dueDateKey;
          }
          return dueDateKey < oldest ? dueDateKey : oldest;
        }, "") || "",
    };
  });
}

export async function getCustomerReportsData() {
  try {
    const [customersPayload, serviceHistoryPayload, invoicesPayload] =
      await Promise.all([
        apiRequest("/reports/customers"),
        apiRequest("/reports/customer-service-history"),
        apiRequest("/reports/customer-sales-invoices"),
      ]);

    return {
      customers: toArray(customersPayload).map(normalizeCustomer),
      serviceHistory: toArray(serviceHistoryPayload).map(normalizeServiceEntry),
      salesInvoices: toArray(invoicesPayload).map(normalizeInvoice),
    };
  } catch (error) {
    throw new Error(error?.message || "Failed to load customer reports.");
  }
}
