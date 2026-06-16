// src/services/analyticsService.js
// Analytics endpoints — read-only aggregated stats.

import kyloAPI from "./apiClient";

const params = (obj) =>
  Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined && v !== null && v !== ""));

export const fetchAnalyticsSummary = async ({ days = 30, chatbotId } = {}) => {
  const response = await kyloAPI.get("/analytics/summary/", {
    params: params({ days, chatbot_id: chatbotId }),
  });
  return response.data;
};

export const fetchAnalyticsVolume = async ({ days = 30, chatbotId } = {}) => {
  const response = await kyloAPI.get("/analytics/volume/", {
    params: params({ days, chatbot_id: chatbotId }),
  });
  return response.data;
};

export const fetchAnalyticsByBot = async ({ days = 30 } = {}) => {
  const response = await kyloAPI.get("/analytics/by-bot/", {
    params: params({ days }),
  });
  return response.data;
};

export const fetchTopQuestions = async ({ days = 30, limit = 10, chatbotId } = {}) => {
  const response = await kyloAPI.get("/analytics/top-questions/", {
    params: params({ days, limit, chatbot_id: chatbotId }),
  });
  return response.data;
};
