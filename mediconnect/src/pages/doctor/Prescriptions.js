import React from 'react';
import { Typography } from 'antd';
import '../../styles/doctor/Dashboard.css';
import PrescriptionList from './prescription/PrescriptionList';

const { Title } = Typography;

/**
 * 医生端 - 处方管理
 * 展示历史诊断与电子处方，支持开具、编辑、签名、打印
 */
function Prescriptions() {
  return (
    <div className="doctor-page-wrap">
      <Title level={4} style={{ marginBottom: 16 }}>
        处方管理
      </Title>
      <PrescriptionList />
    </div>
  );
}

export default Prescriptions;
