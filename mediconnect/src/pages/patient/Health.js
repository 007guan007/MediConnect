import React, { useState, useEffect, useCallback } from 'react';
import { Tabs, Typography, Spin, Alert } from 'antd';
import { FormOutlined, UnorderedListOutlined, LineChartOutlined, FileTextOutlined, CommentOutlined } from '@ant-design/icons';
import { getHealthRecords, getPatientProfile, getMyHealthAdvice } from '../../api/health';
import HealthRecordForm from './health/HealthRecordForm';
import HealthRecordTable from './health/HealthRecordTable';
import HealthTrendChart from './health/HealthTrendChart';
import HealthProfileOverview from './health/HealthProfileOverview';
import HealthAdviceList from './health/HealthAdviceList';

const { Title, Text } = Typography;

const TAB_KEYS = {
  form: 'form',
  list: 'list',
  trend: 'trend',
  profile: 'profile',
  advice: 'advice'
};

/**
 * 患者端 - 健康管理页入口
 * Tab：录入 / 列表 / 趋势 / 档案概览
 */
function Health() {
  const [activeTab, setActiveTab] = useState(TAB_KEYS.form);
  const [records, setRecords] = useState([]);
  const [profile, setProfile] = useState({});
  const [adviceList, setAdviceList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchRecords = useCallback(() => {
    getHealthRecords()
      .then((data) => setRecords(Array.isArray(data) ? data : []))
      .catch((err) => setRecords([]));
  }, []);

  const fetchProfile = useCallback(() => {
    getPatientProfile()
      .then((data) => setProfile(data || {}))
      .catch(() => setProfile({}));
  }, []);

  const fetchAdvice = useCallback(() => {
    getMyHealthAdvice()
      .then((data) => setAdviceList(Array.isArray(data) ? data : []))
      .catch(() => setAdviceList([]));
  }, []);

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    Promise.all([getHealthRecords(), getPatientProfile(), getMyHealthAdvice()])
      .then(([list, prof, advice]) => {
        setRecords(Array.isArray(list) ? list : []);
        setProfile(prof || {});
        setAdviceList(Array.isArray(advice) ? advice : []);
      })
      .catch((err) => {
        setError(err.message || '加载失败');
        setRecords([]);
        setProfile({});
        setAdviceList([]);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const onFormSuccess = () => {
    fetchRecords();
    fetchProfile();
  };

  const sortedRecords = [...records].sort((a, b) => (b.record_date || b.created_at || '').localeCompare(a.record_date || a.created_at || ''));
  const latestWeight = sortedRecords.length > 0 && sortedRecords[0]?.weight != null
    ? sortedRecords[0].weight
    : profile?.weight ?? null;

  const tabItems = [
    {
      key: TAB_KEYS.form,
      label: (
        <span>
          <FormOutlined /> 数据录入
        </span>
      ),
      children: <HealthRecordForm onSuccess={onFormSuccess} />
    },
    {
      key: TAB_KEYS.list,
      label: (
        <span>
          <UnorderedListOutlined /> 数据列表
        </span>
      ),
      children: <HealthRecordTable dataSource={sortedRecords} loading={loading} />
    },
    {
      key: TAB_KEYS.trend,
      label: (
        <span>
          <LineChartOutlined /> 健康趋势
        </span>
      ),
      children: <HealthTrendChart dataSource={records} loading={loading} />
    },
    {
      key: TAB_KEYS.profile,
      label: (
        <span>
          <FileTextOutlined /> 档案概览
        </span>
      ),
      children: <HealthProfileOverview profile={profile} latestWeight={latestWeight} />
    },
    {
      key: TAB_KEYS.advice,
      label: (
        <span>
          <CommentOutlined /> 医生建议
        </span>
      ),
      children: <HealthAdviceList dataSource={adviceList} loading={loading} />
    }
  ];

  return (
    <div style={{ padding: 5, maxWidth: 1200, margin: '0 auto' }}>
      <Title level={4} style={{ marginBottom: 8 }}>
        健康管理
      </Title>
      <Text type="secondary" style={{ display: 'block', marginBottom: 16 }}>
        记录与查看您的健康数据，仅供参考，不进行自动诊断。
      </Text>
      {error && (
        <Alert
          type="warning"
          showIcon
          message={error}
          style={{ marginBottom: 16 }}
        />
      )}
      <Spin spinning={loading && records.length === 0}>
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          onTabClick={(key) => key === TAB_KEYS.advice && fetchAdvice()}
          items={tabItems}
        />
      </Spin>
    </div>
  );
}

export default Health;
