import request from '../utils/request';

export async function getAiSuggestion(orderId) {
  const { data } = await request.post('/api/ai/suggest', { orderId });
  return data;
}
