/**
 * AI 辅助诊断建议接口 - 调用 DeepSeek API
 */
const express = require('express');
const axios = require('axios');
const { requireAuth, requireDoctor } = require('../middleware/auth');
const { query } = require('../db');

const router = express.Router();
const DEEPSEEK_URL = 'https://api.deepseek.com/v1/chat/completions';
const MESSAGE_LIMIT = 10;

// 简单限流：同一医生+订单 1 分钟内最多 3 次
const rateLimitMap = new Map();
const RATE_WINDOW_MS = 60 * 1000;
const RATE_MAX = 3;

function checkRateLimit(doctorId, orderId) {
  const key = `${doctorId}:${orderId}`;
  const now = Date.now();
  let list = rateLimitMap.get(key) || [];
  list = list.filter((t) => now - t < RATE_WINDOW_MS);
  if (list.length >= RATE_MAX) return false;
  list.push(now);
  rateLimitMap.set(key, list);
  return true;
}

const SYSTEM_PROMPT = `你是一名辅助医生在线问诊的 AI 助手。你的职责是：
1. 根据患者病情描述和医患沟通记录，生成结构化的诊断参考建议；
2. 输出仅供医生参考，不得替代医生判断；
3. 不给出明确的医学结论，不推荐具体药品名称；
4. 若信息不足，可提示需要进一步询问患者；
5. 若有疑似急症或严重情况，可建议线下就诊。

请用简洁、专业的语言，按以下 JSON 格式输出（确保为合法 JSON）：
{
  "diagnosis_hint": "诊断思路或可能的考虑方向",
  "medication_hint": "用药或检查建议（通用描述）",
  "lifestyle_hint": "生活方式或注意事项建议",
  "summary": "简短总结（可选）"
}`;

function buildUserPrompt(order, messages) {
  const lines = ['【患者病情】'];
  lines.push(`- 主要症状：${order.main_symptom || '未描述'}`);
  if (order.symptom_duration) lines.push(`- 持续时间：${order.symptom_duration}`);
  if (order.symptom_severity != null) lines.push(`- 严重程度：${order.symptom_severity} 分`);
  lines.push(`- 是否有诱因：${order.has_trigger === 1 ? '是' : order.has_trigger === 0 ? '否' : '未说明'}`);
  lines.push(`- 是否已用药：${order.has_medication === 1 ? '是' : order.has_medication === 0 ? '否' : '未说明'}`);
  if (order.symptom_note) lines.push(`- 补充描述：${order.symptom_note}`);

  lines.push('\n【医患沟通记录】（最近 ' + MESSAGE_LIMIT + ' 条）');
  const textMessages = (messages || []).filter((m) => m.content_type === 'text').slice(-MESSAGE_LIMIT);
  if (textMessages.length === 0) {
    lines.push('- 暂无沟通记录');
  } else {
    textMessages.forEach((m) => {
      const role = m.sender_role === 'patient' ? '患者' : '医生';
      lines.push(`- ${role}：${m.content}`);
    });
  }
  return lines.join('\n');
}

function parseAiResponse(content) {
  const result = { suggestion: '', diagnosisHint: '', medicationHint: '', lifestyleHint: '' };
  if (!content || typeof content !== 'string') return result;

  result.suggestion = content.trim();
  try {
    let jsonStr = content.trim();
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (jsonMatch) jsonStr = jsonMatch[0];
    const obj = JSON.parse(jsonStr);
    result.diagnosisHint = obj.diagnosis_hint || obj.diagnosisHint || '';
    result.medicationHint = obj.medication_hint || obj.medicationHint || '';
    result.lifestyleHint = obj.lifestyle_hint || obj.lifestyleHint || '';
    result.summary = obj.summary || '';
  } catch {
    // 解析失败时保留整段为 suggestion
  }
  return result;
}

router.post('/suggest', requireAuth, requireDoctor, async (req, res) => {
  const { orderId } = req.body;
  const id = orderId != null ? parseInt(orderId, 10) : null;
  if (!id || Number.isNaN(id)) {
    return res.status(400).json({ message: '请提供有效订单 ID' });
  }

  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) {
    return res.status(503).json({ message: 'AI 服务未配置，请联系管理员' });
  }

  if (!checkRateLimit(req.user.id, id)) {
    return res.status(429).json({ message: '调用过于频繁，请 1 分钟后再试' });
  }

  try {
    const orderRows = await query('SELECT * FROM consultations WHERE id = ?', [id]);
    const order = orderRows[0];
    if (!order) return res.status(404).json({ message: '订单不存在' });
    if (order.status !== 'in_progress' && order.status !== 'pending') {
      return res.status(400).json({ message: '仅对进行中或待接诊订单可获取 AI 建议' });
    }
    if (order.doctor_id != null && order.doctor_id !== req.user.id) {
      return res.status(403).json({ message: '仅该订单的接诊医生可获取 AI 建议' });
    }

    const msgRows = await query(
      'SELECT sender_role, content_type, content FROM consultation_messages WHERE order_id = ? ORDER BY created_at ASC',
      [id]
    );
    const userContent = buildUserPrompt(order, msgRows);

    const resp = await axios.post(
      DEEPSEEK_URL,
      {
        model: 'deepseek-chat',
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: userContent }
        ],
        temperature: 0.6,
        max_tokens: 1024,
        stream: false
      },
      {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`
        },
        timeout: 30000
      }
    );

    const content = resp.data?.choices?.[0]?.message?.content;
    const parsed = parseAiResponse(content);
    return res.json(parsed);
  } catch (err) {
    if (axios.isAxiosError(err)) {
      const status = err.response?.status;
      const data = err.response?.data;
      const msg = data?.error?.message || data?.message;
      if (status === 401) return res.status(503).json({ message: 'AI 服务认证失败，请联系管理员' });
      if (status === 429) return res.status(503).json({ message: 'AI 服务调用受限，请稍后重试' });
      if (status && status >= 400) {
        return res.status(503).json({ message: msg || 'AI 服务暂时不可用，请稍后重试' });
      }
      if (err.code === 'ECONNABORTED') {
        return res.status(504).json({ message: 'AI 服务响应超时，请稍后重试' });
      }
    }
    console.error('AI suggest err:', err.message);
    return res.status(500).json({ message: '获取 AI 建议失败，请稍后重试' });
  }
});

module.exports = router;
