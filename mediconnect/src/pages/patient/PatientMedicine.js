import React, { useState, useCallback, useEffect } from 'react';
import { Tabs, Drawer, Typography, Button } from 'antd';
import { MedicineBoxOutlined, FileTextOutlined, PlusOutlined } from '@ant-design/icons';
import { getMedicine } from '../../api/medicine';
import DrugSearchList from './medicine/DrugSearchList';
import DrugDetail from './medicine/DrugDetail';
import DrugConsultForm from './medicine/DrugConsultForm';
import DrugConsultList from './medicine/DrugConsultList';

const { Title, Text } = Typography;

const TAB_KEYS = { search: 'search', consultations: 'consultations' };

/**
 * 患者端 - 药品咨询页入口
 * Tab：药品查询 / 我的咨询；详情 Drawer + 发起咨询 Modal
 */
function PatientMedicine() {
  const [activeTab, setActiveTab] = useState(TAB_KEYS.search);
  const [detailVisible, setDetailVisible] = useState(false);
  const [detailMedicine, setDetailMedicine] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [consultFormVisible, setConsultFormVisible] = useState(false);
  const [consultMedicine, setConsultMedicine] = useState(null);
  const [consultListRefresh, setConsultListRefresh] = useState(0);

  const handleSelectDrug = useCallback((record) => {
    setDetailMedicine(null);
    setDetailVisible(true);
    setDetailLoading(true);
    getMedicine(record.id)
      .then((data) => setDetailMedicine(data))
      .catch(() => setDetailMedicine(null))
      .finally(() => setDetailLoading(false));
  }, []);

  const handleConsult = useCallback((medicine) => {
    setConsultMedicine(medicine ?? null);
    setConsultFormVisible(true);
  }, []);

  /** 直接发起咨询（未选药品，在表单内选） */
  const handleOpenConsultForm = useCallback(() => {
    setConsultMedicine(null);
    setConsultFormVisible(true);
  }, []);

  const handleConsultSuccess = useCallback(() => {
    setConsultListRefresh((n) => n + 1);
  }, []);

  useEffect(() => {
    if (detailVisible) {
      const prev = document.body.style.overflowX;
      document.body.style.overflowX = 'hidden';
      return () => { document.body.style.overflowX = prev; };
    }
  }, [detailVisible]);

  const tabItems = [
    {
      key: TAB_KEYS.search,
      label: (
        <span>
          <MedicineBoxOutlined /> 药品查询
        </span>
      ),
      children: (
        <DrugSearchList onSelectDrug={handleSelectDrug} />
      )
    },
    {
      key: TAB_KEYS.consultations,
      label: (
        <span>
          <FileTextOutlined /> 我的咨询
        </span>
      ),
      children: <DrugConsultList key={consultListRefresh} />
    }
  ];

  return (
    <div style={{ padding: 24, maxWidth: 1200, margin: '0 auto', overflow: 'hidden', width: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div>
          <Title level={4} style={{ marginBottom: 8 }}>
            药品咨询
          </Title>
          <Text type="secondary" style={{ display: 'block' }}>
            药品信息来源于说明书，仅供参考。不自动推荐药品，不生成用药结论，不涉及处方开具。
          </Text>
        </div>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleOpenConsultForm}>
          发起咨询
        </Button>
      </div>
      <Tabs activeKey={activeTab} onChange={setActiveTab} items={tabItems} />
      <Drawer
        title="药品详情"
        open={detailVisible}
        onClose={() => setDetailVisible(false)}
        width={Math.min(560, typeof window !== 'undefined' ? window.innerWidth - 48 : 560)}
        styles={{
          body: { overflowX: 'hidden', overflowY: 'auto', maxWidth: '100%' },
          content: { overflow: 'hidden' }
        }}
      >
        {detailLoading ? (
          <Text type="secondary">加载中…</Text>
        ) : (
          <DrugDetail medicine={detailMedicine} onConsult={handleConsult} />
        )}
      </Drawer>
      <DrugConsultForm
        visible={consultFormVisible}
        medicine={consultMedicine}
        onClose={() => setConsultFormVisible(false)}
        onSuccess={handleConsultSuccess}
      />
    </div>
  );
}

export default PatientMedicine;
