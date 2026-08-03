import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import '../../styles/landing/LandingHeader.css';

/**
 * 落地页公共头部导航
 * 用于首页、关于我们、帮助等无需登录的页面
 */
function LandingHeader() {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (menuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [menuOpen]);

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="landing-header">
      <nav className="landing-nav" role="navigation">
        <Link to="/" className="landing-logo" onClick={closeMenu}>MediConnect</Link>
        <div className="landing-nav-links">
          <Link to="/" className="landing-nav-link">首页</Link>
          <Link to="/consultation" className="landing-nav-link">在线问诊</Link>
          <Link to="/health" className="landing-nav-link">健康管理</Link>
          <Link to="/medicine" className="landing-nav-link">药品咨询</Link>
          <Link to="/about" className="landing-nav-link">关于我们</Link>
          <Link to="/help" className="landing-nav-link">帮助</Link>
        </div>
        <div className="landing-nav-actions">
          <Link to="/login" className="landing-nav-link">登录</Link>
          <Link to="/register" className="landing-nav-btn">注册</Link>
        </div>
        <button
          type="button"
          className="landing-nav-hamburger"
          aria-expanded={menuOpen}
          aria-controls="landing-nav-mobile-menu"
          aria-label={menuOpen ? '关闭菜单' : '打开菜单'}
          onClick={() => setMenuOpen(!menuOpen)}
        >
          <span className="landing-nav-hamburger-bar" />
          <span className="landing-nav-hamburger-bar" />
          <span className="landing-nav-hamburger-bar" />
        </button>
      </nav>
      <div
        id="landing-nav-mobile-menu"
        className={`landing-nav-mobile-menu ${menuOpen ? 'landing-nav-mobile-menu-open' : ''}`}
        aria-hidden={!menuOpen}
      >
        <div className="landing-nav-mobile-menu-backdrop" onClick={closeMenu} aria-hidden />
        <div className="landing-nav-mobile-menu-panel">
          <Link to="/" className="landing-nav-mobile-link" onClick={closeMenu}>首页</Link>
          <Link to="/consultation" className="landing-nav-mobile-link" onClick={closeMenu}>在线问诊</Link>
          <Link to="/health" className="landing-nav-mobile-link" onClick={closeMenu}>健康管理</Link>
          <Link to="/medicine" className="landing-nav-mobile-link" onClick={closeMenu}>药品咨询</Link>
          <Link to="/about" className="landing-nav-mobile-link" onClick={closeMenu}>关于我们</Link>
          <Link to="/help" className="landing-nav-mobile-link" onClick={closeMenu}>帮助</Link>
          <Link to="/login" className="landing-nav-mobile-link" onClick={closeMenu}>登录</Link>
          <Link to="/register" className="landing-nav-mobile-link landing-nav-mobile-btn" onClick={closeMenu}>注册</Link>
        </div>
      </div>
    </header>
  );
}

export default LandingHeader;
