import { apiRequest, toArray } from "./apiClient";
import { getAuditLogs } from "./auditLogsService";
import { getLowStockParts } from "./partService";

function normalizeDashboard(payload) {
  const data = payload?.data || payload || {};

  return {
    customerCount: Number(data.customerCount ?? 0),
    lowStockCount: Number(data.lowStockCount ?? 0),
    pendingCreditCustomers: Number(data.pendingCreditCustomers ?? 0),
    pendingCreditAmount: Number(data.pendingCreditAmount ?? 0),
    totalRevenue: Number(data.totalRevenue ?? 0),
    daily: {
      todayRevenue: Number(data.daily?.todayRevenue ?? 0),
      todayPurchase: Number(data.daily?.todayPurchase ?? 0),
      netDailyProfit: Number(data.daily?.netDailyProfit ?? 0),
      cashSales: Number(data.daily?.cashSales ?? 0),
      creditSales: Number(data.daily?.creditSales ?? 0),
      todayRevenueFormatted: data.daily?.todayRevenueFormatted || "",
      todayPurchaseFormatted: data.daily?.todayPurchaseFormatted || "",
      netDailyProfitFormatted: data.daily?.netDailyProfitFormatted || "",
    },
    monthly: {
      revenue: Number(data.monthly?.revenue ?? 0),
      purchases: Number(data.monthly?.purchases ?? 0),
      profit: Number(data.monthly?.profit ?? 0),
      revenueFormatted: data.monthly?.revenueFormatted || "",
      profitFormatted: data.monthly?.profitFormatted || "",
    },
    monthlyTrend: Array.isArray(data.monthlyTrend)
      ? data.monthlyTrend.map((row) => ({
          label: row.label || "",
          revenue: Number(row.revenue ?? 0),
          purchases: Number(row.purchases ?? 0),
          profit: Number(row.profit ?? 0),
        }))
      : [],
    topSellingParts: Array.isArray(data.topSellingParts)
      ? data.topSellingParts.map((part) => ({
          name: part.name || "",
          quantity: Number(part.quantity ?? 0),
          revenue: Number(part.revenue ?? 0),
        }))
      : [],
    loyalty: {
      totalDiscounts: Number(data.loyalty?.totalDiscounts ?? 0),
      totalBeneficiaries: Number(data.loyalty?.totalBeneficiaries ?? 0),
      invoicesWithDiscount: Number(data.loyalty?.invoicesWithDiscount ?? 0),
    },
    upcomingAppointments: Array.isArray(data.upcomingAppointments)
      ? data.upcomingAppointments.map((apt) => ({
          id: apt.id,
          customerName: apt.customerName || "",
          vehicleInfo: apt.vehicleInfo || "",
          type: apt.type || apt.service || "",
          service: apt.service || apt.type || "",
          date: apt.date || "",
          time: apt.time || "",
          status: apt.status || "",
        }))
      : [],
  };
}

export async function getAdminDashboard() {
  const payload = await apiRequest("/reports/dashboard");
  return normalizeDashboard(payload);
}

export async function getAdminDashboardExtras() {
  const [auditLogs, lowStockParts] = await Promise.all([
    getAuditLogs({ limit: 10 }),
    getLowStockParts(),
  ]);

  return { auditLogs, lowStockParts };
}
