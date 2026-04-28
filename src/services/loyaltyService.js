import { apiRequest } from "./apiClient";

function normalizeLoyaltyReport(item) {
  return {
    totalBeneficiaries: item.totalBeneficiaries || 0,
    totalDiscounts: Number(item.totalDiscounts ?? 0),
    invoicesWithDiscount: item.invoicesWithDiscount || 0,
    averageDiscount: Number(item.averageDiscount ?? 0),
    loyaltyThreshold: Number(item.loyaltyThreshold ?? 5000),
    loyaltyDiscountPercent: Number(item.loyaltyDiscountPercent ?? 10),
    topBeneficiaries: Array.isArray(item.topBeneficiaries)
      ? item.topBeneficiaries
      : [],
  };
}

export async function getLoyaltyReport(params = {}) {
  const query = new URLSearchParams(params).toString();
  const path = query ? `/reports/loyalty?${query}` : "/reports/loyalty";
  const payload = await apiRequest(path);
  return normalizeLoyaltyReport(payload?.data || payload || {});
}
