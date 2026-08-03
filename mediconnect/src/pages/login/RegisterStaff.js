import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Modal, message } from 'antd';
import { registerStaff, uploadDoctorLicense } from '../../api/auth';
import '../../styles/App.css';

/**
 * 医生/管理员专用注册页（需审核）
 */
function RegisterStaff() {
  const navigate = useNavigate();
  const location = useLocation();
  const roleFromState = location.state?.role;
  const prefilled = location.state || {};

  const [role, setRole] = useState(roleFromState || 'doctor');
  const [name, setName] = useState(prefilled.name || '');
  const [phone, setPhone] = useState(prefilled.phone || '');
  const [age, setAge] = useState(prefilled.age !== undefined ? String(prefilled.age) : '');
  const [password, setPassword] = useState(prefilled.password || '');
  const [confirmPassword, setConfirmPassword] = useState(prefilled.password || '');
  const [department, setDepartment] = useState('');
  const [title, setTitle] = useState('');
  const [hospital, setHospital] = useState('');
  const [hospitalAddress, setHospitalAddress] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [licenseImageUrls, setLicenseImageUrls] = useState([]);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);
  const MAX_LICENSE_IMAGES = 5;
  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [successModalVisible, setSuccessModalVisible] = useState(false);

  useEffect(() => {
    if (roleFromState === 'doctor' || roleFromState === 'admin') {
      setRole(roleFromState);
    }
  }, [roleFromState]);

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
    if (role === 'doctor') {
      if (!department?.trim() || !title?.trim() || !hospital?.trim() || !licenseNumber?.trim()) {
        const msg = '请填写科室、职称、医院、执业证编号';
        setSubmitError(msg);
        message.warning(msg);
        return;
      }
      if (licenseImageUrls.length === 0) {
        const msg = '请至少上传 1 张执业证图片';
        setSubmitError(msg);
        message.warning(msg);
        return;
      }
    }
    setLoading(true);
    setSubmitError('');
    try {
      const body = {
        name: name.trim(),
        phone: phone.trim(),
        age: ageNum,
        password,
        role
      };
      if (role === 'doctor') {
        body.department = department.trim();
        body.title = title.trim();
        body.hospital = hospital.trim();
        body.hospital_address = hospitalAddress.trim() || null;
        body.license_number = licenseNumber.trim();
        body.license_image_urls = licenseImageUrls;
      }
      await registerStaff(body);
      setSuccessModalVisible(true);
    } catch (err) {
      const msg = err.message || '注册失败';
      setSubmitError(msg);
      message.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleModalOk = () => {
    setSuccessModalVisible(false);
    navigate('/login');
  };

  const pageTitle = role === 'doctor' ? '医生注册' : '管理员注册';

  return (
    <div className="auth-page">
      <div className="auth-card" style={{ width: 420 }}>
        <h2>{pageTitle}</h2>
        <form onSubmit={handleSubmit}>
          <div className="form-item">
            <label>注册身份</label>
            <select value={role} onChange={(e) => setRole(e.target.value)}>
              <option value="doctor">医生</option>
              <option value="admin">管理员</option>
            </select>
          </div>
          <div className="form-item">
            <label>姓名 <span style={{ color: '#ff4d4f' }}>*</span></label>
            <input placeholder="请输入姓名" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="form-item">
            <label>手机号 <span style={{ color: '#ff4d4f' }}>*</span></label>
            <input placeholder="请输入手机号" value={phone} onChange={(e) => setPhone(e.target.value)} />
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
            <label>密码 <span style={{ color: '#ff4d4f' }}>*</span></label>
            <input
              type="password"
              placeholder="请输入密码（至少6位）"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <div className="form-item">
            <label>确认密码 <span style={{ color: '#ff4d4f' }}>*</span></label>
            <input
              type="password"
              placeholder="请再次输入密码"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </div>
          {role === 'doctor' && (
            <>
              <div className="form-item">
                <label>所属科室 <span style={{ color: '#ff4d4f' }}>*</span></label>
                <input placeholder="如：内科" value={department} onChange={(e) => setDepartment(e.target.value)} />
              </div>
              <div className="form-item">
                <label>职称 <span style={{ color: '#ff4d4f' }}>*</span></label>
                <input placeholder="如：主治医师" value={title} onChange={(e) => setTitle(e.target.value)} />
              </div>
              <div className="form-item">
                <label>所属医院 <span style={{ color: '#ff4d4f' }}>*</span></label>
                <input placeholder="请输入医院名称" value={hospital} onChange={(e) => setHospital(e.target.value)} />
              </div>
              <div className="form-item">
                <label>医院地址</label>
                <input placeholder="可选" value={hospitalAddress} onChange={(e) => setHospitalAddress(e.target.value)} />
              </div>
              <div className="form-item">
                <label>执业证编号 <span style={{ color: '#ff4d4f' }}>*</span></label>
                <input placeholder="请输入执业证书编号" value={licenseNumber} onChange={(e) => setLicenseNumber(e.target.value)} />
              </div>
              <div className="form-item">
                <label>执业证图片 <span style={{ color: '#ff4d4f' }}>*</span></label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/gif,image/webp"
                  multiple
                  style={{ display: 'none' }}
                  onChange={async (e) => {
                    const files = Array.from(e.target.files || []);
                    if (files.length === 0) return;
                    const remain = MAX_LICENSE_IMAGES - licenseImageUrls.length;
                    if (remain <= 0) {
                      message.warning(`最多上传 ${MAX_LICENSE_IMAGES} 张图片`);
                      e.target.value = '';
                      return;
                    }
                    const toUpload = files.slice(0, remain);
                    setUploading(true);
                    try {
                      for (const file of toUpload) {
                        const url = await uploadDoctorLicense(file);
                        setLicenseImageUrls((prev) => [...prev, url]);
                      }
                      message.success(`已上传 ${toUpload.length} 张`);
                    } catch (err) {
                      message.error(err.message || '上传失败');
                    } finally {
                      setUploading(false);
                      e.target.value = '';
                    }
                  }}
                />
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="primary-btn"
                      style={{ width: 'auto', padding: '6px 16px' }}
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploading || licenseImageUrls.length >= MAX_LICENSE_IMAGES}
                    >
                      {uploading ? '上传中…' : `选择图片（最多${MAX_LICENSE_IMAGES}张）`}
                    </button>
                  </div>
                  {licenseImageUrls.length > 0 && (
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      {licenseImageUrls.map((url, idx) => (
                        <div key={idx} style={{ position: 'relative' }}>
                          <img
                            src={url}
                            alt={`执业证${idx + 1}`}
                            style={{ width: 80, height: 80, objectFit: 'cover', borderRadius: 6, border: '1px solid #d9d9d9' }}
                          />
                          <button
                            type="button"
                            onClick={() => setLicenseImageUrls((prev) => prev.filter((_, i) => i !== idx))}
                            style={{
                              position: 'absolute',
                              top: -8,
                              right: -8,
                              width: 20,
                              height: 20,
                              borderRadius: '50%',
                              border: 'none',
                              background: '#ff4d4f',
                              color: '#fff',
                              cursor: 'pointer',
                              fontSize: 12,
                              lineHeight: 1,
                              padding: 0
                            }}
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
          {submitError && (
            <div className="form-error" style={{ color: '#ff4d4f', marginBottom: 12, fontSize: 14 }}>
              {submitError}
            </div>
          )}
          <button type="submit" className="primary-btn" disabled={loading}>
            {loading ? '提交中…' : '提交申请'}
          </button>
        </form>
        <div className="auth-footer">
          已有账号？<Link to="/login">去登录</Link>
          <span style={{ margin: '0 8px' }}>|</span>
          <Link to="/register">返回注册页</Link>
        </div>
      </div>
      <Modal
        title="申请已提交"
        open={successModalVisible}
        onOk={handleModalOk}
        cancelButtonProps={{ style: { display: 'none' } }}
        closable={false}
      >
        <p>您的信息已提交至审核员进行审核，审核完成后方能登录。</p>
      </Modal>
    </div>
  );
}

export default RegisterStaff;
