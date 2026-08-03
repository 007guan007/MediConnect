import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { message } from 'antd';
import { login } from '../../api/auth';
import '../../styles/Login.css';

/**
 * 登录页面：严格按数据库 users 表校验，仅存在且启用的账号可登录
 */
function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('patient');
  const [loading, setLoading] = useState(false);
  const [loginError, setLoginError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoginError('');

    if (!username || !password) {
      const msg = '请输入账号和密码';
      setLoginError(msg);
      message.warning(msg);
      return;
    }

    setLoading(true);
    try {
      const res = await login(username, password, role);
      const user = res.user;
      if (!user || !user.id) {
        const msg = '登录返回数据异常';
        setLoginError(msg);
        message.error(msg);
        return;
      }
      const stored = { id: user.id, username: user.username, name: user.name, role: user.role };
      if (user.avatar_url != null) stored.avatar_url = user.avatar_url;
      if (user.role === 'admin' && user.is_super !== undefined) {
        stored.is_super = !!user.is_super;
      }
      localStorage.setItem('user', JSON.stringify(stored));
      message.success(res.message || '登录成功');
      if (role === 'patient') {
        navigate('/patient/home');
      } else if (role === 'doctor') {
        navigate('/doctor');
      } else if (role === 'admin') {
        navigate('/admin');
      }
    } catch (err) {
      const msg = err.message || '登录失败';
      setLoginError(msg);
      message.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-brand">MediConnect</div>
        <h1 className="login-title">登录</h1>
        <p className="login-subtitle">登录您的 MediConnect 账号，开始使用平台服务</p>

        <form className="login-form" onSubmit={handleSubmit}>
          <div className="form-item">
            <label>账号</label>
            <input
              placeholder="请输入手机号或邮箱"
              value={username}
              onChange={(e) => { setUsername(e.target.value); setLoginError(''); }}
            />
          </div>
          <div className="form-item">
            <label>密码</label>
            <input
              type="password"
              placeholder="请输入密码"
              value={password}
              onChange={(e) => { setPassword(e.target.value); setLoginError(''); }}
            />
          </div>
          <div className="form-item">
            <label>登录身份</label>
            <select value={role} onChange={(e) => { setRole(e.target.value); setLoginError(''); }}>
              <option value="patient">患者</option>
              <option value="doctor">医生</option>
              <option value="admin">管理员</option>
            </select>
          </div>
          {loginError && (
            <div className="login-error" style={{ color: '#ff4d4f', marginBottom: 12, fontSize: 14 }}>
              {loginError}
            </div>
          )}
          <button type="submit" className="login-btn" disabled={loading}>
            {loading ? '登录中…' : '登录'}
          </button>
        </form>

        <div className="login-footer">
          <span>还没有账号？</span>
          <div className="login-footer-links">
            <Link to="/register">去注册</Link>
            <Link to="/">返回首页</Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;

