import React, { useState, useCallback } from 'react';
import { Typography } from 'antd';
import '../../styles/doctor/Dashboard.css';
import PatientList from './patients/PatientList';
import PatientAddModal from './patients/PatientAddModal';

const { Title } = Typography;

/**
 * 医生端 - 患者管理
 * 展示历史患者与诊疗记录，支持手动添加患者
 */
function Patients() {
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const handleAddSuccess = useCallback(() => {
    setAddModalVisible(false);
    setRefreshKey((k) => k + 1);
  }, []);

  return (
    <div className="doctor-page-wrap">
      <Title level={4} style={{ marginBottom: 16 }}>
        患者管理
      </Title>
      <PatientList key={refreshKey} onAddClick={() => setAddModalVisible(true)} />
      <PatientAddModal
        visible={addModalVisible}
        onClose={() => setAddModalVisible(false)}
        onSuccess={handleAddSuccess}
      />
    </div>
  );
}

export default Patients;
