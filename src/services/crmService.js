// src/services/crmService.js
// CRM integrations (account-level). Keys are write-only: sent on connect,
// never returned by the API.
import kyloAPI from "./apiClient";

// { leadsquared: { connected, connected_by_email?, region_host?, last_push_at?,
//                  stats? {total_synced, this_week, failed}, region_hosts? } }
export const getIntegrations = async () => {
  const r = await kyloAPI.get("/crm/integrations/");
  return r.data;
};

export const connectLeadSquared = async ({ accessKey, secretKey, regionHost }) => {
  const r = await kyloAPI.post("/crm/leadsquared/connect/", {
    access_key: accessKey,
    secret_key: secretKey,
    region_host: regionHost,
  });
  return r.data;
};

export const disconnectLeadSquared = async () => {
  const r = await kyloAPI.post("/crm/leadsquared/disconnect/");
  return r.data;
};
