import { apiRequest } from "./apiClient";

function normalizeFinancialReport(item, range) {
  if (range === "daily") {
    return {
      totalSales: item.totalSales || "NPR 0",
      totalPurchases: item.totalPurchases || "NPR 0",
      grossProfit: item.grossProfit || "NPR 0",
      profitMargin: item.profitMargin || "0%",
      todayRevenue: item.todayRevenue || item.totalSales || "NPR 0",
      todayPurchase: item.todayPurchase || item.totalPurchases || "NPR 0",
      netDailyProfit: item.netDailyProfit || item.grossProfit || "NPR 0",
      cashSales: item.cashSales || "NPR 0",
      creditSales: item.creditSales || "NPR 0",
      topSellingParts: Array.isArray(item.topSellingParts)
        ? item.topSellingParts
        : [],
    };
  }

  if (range === "monthly") {
    return {
      totalSales: item.totalSales || "NPR 0",
      totalPurchases: item.totalPurchases || "NPR 0",
      grossProfit: item.grossProfit || "NPR 0",
      profitMargin: item.profitMargin || "0%",
      monthlyRevenue: item.monthlyRevenue || item.totalSales || "NPR 0",
      monthlyPurchase: item.monthlyPurchase || item.totalPurchases || "NPR 0",
      monthlyNetProfit: item.monthlyNetProfit || item.grossProfit || "NPR 0",
      monthlyCashSales: item.monthlyCashSales || item.cashSales || "NPR 0",
      monthlyCreditSales: item.monthlyCreditSales || item.creditSales || "NPR 0",
      topSellingParts: Array.isArray(item.topSellingParts)
        ? item.topSellingParts
        : [],
    };
  }

  return {
    totalSales: item.totalSales || "NPR 0",
    totalPurchases: item.totalPurchases || "NPR 0",
    grossProfit: item.grossProfit || "NPR 0",
    profitMargin: item.profitMargin || "0%",
    yearlyRevenue: item.yearlyRevenue || item.totalSales || "NPR 0",
    yearlyPurchase: item.yearlyPurchase || item.totalPurchases || "NPR 0",
    yearlyNetProfit: item.yearlyNetProfit || item.grossProfit || "NPR 0",
    yearlyCashSales: item.yearlyCashSales || item.cashSales || "NPR 0",
    yearlyCreditSales: item.yearlyCreditSales || item.creditSales || "NPR 0",
    topSellingParts: Array.isArray(item.topSellingParts)
      ? item.topSellingParts
      : [],
  };
}

export async function getFinancialReport(range) {
  const payload = await apiRequest(`/reports/financial?range=${range}`);
  return normalizeFinancialReport(payload?.data || payload || {}, range);
}
