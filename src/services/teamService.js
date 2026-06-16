// src/services/teamService.js
//
// Team / multi-user account management. The owner adds existing Kylo users by
// email and sets per-member chatbot permissions (create / edit / delete).
import kyloAPI from "@/services/apiClient";

// { role, can_create, can_edit, can_delete, members?: [...], owner_email? }
export const getTeam = async () => {
  const { data } = await kyloAPI.get("/users/team/");
  return data;
};

// payload: { email, can_create, can_edit, can_delete }
export const addTeamMember = async (payload) => {
  const { data } = await kyloAPI.post("/users/team/", payload);
  return data;
};

// perms: any subset of { can_create, can_edit, can_delete }
export const updateTeamMember = async (id, perms) => {
  const { data } = await kyloAPI.patch(`/users/team/${id}/`, perms);
  return data;
};

export const removeTeamMember = async (id) => {
  await kyloAPI.delete(`/users/team/${id}/`);
};
