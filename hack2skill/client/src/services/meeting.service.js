import api from './api';

export const createVideoSession = async (swapId) => {
  const response = await api.post(`/swaps/${swapId}/video-session`);
  return response.data.data;
};

export const getSwap = async (swapId) => {
  const response = await api.get(`/swaps/${swapId}`);
  return response.data.data.swap;
};
