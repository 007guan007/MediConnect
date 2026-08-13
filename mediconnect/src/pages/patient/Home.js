import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Layout,
  Row,
  Col,
  Card,
  Typography,
  Button,
  Alert,
  Space,
} from 'antd';
import {
  MessageOutlined,
  HeartOutlined,
  MedicineBoxOutlined,
  UserOutlined,
  FormOutlined,
} from '@ant-design/icons';
import { getStoredUser } from '../../utils/user';
import '../../styles/patient/Home.css';

const { Content, Footer } = Layout;
const { Title, Text } = Typography;

/**
 * 功能卡片内的浮动粒子（少量点缀，不干扰交互）
 */
function FeatureCardParticles({ color }) {
  const dots = [
    { left: '80%', top: '16%', size: 5 },
    { left: '14%', top: '74%', size: 4 },
    { left: '88%', top: '60%', size: 3 },
  ];
  return (
    <span className="feature-card-particles" aria-hidden="true">
      {dots.map((d, i) => (
        <span
          key={i}
          className="feature-card-particle"
          style={{
            left: d.left,
            top: d.top,
            width: d.size,
            height: d.size,
            background: color,
            animationDelay: `${-i * 1.6}s`,
          }}
        />
      ))}
    </span>
  );
}

/**
 * 患者端首页：展示登录用户姓名、账号及真实问诊记录
 */
function PatientHome() {
  const navigate = useNavigate();
  const [userInfo, setUserInfo] = useState({ name: '', username: '' });

  useEffect(() => {
    const user = getStoredUser();
    if (user) {
      setUserInfo({ name: user.name || user.username || '用户', username: user.username || '' });
    }
  }, []);

  return (
    <Layout className="patient-home-layout">
      <Content className="patient-home-content">
        <div className="patient-home-inner">
          {/* （1）顶部欢迎与用户状态区 */}
          <Row gutter={[24, 24]} align="middle" className="patient-home-section">
            <Col xs={24} lg={14}>
              <Title level={3} style={{ marginBottom: 8 }}>
                患者端首页
              </Title>
              <Text type="secondary" style={{ fontSize: 14 }}>
                欢迎使用 MediConnect 在线医疗平台，您可以在这里完成常用医疗服务。
              </Text>
            </Col>
            <Col xs={24} lg={10}>
              <Card size="small" className="patient-home-user-card">
                <Space direction="vertical" size="small">
                  <Text strong>
                    <UserOutlined style={{ marginRight: 8 }} />
                    {userInfo.name}
                  </Text>
                  {userInfo.username && (
                    <Text type="secondary" style={{ fontSize: 13 }}>
                      账号：{userInfo.username}
                    </Text>
                  )}
                </Space>
              </Card>
            </Col>
          </Row>

          {/* （2）核心功能入口区 — CSS Grid 布局 */}
          <div className="patient-home-section feature-grid">
            <div className="feature-card" onClick={() => navigate('/patient/consultation')}>
              <FeatureCardParticles color="#1890ff" />
              <div className="feature-card-icon" style={{ background: 'linear-gradient(135deg, #1890ff20, #1890ff08)' }}>
                <MessageOutlined className="feature-card-icon-symbol" style={{ color: '#1890ff' }} />
              </div>
              <div className="feature-card-body">
                <h3 className="feature-card-title">在线问诊</h3>
                <p className="feature-card-desc">图文／语音／视频方式与医生实时沟通</p>
              </div>
              <div className="feature-card-action">
                <span className="feature-card-btn">发起问诊</span>
              </div>
            </div>
            <div className="feature-card" onClick={() => navigate('/patient/health')}>
              <FeatureCardParticles color="#52c41a" />
              <div className="feature-card-icon" style={{ background: 'linear-gradient(135deg, #52c41a20, #52c41a08)' }}>
                <HeartOutlined className="feature-card-icon-symbol" style={{ color: '#52c41a' }} />
              </div>
              <div className="feature-card-body">
                <h3 className="feature-card-title">健康管理</h3>
                <p className="feature-card-desc">记录与查看个人健康数据和体检报告</p>
              </div>
              <div className="feature-card-action">
                <span className="feature-card-btn">进入健康档案</span>
              </div>
            </div>
            <div className="feature-card" onClick={() => navigate('/patient/medicine')}>
              <FeatureCardParticles color="#fa8c16" />
              <div className="feature-card-icon" style={{ background: 'linear-gradient(135deg, #fa8c1620, #fa8c1608)' }}>
                <MedicineBoxOutlined className="feature-card-icon-symbol" style={{ color: '#fa8c16' }} />
              </div>
              <div className="feature-card-body">
                <h3 className="feature-card-title">药品咨询</h3>
                <p className="feature-card-desc">查询药品信息，获取用药指导</p>
              </div>
              <div className="feature-card-action">
                <span className="feature-card-btn">咨询药师</span>
              </div>
            </div>
            <div className="feature-card" onClick={() => navigate('/patient/prescriptions')}>
              <FeatureCardParticles color="#722ed1" />
              <div className="feature-card-icon" style={{ background: 'linear-gradient(135deg, #722ed120, #722ed108)' }}>
                <FormOutlined className="feature-card-icon-symbol" style={{ color: '#722ed1' }} />
              </div>
              <div className="feature-card-body">
                <h3 className="feature-card-title">我的处方</h3>
                <p className="feature-card-desc">查看医生开具的电子处方和用药明细</p>
              </div>
              <div className="feature-card-action">
                <span className="feature-card-btn">查看处方</span>
              </div>
            </div>
          </div>

          {/* （3）健康提醒与系统提示区 */}
          <div className="patient-home-section">
            <Alert
              message="健康提醒"
              description="请定期记录血压数据，便于医生更好地了解您的健康状况。"
              type="info"
              showIcon
              style={{ marginBottom: 12 }}
            />
            <Alert
              message="系统提示"
              description="在线问诊仅作为健康咨询参考，具体诊疗请遵医嘱。"
              type="warning"
              showIcon
            />
          </div>
        </div>
      </Content>

      {/* （4）底部信息区 */}
      <Footer className="patient-home-footer">
        <Row justify="space-between" align="middle">
          <Col>
            <Text type="secondary" style={{ fontSize: 12 }}>
              医疗免责声明：本平台提供的信息仅供参考，不能替代专业医疗诊断与治疗，如有不适请及时就医。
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

export default PatientHome;
