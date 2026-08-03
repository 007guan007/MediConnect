import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getOrder, getMessages, sendMessage, updateOrder, uploadConsultationFile, getAgoraToken } from '../../api/consultation';
import AgoraCallView from '../../components/AgoraCallView';
import { getAiSuggestion } from '../../api/ai';
import { CONSULT_STATUS, CONSULT_TYPE } from '../../utils/constants';
import { formatShortDateTime } from '../../utils/format';
import { getStoredUser } from '../../utils/user';
import '../../styles/Consultation.css';

function MsgContent({ msg }) {
  if (msg.content_type === 'image') {
    return (
      <div className="bubble bubble-media">
        <a href={msg.content} target="_blank" rel="noopener noreferrer">
          <img src={msg.content} alt="问诊图片" />
        </a>
      </div>
    );
  }
  if (msg.content_type === 'video') {
    return (
      <div className="bubble bubble-media">
        <video src={msg.content} controls playsInline style={{ maxWidth: '100%', maxHeight: 240 }} />
      </div>
    );
  }
  return <div className="bubble">{msg.content}</div>;
}

function msgAlignClass(senderRole) {
  return senderRole === 'doctor' ? 'self' : 'other';
}

function ConsultationRoom() {
  const { orderId } = useParams();
  const [order, setOrder] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [diagnosisForm, setDiagnosisForm] = useState({
    diagnosis: '',
    medication_advice: '',
    lifestyle_advice: '',
    need_offline: 0
  });
  const [loading, setLoading] = useState(true);
  const [sendLoading, setSendLoading] = useState(false);
  const [uploadLoading, setUploadLoading] = useState(false);
  const [finishLoading, setFinishLoading] = useState(false);
  const [error, setError] = useState('');
  const [aiSuggestion, setAiSuggestion] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [agoraParams, setAgoraParams] = useState(null);
  const [joining, setJoining] = useState(false);
  const chatEndRef = useRef(null);
  const pollRef = useRef(null);
  const fileInputRef = useRef(null);
  const displayName = getStoredUser()?.name || '医生';

  const loadOrder = () => getOrder(orderId).then(setOrder).catch((e) => setError(e.message));
  const loadMessages = () => getMessages(orderId).then(setMessages).catch(() => {});

  useEffect(() => {
    loadOrder().finally(() => setLoading(false));
  }, [orderId]);

  useEffect(() => {
    if (!order || order.status === 'rejected') return;
    loadMessages();
    if (order.status === 'in_progress' || order.status === 'pending') {
      pollRef.current = setInterval(() => {
        loadOrder();
        loadMessages();
      }, 3000);
    }
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [orderId, order?.status]);

  useEffect(() => {
    if (order?.diagnosis) setDiagnosisForm((prev) => ({ ...prev, diagnosis: order.diagnosis }));
    if (order?.medication_advice) setDiagnosisForm((prev) => ({ ...prev, medication_advice: order.medication_advice }));
    if (order?.lifestyle_advice) setDiagnosisForm((prev) => ({ ...prev, lifestyle_advice: order.lifestyle_advice }));
    if (order?.need_offline !== undefined) setDiagnosisForm((prev) => ({ ...prev, need_offline: order.need_offline ? 1 : 0 }));
  }, [order?.id, order?.diagnosis, order?.medication_advice, order?.lifestyle_advice, order?.need_offline]);

  // 不再自动滚动到底部，避免干扰医生查看患者信息或填写诊断
  // useEffect(() => {
  //   chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  // }, [messages]);

  const handleAccept = () => {
    updateOrder(orderId, { status: 'in_progress' })
      .then(() => loadOrder())
      .catch((e) => setError(e.message));
  };

  const handleReject = () => {
    const reason = window.prompt('请填写拒绝原因：');
    if (reason == null) return;
    updateOrder(orderId, { status: 'rejected', reject_reason: reason.trim() })
      .then(() => loadOrder())
      .catch((e) => setError(e.message));
  };

  const handleSend = () => {
    const text = input.trim();
    if (!text || order?.status !== 'in_progress' || sendLoading) return;
    if (text.length > 500) {
      setError('单条消息不超过 500 字');
      return;
    }
    setError('');
    setSendLoading(true);
    sendMessage(orderId, text, 'text')
      .then((msg) => {
        setMessages((prev) => [...prev, msg]);
        setInput('');
      })
      .catch((e) => setError(e.message))
      .finally(() => setSendLoading(false));
  };

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file || order?.status !== 'in_progress' || uploadLoading) return;
    const isImg = /^image\//.test(file.type);
    const isVid = /^video\//.test(file.type);
    if (!isImg && !isVid) {
      setError('仅支持图片(jpg/png/gif/webp)或视频(mp4/webm)');
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      setError('文件大小不超过 50MB');
      return;
    }
    setError('');
    setUploadLoading(true);
    e.target.value = '';
    try {
      const url = await uploadConsultationFile(orderId, file);
      const contentType = isImg ? 'image' : 'video';
      const msg = await sendMessage(orderId, url, contentType);
      setMessages((prev) => [...prev, msg]);
    } catch (err) {
      setError(err.message || '上传失败');
    } finally {
      setUploadLoading(false);
    }
  };

  const handleGetAiSuggestion = () => {
    if (!orderId || aiLoading || (order?.status !== 'in_progress' && order?.status !== 'pending')) return;
    setAiError('');
    setAiLoading(true);
    getAiSuggestion(parseInt(orderId, 10))
      .then((data) => setAiSuggestion(data))
      .catch((e) => setAiError(e.message || '获取失败'))
      .finally(() => setAiLoading(false));
  };

  const fillDiagnosis = () => {
    if (aiSuggestion?.diagnosisHint) {
      setDiagnosisForm((prev) => ({ ...prev, diagnosis: prev.diagnosis + (prev.diagnosis ? '\n' : '') + aiSuggestion.diagnosisHint }));
    }
  };
  const fillMedication = () => {
    if (aiSuggestion?.medicationHint) {
      setDiagnosisForm((prev) => ({ ...prev, medication_advice: prev.medication_advice + (prev.medication_advice ? '\n' : '') + aiSuggestion.medicationHint }));
    }
  };
  const fillLifestyle = () => {
    if (aiSuggestion?.lifestyleHint) {
      setDiagnosisForm((prev) => ({ ...prev, lifestyle_advice: prev.lifestyle_advice + (prev.lifestyle_advice ? '\n' : '') + aiSuggestion.lifestyleHint }));
    }
  };

  const handleFinish = () => {
    if (!order || order.status !== 'in_progress') return;
    if (!diagnosisForm.diagnosis.trim()) {
      setError('请填写初步诊断结论');
      return;
    }
    setError('');
    setFinishLoading(true);
    updateOrder(orderId, {
      status: 'finished',
      diagnosis: diagnosisForm.diagnosis.trim(),
      medication_advice: diagnosisForm.medication_advice.trim() || null,
      lifestyle_advice: diagnosisForm.lifestyle_advice.trim() || null,
      need_offline: diagnosisForm.need_offline ? 1 : 0
    })
      .then(() => loadOrder())
      .catch((e) => setError(e.message))
      .finally(() => setFinishLoading(false));
  };

  if (loading) {
    return (
      <div className="consultation-wrap">
        <div className="consultation-main" style={{ flex: 1 }}>
          <p>加载中…</p>
        </div>
      </div>
    );
  }
  if (error && !order) {
    return (
      <div className="consultation-wrap">
        <div className="consultation-main" style={{ flex: 1 }}>
          <p style={{ color: '#ff4d4f' }}>{error}</p>
          <Link to="/doctor/consultation">返回问诊列表</Link>
        </div>
      </div>
    );
  }

  const isPending = order?.status === 'pending';
  const isInProgress = order?.status === 'in_progress';
  const isFinished = order?.status === 'finished';
  const isRejected = order?.status === 'rejected';

  return (
    <div className="consultation-wrap">
      <aside className="consultation-side">
        <p style={{ margin: 0, fontSize: 14 }}>
          <Link to="/doctor/consultation" style={{ color: '#1890ff' }}>← 返回问诊列表</Link>
        </p>
        <h3 style={{ margin: '24px 0 8px', fontSize: 14 }}>诊疗辅助区</h3>
        {(isInProgress || isPending) && (
          <button
            type="button"
            onClick={handleGetAiSuggestion}
            disabled={aiLoading}
            style={{
              marginBottom: 12,
              padding: '8px 16px',
              background: aiLoading ? '#d9d9d9' : '#1890ff',
              color: '#fff',
              border: 'none',
              borderRadius: 6,
              cursor: aiLoading ? 'not-allowed' : 'pointer',
              fontSize: 13
            }}
          >
            {aiLoading ? '正在生成建议…' : '获取 AI 建议'}
          </button>
        )}
        {aiError && (
          <div style={{ marginBottom: 12 }}>
            <p style={{ margin: '0 0 8px', fontSize: 13, color: '#ff4d4f' }}>{aiError}</p>
            <button
              type="button"
              onClick={handleGetAiSuggestion}
              disabled={aiLoading}
              style={{ padding: '4px 12px', fontSize: 12, cursor: 'pointer' }}
            >
              重试
            </button>
          </div>
        )}
        {aiSuggestion && (aiSuggestion.diagnosisHint || aiSuggestion.medicationHint || aiSuggestion.lifestyleHint || aiSuggestion.suggestion) && (
          <div style={{ fontSize: 13, marginTop: 12 }}>
            <p style={{ margin: '0 0 8px', color: '#8c8c8c', fontWeight: 500 }}>AI 辅助建议，仅供参考</p>
            {aiSuggestion.diagnosisHint && (
              <div style={{ marginBottom: 12 }}>
                <strong>诊断思路：</strong>
                <p style={{ margin: '4px 0 6px', whiteSpace: 'pre-wrap' }}>{aiSuggestion.diagnosisHint}</p>
                <button type="button" onClick={fillDiagnosis} style={{ padding: '4px 10px', fontSize: 12 }}>填入诊断</button>
              </div>
            )}
            {aiSuggestion.medicationHint && (
              <div style={{ marginBottom: 12 }}>
                <strong>用药建议：</strong>
                <p style={{ margin: '4px 0 6px', whiteSpace: 'pre-wrap' }}>{aiSuggestion.medicationHint}</p>
                <button type="button" onClick={fillMedication} style={{ padding: '4px 10px', fontSize: 12 }}>填入用药建议</button>
              </div>
            )}
            {aiSuggestion.lifestyleHint && (
              <div style={{ marginBottom: 12 }}>
                <strong>生活建议：</strong>
                <p style={{ margin: '4px 0 6px', whiteSpace: 'pre-wrap' }}>{aiSuggestion.lifestyleHint}</p>
                <button type="button" onClick={fillLifestyle} style={{ padding: '4px 10px', fontSize: 12 }}>填入生活方式建议</button>
              </div>
            )}
            {aiSuggestion.suggestion && !aiSuggestion.diagnosisHint && !aiSuggestion.medicationHint && !aiSuggestion.lifestyleHint && (
              <p style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{aiSuggestion.suggestion}</p>
            )}
          </div>
        )}
      </aside>
      <div className="consultation-main" style={{ flex: 1 }}>
        <div className="consultation-status-bar">
          <span className="consultation-status">问诊 #{order?.id}</span>
          <span className={`consultation-status status-${order?.status}`}>
            {order && CONSULT_STATUS[order.status]}
          </span>
          <span style={{ fontSize: 13, color: '#595959' }}>
            {CONSULT_TYPE[order?.consultation_type] || order?.consultation_type}
          </span>
        </div>

        {/* 患者病情信息 */}
        <h3 style={{ margin: '0 0 12px', fontSize: 16 }}>患者病情</h3>
        <div className="result-block" style={{ marginBottom: 16 }}>
          <h3>主要症状</h3>
          <p>{order?.main_symptom || '—'}</p>
        </div>
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginBottom: 16 }}>
          {order?.symptom_duration && (
            <div className="result-block" style={{ flex: '1 1 200px' }}>
              <h3>持续时间</h3>
              <p>{order.symptom_duration}</p>
            </div>
          )}
          {order?.symptom_severity != null && (
            <div className="result-block" style={{ flex: '1 1 120px' }}>
              <h3>严重程度</h3>
              <p>{order.symptom_severity} 分</p>
            </div>
          )}
        </div>
        {order?.symptom_note && (
          <div className="result-block" style={{ marginBottom: 16 }}>
            <h3>补充描述</h3>
            <p>{order.symptom_note}</p>
          </div>
        )}

        {isPending && (
          <div style={{ marginTop: 24, display: 'flex', gap: 12 }}>
            <button
              type="button"
              onClick={handleAccept}
              style={{
                padding: '10px 24px',
                background: '#1890ff',
                color: '#fff',
                border: 'none',
                borderRadius: 8,
                cursor: 'pointer',
                fontSize: 14
              }}
            >
              接诊
            </button>
            <button
              type="button"
              onClick={handleReject}
              style={{
                padding: '10px 24px',
                background: '#fff',
                color: '#ff4d4f',
                border: '1px solid #ff4d4f',
                borderRadius: 8,
                cursor: 'pointer',
                fontSize: 14
              }}
            >
              拒绝
            </button>
          </div>
        )}

        {isInProgress && (
          <div style={{ marginBottom: 16 }}>
            <button
              type="button"
              onClick={handleReject}
              style={{
                padding: '6px 12px',
                background: 'transparent',
                color: '#ff4d4f',
                border: '1px solid #ff4d4f',
                borderRadius: 6,
                cursor: 'pointer',
                fontSize: 13
              }}
            >
              拒绝该问诊
            </button>
          </div>
        )}

        {/* 语音/视频功能已移除 */}
        {isInProgress && (
          <div style={{ marginBottom: 12 }}>
            {!agoraParams ? (
              <button type="button" onClick={async () => {
                if (joining) return;
                setJoining(true);
                try {
                  const data = await getAgoraToken(orderId);
                  setAgoraParams(data);
                } catch (e) {
                  setError(e.message || '获取通话参数失败');
                } finally { setJoining(false); }
              }}>
                {joining ? '正在加入…' : '加入语音/视频通话'}
              </button>
            ) : (
              <AgoraCallView
                appId={agoraParams.appId}
                token={agoraParams.token}
                channel={agoraParams.channel}
                uid={agoraParams.uid}
                onLeave={() => setAgoraParams(null)}
              />
            )}
          </div>
        )}

        {(isInProgress || isFinished) && (
          <>
            <h3 style={{ margin: '24px 0 12px', fontSize: 16 }}>沟通记录</h3>
            <div className="chat-area" style={{ minHeight: 200 }}>
              {messages.map((msg) => (
                <div key={msg.id} className={`chat-msg ${msgAlignClass(msg.sender_role)}`}>
                  <div>
                    <MsgContent msg={msg} />
                    <div className="time">{formatShortDateTime(msg.created_at)}</div>
                  </div>
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>

            {isInProgress && (
              <>
                {error && <p style={{ margin: '0 0 8px', fontSize: 14, color: '#ff4d4f' }}>{error}</p>}
                <div className="chat-input-wrap" style={{ marginBottom: 24 }}>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/gif,image/webp,video/mp4,video/webm,video/quicktime"
                    style={{ display: 'none' }}
                    onChange={handleFileSelect}
                  />
                  <button
                    type="button"
                    className="chat-upload-btn"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadLoading || sendLoading}
                    title="上传图片或视频"
                  >
                    {uploadLoading ? '上传中…' : '📎 图片/视频'}
                  </button>
                  <textarea
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="输入回复（单条不超过 500 字）"
                    maxLength={500}
                    onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), handleSend())}
                  />
                  <button type="button" onClick={handleSend} disabled={sendLoading || !input.trim()}>
                    {sendLoading ? '发送中…' : '发送'}
                  </button>
                </div>
              </>
            )}

            <h3 style={{ margin: '0 0 12px', fontSize: 16 }}>诊断与结束</h3>
            {isInProgress ? (
              <div className="consult-form" style={{ marginBottom: 24 }}>
                <div className="form-row">
                  <label>初步诊断结论 <span className="required">*</span></label>
                  <textarea
                    value={diagnosisForm.diagnosis}
                    onChange={(e) => setDiagnosisForm((prev) => ({ ...prev, diagnosis: e.target.value }))}
                    placeholder="请填写初步诊断结论"
                    rows={3}
                    style={{ maxWidth: '100%' }}
                  />
                </div>
                <div className="form-row">
                  <label>用药建议（可选）</label>
                  <textarea
                    value={diagnosisForm.medication_advice}
                    onChange={(e) => setDiagnosisForm((prev) => ({ ...prev, medication_advice: e.target.value }))}
                    placeholder="用药建议"
                    rows={2}
                    style={{ maxWidth: '100%' }}
                  />
                </div>
                <div className="form-row">
                  <label>注意事项 / 生活方式建议（可选）</label>
                  <textarea
                    value={diagnosisForm.lifestyle_advice}
                    onChange={(e) => setDiagnosisForm((prev) => ({ ...prev, lifestyle_advice: e.target.value }))}
                    placeholder="注意事项或生活方式建议"
                    rows={2}
                    style={{ maxWidth: '100%' }}
                  />
                </div>
                <div className="form-row">
                  <label>
                    <input
                      type="checkbox"
                      checked={!!diagnosisForm.need_offline}
                      onChange={(e) => setDiagnosisForm((prev) => ({ ...prev, need_offline: e.target.checked ? 1 : 0 }))}
                    />
                    {' '}建议线下就诊
                  </label>
                </div>
                <div className="form-row">
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={handleFinish}
                    disabled={finishLoading || !diagnosisForm.diagnosis.trim()}
                  >
                    {finishLoading ? '提交中…' : '提交诊断并结束问诊'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="result-block">
                <h3>诊断建议</h3>
                <p>{order?.diagnosis || '—'}</p>
                {order?.medication_advice && (
                  <>
                    <h3 style={{ marginTop: 12 }}>用药建议</h3>
                    <p>{order.medication_advice}</p>
                  </>
                )}
                {order?.lifestyle_advice && (
                  <>
                    <h3 style={{ marginTop: 12 }}>注意事项</h3>
                    <p>{order.lifestyle_advice}</p>
                  </>
                )}
                {order?.need_offline === 1 && (
                  <p style={{ marginTop: 12, color: '#faad14' }}>已建议患者线下就诊。</p>
                )}
              </div>
            )}
          </>
        )}

        {isRejected && (
          <div className="result-block">
            <p>该问诊已拒绝。</p>
            {order?.reject_reason && <p style={{ marginTop: 8, color: '#595959' }}>原因：{order.reject_reason}</p>}
          </div>
        )}
      </div>
    </div>
  );
}

export default ConsultationRoom;
