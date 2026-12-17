import { authorizedRequest } from "./apiClient";

export function getFinanceOverview() {
  return authorizedRequest("/api/finance/overview").then(normalizeOverview);
}

export function syncFinanceQuotes() {
  return authorizedRequest("/api/finance/sync", { method: "POST" });
}

export function getAdminBatches() {
  return authorizedRequest("/api/admin/batches");
}

export function getAdminSettings() {
  return authorizedRequest("/api/admin/settings").then(
    (payload) => payload.settings || {},
  );
}

export function updateAdminSettings(settings) {
  return authorizedRequest("/api/admin/settings", {
    method: "PATCH",
    body: JSON.stringify(settings),
  }).then((payload) => payload.settings || {});
}

export function getAdminLogs({
  source = "app",
  date = "",
  level = "all",
  status = "all",
  search = "",
  page = 1,
  limit = 10,
} = {}) {
  const params = new URLSearchParams({
    source,
    page: String(page),
    limit: String(limit),
  });
  if (date) params.set("date", date);
  if (level !== "all") params.set("level", level);
  if (status !== "all") params.set("status", status);
  if (search) params.set("q", search);
  return authorizedRequest(`/api/admin/logs?${params}`);
}

export function getAdminQuoteAssets(userId) {
  return authorizedRequest(
    `/api/admin/quote-assets/${encodeURIComponent(userId)}`,
  );
}

export function updateAdminQuoteAsset(assetId, asset) {
  const body = typeof asset === "boolean" ? { skipQuoteSync: asset } : asset;
  return authorizedRequest(
    `/api/admin/quote-assets/${encodeURIComponent(assetId)}`,
    { method: "PATCH", body: JSON.stringify(body) },
  );
}

export function getAdminDatabaseTables() {
  return authorizedRequest("/api/admin/database/tables");
}

export function getAdminDatabaseTable(
  table,
  { page = 1, pageSize = 25, search = "" } = {},
) {
  const params = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
    search,
  });
  return authorizedRequest(
    `/api/admin/database/tables/${encodeURIComponent(table)}?${params}`,
  );
}

export function insertAdminDatabaseRow(table, row) {
  return authorizedRequest(
    `/api/admin/database/tables/${encodeURIComponent(table)}/rows`,
    { method: "POST", body: JSON.stringify({ row }) },
  );
}

export function updateAdminDatabaseRow(table, key, row) {
  return authorizedRequest(
    `/api/admin/database/tables/${encodeURIComponent(table)}/rows`,
    { method: "PATCH", body: JSON.stringify({ key, row }) },
  );
}

export function deleteAdminDatabaseRow(table, key) {
  return authorizedRequest(
    `/api/admin/database/tables/${encodeURIComponent(table)}/rows`,
    { method: "DELETE", body: JSON.stringify({ key }) },
  );
}

export function runAdminDatabaseQuery(sql) {
  return authorizedRequest("/api/admin/database/query", {
    method: "POST",
    body: JSON.stringify({ sql }),
  });
}

export function runAdminBatch(batchId) {
  return authorizedRequest(
    `/api/admin/batches/${encodeURIComponent(batchId)}/run`,
    { method: "POST", timeoutMs: 5 * 60 * 1000 },
  );
}

export function updateAdminBatchSchedule(batchId, cronExpression, enabled) {
  return authorizedRequest(
    `/api/admin/batches/${encodeURIComponent(batchId)}/schedule`,
    { method: "PATCH", body: JSON.stringify({ cronExpression, enabled }) },
  );
}

export function getAnalyticsFeature({
  period = "1y",
  startDate = "",
  endDate = "",
} = {}) {
  const params = new URLSearchParams({ period });
  if (startDate && endDate) {
    params.set("startDate", startDate);
    params.set("endDate", endDate);
  }
  return authorizedRequest(`/api/finance/analytics?${params.toString()}`).then(
    normalizeAnalytics,
  );
}

export function getHoldingsFeature({
  page = 1,
  pageSize = 6,
  search = "",
  status = "open",
  sort = "valueDesc",
} = {}) {
  const params = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
    search,
    status,
    sort,
  });
  return authorizedRequest(`/api/finance/holdings?${params.toString()}`).then(
    (payload) => ({
      holdings: (payload.holdings || []).map(normalizeHolding),
      page: Number(payload.page || page),
      pageSize: Number(payload.pageSize || pageSize),
      total: Number(payload.total || 0),
      status: payload.status || status,
      search: payload.search || search,
      allocation: payload.allocation || [],
      sectors: payload.sectors || [],
      refreshedAt: payload.refreshedAt || "",
      sort: payload.sort || sort,
    }),
  );
}

function normalizeAnalytics(payload) {
  const summary = payload.summary || {};
  const performance = payload.performance || {};
  return {
    period: payload.period || "1y",
    periodStart: payload.periodStart || "",
    periodEnd: payload.periodEnd || "",
    summary: {
      currentValue: Number(summary.currentValue || 0),
      investedValue: Number(summary.investedValue || 0),
      totalProfit: Number(summary.totalProfit || 0),
      profitPercent:
        summary.profitPercent == null ? null : Number(summary.profitPercent),
      allTimeProfitPercent: Number(summary.allTimeProfitPercent || 0),
      periodProfit:
        summary.periodProfit == null ? null : Number(summary.periodProfit),
      periodRealizedProfit:
        summary.periodRealizedProfit == null
          ? null
          : Number(summary.periodRealizedProfit),
      periodUnrealizedProfit:
        summary.periodUnrealizedProfit == null
          ? null
          : Number(summary.periodUnrealizedProfit),
      periodStartProfit:
        summary.periodStartProfit == null
          ? null
          : Number(summary.periodStartProfit),
      periodStartValue: Number(summary.periodStartValue || 0),
      periodBuyValue: Number(summary.periodBuyValue || 0),
      periodSellValue: Number(summary.periodSellValue || 0),
      periodDividendValue: Number(summary.periodDividendValue || 0),
      alphaPercent:
        summary.alphaPercent == null ? null : Number(summary.alphaPercent),
      niftyReturnPercent:
        summary.niftyReturnPercent == null
          ? null
          : Number(summary.niftyReturnPercent),
      holdingCount: Number(summary.holdingCount || 0),
      soldCount: Number(summary.soldCount || 0),
      topHoldingWeight: Number(summary.topHoldingWeight || 0),
      sectorCount: Number(summary.sectorCount || 0),
    },
    performance: {
      ...performance,
      bars: (performance.bars || []).map((bar) => ({
        ...bar,
        value: bar.value == null ? null : Number(bar.value),
      })),
      benchmark: performance.benchmark || {},
    },
    allocation: (payload.allocation || []).map((row) => ({
      ...row,
      value: Number(row.value || 0),
      investedValue: Number(row.investedValue || 0),
      weight: Number(row.weight || 0),
      profitLoss: Number(row.profitLoss || 0),
      profitLossPercent: Number(row.profitLossPercent || 0),
    })),
    sectors: (payload.sectors || []).map((row) => ({
      ...row,
      value: Number(row.value || 0),
      investedValue: Number(row.investedValue || 0),
      weight: Number(row.weight || 0),
      profitLoss: Number(row.profitLoss || 0),
      count: Number(row.count || 0),
      holdings: (row.holdings || []).map((holding) => ({
        ...holding,
        value: Number(holding.value || 0),
        investedValue: Number(holding.investedValue || 0),
        profitLoss: Number(holding.profitLoss || 0),
        profitLossPercent: Number(holding.profitLossPercent || 0),
      })),
    })),
    sold: (payload.sold || []).map((row) => ({
      ...row,
      realizedProfit: Number(row.realizedProfit || 0),
      dividends: Number(row.dividends || 0),
      fees: Number(row.fees || 0),
      totalProfit: Number(row.totalProfit || 0),
    })),
    investmentProfitTrend: (payload.investmentProfitTrend || []).map(
      (point) => ({
        date: point.date || "",
        portfolioValue: Number(point.portfolioValue || 0),
        totalProfit: Number(point.totalProfit || 0),
        realizedProfit: Number(point.realizedProfit || 0),
        unrealizedProfit: Number(point.unrealizedProfit || 0),
      }),
    ),
    defaultStartDate: payload.defaultStartDate || payload.periodStart || "",
    refreshedAt: payload.refreshedAt || "",
  };
}

export function getProfitFeature() {
  return authorizedRequest("/api/finance/profit");
}

export function getPortfolioSnapshots({
  type = "all",
  page = 1,
  pageSize = 9,
  startDate = "",
  endDate = "",
} = {}) {
  const params = new URLSearchParams({
    type,
    page: String(page),
    pageSize: String(pageSize),
  });
  if (startDate && endDate) {
    params.set("startDate", startDate);
    params.set("endDate", endDate);
  }
  return authorizedRequest(`/api/finance/snapshots?${params.toString()}`).then(
    (payload) => ({
      snapshots: (payload.snapshots || []).map(normalizeSnapshot),
      latest: (payload.latest || []).map(normalizeSnapshot),
      type: payload.type || type,
      page: Number(payload.page || page),
      pageSize: Number(payload.pageSize || pageSize),
      total: Number(payload.total || 0),
      pageCount: Number(payload.pageCount || 1),
      startDate: payload.startDate || "",
      endDate: payload.endDate || "",
    }),
  );
}

export function updatePortfolioSnapshot(id, snapshot) {
  return authorizedRequest(`/api/finance/snapshots/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(snapshot),
  }).then((payload) => normalizeSnapshot(payload.snapshot));
}

export function getInsiderTradesFeature({
  year,
  scope = "market",
  search = "",
  date = "",
  page = 1,
  pageSize = 50,
} = {}) {
  const params = new URLSearchParams({
    scope,
    search,
    date,
    page: String(page),
    pageSize: String(pageSize),
  });
  if (year) params.set("year", String(year));
  return authorizedRequest(`/api/finance/insider-trades?${params.toString()}`);
}

export function getLedgerFeature({
  page = 1,
  pageSize = 12,
  search = "",
  sort = "dateDesc",
} = {}) {
  const params = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
    search,
    sort,
  });
  return authorizedRequest(`/api/finance/ledger?${params.toString()}`);
}

export function getHeldStockOptions() {
  return authorizedRequest("/api/finance/assets/held").then((payload) => ({
    assets: payload.assets || [],
  }));
}

export function searchFinanceInstruments(query) {
  const params = new URLSearchParams({ q: query });
  return authorizedRequest(`/api/finance/instruments/search?${params.toString()}`).then((payload) => ({
    instruments: payload.instruments || [],
  }));
}

export function addHolding(holding) {
  return authorizedRequest("/api/finance/holdings", {
    method: "POST",
    body: JSON.stringify(holding),
  });
}

export function sellHolding(id, sale) {
  return authorizedRequest(`/api/finance/holdings/${id}/sell`, {
    method: "POST",
    body: JSON.stringify(sale),
  });
}

export function addDividend(dividend) {
  return authorizedRequest("/api/finance/dividends", {
    method: "POST",
    body: JSON.stringify(dividend),
  });
}

export function updateTransaction(id, transaction) {
  return authorizedRequest(`/api/finance/transactions/${id}`, {
    method: "PATCH",
    body: JSON.stringify(transaction),
  });
}

export function deleteTransaction(id) {
  return authorizedRequest(`/api/finance/transactions/${id}`, {
    method: "DELETE",
  });
}

function normalizeOverview(payload) {
  return {
    currentValue: Number(payload.currentValue || 0),
    investedValue: Number(payload.investedValue || 0),
    totalProfit: Number(payload.totalProfit || 0),
    profitPercent: Number(payload.profitPercent || 0),
    realizedProfit: Number(payload.realizedProfit || 0),
    unrealizedProfit: Number(payload.unrealizedProfit || 0),
    holdingCount: Number(payload.holdingCount || 0),
    soldCount: Number(payload.soldCount || 0),
    refreshedAt: payload.refreshedAt || "",
  };
}

function normalizeSnapshot(snapshot) {
  return {
    ...snapshot,
    currentValue: Number(snapshot.currentValue || 0),
    investedValue: Number(snapshot.investedValue || 0),
    totalProfit: Number(snapshot.totalProfit || 0),
    profitPercent: Number(snapshot.profitPercent || 0),
    realizedProfit: Number(snapshot.realizedProfit || 0),
    unrealizedProfit: Number(snapshot.unrealizedProfit || 0),
    totalCharges: Number(snapshot.totalCharges || 0),
    periodProfit: Number(snapshot.periodProfit || 0),
    periodReturnPercent:
      snapshot.periodReturnPercent == null
        ? null
        : Number(snapshot.periodReturnPercent),
    niftyStartValue:
      snapshot.niftyStartValue == null
        ? null
        : Number(snapshot.niftyStartValue),
    niftyEndValue:
      snapshot.niftyEndValue == null ? null : Number(snapshot.niftyEndValue),
    niftyReturnPercent:
      snapshot.niftyReturnPercent == null
        ? null
        : Number(snapshot.niftyReturnPercent),
    alphaPercent:
      snapshot.alphaPercent == null ? null : Number(snapshot.alphaPercent),
    holdingCount: Number(snapshot.holdingCount || 0),
    soldCount: Number(snapshot.soldCount || 0),
    holdings: snapshot.holdings || [],
    allocation: snapshot.allocation || [],
    sectors: snapshot.sectors || [],
  };
}

function normalizeHolding(holding) {
  return {
    ...holding,
    quantity: Number(holding.quantity || 0),
    soldQuantity: Number(holding.soldQuantity || 0),
    averagePrice: Number(holding.averagePrice || 0),
    averageSellPrice: Number(holding.averageSellPrice || 0),
    sellValue: Number(holding.sellValue || 0),
    soldCost: Number(holding.soldCost || 0),
    currentPrice: Number(holding.currentPrice || holding.lastPrice || 0),
    purchaseDate: holding.purchaseDate || "",
    charges: Number(holding.charges || 0),
    status: holding.status || "open",
    investedValue: Number(holding.investedValue || 0),
    currentValue: Number(holding.currentValue || 0),
    profitLoss: Number(holding.profitLoss || 0),
    profitLossPercent: Number(holding.profitLossPercent || 0),
    realizedProfit: Number(holding.realizedProfit || 0),
    dividends: Number(holding.dividends || 0),
    fees: Number(holding.fees || 0),
  };
}

export function getCurrentUserId() {
  const token = localStorage.getItem("finance_access_token");
  if (!token) return null;
  try {
    const payload = token.split(".")[1];
    const decoded = JSON.parse(
      atob(payload.replace(/-/g, "+").replace(/_/g, "/")),
    );
    return decoded.sub || decoded.actorId || decoded.userId || null;
  } catch {
    return null;
  }
}
