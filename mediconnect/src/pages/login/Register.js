import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { message } from 'antd';
import { register as registerApi } from '../../api/auth';
import '../../styles/App.css';

/**
 * 注册页面：调用后端 POST /api/auth/register，写入 users 表
 */
function Register() {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [age, setAge] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState('patient');
  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    if (!name || !phone || !age || !password || !confirmPassword) {
      const msg = '请填写姓名、手机号、年龄、密码和确认密码';
      setSubmitError(msg);
      message.warning(msg);
      return;
    }
    const ageNum = parseInt(age, 10);
    if (Number.isNaN(ageNum) || ageNum < 0 || ageNum > 150) {
      const msg = '请填写有效年龄（0-150）';
      setSubmitError(msg);
      message.warning(msg);
      return;
    }
    if (password !== confirmPassword) {
      const msg = '两次输入的密码不一致';
      setSubmitError(msg);
      message.warning(msg);
      return;
    }
    if (password.length < 6) {
      const msg = '密码至少 6 位';
      setSubmitError(msg);
      message.warning(msg);
      return;
    }
    if (role === 'doctor' || role === 'admin') {
      navigate('/register-staff', {
        state: { role, name: name.trim(), phone: phone.trim(), age: ageNum, password }
      });
      return;
    }
    setLoading(true);
    setSubmitError('');
    try {
      await registerApi(name.trim(), phone.trim(), password, role, ageNum);
      message.success('注册成功，请登录');
      navigate('/login');
    } catch (err) {
      const msg = err.message || '注册失败';
      setSubmitError(msg);
      message.error(msg);
      console.error('Register failed:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h2>注册账号</h2>
        <form onSubmit={handleSubmit}>
          <div className="form-item">
            <label>姓名</label>
            <input
              placeholder="请输入姓名"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="form-item">
            <label>手机号</label>
            <input
              placeholder="请输入手机号"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>
          <div className="form-item">
            <label>年龄 <span style={{ color: '#ff4d4f' }}>*</span></label>
            <input
              type="number"
              min={0}
              max={150}
              placeholder="请输入年龄"
              value={age}
              onChange={(e) => setAge(e.target.value)}
            />
          </div>
          <div className="form-item">
            <label>密码</label>
            <input
              type="password"
              placeholder="请输入密码（至少6位）"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <div className="form-item">
            <label>确认密码</label>
            <input
              type="password"
              placeholder="请再次输入密码"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </div>
          <div className="form-item">
            <label>注册身份</label>
            <select value={role} onChange={(e) => setRole(e.target.value)}>
              <option value="patient">患者</option>
              <option value="doctor">医生</option>
              <option value="admin">管理员</option>
            </select>
          </div>
          {submitError && (
            <div className="form-error" style={{ color: '#ff4d4f', marginBottom: 12, fontSize: 14 }}>
              {submitError}
            </div>
          )}
          <button type="submit" className="primary-btn" disabled={loading}>
            {loading ? '注册中…' : '注册'}
          </button>
        </form>

        <div className="auth-footer">
          已有账号？<Link to="/login">去登录</Link>
        </div>
      </div>
    </div>
  );
}

export default Register;

