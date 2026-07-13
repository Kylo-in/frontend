// src/services/catalogService.js
//
// Workspace catalogs for the "Suggest from catalog" skill.
// Maps the API's snake_case to the camelCase shapes the components use —
// the payload contract lives in backend/apps/catalog/services.py.
import kyloAPI from "./apiClient";

const toField = (f) => ({
  id: f.id,
  name: f.name,
  desc: f.desc,
  type: f.type,
  options: f.options || [],
  filterable: f.filterable,
  showOnCard: f.show_on_card,
  unit: f.unit || {},          // {symbol, position} for range fields
});

const toCatalog = (c) => ({
  id: c.id,
  name: c.name,
  templateId: c.template_id,
  usedBy: c.used_by ?? 0,
  fields: (c.fields || []).map(toField),
  items: c.items || [],           // {id, sku, color, active, values}
  slots: c.card_slots || {},
});

const fromFieldDef = (def) => ({
  name: def.name,
  desc: def.desc,
  type: def.type,
  options: def.options || [],
  filterable: def.filterable,
  show_on_card: def.showOnCard,
  unit: def.unit || {},
});

export const listCatalogs = async () => {
  const r = await kyloAPI.get("/catalog/");
  return (r.data?.catalogs || []).map(toCatalog);
};

export const createCatalog = async (name, templateId) => {
  const r = await kyloAPI.post("/catalog/", { name, template_id: templateId });
  return toCatalog(r.data);
};

export const deleteCatalog = async (catalogId) => {
  await kyloAPI.delete(`/catalog/${catalogId}/`);
};

export const renameCatalog = async (catalogId, name) => {
  const r = await kyloAPI.patch(`/catalog/${catalogId}/`, { name });
  return toCatalog(r.data);
};

export const updateSlots = async (catalogId, slots) => {
  const r = await kyloAPI.patch(`/catalog/${catalogId}/`, { card_slots: slots });
  return toCatalog(r.data);
};

// Destructive: clears fields + items, reseeds from the template.
export const switchTemplate = async (catalogId, templateId) => {
  const r = await kyloAPI.patch(`/catalog/${catalogId}/`, {
    template_id: templateId, reset: true,
  });
  return toCatalog(r.data);
};

export const createField = async (catalogId, def) => {
  const r = await kyloAPI.post(`/catalog/${catalogId}/fields/`, fromFieldDef(def));
  return toField(r.data);
};

export const patchField = async (catalogId, fieldId, patch) => {
  const body = {};
  if ("name" in patch) body.name = patch.name;
  if ("desc" in patch) body.desc = patch.desc;
  if ("type" in patch) body.type = patch.type;
  if ("options" in patch) body.options = patch.options;
  if ("filterable" in patch) body.filterable = patch.filterable;
  if ("showOnCard" in patch) body.show_on_card = patch.showOnCard;
  if ("unit" in patch) body.unit = patch.unit || {};
  const r = await kyloAPI.patch(`/catalog/${catalogId}/fields/${fieldId}/`, body);
  return toField(r.data);
};

export const deleteField = async (catalogId, fieldId) => {
  await kyloAPI.delete(`/catalog/${catalogId}/fields/${fieldId}/`);
};

export const createItem = async (catalogId, { values, color, active = true }) => {
  const r = await kyloAPI.post(`/catalog/${catalogId}/items/`, { values, color, active });
  return r.data;
};

export const patchItem = async (catalogId, itemId, patch) => {
  const r = await kyloAPI.patch(`/catalog/${catalogId}/items/${itemId}/`, patch);
  return r.data;
};

export const deleteItem = async (catalogId, itemId) => {
  await kyloAPI.delete(`/catalog/${catalogId}/items/${itemId}/`);
};

// Bulk delete: pass { ids: [...] } for a selection, or { all: true } to clear
// the whole catalog. One request instead of N.
export const bulkDeleteItems = async (catalogId, { ids = null, all = false } = {}) => {
  await kyloAPI.delete(`/catalog/${catalogId}/items/`, { data: all ? { all: true } : { ids } });
};

// Bulk upsert (CSV / AI import). rows: [{sku?, values: {fieldKey: value}}]
// Returns {created, updated, skipped, errors, catalog} — catalog is the
// fresh full payload (items + fields, since imports can grow choice options).
export const importItems = async (catalogId, rows) => {
  const r = await kyloAPI.post(`/catalog/${catalogId}/import/`, { rows });
  return { ...r.data, catalog: toCatalog(r.data.catalog) };
};
