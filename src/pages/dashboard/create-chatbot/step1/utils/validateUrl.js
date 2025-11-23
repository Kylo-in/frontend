// src/pages/dashboard/create-chatbot/step1/utils/validateUrl.js

export const validateUrl = (input) => {
  if (!input || typeof input !== "string") return false;
  const pattern = /^(https?:\/\/)?([\da-z.-]+)\.([a-z.]{2,6})([/\w .-]*)*\/?$/;
  return pattern.test(input.trim());
};