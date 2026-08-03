import React, { useState, useEffect } from 'react';
import {
  Card,
  Table,
  Typography,
  Button,
  Space,
  Tag,
  Drawer,
  Descriptions,
  Radio,
  Input,
  message,
} from 'antd';

const { Title } = Typography;
const { TextArea } = Input;

const STATUS_MAP = {
  pending: { text: '待审核', color: 'orange' },
  approved: { text: '已通过', color: 'green' },
  rejected: { text: '已驳回', color: 'red' },
};

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:4000';

/** 将相对路径转为完整 URL，确保图片能从后端正确加载 */
function resolveImageUrl(url) {
  if (!url || typeof url !== 'string') return '';
  const u = url.trim();
  if (u.startsWith('http://') || u.startsWith('https://')) return u;
  const base = API_BASE.replace(/\/$/, '');
  return `${base}${u.startsWith('/') ? '' : '/'}${u}`;
}

/**
 * 管理员端 - 医生资质审核
 * 对接真实 API，展示医生注册申请
 */
function DoctorAudit() {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [currentDoctor, setCurrentDoctor] = useState(null);
  const [auditResult, setAuditResult] = useState('approved');
  const [auditRemarkText, setAuditRemarkText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const { getDoctorApplications } = await import('../../api/adminUser');
      const data = await getDoctorApplications();
      setList(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(e.message || '加载失败');
      setList([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openDrawer = (record) => {
    setCurrentDoctor(record);
    setAuditResult('approved');
    setAuditRemarkText(record.audit_remark || '');
    setDrawerVisible(true);
  };

  const closeDrawer = () => {
    setDrawerVisible(false);
    setCurrentDoctor(null);
    setAuditRemarkText('');
  };

  const submitAudit = async () => {
    if (!currentDoctor) return;
    if (auditResult === 'rejected' && !auditRemarkText.trim()) {
      message.warning('驳回时请填写审核意见');
      return;
    }
    setSubmitting(true);
    try {
      const { patchDoctorApplication } = await import('../../api/adminUser');
      await patchDoctorApplication(currentDoctor.id, {
        status: auditResult,
        audit_remark: auditRemarkText.trim()
      });
      message.success('审核已提交');
      closeDrawer();
      load();
    } catch (e) {
      message.error(e.message || '提交失败');
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    { title: '医生姓名', dataIndex: 'name', key: 'name' },
    { title: '所属科室', dataIndex: 'department', key: 'department' },
    { title: '职称', dataIndex: 'title', key: 'title' },
    {
      title: '申请时间',
      dataIndex: 'applied_at',
      key: 'applied_at',
      render: (v) => (v ? new Date(v).toLocaleString('zh-CN') : '—')
    },
    {
      title: '当前状态',
      dataIndex: 'status',
      key: 'status',
      render: (s) => <Tag color={STATUS_MAP[s]?.color}>{STATUS_MAP[s]?.text || s}</Tag>
    },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => (
        <Space>
          <Button type="link" size="small" onClick={() => openDrawer(record)}>
            查看资料
          </Button>
          <Button type="link" size="small" onClick={() => openDrawer(record)}>
            审核
          </Button>
        </Space>
      )
    }
  ];

  const isPending = currentDoctor?.status === 'pending';

  return (
    <div>
      <Title level={4} style={{ marginBottom: 16 }}>
        医生资质审核
      </Title>
      {error && <p style={{ color: '#ff4d4f', marginBottom: 12 }}>{error}</p>}
      <Card>
        <Table
          rowKey="id"
          columns={columns}
          dataSource={list}
          loading={loading}
          pagination={{ pageSize: 10 }}
          size="small"
          locale={{ emptyText: '暂无待审核申请' }}
        />
      </Card>
      <Drawer
        title="医生资料与审核"
        placement="right"
        width={480}
        open={drawerVisible}
        onClose={closeDrawer}
        footer={
          isPending ? (
            <div style={{ textAlign: 'right' }}>
              <Button onClick={closeDrawer} style={{ marginRight: 8 }}>
                取消
              </Button>
              <Button type="primary" onClick={submitAudit} loading={submitting}>
                提交审核
              </Button>
            </div>
          ) : null
        }
      >
        {currentDoctor && (
          <>
            <Descriptions title="医生基本信息" column={1} size="small" style={{ marginBottom: 24 }}>
              <Descriptions.Item label="姓名">{currentDoctor.name}</Descriptions.Item>
              <Descriptions.Item label="手机">{currentDoctor.phone || '—'}</Descriptions.Item>
              <Descriptions.Item label="所属科室">{currentDoctor.department || '—'}</Descriptions.Item>
              <Descriptions.Item label="职称">{currentDoctor.title || '—'}</Descriptions.Item>
              <Descriptions.Item label="执业编号">{currentDoctor.license_number || '—'}</Descriptions.Item>
              <Descriptions.Item label="医生简介">
                <div style={{ whiteSpace: 'pre-wrap', maxHeight: 100, overflow: 'auto' }}>
                  {currentDoctor.intro || '—'}
                </div>
              </Descriptions.Item>
              <Descriptions.Item label="申请时间">
                {currentDoctor.applied_at ? new Date(currentDoctor.applied_at).toLocaleString('zh-CN') : '—'}
              </Descriptions.Item>
            </Descriptions>
            {(() => {
              const rawUrls = currentDoctor.license_image_urls && Array.isArray(currentDoctor.license_image_urls) && currentDoctor.license_image_urls.length > 0
                ? currentDoctor.license_image_urls
                : (currentDoctor.license_image_url || currentDoctor.licenseImage) ? [currentDoctor.license_image_url || currentDoctor.licenseImage] : [];
              const urls = rawUrls.map(resolveImageUrl).filter(Boolean);
              if (urls.length === 0) return null;
              return (
                <div style={{ marginBottom: 24 }}>
                  <Typography.Text strong style={{ display: 'block', marginBottom: 8 }}>
                    执业医师证书
                  </Typography.Text>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
                    {urls.map((url, idx) => (
                      <img
                        key={idx}
                        src={url}
                        alt={`执业医师证书${idx + 1}`}
                        style={{ maxWidth: '100%', maxHeight: 300, objectFit: 'contain', border: '1px solid #f0f0f0', borderRadius: 8 }}
                      />
                    ))}
                  </div>
                </div>
              );
            })()}
            <Descriptions title="所属医院信息" column={1} size="small" style={{ marginBottom: 24 }}>
              <Descriptions.Item label="医院名称">{currentDoctor.hospital || '—'}</Descriptions.Item>
              <Descriptions.Item label="地址">{currentDoctor.hospital_address || '—'}</Descriptions.Item>
            </Descriptions>
            <div style={{ borderTop: '1px solid #f0f0f0', paddingTop: 16 }}>
              <Typography.Text strong style={{ display: 'block', marginBottom: 12 }}>
                审核区域
              </Typography.Text>
              {isPending ? (
                <>
                  <div style={{ marginBottom: 12 }}>
                    <Typography.Text type="secondary" style={{ display: 'block', marginBottom: 4 }}>
                      审核结果
                    </Typography.Text>
                    <Radio.Group value={auditResult} onChange={(e) => setAuditResult(e.target.value)}>
                      <Radio value="approved">通过</Radio>
                      <Radio value="rejected">驳回</Radio>
                    </Radio.Group>
                  </div>
                  <div>
                    <Typography.Text type="secondary" style={{ display: 'block', marginBottom: 4 }}>
                      审核意见
                    </Typography.Text>
                    <TextArea
                      rows={3}
                      placeholder="请填写审核意见（驳回时必填）"
                      value={auditRemarkText}
                      onChange={(e) => setAuditRemarkText(e.target.value)}
                    />
                  </div>
                </>
              ) : (
                <>
                  <div style={{ marginBottom: 8 }}>
                    <Typography.Text type="secondary">审核结果：</Typography.Text>
                    <Tag color={STATUS_MAP[currentDoctor.status]?.color}>
                      {STATUS_MAP[currentDoctor.status]?.text}
                    </Tag>
                  </div>
                  {currentDoctor.audit_remark && (
                    <div>
                      <Typography.Text type="secondary">审核意见：</Typography.Text>
                      <div style={{ marginTop: 4 }}>{currentDoctor.audit_remark}</div>
                    </div>
                  )}
                </>
              )}
            </div>
          </>
        )}
      </Drawer>
    </div>
  );
}

export default DoctorAudit;
