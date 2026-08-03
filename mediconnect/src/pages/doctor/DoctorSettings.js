import React, { useState, useEffect } from 'react';
import { Card, Form, Input, Select, Button, message, Avatar } from 'antd';
import { UserOutlined } from '@ant-design/icons';
import { getDoctorMe, updateDoctorMe, uploadAvatar } from '../../api/doctor';
import { getStoredUser, updateStoredUser } from '../../utils/user';
import '../../styles/doctor/Dashboard.css';

const BASE = process.env.REACT_APP_API_URL || 'http://localhost:4000';

/**
 * 医生端 - 个人设置（修改昵称、密码、性别、电话、所属科室）
 */
function DoctorSettings() {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState(null);
  const [uploading, setUploading] = useState(false);

  const loadMe = () => {
    return getDoctorMe()
      .then((data) => {
        form.setFieldsValue({
          name: data.name || '',
          phone: data.phone || '',
          age: data.age != null ? data.age : undefined,
          email: data.email || '',
          gender: data.gender || undefined,
          department: data.department || '',
          intro: data.intro || ''
        });
        setAvatarUrl(data.avatar_url || null);
        return data;
      });
  };

  useEffect(() => {
    setLoading(true);
    loadMe()
      .catch((e) => message.error(e.message || '加载失败'))
      .finally(() => setLoading(false));
  }, [form]);

  const handleAvatarChange = (e) => {
    const file = e.target?.files?.[0];
    if (!file || !/^image\/(jpeg|jpg|png|gif|webp)$/i.test(file.type)) {
      message.warning('请选择图片文件（JPG/PNG/GIF/WebP）');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      message.warning('图片大小不超过 2MB');
      return;
    }
    setUploading(true);
    uploadAvatar(file)
      .then((data) => {
        setAvatarUrl(data.avatar_url);
        message.success('头像已更新');
        return loadMe();
      })
      .then((data) => {
        if (data && data.avatar_url != null) {
          updateStoredUser({ avatar_url: data.avatar_url });
        }
      })
      .catch((err) => message.error(err.message || '上传失败'))
      .finally(() => { setUploading(false); e.target.value = ''; });
  };

  const onFinish = async (values) => {
    setSaving(true);
    try {
      const body = {};
      if (values.name != null) body.name = values.name.trim();
      if (values.phone != null) body.phone = values.phone.trim();
      if (values.age !== undefined && values.age !== null && values.age !== '') {
        const ageNum = parseInt(values.age, 10);
        if (Number.isNaN(ageNum) || ageNum < 0 || ageNum > 150) {
          message.warning('请填写有效年龄（0-150）');
          setSaving(false);
          return;
        }
        body.age = ageNum;
      } else if (values.age === '' || values.age === null) {
        body.age = null;
      }
      if (values.email !== undefined) body.email = values.email?.trim() || null;
      if (values.gender !== undefined) body.gender = values.gender || null;
      if (values.department !== undefined) body.department = values.department?.trim() || null;
      if (values.intro !== undefined) body.intro = values.intro?.trim() || null;
      if (values.new_password && values.new_password.trim() !== '') {
        body.current_password = values.current_password;
        body.new_password = values.new_password.trim();
      }
      if (Object.keys(body).length === 0) {
        message.info('未修改任何内容');
        setSaving(false);
        return;
      }
      await updateDoctorMe(body);
      message.success('保存成功');
      if (body.name !== undefined) {
        updateStoredUser({ name: body.name });
      }
      form.setFieldsValue({ current_password: '', new_password: '', confirm_password: '' });
    } catch (e) {
      message.error(e.message || '保存失败');
    } finally {
      setSaving(false);
    }
  };

  const fullAvatarUrl = avatarUrl && (avatarUrl.startsWith('http') ? avatarUrl : `${BASE}${avatarUrl}`);

  return (
    <div className="doctor-settings-wrap">
      <Card title="个人设置" loading={loading}>
        <div style={{ marginBottom: 24, display: 'flex', alignItems: 'center', gap: 16 }}>
          <Avatar
            size={64}
            src={fullAvatarUrl}
            icon={!fullAvatarUrl && <UserOutlined />}
          />
          <div>
            <div style={{ marginBottom: 8 }}>头像</div>
            <span style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <label className="ant-btn ant-btn-default" style={{ margin: 0 }}>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/gif,image/webp"
                  style={{ display: 'none' }}
                  onChange={handleAvatarChange}
                  disabled={uploading}
                />
                {uploading ? '上传中...' : '更换头像'}
              </label>
              {fullAvatarUrl && (
                <Button
                  type="link"
                  danger
                  size="small"
                  onClick={() => {
                    updateDoctorMe({ avatar_url: null })
                      .then(() => {
                        setAvatarUrl(null);
                        message.success('已移除头像');
                        return loadMe();
                      })
                      .then(() => {
                        updateStoredUser({ avatar_url: null });
                      })
                      .catch((e) => message.error(e.message || '操作失败'));
                  }}
                >
                  移除头像
                </Button>
              )}
            </span>
          </div>
        </div>
        <Form form={form} layout="vertical" onFinish={onFinish}>
          <Form.Item label="用户昵称" name="name" rules={[{ required: true, message: '请输入昵称' }]}>
            <Input placeholder="请输入昵称" maxLength={50} />
          </Form.Item>
          <Form.Item label="电话" name="phone">
            <Input placeholder="请输入电话" maxLength={20} />
          </Form.Item>
          <Form.Item
            label="年龄"
            name="age"
            rules={[
              {
                validator(_, value) {
                  if (value === '' || value === null || value === undefined) return Promise.resolve();
                  const n = typeof value === 'number' ? value : parseInt(value, 10);
                  if (Number.isNaN(n) || n < 0 || n > 150) return Promise.reject(new Error('年龄须为 0-150 之间的整数'));
                  return Promise.resolve();
                }
              }
            ]}
          >
            <Input type="number" min={0} max={150} placeholder="请输入年龄（选填）" />
          </Form.Item>
          <Form.Item
            label="邮箱"
            name="email"
            rules={[{ type: 'email', message: '请输入有效的邮箱地址' }]}
          >
            <Input placeholder="请输入邮箱" maxLength={100} />
          </Form.Item>
          <Form.Item label="性别" name="gender">
            <Select placeholder="请选择性别" allowClear options={[
              { value: '男', label: '男' },
              { value: '女', label: '女' },
              { value: '其他', label: '其他' }
            ]} />
          </Form.Item>
          <Form.Item label="所属科室" name="department">
            <Input placeholder="请输入所属科室" maxLength={100} />
          </Form.Item>
          <Form.Item label="个人简介" name="intro">
            <Input.TextArea placeholder="请输入个人简介，患者选医生时可查看" maxLength={2000} rows={4} showCount />
          </Form.Item>
          <Form.Item label="当前密码" name="current_password">
            <Input.Password placeholder="修改密码时填写" autoComplete="current-password" />
          </Form.Item>
          <Form.Item label="新密码" name="new_password">
            <Input.Password placeholder="不修改请留空" minLength={6} autoComplete="new-password" />
          </Form.Item>
          <Form.Item
            label="确认新密码"
            name="confirm_password"
            dependencies={['new_password']}
            rules={[
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (!value || getFieldValue('new_password') === value) return Promise.resolve();
                  return Promise.reject(new Error('两次输入的新密码不一致'));
                }
              })
            ]}
          >
            <Input.Password placeholder="再次输入新密码" autoComplete="new-password" />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" loading={saving}>
              保存
            </Button>
          </Form.Item>
        </Form>
      </Card>
    </div>
  );
}

export default DoctorSettings;
