import React, { useState, useEffect, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import { Select, Card, Typography, Alert, Spin, Empty } from 'antd';
import '../../styles/doctor/Dashboard.css';
import { getMyPatients, getPatientProfile, getPatientHealthRecords } from '../../api/doctorHealth';
import PatientHealthOverview from './health/PatientHealthOverview';
import DoctorHealthTrendChart from './health/DoctorHealthTrendChart';
import HealthAdviceForm from './health/HealthAdviceForm';

const { Title, Text } = Typography;

/**
 * 医生端 - 健康管理页入口
 * 选择已接诊患者后展示：总览（基本信息 + 健康数据 Table）、趋势图、健康评估与随访
 */
function DoctorHealth() {
  const location = useLocation();
  const [patientList, setPatientList] = useState([]);
  const [selectedPatientId, setSelectedPatientId] = useState(null);
  const [profile, setProfile] = useState({});
  const [records, setRecords] = useState([]);
  const [days, setDays] = useState(7);
  const [loading, setLoading] = useState(true);
  const [loadingPatient, setLoadingPatient] = useState(false);
  const [error, setError] = useState('');

  const loadPatients = useCallback(() => {
    setLoading(true);
    setError('');
    getMyPatients()
      .then((data) => setPatientList(Array.isArray(data) ? data : []))
      .catch((err) => {
        setError(err.message || '加载失败');
        setPatientList([]);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadPatients();
  }, [loadPatients]);

  useEffect(() => {
    const pid = location.state?.patientId;
    if (pid) setSelectedPatientId(Number(pid));
  }, [location.state?.patientId]);

  const loadPatientData = useCallback((patientId) => {
    if (!patientId) {
      setProfile({});
      setRecords([]);
      return;
    }
    setLoadingPatient(true);
    Promise.all([
      getPatientProfile(patientId),
      getPatientHealthRecords(patientId, { days })
    ])
      .then(([prof, list]) => {
        setProfile(prof || {});
        setRecords(Array.isArray(list) ? list : []);
      })
      .catch((err) => {
        setProfile({});
        setRecords([]);
      })
      .finally(() => setLoadingPatient(false));
  }, [days]);

  useEffect(() => {
    if (selectedPatientId) {
      loadPatientData(selectedPatientId);
    } else {
      setProfile({});
      setRecords([]);
    }
  }, [selectedPatientId, loadPatientData]);

  const handlePatientChange = (value) => {
    setSelectedPatientId(value ? Number(value) : null);
  };

  const handleDaysChange = (d) => {
    setDays(d);
  };

  useEffect(() => {
    if (selectedPatientId && days) {
      getPatientHealthRecords(selectedPatientId, { days })
        .then((list) => setRecords(Array.isArray(list) ? list : []))
        .catch(() => setRecords([]));
    }
  }, [selectedPatientId, days]);

  const filteredRecords = records;

  return (
    <div className="doctor-page-wrap">
      <Title level={4} style={{ marginBottom: 8 }}>
        健康管理
      </Title>
      <Text type="secondary" style={{ display: 'block', marginBottom: 16 }}>
        仅可查看已接诊患者健康数据，不可修改患者原始记录；所有提示仅供医生参考，不构成诊断。
      </Text>
      {error && (
        <Alert type="warning" showIcon message={error} style={{ marginBottom: 16 }} />
      )}
      <Card style={{ marginBottom: 24 }}>
        <span style={{ marginRight: 8 }}>选择患者：</span>
        <Select
          placeholder="请选择已接诊患者"
          allowClear
          style={{ width: 240 }}
          loading={loading}
          value={selectedPatientId ? String(selectedPatientId) : undefined}
          onChange={handlePatientChange}
          options={patientList.map((p) => ({ label: `${p.name || '患者'} (ID: ${p.id})`, value: String(p.id) }))}
        />
      </Card>
      {!selectedPatientId ? (
        <Empty
          description={patientList.length === 0 ? '暂无已接诊患者，请先接诊后再查看健康数据' : '请先选择患者'}
          style={{ marginTop: 48 }}
        />
      ) : (
        <Spin spinning={loadingPatient}>
          <div style={{ marginBottom: 24 }}>
            <PatientHealthOverview
              profile={profile}
              dataSource={filteredRecords}
              loading={loadingPatient}
              days={days}
              onDaysChange={handleDaysChange}
            />
          </div>
          <div style={{ marginBottom: 24 }}>
            <DoctorHealthTrendChart dataSource={records} loading={loadingPatient} />
          </div>
          <div>
            <HealthAdviceForm
              patientId={selectedPatientId}
              onSuccess={() => loadPatientData(selectedPatientId)}
            />
          </div>
        </Spin>
      )}
    </div>
  );
}

export default DoctorHealth;
