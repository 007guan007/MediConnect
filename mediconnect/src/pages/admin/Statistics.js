import React, { useState, useEffect, useCallback } from 'react';
import { Card, Row, Col, Typography, Statistic, Spin, message, Button } from 'antd';
import { UserOutlined, TeamOutlined, FileTextOutlined, RiseOutlined, ReloadOutlined } from '@ant-design/icons';
import { Line, Pie } from '@ant-design/charts';
import { getAdminStatistics } from '../../api/adminUser';

const { Title, Paragraph, Text } = Typography;

const lineConfig = {
  xField: 'date',
  yField: 'count',
  smooth: true,
  xAxis: { tickCount: 5 },
  yAxis: { title: { text: '问诊数' } },
  padding: 'auto',
  height: 280,
};

const pieConfig = {
  angleField: 'value',
  colorField: 'type',
  radius: 0.8,
  label: false,
  legend: { position: 'bottom' },
  height: 280,
};

/**
 * 管理员端 - 数据统计
 * 顶部 4 个指标卡片 + 中部折线图/饼图，对接后端 API
 */
function Statistics() {
  const [overview, setOverview] = useState({
    userTotal: 0,
    doctorTotal: 0,
    orderTotal: 0,
    todayOrders: 0
  });
  const [trend, setTrend] = useState([]);
  const [typeDistribution, setTypeDistribution] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const fetchData = useCallback(() => {
    setLoading(true);
    setError(false);
    getAdminStatistics()
      .then((res) => {
        setOverview(res.overview || { userTotal: 0, doctorTotal: 0, orderTotal: 0, todayOrders: 0 });
        setTrend(res.trend || []);
        setTypeDistribution(res.typeDistribution || []);
      })
      .catch((e) => {
        message.error(e.message || '加载失败');
        setError(true);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  // 切换回本页标签时自动刷新
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') fetchData();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [fetchData]);

  if (loading) {
    return (
      <div>
        <Title level={4} style={{ marginBottom: 16 }}>
          数据统计
        </Title>
        <Spin spinning tip="加载中...">
          <div style={{ minHeight: 300 }} />
        </Spin>
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <Title level={4} style={{ margin: 0 }}>数据统计</Title>
          <Button icon={<ReloadOutlined />} onClick={fetchData}>
            重试
          </Button>
        </div>
        <Card>
          <Paragraph style={{ marginBottom: 0, color: 'rgba(0,0,0,0.45)' }}>
            数据加载失败，请点击「重试」或刷新页面。
          </Paragraph>
        </Card>
      </div>
    );
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <Title level={4} style={{ margin: 0 }}>数据统计</Title>
        <Button
          icon={<ReloadOutlined />}
          onClick={fetchData}
          loading={loading}
        >
          刷新
        </Button>
      </div>
      <Row gutter={[24, 24]}>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="用户总数"
              value={overview.userTotal}
              prefix={<UserOutlined />}
              suffix="人"
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="医生数量"
              value={overview.doctorTotal}
              prefix={<TeamOutlined />}
              suffix="人"
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="问诊总量"
              value={overview.orderTotal}
              prefix={<FileTextOutlined />}
              suffix="单"
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="今日问诊数"
              value={overview.todayOrders}
              prefix={<RiseOutlined />}
              suffix="单"
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[24, 24]} style={{ marginTop: 24 }}>
        <Col xs={24} lg={14}>
          <Card title="问诊量趋势">
            <Line {...lineConfig} data={trend} />
          </Card>
        </Col>
        <Col xs={24} lg={10}>
          <Card title="问诊类型占比">
            <Pie {...pieConfig} data={typeDistribution} />
          </Card>
        </Col>
      </Row>

      <Card style={{ marginTop: 24 }}>
        <Paragraph style={{ marginBottom: 8, color: 'rgba(0,0,0,0.45)', fontSize: 12 }}>
          <Text strong style={{ color: 'rgba(0,0,0,0.65)' }}>数据统计周期：</Text>
          本页数据统计周期：近 30 天（问诊趋势）/ 全周期（问诊类型占比及核心指标）。
        </Paragraph>
        <Paragraph style={{ marginBottom: 0, color: 'rgba(0,0,0,0.45)', fontSize: 12 }}>
          <Text strong style={{ color: 'rgba(0,0,0,0.65)' }}>数据来源说明：</Text>
          以上数据来源于平台业务系统，仅供管理端参考。
        </Paragraph>
      </Card>
    </div>
  );
}

export default Statistics;
