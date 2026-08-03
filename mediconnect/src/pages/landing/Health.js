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
 * 健康管理页
 * 无需登录即可访问
 * 定位：长期管理、数据积累与健康评估，与在线问诊的即时服务区分
 */
function Health() {
  const heroPoints = [
    '健康档案管理：体检报告上传与长期留存、对比',
    '日常健康数据记录：血压、血糖、运动等，形成个人健康档案',
    '自动生成健康分析报告：平台经数据分析生成个性化报告与建议',
  ];

  const functionCards = [
    {
      title: '体检报告上传',
      desc: '支持上传体检报告，便于长期留存与对比。',
    },
    {
      title: '健康数据记录',
      desc: '记录血压、血糖、运动情况等，形成个人健康档案。',
    },
    {
      title: '健康报告与建议',
      desc: '平台经数据分析生成个性化健康报告与养生建议。',
    },
  ];

  return (
    <div className="landing">
      <LandingHeader />

      <main className="landing-main">
        {/* 第一屏：Hero 左文右图，右侧为健康数据可视化示意 */}
        <section className="service-hero">
          <div className="service-hero-inner">
            <div className="service-hero-left">
              <h1 className="service-hero-title">健康管理</h1>
              <p className="service-hero-subtitle">
                记录日常健康数据，积累档案，获取趋势分析与健康报告，助您持续关注健康。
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
                  查看我的健康数据
                </Link>
                <p className="service-hero-cta-hint">登录后即可使用</p>
              </div>
            </div>
            <div className="service-hero-right">
              <div className="service-hero-visual" aria-hidden>
                {/* 健康数据可视化示意：趋势图 + 评分卡片 */}
                <div style={{ width: '100%', maxWidth: 360, padding: 16 }}>
                  {/* 趋势折线图示意（血压/血糖） */}
                  <div style={{ marginBottom: 16, background: 'rgba(255,255,255,0.7)', borderRadius: 8, padding: 12 }}>
                    <div style={{ fontSize: 12, color: '#595959', marginBottom: 8 }}>血压趋势（示意）</div>
                    <svg width="100%" height="100" viewBox="0 0 320 100" preserveAspectRatio="none">
                      <polyline
                        points="0,60 40,55 80,48 120,52 160,35 200,40 240,30 280,25 320,20"
                        fill="none"
                        stroke="#1890ff"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <line x1="0" y1="80" x2="320" y2="80" stroke="#e8e8e8" strokeWidth="1" />
                      <line x1="0" y1="0" x2="0" y2="100" stroke="#e8e8e8" strokeWidth="1" />
                    </svg>
                  </div>
                  {/* 健康评分卡片示意 */}
                  <div style={{
                    display: 'flex',
                    gap: 12,
                    flexWrap: 'wrap',
                  }}>
                    <div style={{
                      flex: '1 1 100px',
                      minWidth: 100,
                      background: 'rgba(255,255,255,0.9)',
                      borderRadius: 8,
                      padding: 12,
                      textAlign: 'center',
                      border: '1px solid rgba(24,144,255,0.3)',
                    }}>
                      <div style={{ fontSize: 11, color: '#8c8c8c', marginBottom: 4 }}>综合健康评分</div>
                      <div style={{ fontSize: 24, fontWeight: 700, color: '#1890ff' }}>85</div>
                    </div>
                    <div style={{
                      flex: '1 1 100px',
                      minWidth: 100,
                      background: 'rgba(255,255,255,0.9)',
                      borderRadius: 8,
                      padding: 12,
                      textAlign: 'center',
                      border: '1px solid rgba(24,144,255,0.3)',
                    }}>
                      <div style={{ fontSize: 11, color: '#8c8c8c', marginBottom: 4 }}>本周记录</div>
                      <div style={{ fontSize: 24, fontWeight: 700, color: '#1890ff' }}>7 天</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 第二区块：功能说明（卡片化） */}
        <section className="landing-page-section">
          <h2 className="landing-page-title">功能说明</h2>
          <div className="landing-page-cards">
            {functionCards.map((card, i) => (
              <article key={i} className="landing-page-card">
                <h3>{card.title}</h3>
                <p>{card.desc}</p>
              </article>
            ))}
          </div>
        </section>

        {/* 第三区块：使用方式 + 合规提示 */}
        <section className="landing-page-section">
          <h2 className="landing-page-title">使用方式</h2>
          <p className="landing-page-lead" style={{ marginBottom: 0 }}>
            登录后可在个人中心上传报告、录入数据并查看健康报告。
          </p>
          <p className="landing-page-disclaimer">
            健康分析结果仅作为健康管理参考，不能替代医生诊断。
          </p>
        </section>
      </main>

      <LandingFooter />
    </div>
  );
}

export default Health;
