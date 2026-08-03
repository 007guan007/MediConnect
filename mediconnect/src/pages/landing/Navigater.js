import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import '../../styles/landing/Navigater.css';
import wechatQR from '../../assets/images/wechat-QR.jpg';

const IconPhone = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="5" y="2" width="14" height="20" rx="2" ry="2" />
    <line x1="12" y1="18" x2="12.01" y2="18" />
  </svg>
);

const IconWechat = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
  </svg>
);

const IconPhoneReceiver = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
  </svg>
);

const IconArrowUp = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="12" y1="19" x2="12" y2="5" />
    <polyline points="5 12 12 5 19 12" />
  </svg>
);

/** 提交「给我回电」请求，预留与后端联调：可替换为实际 API 调用 */
export async function submitCallbackRequest(payload) {
  const { name, phoneNumber, phoneRequest } = payload;
  // 后续联调：例如 POST /api/callback 或 axios.post(API_URL, { name, phoneNumber, phoneRequest })
  const API_URL = '/api/callback'; // 预留接口地址，与后端约定后替换
  const res = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, phoneNumber, phoneRequest }),
  });
  if (!res.ok) throw new Error('提交失败');
  return res.json();
}

function Navigater() {
  const [callbackModalOpen, setCallbackModalOpen] = useState(false);
  const [callbackName, setCallbackName] = useState('');
  const [callbackPhoneNumber, setCallbackPhoneNumber] = useState('');
  const [callbackRequirement, setCallbackRequirement] = useState('');
  const [callbackSubmitting, setCallbackSubmitting] = useState(false);
  const [callbackError, setCallbackError] = useState('');

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openCallbackModal = (e) => {
    e.preventDefault();
    setCallbackModalOpen(true);
    setCallbackError('');
  };

  const closeCallbackModal = () => {
    setCallbackModalOpen(false);
    setCallbackName('');
    setCallbackPhoneNumber('');
    setCallbackRequirement('');
    setCallbackError('');
  };

  const handleCallbackSubmit = async (e) => {
    e.preventDefault();
    setCallbackError('');
    if (!callbackName.trim()) {
      setCallbackError('请填写姓名');
      return;
    }
    if (!callbackPhoneNumber.trim()) {
      setCallbackError('请填写联系电话');
      return;
    }
    setCallbackSubmitting(true);
    try {
      await submitCallbackRequest({
        name: callbackName.trim(),
        phoneNumber: callbackPhoneNumber.trim(),
        phoneRequest: callbackRequirement.trim(),
      });
      closeCallbackModal();
      // 可在此增加成功提示，如 toast
    } catch (err) {
      setCallbackError(err.message || '提交失败，请稍后重试');
    } finally {
      setCallbackSubmitting(false);
    }
  };

  return (
    <aside className="navigater-sidebar" aria-label="快捷咨询导航">
      {/* 电话咨询 */}
      <div className="navigater-item-wrap">
        <span className="navigater-item" role="button" tabIndex={0} aria-label="电话咨询">
          <span className="navigater-item-icon" aria-hidden>
            <IconPhone />
          </span>
          <span>电话咨询</span>
        </span>
        <div className="navigater-popup" role="tooltip">
          <p className="navigater-popup-title">咨询服务热线</p>
          <a href="tel:400-116-6786" className="navigater-popup-phone">100-0321-1234</a>
          <a href="tel:17620070031" className="navigater-popup-phone">166-6789-4321</a>
        </div>
      </div>

      {/* 微信咨询 */}
      <div className="navigater-item-wrap">
        <span className="navigater-item" role="button" tabIndex={0} aria-label="微信咨询">
          <span className="navigater-item-icon" aria-hidden>
            <IconWechat />
          </span>
          <span>微信咨询</span>
        </span>
        <div className="navigater-popup navigater-popup-qr" role="tooltip">
          <img src={wechatQR} alt="微信二维码" />
          <p className="navigater-popup-title">扫码添加微信咨询</p>
        </div>
      </div>

      {/* 给我回电 */}
      <div className="navigater-item-wrap">
        <button
          type="button"
          className="navigater-item"
          aria-label="给我回电"
          onClick={openCallbackModal}
        >
          <span className="navigater-item-icon" aria-hidden>
            <IconPhoneReceiver />
          </span>
          <span>给我回电</span>
        </button>
      </div>

      {/* 返回顶部 */}
      <button
        type="button"
        className="navigater-item"
        onClick={scrollToTop}
        aria-label="返回顶部"
      >
        <span className="navigater-item-icon" aria-hidden>
          <IconArrowUp />
        </span>
        <span>返回顶部</span>
      </button>

      {/* 给我回电 弹框：挂到 body 以相对于视口居中显示 */}
      {callbackModalOpen && createPortal(
        <div className="navigater-modal-backdrop" onClick={closeCallbackModal} aria-hidden>
          <div
            className="navigater-modal"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-labelledby="callback-modal-title"
            aria-modal="true"
          >
            <button
              type="button"
              className="navigater-modal-close"
              onClick={closeCallbackModal}
              aria-label="关闭"
            >
              ×
            </button>
            <h2 id="callback-modal-title" className="navigater-modal-title">免费给我回电话</h2>
            <p className="navigater-modal-desc">专家在线，免费给你回电</p>
            <form className="navigater-modal-form" onSubmit={handleCallbackSubmit}>
              <div className="navigater-modal-field">
                <label htmlFor="callback-name">姓名</label>
                <input
                  id="callback-name"
                  type="text"
                  placeholder="您的姓名"
                  value={callbackName}
                  onChange={(e) => setCallbackName(e.target.value)}
                  autoComplete="name"
                />
              </div>
              <div className="navigater-modal-field">
                <label htmlFor="callback-phone-number">您的联系电话</label>
                <input
                  id="callback-phone-number"
                  type="tel"
                  placeholder="您的联系电话..."
                  value={callbackPhoneNumber}
                  onChange={(e) => setCallbackPhoneNumber(e.target.value)}
                />
              </div>
              <div className="navigater-modal-field">
                <label htmlFor="callback-requirement">您的需求</label>
                <textarea
                  id="callback-requirement"
                  placeholder="您的需求..."
                  rows={4}
                  value={callbackRequirement}
                  onChange={(e) => setCallbackRequirement(e.target.value)}
                  autoComplete="off"
                />
              </div>
              {callbackError && (
                <p className="navigater-modal-error" role="alert">{callbackError}</p>
              )}
              <p className="navigater-modal-tip">※ 请填写真实信息，我们将第一时间与您联系！</p>
              <button
                type="submit"
                className="navigater-modal-submit"
                disabled={callbackSubmitting}
              >
                {callbackSubmitting ? '提交中...' : '立即给我回电'}
              </button>
            </form>
          </div>
        </div>,
        document.body
      )}
    </aside>
  );
}

export default Navigater;
