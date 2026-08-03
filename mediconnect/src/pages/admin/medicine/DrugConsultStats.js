import React, { useState, useEffect } from 'react';
import { Card, Row, Col, Statistic, Spin, Alert } from 'antd';
import { MessageOutlined, CheckCircleOutlined, ClockCircleOutlined } from '@ant-design/icons';
import { getDrugConsultStats } from '../../../api/adminMedicine';

/**
 * 药品咨询统计：Card + Statistic 展示总量、回复率、平均响应时间
 */
function DrugConsultStats() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    total: 0,
    repliedCount: 0,
    replyRate: 0,
    avgResponseTimeMinutes: 0
  });

  useEffect(() => {
    setLoading(true);
    getDrugConsultStats()
      .then((data) => setStats({
        total: data.total ?? 0,
        repliedCount: data.repliedCount ?? 0,
        replyRate: data.replyRate ?? 0,
        avgResponseTimeMinutes: data.avgResponseTimeMinutes ?? 0
      }))
      .catch(() => setStats({ total: 0, repliedCount: 0, replyRate: 0, avgResponseTimeMinutes: 0 }))
      .finally(() => setLoading(false));
  }, []);

  const formatAvgTime = (minutes) => {
    if (minutes < 1) return `${Math.round(minutes * 60)} 秒`;
    if (minutes < 60) return `${minutes.toFixed(1)} 分钟`;
    return `${(minutes / 60).toFixed(1)} 小时`;
  };

  return (
    <div>
      <Alert
        type="info"
        showIcon
        message="统计数据已脱敏"
        description="仅展示平台汇总数据，不包含任何患者或医生个人标识。"
        style={{ marginBottom: 16 }}
      />
      <Spin spinning={loading}>
        <Row gutter={16}>
          <Col xs={24} sm={8}>
            <Card>
              <Statistic
                title="药品咨询总量"
                value={stats.total}
                prefix={<MessageOutlined />}
              />
            </Card>
          </Col>
          <Col xs={24} sm={8}>
            <Card>
              <Statistic
                title="医生回复率"
                value={stats.replyRate}
                suffix="%"
                prefix={<CheckCircleOutlined />}
              />
              <div style={{ marginTop: 8, fontSize: 12, color: '#666' }}>
                已回复 {stats.repliedCount} 条
              </div>
            </Card>
          </Col>
          <Col xs={24} sm={8}>
            <Card>
              <Statistic
                title="平均响应时间"
                value={stats.avgResponseTimeMinutes}
                formatter={() => formatAvgTime(stats.avgResponseTimeMinutes)}
                prefix={<ClockCircleOutlined />}
              />
            </Card>
          </Col>
        </Row>
      </Spin>
    </div>
  );
}

export default DrugConsultStats;
