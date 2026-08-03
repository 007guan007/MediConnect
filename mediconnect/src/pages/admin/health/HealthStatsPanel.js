import React, { useState, useEffect } from 'react';
import { Card, Row, Col, Statistic, Typography, Alert } from 'antd';
import { FileTextOutlined, WarningOutlined, PercentageOutlined } from '@ant-design/icons';
import { getHealthStats } from '../../../api/adminHealth';

const { Text } = Typography;

/**
 * 健康数据统计面板：总量、异常条数、异常比例（脱敏，Card + Statistic）
 */
function HealthStatsPanel() {
  const [stats, setStats] = useState({ totalRecords: 0, abnormalCount: 0, abnormalRatio: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    getHealthStats()
      .then((data) => setStats(data || { totalRecords: 0, abnormalCount: 0, abnormalRatio: 0 }))
      .catch(() => setStats({ totalRecords: 0, abnormalCount: 0, abnormalRatio: 0 }))
      .finally(() => setLoading(false));
  }, []);

  return (
    <Card title="健康数据统计面板">
      <Alert
        type="info"
        showIcon
        message="数据已脱敏"
        description="以下为平台聚合统计结果，不涉及个人隐私，仅用于平台管理与合规监管。"
        style={{ marginBottom: 16 }}
      />
      <Row gutter={[24, 24]}>
        <Col xs={24} sm={8}>
          <Card loading={loading}>
            <Statistic
              title="平台健康数据总量"
              value={stats.totalRecords}
              prefix={<FileTextOutlined />}
              suffix="条"
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card loading={loading}>
            <Statistic
              title="异常数据条数"
              value={stats.abnormalCount}
              prefix={<WarningOutlined />}
              suffix="条"
            />
            <Text type="secondary" style={{ fontSize: 12 }}>
              超出参考区间的记录数（仅供参考）
            </Text>
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card loading={loading}>
            <Statistic
              title="异常占比"
              value={stats.abnormalRatio}
              prefix={<PercentageOutlined />}
              suffix="%"
              precision={1}
            />
            <Text type="secondary" style={{ fontSize: 12 }}>
              异常条数 / 总条数
            </Text>
          </Card>
        </Col>
      </Row>
    </Card>
  );
}

export default HealthStatsPanel;
