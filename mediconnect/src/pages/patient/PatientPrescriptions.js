import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Typography, Select, Empty, Spin, Tag, Pagination
} from 'antd';
import {
  EyeOutlined, ClockCircleOutlined, UserOutlined
} from '@ant-design/icons';
import { getPatientPrescriptions } from '../../api/patientPrescription';
import { PRESCRIPTION_STATUS_PATIENT } from '../../utils/constants';
import { formatDateTime } from '../../utils/format';
import '../../styles/patient/Prescriptions.css';

const { Title } = Typography;

function PatientPrescriptions() {
  const navigate = useNavigate();
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [statusFilter, setStatusFilter] = useState('');

  const fetchList = useCallback(async (p) => {
    setLoading(true);
    try {
      const params = { page: p || page, page_size: pageSize };
      if (statusFilter) params.status = statusFilter;
      const data = await getPatientPrescriptions(params);
      setList(data.list || []);
      setTotal(data.total || 0);
      setPage(data.page || 1);
    } catch (err) {
      console.error('获取处方列表失败:', err);
    }
    setLoading(false);
  }, [pageSize, statusFilter]);

  useEffect(() => {
    fetchList(1);
  }, [statusFilter]);

  return (
    <div className="prescriptions-page">
      {/* 头部 */}
      <div className="prescriptions-header">
        <div>
          <Title level={4} className="prescriptions-title">我的处方</Title>
          <p className="prescriptions-subtitle">查看医生开具的电子处方和用药明细</p>
        </div>
        <Select
          allowClear
          placeholder="筛选状态"
          style={{ width: 130 }}
          value={statusFilter || undefined}
          onChange={(v) => setStatusFilter(v || '')}
          options={Object.entries(PRESCRIPTION_STATUS_PATIENT).map(([k, v]) => ({ label: v.text, value: k }))}
        />
      </div>

      {/* 列表 */}
      {loading ? (
        <div className="prescriptions-loading"><Spin size="large" /></div>
      ) : list.length === 0 ? (
        <div className="prescriptions-empty">
          <Empty description={statusFilter ? '暂无该状态的处方' : '暂无处方记录'} />
        </div>
      ) : (
        <>
          <div className="prescriptions-list">
            {list.map((item) => {
              const cfg = PRESCRIPTION_STATUS_PATIENT[item.status] || { text: item.status, color: '#999' };
              return (
                <div
                  key={item.id}
                  className="prescription-card"
                  onClick={() => navigate(`/patient/prescriptions/${item.id}`)}
                >
                  <div className="prescription-card-main">
                    <div className="prescription-card-top">
                      <span className="prescription-card-no">#{item.prescription_no}</span>
                      <span
                        className="prescription-card-status"
                        style={{ backgroundColor: cfg.color + '18', color: cfg.color }}
                      >
                        <span className="prescription-card-dot" style={{ backgroundColor: cfg.color }} />
                        {cfg.text}
                      </span>
                    </div>
                    <div className="prescription-card-info">
                      <span className="prescription-card-diag">{item.diagnosis || '未填写诊断'}</span>
                    </div>
                    <div className="prescription-card-meta">
                      <span><UserOutlined /> {item.doctor_name || '医生'}</span>
                      <span><ClockCircleOutlined /> {item.created_at ? formatDateTime(item.created_at) : '—'}</span>
                    </div>
                  </div>
                  <div className="prescription-card-action">
                    <span className="prescription-card-arrow">
                      <EyeOutlined />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="prescriptions-pagination">
            <Pagination
              current={page}
              pageSize={pageSize}
              total={total}
              showSizeChanger
              pageSizeOptions={['10', '20', '50']}
              onChange={(p, ps) => { setPage(p); setPageSize(ps); fetchList(p); }}
              showTotal={(t) => `共 ${t} 条`}
            />
          </div>
        </>
      )}
    </div>
  );
}

export default PatientPrescriptions;
