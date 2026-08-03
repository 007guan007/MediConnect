import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { getOrders } from '../../api/consultation';
import { CONSULT_STATUS } from '../../utils/constants';
import '../../styles/Consultation.css';

function ConsultationList() {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const location = useLocation();

  useEffect(() => {
    getOrders()
      .then(setList)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="consultation-wrap">
      <aside className="consultation-side">
        <h2 style={{ margin: '0 0 16px', fontSize: 16 }}>问诊流程</h2>
        <ol style={{ margin: 0, paddingLeft: 20, fontSize: 14, color: '#595959', lineHeight: 2 }}>
          <li>选择问诊类型</li>
          <li>填写症状信息</li>
          <li>等待医生接诊</li>
          <li>在线沟通</li>
          <li>查看诊断建议</li>
        </ol>
        <h3 style={{ margin: '24px 0 12px', fontSize: 14 }}>问诊记录</h3>
        {loading && <p style={{ margin: 0, fontSize: 14, color: '#8c8c8c' }}>加载中…</p>}
        {error && <p style={{ margin: 0, fontSize: 14, color: '#ff4d4f' }}>{error}</p>}
        {!loading && !error && (
          <ul className="order-list">
            {list.length === 0 ? (
              <li style={{ fontSize: 14, color: '#8c8c8c' }}>暂无问诊记录</li>
            ) : (
              list.map((o) => (
                <li key={o.id}>
                  <Link
                    to={`/patient/consultation/${o.id}`}
                    className={location.pathname === `/patient/consultation/${o.id}` ? 'active' : ''}
                  >
                    <span>问诊 #{o.id}</span>
                    <span className={`consultation-status status-${o.status}`} style={{ marginLeft: 8 }}>
                      {CONSULT_STATUS[o.status] || o.status}
                    </span>
                    <div className="order-meta">
                      {o.main_symptom ? o.main_symptom.slice(0, 20) + (o.main_symptom.length > 20 ? '…' : '') : '—'}
                    </div>
                  </Link>
                </li>
              ))
            )}
          </ul>
        )}
      </aside>
      <div className="consultation-main">
        <div className="consultation-status-bar">
          <span className="consultation-status">在线问诊</span>
        </div>
        <h1 style={{ margin: '0 0 16px', fontSize: 20 }}>我的问诊</h1>
        <p style={{ margin: '0 0 24px', color: '#595959', fontSize: 14 }}>
          发起新问诊或从左侧进入历史问诊。
        </p>
        <p>
          <Link to="/patient/consultation/new" style={{ color: '#1890ff', textDecoration: 'none', fontWeight: 500 }}>
            发起新问诊 →
          </Link>
        </p>
      </div>
    </div>
  );
}

export default ConsultationList;
