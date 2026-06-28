// src/services/leadsService.js
// Account-wide leads — list, stats, delete, CSV export.

import kyloAPI from "./apiClient";

// Paginated, filtered list. Returns the DRF page: { count, next, previous, results }.
// Params: source, agent (chatbot id), window (d1|d7|d30), search, ordering (oldest), page, page_size.
export const fetchLeads = async (params = {}) => {
  const { data } = await kyloAPI.get("/flows/leads/", { params });
  return data;
};

// Headline counts + deltas + top source + agents (for the filter dropdown).
export const fetchLeadStats = async () => {
  const { data } = await kyloAPI.get("/flows/leads/stats/");
  return data;
};

export const deleteLead = async (id) => {
  const { data } = await kyloAPI.delete(`/flows/leads/${id}/`);
  return data;
};

// CSV of all matching leads. Fetched as a blob (so the JWT auth header rides
// along — a plain <a download> link wouldn't be authenticated) then downloaded.
export const downloadLeadsCsv = async (params = {}) => {
  const resp = await kyloAPI.get("/flows/leads/export/", { params, responseType: "blob" });
  const url = URL.createObjectURL(new Blob([resp.data], { type: "text/csv;charset=utf-8;" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "kylo-leads.csv";
  a.click();
  URL.revokeObjectURL(url);
};
