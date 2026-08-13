import React, { useState, useEffect } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Avatar } from 'antd';
import { UserOutlined } from '@ant-design/icons';
import NotificationBell from '../components/NotificationBell';
import { getStoredUser } from '../utils/user';
import '../styles/MainLayout.css';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:4000';

/**
 * 平台主布局组件
 * 根据不同角色展示不同的导航菜单（患者 / 医生 / 管理员）
 * 患者/医生端使用嵌套路由时渲染 <Outlet />，管理员端渲染 children
 */
function MainLayout({ role, children }) {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  // 角色守卫：登录用户角色与路由要求不符时，重定向到自己的首页
  useEffect(() => {
    const user = getStoredUser();
    if (!user || !user.id) {
      navigate('/login', { replace: true });
    } else if (user.role !== role) {
      const home = user.role === 'patient' ? '/patient/home' : user.role === 'doctor' ? '/doctor' : '/admin';
      navigate(home, { replace: true });
    }
  }, [role]);

  useEffect(() => {
    if (menuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [menuOpen]);

  const closeMenu = () => setMenuOpen(false);

  const handleLogout = () => {
    localStorage.removeItem('user');
    navigate('/', { replace: true });
  };

  const navLinkClass = ({ isActive }) => 'layout-nav-link' + (isActive ? ' active' : '');

  const renderMenu = (mobile) => {
    const linkProps = mobile ? { onClick: closeMenu } : {};
    if (role === 'patient') {
      return (
        <>
          <NavLink to="/patient/home" end className={navLinkClass} {...linkProps}>首页</NavLink>
          <NavLink to="/patient/consultation" className={navLinkClass} {...linkProps}>在线问诊</NavLink>
          <NavLink to="/patient/health" className={navLinkClass} {...linkProps}>健康管理</NavLink>
          <NavLink to="/patient/medicine" className={navLinkClass} {...linkProps}>药品咨询</NavLink>
          <NavLink to="/patient/prescriptions" className={navLinkClass} {...linkProps}>我的处方</NavLink>
          <NavLink to="/patient/settings" className={navLinkClass} {...linkProps}>个人设置</NavLink>
        </>
      );
    }

    if (role === 'doctor') {
      return (
        <>
          <NavLink to="/doctor/dashboard" end className={navLinkClass} {...linkProps}>工作台</NavLink>
          <NavLink to="/doctor/consultation" className={navLinkClass} {...linkProps}>问诊接诊</NavLink>
          <NavLink to="/doctor/patients" className={navLinkClass} {...linkProps}>患者管理</NavLink>
          <NavLink to="/doctor/health" className={navLinkClass} {...linkProps}>健康管理</NavLink>
          <NavLink to="/doctor/medicine" className={navLinkClass} {...linkProps}>药品咨询</NavLink>
          <NavLink to="/doctor/prescriptions" className={navLinkClass} {...linkProps}>处方管理</NavLink>
          <NavLink to="/doctor/settings" className={navLinkClass} {...linkProps}>个人设置</NavLink>
        </>
      );
    }

    if (role === 'admin') {
      return (
        <>
          <NavLink to="/admin/users" className={navLinkClass} {...linkProps}>用户管理</NavLink>
          <NavLink to="/admin/doctors" className={navLinkClass} {...linkProps}>医生资质审核</NavLink>
          <NavLink to="/admin/orders" className={navLinkClass} {...linkProps}>问诊订单</NavLink>
          <NavLink to="/admin/statistics" className={navLinkClass} {...linkProps}>数据统计</NavLink>
        </>
      );
    }

    return null;
  };

  return (
    <div className="layout">
      <header className="layout-header">
        <div className="layout-logo">MediConnect 在线医疗平台</div>
        <nav className="layout-nav">{renderMenu(false)}</nav>
        {(role === 'patient' || role === 'doctor') && (() => {
          const user = getStoredUser();
          const avatarUrl = user?.avatar_url && (user.avatar_url.startsWith('http') ? user.avatar_url : `${API_BASE}${user.avatar_url}`);
          return (
            <div className="layout-user">
              <NotificationBell role={role} />
              <Avatar
                size="small"
                src={avatarUrl}
                icon={!avatarUrl && <UserOutlined />}
                style={{ backgroundColor: '#e8e8ec' }}
              />
              <span className="layout-user-name">{user?.name || '用户'}</span>
            </div>
          );
        })()}
        <button type="button" className="layout-logout" onClick={handleLogout}>
          退出账号
        </button>
        <button
          type="button"
          className="layout-hamburger"
          aria-expanded={menuOpen}
          aria-controls="layout-mobile-menu"
          aria-label={menuOpen ? '关闭菜单' : '打开菜单'}
          onClick={() => setMenuOpen(!menuOpen)}
        >
          <span className="layout-hamburger-bar" />
          <span className="layout-hamburger-bar" />
          <span className="layout-hamburger-bar" />
        </button>
      </header>
      <div
        id="layout-mobile-menu"
        className={`layout-mobile-menu ${menuOpen ? 'layout-mobile-menu-open' : ''}`}
        aria-hidden={!menuOpen}
      >
        <div className="layout-mobile-menu-backdrop" onClick={closeMenu} aria-hidden />
        <div className="layout-mobile-menu-panel">
          {renderMenu(true)}
          <button type="button" className="layout-mobile-logout" onClick={() => { closeMenu(); handleLogout(); }}>
            退出账号
          </button>
        </div>
      </div>
      <main className={`layout-content layout-content--${role}`}>{children != null ? children : <Outlet />}</main>
    </div>
  );
}

export default MainLayout;

