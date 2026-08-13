import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import '../../styles/landing/LandingConsult.css';

/**
 * 咨询框区块
 * 仿照参考图：深蓝横幅 + 左侧标题/副标题 + 中间白底动态列表与统计 + 右侧 CTA 按钮
 */
const recentList = [
  { name: '刘先生', phone: '139****7889', time: '18分钟前' },
  { name: '陈女士', phone: '158****1887', time: '25分钟前' },
  { name: '王先生', phone: '136****4521', time: '32分钟前' },
  { name: '李女士', phone: '151****6633', time: '45分钟前' },
];

const TOTAL_SPOTS = 20;

function Consult() {
  const applied = 8;
  const [scrollIndex, setScrollIndex] = useState(0);

  const remaining = TOTAL_SPOTS - applied;

  useEffect(() => {
    const timer = setInterval(() => {
      setScrollIndex((prev) => (prev + 1) % recentList.length);
    }, 3000);
    return () => clearInterval(timer);
  }, []);

  return (
    <section className="landing-consult">
      <div className="landing-consult-inner">
        <div className="landing-consult-banner mc-reveal">
          <div className="landing-consult-left">
            <span className="landing-consult-icon" aria-hidden>✓</span>
            <div className="landing-consult-text">
              <h3 className="landing-consult-title">免费获取问诊方案</h3>
              <p className="landing-consult-note">注意：每日仅限 20 个名额</p>
            </div>
          </div>

          <div className="landing-consult-middle">
            <div className="landing-consult-recent">
              <div className="landing-consult-recent-list">
                {recentList.map((item, index) => (
                  <div
                    key={index}
                    className={`landing-consult-recent-item ${index === scrollIndex ? 'landing-consult-recent-item-active' : ''}`}
                  >
                    {item.name} {item.phone} {item.time}发起问诊
                  </div>
                ))}
              </div>
            </div>
            <div className="landing-consult-stats">
              <span className="landing-consult-stat">
                今日已咨询 <strong>{applied}</strong> 人
              </span>
              <span className="landing-consult-stat">
                今日还剩 <strong>{remaining}</strong> 个名额
              </span>
            </div>
          </div>

          <Link to="/login" className="landing-consult-cta">
            立即获取问诊方案
          </Link>
        </div>
      </div>
    </section>
  );
}

export default Consult;
