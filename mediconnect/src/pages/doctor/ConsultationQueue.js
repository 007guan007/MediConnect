import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getOrders } from '../../api/consultation';
import { CONSULT_STATUS, CONSULT_TYPE } from '../../utils/constants';
import '../../styles/Consultation.css';

function ConsultationQueue() {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = () => {
    setLoading(true);
    getOrders()
      .then((all) => setList(all || []))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => load(), []);

  const inProgressList = list.filter((o) => o.status === 'in_progress');
  const finishedList = list.filter((o) => o.status === 'finished' || o.status === 'rejected');

  return (
    <div className="consultation-wrap">
      <aside className="consultation-side">
        <h2 style={{ margin: '0 0 16px', fontSize: 16 }}>我的问诊</h2>
        {loading && <p style={{ margin: 0, fontSize: 14, color: '#8c8c8c' }}>加载中…</p>}
        {error && <p style={{ margin: 0, fontSize: 14, color: '#ff4d4f' }}>{error}</p>}
        {!loading && !error && (
          <>
            <h3 style={{ margin: '16px 0 8px', fontSize: 14 }}>问诊中</h3>
            <ul className="order-list">
              {inProgressList.length === 0 ? (
                <li style={{ fontSize: 14, color: '#8c8c8c' }}>暂无</li>
              ) : (
                inProgressList.map((o) => (
                  <li key={o.id}>
                    <Link to={`/doctor/consultation/${o.id}`}>
                      <span>问诊 #{o.id}</span>
                      <span className="order-meta">{CONSULT_TYPE[o.consultation_type] || o.consultation_type}</span>
                      <span className="order-meta">{o.main_symptom?.slice(0, 20) || '—'}…</span>
                    </Link>
                  </li>
                ))
              )}
            </ul>
            <h3 style={{ margin: '24px 0 8px', fontSize: 14 }}>已结束</h3>
            <ul className="order-list">
              {finishedList.length === 0 ? (
                <li style={{ fontSize: 14, color: '#8c8c8c' }}>暂无</li>
              ) : (
                finishedList.map((o) => (
                  <li key={o.id}>
                    <Link to={`/doctor/consultation/${o.id}`}>
                      <span>问诊 #{o.id}</span>
                      <span className={`consultation-status status-${o.status}`} style={{ marginLeft: 8 }}>
                        {CONSULT_STATUS[o.status]}
                      </span>
                    </Link>
                  </li>
                ))
              )}
            </ul>
          </>
        )}
        <p style={{ marginTop: 24, fontSize: 13, color: '#8c8c8c' }}>
          <Link to="/doctor" style={{ color: '#1890ff' }}>← 返回工作台</Link>
        </p>
      </aside>
      <div className="consultation-main">
        <h1 style={{ margin: '0 0 16px', fontSize: 20 }}>问诊接诊</h1>
        <p style={{ margin: 0, color: '#595959', fontSize: 14 }}>
          患者选择您发起问诊后，订单会出现在左侧。点击进入问诊室进行沟通、诊断或结束问诊。若需拒绝该问诊，请在问诊室内操作。
        </p>
        {list.length === 0 && !loading && (
          <p style={{ marginTop: 24, fontSize: 14, color: '#8c8c8c' }}>
            暂无问诊订单，请等待患者选择您发起问诊。
          </p>
        )}
      </div>
    </div>
  );
}

export default ConsultationQueue;
