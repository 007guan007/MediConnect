import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getOrder, getMessages, sendMessage, uploadConsultationFile, getAgoraToken } from '../../api/consultation';
import AgoraCallView from '../../components/AgoraCallView';
import { CONSULT_STATUS } from '../../utils/constants';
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
  return senderRole === 'patient' ? 'self' : 'other';
}

function ConsultationRoom() {
  const { orderId } = useParams();
  const [order, setOrder] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [sendLoading, setSendLoading] = useState(false);
  const [uploadLoading, setUploadLoading] = useState(false);
  const [error, setError] = useState('');
  const [agoraParams, setAgoraParams] = useState(null);
  const [joining, setJoining] = useState(false);
  const chatEndRef = useRef(null);
  const pollRef = useRef(null);
  const fileInputRef = useRef(null);
  const displayName = getStoredUser()?.name || '患者';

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

  // 不再自动滚动到底部，避免干扰患者查看历史记录
  // useEffect(() => {
  //   chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  // }, [messages]);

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
          <Link to="/patient/consultation">返回问诊列表</Link>
        </div>
      </div>
    );
  }

  const isFinished = order?.status === 'finished';
  const isRejected = order?.status === 'rejected';
  const isPending = order?.status === 'pending';
  const isInProgress = order?.status === 'in_progress';

  return (
    <div className="consultation-wrap">
      <aside className="consultation-side">
        <p style={{ margin: 0, fontSize: 14 }}>
          <Link to="/patient/consultation" style={{ color: '#1890ff' }}>← 返回问诊列表</Link>
        </p>
        <h3 style={{ margin: '24px 0 8px', fontSize: 14 }}>当前问诊</h3>
        <p style={{ margin: 0, fontSize: 14, color: '#595959' }}>问诊 #{order?.id}</p>
        <p style={{ margin: '4px 0 0', fontSize: 12, color: '#8c8c8c' }}>{order && CONSULT_STATUS[order.status]}</p>
      </aside>
      <div className="consultation-main">
        <div className="consultation-status-bar">
          <span className="consultation-status">问诊 #{order?.id}</span>
          <span className={`consultation-status status-${order?.status}`}>
            {order && CONSULT_STATUS[order.status]}
          </span>
          {isInProgress && <span style={{ fontSize: 13, color: '#8c8c8c' }}>医生已接诊，可在线沟通</span>}
        </div>

        {isPending && (
          <div className="wait-tip">
            <div className="icon">⏳</div>
            <p>等待医生接诊</p>
            <p style={{ fontSize: 14, marginTop: 8 }}>预计响应时间：尽快</p>
          </div>
        )}

        {isRejected && (
          <div className="result-block">
            <p>该问诊已被医生拒绝。</p>
            {order?.reject_reason && <p style={{ marginTop: 8, color: '#595959' }}>原因：{order.reject_reason}</p>}
          </div>
        )}

        {/* 语音/视频功能已移除 */}

        {isInProgress && (
          <>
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
                }}>{joining ? '正在加入…' : '加入语音/视频通话'}</button>
              ) : (
                <AgoraCallView appId={agoraParams.appId} token={agoraParams.token} channel={agoraParams.channel} uid={agoraParams.uid} onLeave={() => setAgoraParams(null)} />
              )}
            </div>
            <div className="chat-area">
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
            {error && <p style={{ margin: '0 0 8px', fontSize: 14, color: '#ff4d4f' }}>{error}</p>}
            <div className="chat-input-wrap">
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
                placeholder="输入消息（单条不超过 500 字）"
                maxLength={500}
                onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), handleSend())}
              />
              <button type="button" onClick={handleSend} disabled={sendLoading || !input.trim()}>
                {sendLoading ? '发送中…' : '发送'}
              </button>
            </div>
          </>
        )}

        {isFinished && (
          <>
            <div className="chat-area">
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
            <h3 style={{ margin: '24px 0 12px', fontSize: 16 }}>问诊结果</h3>
            {order?.diagnosis && (
              <div className="result-block">
                <h3>诊断建议</h3>
                <p>{order.diagnosis}</p>
              </div>
            )}
            {order?.medication_advice && (
              <div className="result-block">
                <h3>用药建议</h3>
                <p>{order.medication_advice}</p>
              </div>
            )}
            {order?.lifestyle_advice && (
              <div className="result-block">
                <h3>生活方式建议</h3>
                <p>{order.lifestyle_advice}</p>
              </div>
            )}
            {order?.need_offline === 1 && (
              <div className="result-block" style={{ borderColor: '#faad14' }}>
                <h3>建议线下就诊</h3>
                <p>医生建议您前往线下医院进一步检查。</p>
              </div>
            )}
            <p style={{ marginTop: 24, fontSize: 14, color: '#8c8c8c' }}>问诊已结束，记录已存档。可对医生进行评价（占位）。</p>
          </>
        )}
      </div>
    </div>
  );
}

export default ConsultationRoom;
