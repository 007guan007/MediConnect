import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import LandingHeader from './LandingHeader';
import LandingFooter from './LandingFooter';
import { getMedicinesPublic } from '../../api/medicine';
import '../../styles/landing/LandingBase.css';
import '../../styles/landing/LandingContent.css';
import '../../styles/landing/LandingPage.css';
import '../../styles/landing/LandingIntro.css';
import '../../styles/landing/LandingServiceHero.css';

/**
 * 药品咨询页
 * 无需登录即可访问
 * 定位：信息服务与用药指导，非直接售药；与患者端药品信息查询、用药指导功能对应
 */
function Medicine() {
  const [medicineList, setMedicineList] = useState([]);
  const [medicineLoading, setMedicineLoading] = useState(true);

  useEffect(() => {
    setMedicineLoading(true);
    getMedicinesPublic()
      .then((data) => setMedicineList(Array.isArray(data) ? data : []))
      .catch(() => setMedicineList([]))
      .finally(() => setMedicineLoading(false));
  }, []);
  const heroPoints = [
    '药品信息查询：药品名称、成分、适应症、用法用量等',
    '用药注意事项说明：根据病情与处方获得用药指导与注意事项',
    '处方药咨询支持：处方药相关说明与用药咨询',
  ];

  const serviceCards = [
    {
      title: '药品信息查询',
      desc: '查询药品名称、成分、适应症、用法用量等信息。',
    },
    {
      title: '用药指导与注意事项',
      desc: '根据病情与处方获得用药指导与注意事项说明。',
    },
    {
      title: '处方药咨询支持',
      desc: '处方药相关说明与用药咨询服务。',
    },
  ];

  return (
    <div className="landing">
      <LandingHeader />

      <main className="landing-main">
        {/* 第一屏：Hero 左文右图，右侧为药品信息结构化示意 */}
        <section className="service-hero">
          <div className="service-hero-inner">
            <div className="service-hero-left">
              <h1 className="service-hero-title">药品咨询</h1>
              <p className="service-hero-subtitle">
                查询药品信息，了解用法用量与注意事项，获取合理用药指导，安全用药。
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
                  查询药品信息
                </Link>
                <p className="service-hero-cta-hint">登录后即可使用</p>
              </div>
            </div>
            <div className="service-hero-right">
              <div className="service-hero-visual" aria-hidden>
                {/* 药品信息结构化展示示意（模拟详情卡片） */}
                <div style={{
                  width: '100%',
                  maxWidth: 360,
                  padding: 16,
                  background: 'rgba(255,255,255,0.9)',
                  borderRadius: 12,
                  border: '1px solid rgba(24,144,255,0.25)',
                }}>
                  <div style={{ fontSize: 14, fontWeight: 600, color: '#1890ff', marginBottom: 12 }}>药品信息（示意）</div>
                  <div style={{ fontSize: 15, fontWeight: 600, color: '#262626', marginBottom: 14 }}>示例药品名</div>
                  <div style={{ marginBottom: 10 }}>
                    <div style={{ fontSize: 11, color: '#8c8c8c', marginBottom: 4 }}>适应症</div>
                    <div style={{ fontSize: 13, color: '#434343', lineHeight: 1.5 }}>用于缓解轻至中度疼痛及发热。</div>
                  </div>
                  <div style={{ marginBottom: 10 }}>
                    <div style={{ fontSize: 11, color: '#8c8c8c', marginBottom: 4 }}>用法用量</div>
                    <div style={{ fontSize: 13, color: '#434343', lineHeight: 1.5 }}>口服，一次 1 片，一日 2～3 次。</div>
                  </div>
                  <div style={{ marginBottom: 10 }}>
                    <div style={{ fontSize: 11, color: '#8c8c8c', marginBottom: 4 }}>不良反应</div>
                    <div style={{ fontSize: 13, color: '#434343', lineHeight: 1.5 }}>偶见胃肠道不适。</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: '#8c8c8c', marginBottom: 4 }}>禁忌</div>
                    <div style={{ fontSize: 13, color: '#434343', lineHeight: 1.5 }}>对本品成分过敏者禁用。</div>
                  </div>
                </div>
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

        {/* 第四区块：药品一览（公开预览） */}
        <section className="landing-page-section">
          <h2 className="landing-page-title">药品一览</h2>
          <p className="landing-page-lead" style={{ marginBottom: 16 }}>
            以下为平台可查询的药品（部分），登录后可查看完整说明书并发起用药咨询。
          </p>
          {medicineLoading ? (
            <p className="landing-page-disclaimer">加载中…</p>
          ) : medicineList.length === 0 ? (
            <p className="landing-page-disclaimer">暂无药品数据，管理员添加后可见。</p>
          ) : (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginBottom: 24 }}>
              {medicineList.slice(0, 12).map((m) => (
                <Link
                  key={m.id}
                  to="/login"
                  className="landing-page-card"
                  style={{
                    flex: '1 1 200px',
                    maxWidth: 280,
                    textDecoration: 'none',
                    color: 'inherit',
                    padding: 16,
                  }}
                >
                  <h3 style={{ marginBottom: 8, fontSize: 15 }}>{m.name || '—'}</h3>
                  <p style={{ fontSize: 12, color: '#8c8c8c', marginBottom: 4 }}>{m.spec || '—'}</p>
                  <p style={{ fontSize: 13, lineHeight: 1.5 }}>{m.efficacy ? (m.efficacy.length > 60 ? m.efficacy.slice(0, 60) + '…' : m.efficacy) : '—'}</p>
                  <span style={{ fontSize: 12, color: '#1890ff' }}>登录查看详情 →</span>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* 第五区块：使用方式 + 免责声明 */}
        <section className="landing-page-section">
          <h2 className="landing-page-title">使用方式</h2>
          <p className="landing-page-lead" style={{ marginBottom: 0 }}>
            登录后可在药品模块中查询药品信息并获取用药指导。
          </p>
          <p className="landing-page-disclaimer">
            药品信息仅供参考，具体用药请遵医嘱。
          </p>
        </section>
      </main>

      <LandingFooter />
    </div>
  );
}

export default Medicine;
