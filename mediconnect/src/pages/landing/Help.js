import React from 'react';
import LandingHeader from './LandingHeader';
import LandingFooter from './LandingFooter';
import '../../styles/landing/LandingBase.css';
import '../../styles/landing/LandingContent.css';
import '../../styles/landing/LandingPage.css';

/**
 * 帮助 / 常见问题页
 * 无需登录即可访问
 */
function Help() {
  return (
    <div className="landing">
      <LandingHeader />

      <main className="landing-main">
        <section className="landing-page-section">
          <h1 className="landing-page-title">帮助中心</h1>
          <p className="landing-page-lead">
            常见问题与使用说明，帮助您快速上手 MediConnect 平台。
          </p>

          <div className="landing-page-content">
            <h2>如何注册与登录？</h2>
            <p>点击页面右上角「注册」填写姓名、手机号、密码并选择身份（患者或医生）即可注册。注册后使用账号与密码在「登录」页选择对应身份登录。</p>

            <h2>患者可以使用哪些功能？</h2>
            <p>患者登录后可进行在线问诊、健康管理（上传体检报告、记录血压血糖等）、药品咨询与药品预约配送。</p>

            <h2>医生如何接诊？</h2>
            <p>医生账号需通过管理员资质审核后方可接诊。登录后在工作台查看待处理问诊，进行诊断与处方开具。</p>

            <h2>忘记密码怎么办？</h2>
            <p>当前版本为演示版本，如需重置密码请联系平台管理员。正式版本将支持手机验证码找回密码。</p>

            <h2>更多问题</h2>
            <p>如有其他问题，请通过首页或平台介绍页中的联系方式与我们联系。</p>
          </div>
        </section>
      </main>

      <LandingFooter />
    </div>
  );
}

export default Help;
