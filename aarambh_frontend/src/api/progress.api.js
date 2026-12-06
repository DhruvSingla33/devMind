import apiClient from './client';

// All of the signed-in user's model/lab progress (used to seed labs on any device).
export const getAllProgress = () =>
  apiClient.get('/progress').then((res) => res.data.data);

// One model's saved progress, or null if never played.
export const getProgress = (modelId) =>
  apiClient.get(`/progress/${modelId}`).then((res) => res.data.data);

// Upsert one model's progress. payload: { data, stars, bestScore, completedCount, streak }.
// Summary numbers are merged monotonically server-side (they never decrease).
export const saveProgress = (modelId, payload) =>
  apiClient.put(`/progress/${modelId}`, payload).then((res) => res.data.data);
