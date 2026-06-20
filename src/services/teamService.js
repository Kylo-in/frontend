// src/services/teamService.js
//
// Team / multi-user account management.
//
// GET /users/team/ → {
//   role, team_role, can_create, can_edit, can_delete,   // caller's own access
//   can_manage,                                          // may invite/edit/remove
//   plan_name,
//   seats: { used, limit },                              // limit -1 = unlimited
//   owner_email,
//   members: [{
//     id,            // "owner" for the owner row, else TeamMembership id (int)
//     name, email, role,                                 // owner|admin|editor|viewer
//     is_you, locked,
//     last_active,   // ISO string or null
//     perms: { create, edit, delete },
//     is_custom,     // perms diverge from the role default
//   }]
// }
//
// Inviting (Team roadmap Epic 2 & 3):
//   • An existing Kylo user is added immediately (201 → member row).
//   • A new email gets a tokenised invite (201 → { pending: true, invite }).
//     The roster GET returns these under `pending: [{ id, email, role, perms,
//     is_custom, status: "pending"|"expired", created_at, expires_at }]`.
//   • Inviting an email that already has a live invite → 409 with
//     { code: "already_invited", invite_id } so the UI can offer "resend".
import kyloAPI from "@/services/apiClient";

export const getTeam = async () => {
  const { data } = await kyloAPI.get("/users/team/");
  return data;
};

// payload: { email, role, can_create?, can_edit?, can_delete? }
// role pre-fills permissions server-side; explicit can_* override them.
export const addTeamMember = async (payload) => {
  const { data } = await kyloAPI.post("/users/team/", payload);
  return data;
};

// patch: { role?, can_create?, can_edit?, can_delete? }
// Sending `role` resets create/edit/delete to that role's defaults.
export const updateTeamMember = async (id, patch) => {
  const { data } = await kyloAPI.patch(`/users/team/${id}/`, patch);
  return data;
};

export const removeTeamMember = async (id) => {
  await kyloAPI.delete(`/users/team/${id}/`);
};

// ── Pending invites (owner/admin side) ──────────────────────────────────────
// Resend refreshes the token + expiry and re-sends the email (Epic 2.6).
export const resendInvite = async (id) => {
  const { data } = await kyloAPI.post(`/users/team/invites/${id}/resend/`);
  return data;
};

// Revoke cancels a pending invite, frees the seat, kills the link (Epic 2.7).
export const revokeInvite = async (id) => {
  await kyloAPI.delete(`/users/team/invites/${id}/`);
};

// ── Invitee side (Epic 3) ───────────────────────────────────────────────────
// Public lookup for the accept screen. Returns { state, email, workspace_name,
// role, role_label, inviter_name, has_account }. state ∈
// valid|expired|revoked|accepted|declined|invalid.
export const getInvite = async (token) => {
  const { data } = await kyloAPI.get("/auth/invite/", { params: { token } });
  return data;
};

// Logged-in existing user accepts (Epic 3.2).
export const acceptInvite = async (token) => {
  const { data } = await kyloAPI.post("/users/invite/accept/", { token });
  return data;
};

// Public decline (Epic 3.3).
export const declineInvite = async (token) => {
  const { data } = await kyloAPI.post("/auth/invite/decline/", { token });
  return data;
};

// ── Workspaces (Phase 1, Epic 4) ────────────────────────────────────────────
// GET → { workspaces: [{ id, name, slug, role, plan, is_active, membership_id }], active_id }
export const getWorkspaces = async () => {
  const { data } = await kyloAPI.get("/users/workspaces/");
  return data;
};

// Set the active workspace. Returns { detail, active:{id,name,plan}, permissions }.
export const switchWorkspace = async (organizationId) => {
  const { data } = await kyloAPI.post("/users/workspaces/switch/", { organization_id: organizationId });
  return data;
};
