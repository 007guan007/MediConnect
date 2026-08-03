import React from 'react';
import { Link } from 'react-router-dom';
import LandingHeader from './LandingHeader';
import LandingFooter from './LandingFooter';
import '../../styles/landing/LandingBase.css';
import '../../styles/landing/LandingContent.css';
import '../../styles/landing/LandingPage.css';
import '../../styles/landing/LandingIntro.css';
import '../../styles/landing/LandingServiceHero.css';

/**
 * 在线问诊页
 * 无需登录即可访问
 */
function Consultation() {
  const heroPoints = [
    '多种问诊方式：文字、语音、视频，按需选择',
    '症状与病历上传：支持检查报告、病历资料，便于医生判断',
    '诊断建议与处方：医生在线给出建议，可开具电子处方',
  ];

  const serviceCards = [
    {
      title: '多种问诊方式',
      desc: '文字描述、语音沟通、视频面诊，按需选择。',
    },
    {
      title: '症状描述与病历上传',
      desc: '支持上传检查报告、病历资料，便于医生判断。',
    },
    {
      title: '诊断建议与处方',
      desc: '医生在线给出诊断建议，可开具电子处方。',
    },
  ];

  const steps = [
    '登录账号',
    '选择医生 / 填写症状',
    '等待接诊',
    '实时沟通',
  ];

  return (
    <div className="landing">
      <LandingHeader />

      <main className="landing-main">
        {/* 第一屏：Hero 左文右图 */}
        <section className="service-hero">
          <div className="service-hero-inner">
            <div className="service-hero-left">
              <h1 className="service-hero-title">在线问诊</h1>
              <p className="service-hero-subtitle">
                与医生实时沟通，获取诊断建议与处方，安全便捷。
              </p>
              <ul className="service-hero-points">
                {heroPoints.map((text, i) => (
                  <li key={i}>
                    <span className="service-hero-check" aria-hidden>✓</span>
                    {text}
                  </li>
                ))}
              </ul>
              <div className="service-hero-cta-wrap">
                <Link to="/login" className="service-hero-cta-primary">
                  立即在线问诊
                </Link>
                <p className="service-hero-cta-hint">登录后即可使用</p>
                <p className="service-hero-ai-note">
                  问诊功能已接入 <strong>DeepSeek</strong> 辅助诊断，仅作为医生判断参考，不可替代线下就诊与专业医疗建议。
                </p>
              </div>
            </div>
            <div className="service-hero-right">
              <div className="service-hero-visual" aria-hidden>
                <svg
                  width="100%"
                  height="240"
                  viewBox="0 0 380 240"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <defs>
                    <linearGradient id="consultFlowGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#1890ff" />
                      <stop offset="100%" stopColor="#096dd9" />
                    </linearGradient>
                  </defs>
                  <g fill="url(#consultFlowGrad)">
                    <rect x="16" y="88" width="72" height="64" rx="8" opacity="0.95" />
                    <rect x="112" y="88" width="72" height="64" rx="8" opacity="0.95" />
                    <rect x="208" y="88" width="72" height="64" rx="8" opacity="0.95" />
                    <rect x="292" y="88" width="72" height="64" rx="8" opacity="0.95" />
                  </g>
                  <path d="M88 120h22 M184 120h22 M280 120h10" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" fill="none" opacity="0.9" />
                  <polygon points="112,118 112,122 120,120" fill="#fff" opacity="0.9" />
                  <polygon points="208,118 208,122 216,120" fill="#fff" opacity="0.9" />
                  <polygon points="304,118 304,122 312,120" fill="#fff" opacity="0.9" />
                  <text x="52" y="125" textAnchor="middle" fill="#fff" fontSize="12" fontWeight="600">患者</text>
                  <text x="148" y="125" textAnchor="middle" fill="#fff" fontSize="11" fontWeight="600">选择医生</text>
                  <text x="244" y="125" textAnchor="middle" fill="#fff" fontSize="11" fontWeight="600">在线沟通</text>
                  <text x="328" y="125" textAnchor="middle" fill="#fff" fontSize="11" fontWeight="600">诊断建议</text>
                </svg>
              </div>
            </div>
          </div>
        </section>

        {/* 第二区块：服务说明（卡片化） */}
        <section className="landing-page-section">
          <h2 className="landing-page-title">服务说明</h2>
          <div className="landing-page-cards">
            {serviceCards.map((card, i) => (
              <article key={i} className="landing-page-card">
                <h3>{card.title}</h3>
                <p>{card.desc}</p>
              </article>
            ))}
          </div>
        </section>

        {/* 第三区块：使用方式（流程化） */}
        <section className="landing-page-section">
          <h2 className="landing-page-title">使用方式</h2>
          <ul className="landing-page-steps">
            {steps.map((text, i) => (
              <li key={i} className="landing-page-step">
                <span className="landing-page-step-num">{i + 1}</span>
                <span className="landing-page-step-text">{text}</span>
              </li>
            ))}
          </ul>
          <p className="landing-page-lead" style={{ marginTop: '20px' }}>
            登录后即可发起问诊，选择医生、填写症状并等待接诊。医生接诊后可进行实时沟通。
          </p>
        </section>
      </main>

      <LandingFooter />
    </div>
  );
}

export default Consultation;
