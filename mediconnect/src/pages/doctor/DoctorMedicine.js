import React, { useState, useCallback } from 'react';
import { Segmented, Typography } from 'antd';
import '../../styles/doctor/Dashboard.css';
import DrugConsultList from './medicine/DrugConsultList';
import DrugConsultReplyModal from './medicine/DrugConsultReplyModal';

const { Title, Text } = Typography;

const STATUS_OPTIONS = [
  { label: '全部', value: '' },
  { label: '未回复', value: 'pending' },
  { label: '已回复', value: 'replied' }
];

/**
 * 医生端 - 药品咨询页入口
 * 按状态筛选 + 咨询列表 + 回复弹窗
 */
function DoctorMedicine() {
  const [statusFilter, setStatusFilter] = useState('');
  const [replyVisible, setReplyVisible] = useState(false);
  const [currentConsultation, setCurrentConsultation] = useState(null);
  const [listRefresh, setListRefresh] = useState(0);

  const handleReply = useCallback((record) => {
    setCurrentConsultation(record);
    setReplyVisible(true);
  }, []);

  const handleReplyClose = useCallback(() => {
    setReplyVisible(false);
    setCurrentConsultation(null);
  }, []);

  const handleReplySuccess = useCallback(() => {
    setListRefresh((n) => n + 1);
  }, []);

  return (
    <div className="doctor-page-wrap">
      <Title level={4} style={{ marginBottom: 8 }}>
        药品咨询
      </Title>
      <Text type="secondary" style={{ display: 'block', marginBottom: 16 }}>
        仅可查看与回复已接诊患者的药品咨询。药品详情仅供辅助查看，不进行系统自动分析，不自动用药推荐。
      </Text>
      <div style={{ marginBottom: 16 }}>
        <span style={{ marginRight: 8 }}>状态筛选：</span>
        <Segmented
          options={STATUS_OPTIONS}
          value={statusFilter}
          onChange={(v) => setStatusFilter(v || '')}
        />
      </div>
      <DrugConsultList key={listRefresh} statusFilter={statusFilter || undefined} onReply={handleReply} />
      <DrugConsultReplyModal
        visible={replyVisible}
        consultation={currentConsultation}
        onClose={handleReplyClose}
        onSuccess={handleReplySuccess}
      />
    </div>
  );
}

export default DoctorMedicine;
