import React, { useState, useEffect } from 'react';
import { Card, Form, Input, Button, message, Avatar, Select, Divider } from 'antd';
import { UserOutlined, SendOutlined } from '@ant-design/icons';
import { getAdminMe, updateAdminMe, uploadAvatar } from '../../api/adminUser';
import { getStoredUser, updateStoredUser } from '../../utils/user';

const BASE = process.env.REACT_APP_API_URL || 'http://localhost:4000';

/**
 * 管理员 - 个人设置（昵称、头像）
 */
function AdminSettings() {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState(null);
  const [uploading, setUploading] = useState(false);

  const loadMe = () => {
    return getAdminMe()
      .then((data) => {
        form.setFieldsValue({ name: data.name || '' });
        setAvatarUrl(data.avatar_url || null);
        return data;
      });
  };

  useEffect(() => {
    setLoading(true);
    loadMe()
      .catch((e) => message.error(e.message || '加载失败'))
      .finally(() => setLoading(false));
  }, []);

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
    const name = values.name?.trim();
    if (!name) {
      message.warning('请输入昵称');
      return;
    }
    setSaving(true);
    try {
      await updateAdminMe({ name });
      message.success('保存成功');
      updateStoredUser({ name });
    } catch (e) {
      message.error(e.message || '保存失败');
    } finally {
      setSaving(false);
    }
  };

  const fullAvatarUrl = avatarUrl && (avatarUrl.startsWith('http') ? avatarUrl : `${BASE}${avatarUrl}`);

  const [broadcastRole, setBroadcastRole] = useState('patient');
  const [broadcastTitle, setBroadcastTitle] = useState('');
  const [broadcastContent, setBroadcastContent] = useState('');
  const [sending, setSending] = useState(false);

  const handleBroadcast = async () => {
    if (!broadcastTitle.trim()) {
      message.warning('请输入通知标题');
      return;
    }
    setSending(true);
    try {
      const BASE = process.env.REACT_APP_API_URL || 'http://localhost:4000';
      const user = getStoredUser() || {};
      const res = await fetch(`${BASE}/api/notifications/broadcast`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': String(user.id),
          'x-user-role': user.role
        },
        body: JSON.stringify({
          role: broadcastRole,
          title: broadcastTitle.trim(),
          content: broadcastContent.trim()
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || '发送失败');
      message.success(data.message);
      setBroadcastTitle('');
      setBroadcastContent('');
    } catch (err) {
      message.error(err.message);
    }
    setSending(false);
  };

  return (
    <div style={{ padding: 24 }}>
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
                    updateAdminMe({ avatar_url: null })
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
        <Form form={form} layout="vertical" onFinish={onFinish} style={{ maxWidth: 400 }}>
          <Form.Item label="昵称" name="name" rules={[{ required: true, message: '请输入昵称' }]}>
            <Input placeholder="管理员昵称" maxLength={50} />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" loading={saving}>
              保存
            </Button>
          </Form.Item>
        </Form>
      </Card>

      <Card title="发送系统通知" style={{ marginTop: 24 }}>
        <Form layout="vertical" style={{ maxWidth: 500 }}>
          <Form.Item label="发送对象" required>
            <Select value={broadcastRole} onChange={setBroadcastRole}>
              <Select.Option value="patient">所有患者</Select.Option>
              <Select.Option value="doctor">所有医生</Select.Option>
              <Select.Option value="admin">所有管理员</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item label="通知标题" required>
            <Input
              placeholder="请输入通知标题"
              value={broadcastTitle}
              onChange={(e) => setBroadcastTitle(e.target.value)}
              maxLength={200}
            />
          </Form.Item>
          <Form.Item label="通知内容">
            <Input.TextArea
              placeholder="请输入通知内容（可选）"
              value={broadcastContent}
              onChange={(e) => setBroadcastContent(e.target.value)}
              rows={3}
              maxLength={500}
            />
          </Form.Item>
          <Form.Item>
            <Button type="primary" icon={<SendOutlined />} loading={sending} onClick={handleBroadcast}>
              发送通知
            </Button>
          </Form.Item>
        </Form>
      </Card>
    </div>
  );
}

export default AdminSettings;
