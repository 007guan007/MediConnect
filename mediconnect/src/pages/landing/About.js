import React from 'react';
import LandingHeader from './LandingHeader';
import LandingFooter from './LandingFooter';
import '../../styles/landing/LandingBase.css';
import '../../styles/landing/LandingContent.css';
import '../../styles/landing/LandingPage.css';

/**
 * 关于我们页
 * 无需登录即可访问
 */
function About() {
  return (
    <div className="landing">
      <LandingHeader />

      <main className="landing-main">
        <section className="landing-page-section">
          <h1 className="landing-page-title">关于我们</h1>
          <p className="landing-page-lead">
            MediConnect 是一款面向在线医疗场景的平台，致力于为用户提供安全、便捷的问诊、健康管理与药品咨询服务。
          </p>

          <div className="landing-page-content">
            <h2>研究目标</h2>
            <ul>
              <li>设计并实现功能完善、操作便捷、安全可靠的在线医疗平台，满足用户在线问诊、健康管理、药品咨询等核心需求。</li>
              <li>提升平台的实用性、稳定性与医疗安全性。</li>
              <li>验证平台在实际应用场景中的可行性与有效性。</li>
            </ul>

            <h2>技术架构</h2>
            <p>采用 B/S（浏览器/服务器）架构，前端基于 React，后端基于 Node.js，数据库采用 MySQL，实现前后端分离与模块化开发。</p>

            <h2>核心功能</h2>
            <ul>
              <li>用户管理：注册、登录、个人信息、权限管理，医生资质认证审核。</li>
              <li>在线问诊：文字、语音、视频多种方式，症状描述、病历上传、诊断建议、处方开具。</li>
              <li>健康管理：体检报告上传，血压、血糖、运动等数据记录，个性化健康报告与建议。</li>
              <li>药品咨询与配送：药品信息查询、用药指导，处方药品在线预约与配送。</li>
              <li>后台管理：用户与医生管理、问诊订单、药品信息、数据统计与报表。</li>
            </ul>
          </div>
        </section>
      </main>

      <LandingFooter />
    </div>
  );
}

export default About;
