import React from 'react';
import { Link } from 'react-router-dom';
import '../../styles/landing/LandingFooter.css';

/**
 * 落地页公共底部
 * 用于首页、平台介绍、帮助等无需登录的页面
 */
function LandingFooter() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="landing-footer">
      <div className="landing-footer-inner">
        <div className="landing-footer-brand">
          <Link to="/" className="landing-footer-logo">MediConnect</Link>
          <p className="landing-footer-slogan">在线医疗平台 · 安全便捷的问诊与健康管理</p>
        </div>
        <div className="landing-footer-links">
          <span className="landing-footer-label">快速链接</span>
          <Link to="/">首页</Link>
          <Link to="/about">平台介绍</Link>
          <Link to="/help">帮助</Link>
          <Link to="/login">登录</Link>
          <Link to="/register">注册</Link>
        </div>
      </div>
      <div className="landing-footer-bottom">
        <p>© {currentYear} MediConnect 在线医疗平台 · 毕设演示</p>
      </div>
    </footer>
  );
}

export default LandingFooter;
