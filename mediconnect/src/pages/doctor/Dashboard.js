import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Layout,
  Row,
  Col,
  Card,
  Typography,
  Button,
  Table,
  Alert,
  Space,
  Switch,
} from 'antd';
import {
  MessageOutlined,
  TeamOutlined,
  FileTextOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { getOrders } from '../../api/consultation';
import { getDoctorMe } from '../../api/doctor';
import { CONSULT_STATUS, CONSULT_TYPE, WORK_STATUS } from '../../utils/constants';
import { getStoredUser } from '../../utils/user';
import { formatDateTime } from '../../utils/format';
import '../../styles/doctor/Dashboard.css';

const { Content, Footer } = Layout;
const { Title, Text } = Typography;

/**
 * 医生端首页（工作台）
 * PC 端，Ant Design Layout，居中最大宽度 1200px，纵向分区
 */
function DoctorDashboard() {
  const navigate = useNavigate();
  const [doctorInfo, setDoctorInfo] = useState({ name: '', department: '—' });
  const [workStatus, setWorkStatus] = useState('idle'); // busy | idle | offline
  const [tableData, setTableData] = useState([]);
  const [tableLoading, setTableLoading] = useState(true);
  const [tableError, setTableError] = useState('');

  useEffect(() => {
    getDoctorMe()
      .then((me) => setDoctorInfo({
        name: me.name || me.username || '医生',
        department: me.department || '—'
      }))
      .catch(() => {
          const user = getStoredUser();
          if (user) {
            setDoctorInfo({ name: user.name || user.username || '医生', department: '—' });
          }
        });
  }, []);

  useEffect(() => {
    getOrders()
      .then((all) => {
        const needAttention = (all || []).filter((o) => o.status === 'in_progress');
        needAttention.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        setTableData(needAttention);
      })
      .catch((e) => setTableError(e.message))
      .finally(() => setTableLoading(false));
  }, []);

  const columns = [
    {
      title: '患者',
      dataIndex: 'patient_id',
      key: 'patient_id',
      render: (pid) => `患者 #${pid}`,
    },
    {
      title: '问诊类型',
      dataIndex: 'consultation_type',
      key: 'consultation_type',
      render: (t) => CONSULT_TYPE[t] || t,
    },
    {
      title: '提交时间',
      dataIndex: 'created_at',
      key: 'created_at',
      render: (v) => (v ? formatDateTime(v) : '—'),
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (s) => CONSULT_STATUS[s] || s,
    },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => (
        <Button type="link" size="small" onClick={() => navigate(`/doctor/consultation/${record.id}`)}>
          进入问诊
        </Button>
      ),
    },
  ];

  return (
    <Layout className="doctor-dashboard-layout">
      <Content className="doctor-dashboard-content">
        <div className="doctor-dashboard-inner">
          {/* 1. 顶部医生信息与状态区 */}
          <Row gutter={[24, 24]} align="middle" className="doctor-dashboard-section">
            <Col xs={24} lg={14}>
              <Title level={3} style={{ marginBottom: 8 }}>
                医生端首页
              </Title>
              <Text type="secondary" style={{ fontSize: 14 }}>
                欢迎回来，以下是您当前的接诊状态
              </Text>
            </Col>
            <Col xs={24} lg={10}>
              <Card size="small" className="doctor-dashboard-user-card">
                <Space direction="vertical" size="small">
                  <Text strong>
                    <UserOutlined style={{ marginRight: 8 }} />
                    {doctorInfo.name}
                  </Text>
                  <Text type="secondary" style={{ fontSize: 13 }}>
                    科室：{doctorInfo.department}
                  </Text>
                  <Space>
                    <Text type="secondary" style={{ fontSize: 13 }}>
                      当前状态：{WORK_STATUS[workStatus]}
                    </Text>
                    <Switch
                      checked={workStatus === 'busy'}
                      onChange={(checked) => setWorkStatus(checked ? 'busy' : 'idle')}
                    />
                  </Space>
                </Space>
              </Card>
            </Col>
          </Row>

          {/* 2. 核心工作入口区 */}
          <Row gutter={[24, 24]} className="doctor-dashboard-section">
            <Col xs={24} md={8}>
              <Card
                className="doctor-dashboard-feature-card"
                hoverable
                actions={[
                  <Button type="primary" key="action" block onClick={() => navigate('/doctor/consultation')}>
                    进入接诊列表
                  </Button>,
                ]}
              >
                <Card.Meta
                  avatar={<MessageOutlined style={{ fontSize: 32, color: '#1890ff' }} />}
                  title="在线接诊"
                  description="查看并处理患者的在线问诊请求"
                />
              </Card>
            </Col>
            <Col xs={24} md={8}>
              <Card
                className="doctor-dashboard-feature-card"
                hoverable
                actions={[
                  <Button type="primary" key="action" block onClick={() => navigate('/doctor/patients')}>
                    患者列表
                  </Button>,
                ]}
              >
                <Card.Meta
                  avatar={<TeamOutlined style={{ fontSize: 32, color: '#52c41a' }} />}
                  title="患者管理"
                  description="查看历史患者与诊疗记录"
                />
              </Card>
            </Col>
            <Col xs={24} md={8}>
              <Card
                className="doctor-dashboard-feature-card"
                hoverable
                actions={[
                  <Button type="primary" key="action" block onClick={() => navigate('/doctor/prescriptions')}>
                    处方管理
                  </Button>,
                ]}
              >
                <Card.Meta
                  avatar={<FileTextOutlined style={{ fontSize: 32, color: '#fa8c16' }} />}
                  title="处方与诊断记录"
                  description="管理历史诊断与电子处方"
                />
              </Card>
            </Col>
          </Row>

          {/* 3. 待处理 / 进行中问诊区 */}
          <div className="doctor-dashboard-section">
            <Card title="待处理 / 进行中问诊" size="small" className="doctor-dashboard-card">
              {tableError && (
                <Alert message={tableError} type="warning" showIcon style={{ marginBottom: 12 }} />
              )}
              <Table
                size="small"
                rowKey="id"
                columns={columns}
                dataSource={tableData}
                loading={tableLoading}
                scroll={{ x: 600 }}
                pagination={{ pageSize: 5 }}
              />
            </Card>
          </div>

          {/* 4. 收入与工作统计区（简化） */}
          <div className="doctor-dashboard-section">
            <Card size="small" className="doctor-dashboard-card">
              <Text type="secondary">
                待处理 {tableData.filter((o) => o.status === 'pending').length} 单 · 进行中 {tableData.filter((o) => o.status === 'in_progress').length} 单
              </Text>
            </Card>
          </div>

          {/* 5. 医生端合规与提示区 */}
          <div className="doctor-dashboard-section">
            <Alert
              message="诊断建议需人工审核"
              description="平台上的诊断建议均需由医生人工审核后发出，不采用自动生成诊断。"
              type="info"
              showIcon
              style={{ marginBottom: 12 }}
            />
            <Alert
              message="平台不替代线下诊疗"
              description="在线问诊仅作为健康咨询参考，不能替代线下医院诊疗，如有必要请建议患者线下就医。"
              type="warning"
              showIcon
            />
          </div>
        </div>
      </Content>

      {/* 6. 底部信息区 */}
      <Footer className="doctor-dashboard-footer">
        <Row justify="space-between" align="middle">
          <Col>
            <Text type="secondary" style={{ fontSize: 12 }}>
              医疗免责声明：本平台提供的信息仅供参考，不能替代专业医疗诊断与治疗。
            </Text>
          </Col>
          <Col>
            <Button type="link" size="small" onClick={() => navigate('/help')}>
              帮助中心
            </Button>
          </Col>
        </Row>
      </Footer>
    </Layout>
  );
}

export default DoctorDashboard;
