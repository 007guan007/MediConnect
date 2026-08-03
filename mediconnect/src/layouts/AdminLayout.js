import React, { useState, useEffect } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { Layout, Menu, Button, Space, Typography, Avatar } from 'antd';
import { getAdminMe } from '../api/adminUser';
import NotificationBell from '../components/NotificationBell';
import { getStoredUser, updateStoredUser } from '../utils/user';
import {
  UserOutlined,
  TeamOutlined,
  SafetyCertificateOutlined,
  FileTextOutlined,
  BarChartOutlined,
  HeartOutlined,
  MedicineBoxOutlined,
  LogoutOutlined,
  SettingOutlined,
} from '@ant-design/icons';
import '../styles/AdminLayout.css';

const { Header, Sider, Content } = Layout;
const { Text } = Typography;

const BASE_MENU_ITEMS = [
  { key: '/admin/users', icon: <UserOutlined />, label: '用户管理' },
  { key: '/admin/doctors', icon: <TeamOutlined />, label: '医生资质审核' },
  { key: '/admin/admin-audit', icon: <SafetyCertificateOutlined />, label: '管理员申请审核', superOnly: true },
  { key: '/admin/orders', icon: <FileTextOutlined />, label: '问诊订单管理' },
  { key: '/admin/statistics', icon: <BarChartOutlined />, label: '数据统计' },
  { key: '/admin/health', icon: <HeartOutlined />, label: '健康管理' },
  { key: '/admin/medicine', icon: <MedicineBoxOutlined />, label: '药品咨询' },
  { key: '/admin/settings', icon: <SettingOutlined />, label: '个人设置' },
];


/**
 * 管理员端整体布局骨架
 * PC 后台风格：左侧 Sider 菜单 + 顶部 Header + Content
 */
function AdminLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [adminInfo, setAdminInfo] = useState({ is_super: false, name: '', avatar_url: null });

  useEffect(() => {
    const user = getStoredUser();
    if (!user || !user.id || user.role !== 'admin') {
      localStorage.removeItem('user');
      navigate('/login', { replace: true });
      return;
    }
    getAdminMe()
      .then((me) => {
        setAdminInfo({ is_super: !!me.is_super, name: me.name || '', avatar_url: me.avatar_url || null });
        const partial = { is_super: me.is_super };
        if (me.avatar_url != null) partial.avatar_url = me.avatar_url;
        updateStoredUser(partial);
      })
      .catch(() => {
        const u = getStoredUser();
        if (u) setAdminInfo({ is_super: !!u.is_super, name: u.name || '', avatar_url: u.avatar_url || null });
      });
  }, [location.pathname]);

  const handleLogout = () => {
    localStorage.removeItem('user');
    navigate('/', { replace: true });
  };

  const menuItems = BASE_MENU_ITEMS.filter((item) => !item.superOnly || adminInfo.is_super);
  const selectedKey = menuItems.find((item) => location.pathname.startsWith(item.key))?.key || '/admin/users';
  const displayName = adminInfo.is_super ? (adminInfo.name || '终极管理员') : (adminInfo.name || '管理员');

  return (
    <Layout className="admin-layout">
      <Sider
        collapsible
        collapsed={collapsed}
        onCollapse={setCollapsed}
        width={200}
        className="admin-sider"
      >
        <div className="admin-logo">{collapsed ? 'MC' : 'MediConnect'}</div>
        <Menu
          mode="inline"
          selectedKeys={[selectedKey]}
          items={menuItems}
          onClick={({ key }) => navigate(key)}
          className="admin-menu"
        />
      </Sider>
      <Layout>
        <Header className="admin-header">
          <span className="admin-header-title">MediConnect 管理后台</span>
          <Space className="admin-header-right">
            <NotificationBell role="admin" />
            <Avatar
              size="small"
              src={adminInfo.avatar_url && (adminInfo.avatar_url.startsWith('http') ? adminInfo.avatar_url : `${process.env.REACT_APP_API_URL || 'http://localhost:4000'}${adminInfo.avatar_url}`)}
              icon={!adminInfo.avatar_url && <UserOutlined />}
              style={{ backgroundColor: 'rgba(255,255,255,0.2)' }}
            />
            <Text type="secondary" style={{ color: 'rgba(255,255,255,0.85)' }}>
              {displayName || '管理员'}
            </Text>
            <Button type="text" icon={<LogoutOutlined />} onClick={handleLogout} className="admin-logout-btn">
              退出登录
            </Button>
          </Space>
        </Header>
        <Content className="admin-content">
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
}

export default AdminLayout;
