import React from 'react';
import '../../styles/landing/LandingAdvantage.css';
import { applyTilt, resetTilt } from '../../utils/animations';

/**
 * 选择我们的优势 - 首页展示模块
 * 左半部分为白底文案卡片（图标+标题+描述），右半部分为深蓝底数据卡片（大数字+副标题）
 */
const textCards = [
  {
    icon: '专',
    title: '专业问诊',
    desc: '平台医生经资质审核，支持文字、语音、视频多种问诊方式，诊断建议与处方开具流程规范可靠。',
  },
  {
    icon: '团',
    title: '医生团队',
    desc: '由临床与全科领域执业医师领衔，团队具备丰富在线诊疗与健康管理经验，为用户提供专业指导。',
  },
  {
    icon: '效',
    title: '高效服务',
    desc: '在线问诊即时响应，健康档案与药品咨询一站式服务，问诊-用药-复诊闭环，提升就医效率。',
  },
  {
    icon: '证',
    title: '安全合规',
    desc: '用户隐私与医疗数据安全保护，处方与药品配送流程合规，助力安全、可信的在线医疗服务。',
  },
];

const statCards = [
  { value: '24小时', label: '在线问诊响应' },
  { value: '72小时', label: '内出具诊断建议' },
  { value: '十年以上', label: '医疗行业积淀' },
  { value: '95%', label: '用户满意度' },
];

function Advantage() {
  const row1 = [
    { type: 'text', data: textCards[0] },
    { type: 'text', data: textCards[1] },
    { type: 'stat', data: statCards[0] },
    { type: 'stat', data: statCards[1] },
  ];
  const row2 = [
    { type: 'text', data: textCards[2] },
    { type: 'text', data: textCards[3] },
    { type: 'stat', data: statCards[2] },
    { type: 'stat', data: statCards[3] },
  ];
  const items = [...row1, ...row2];

  return (
    <section className="landing-advantage">
      <div className="landing-advantage-inner">
        <div className="landing-advantage-title-wrap">
          <h2 className="landing-advantage-title">选择我们的优势</h2>
        </div>

        <div className="landing-advantage-grid">
          {items.map((item, index) =>
            item.type === 'text' ? (
              <div
                key={index}
                className="landing-advantage-card landing-advantage-card-text mc-reveal"
                style={{ '--mc-delay': `${index * 0.07}s` }}
                onMouseMove={applyTilt}
                onMouseLeave={resetTilt}
              >
                <span className="landing-advantage-icon" aria-hidden>{item.data.icon}</span>
                <h3 className="landing-advantage-card-title">{item.data.title}</h3>
                <p className="landing-advantage-card-desc">{item.data.desc}</p>
              </div>
            ) : (
              <div
                key={index}
                className="landing-advantage-card landing-advantage-card-stat mc-reveal"
                style={{ '--mc-delay': `${index * 0.07}s` }}
              >
                <span className="landing-advantage-stat-value">{item.data.value}</span>
                <span className="landing-advantage-stat-label">{item.data.label}</span>
              </div>
            )
          )}
        </div>
      </div>
    </section>
  );
}

export default Advantage;
