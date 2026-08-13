import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import '../../styles/landing/LandingService.css';
import { applyTilt, resetTilt } from '../../utils/animations';

/**
 * 核心服务区块
 * 三部分：在线问诊、健康管理、药品咨询；悬停时下方说明框随当前卡片切换内容
 */
const services = [
  { num: '01', name: '在线问诊', icon: '问', to: '/consultation' },
  { num: '02', name: '健康管理', icon: '康', to: '/health' },
  { num: '03', name: '药品咨询', icon: '药', to: '/medicine' },
];

const panelContent = [
  {
    desc: 'MediConnect 提供专业的在线问诊服务，支持文字、语音、视频多种问诊方式。用户可描述症状、上传病历与检查报告，与医生实时沟通，获取诊断建议与电子处方，足不出户即可完成问诊。',
    tags: ['文字问诊', '语音问诊', '视频问诊', '病历上传', '诊断建议', '电子处方'],
  },
  {
    desc: '平台支持用户上传体检报告，记录血压、血糖、运动等日常健康数据，形成个人健康档案。经数据分析后生成个性化健康报告与养生建议，助力用户进行科学的健康管理。',
    tags: ['体检报告', '血压记录', '血糖记录', '运动记录', '健康报告', '养生建议'],
  },
  {
    desc: '提供药品信息查询与用药指导服务，对接正规药店资源。用户可查询药品成分、适应症与用法用量，根据处方进行在线预约，支持处方药品配送到家，实现问诊与购药闭环。',
    tags: ['药品查询', '用药指导', '处方药预约', '药品配送', '用法用量', '注意事项'],
  },
];

const defaultPanel = {
  desc: 'MediConnect 提供专业的在线医疗服务，通过问诊、健康档案与药品咨询相结合，帮助用户便捷获取诊疗建议与用药指导。平台支持文字、语音、视频多种问诊方式，支持体检报告上传与健康数据记录，并支持处方药品在线预约与配送，为企业和个人用户提供全面的医疗健康解决方案。',
  tags: ['文字问诊', '语音问诊', '视频问诊', '健康档案', '用药指导', '药品配送'],
};

function Service() {
  const [activeIndex, setActiveIndex] = useState(null);

  const current = activeIndex !== null ? panelContent[activeIndex] : defaultPanel;

  return (
    <section className="landing-service">
      <div className="landing-service-inner">
        <div className="landing-service-title-wrap mc-reveal">
          <h2 className="landing-service-title">核心服务</h2>
          <p className="landing-service-subtitle">
            为患者提供在线问诊、健康管理与药品咨询等全方位医疗服务
          </p>
        </div>

        <div className="landing-service-grid">
          {services.map((item, index) => (
            <Link
              key={item.to}
              to={item.to}
              className={`landing-service-card mc-reveal ${activeIndex === index ? 'landing-service-card-highlight' : ''}`}
              style={{ '--mc-delay': `${index * 0.12}s` }}
              onMouseEnter={() => setActiveIndex(index)}
              onMouseMove={applyTilt}
              onMouseLeave={(e) => { setActiveIndex(null); resetTilt(e); }}
            >
              <span className="landing-service-num">{item.num}</span>
              <span className="landing-service-icon" aria-hidden>{item.icon}</span>
              <span className="landing-service-card-title">{item.name}</span>
            </Link>
          ))}
        </div>

        <div className="landing-service-panel mc-reveal" style={{ '--mc-delay': '0.08s' }}>
          <p className="landing-service-panel-desc">{current.desc}</p>
          <div className="landing-service-tags">
            {current.tags.map((tag) => (
              <span key={tag} className="landing-service-tag">{tag}</span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export default Service;
