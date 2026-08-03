import React, { useState } from 'react';
import { Modal, Upload, Button, Alert, message } from 'antd';
import { InboxOutlined } from '@ant-design/icons';
import { importDrugs } from '../../../api/adminMedicine';

/**
 * 药品批量导入：CSV 文件上传，解析后调用 POST /api/admin/drugs/import
 * CSV 格式：药品名称,规格,功效,用法用量,不良反应,禁忌,是否处方药,生产厂家
 * 是否处方药：1/0 或 是/否
 */
function DrugImport({ visible, onClose, onSuccess }) {
  const [loading, setLoading] = useState(false);

  const parseCSV = (text) => {
    const lines = text.split(/\r?\n/).filter((line) => line.trim());
    if (lines.length < 2) return [];
    const header = lines[0].split(',').map((h) => h.trim().toLowerCase());
    const nameIdx = header.findIndex((h) => h === '药品名称' || h === 'name');
    if (nameIdx < 0) return [];
    const rows = [];
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(',').map((c) => c.trim());
      if (!cols[nameIdx]) continue;
      const get = (keys) => {
        for (const k of keys) {
          const idx = header.findIndex((h) => h === k);
          if (idx >= 0 && cols[idx] !== undefined) return cols[idx];
        }
        return '';
      };
      rows.push({
        name: cols[nameIdx],
        spec: get(['规格', 'spec']),
        efficacy: get(['功效', 'efficacy']),
        usage_info: get(['用法用量', 'usage_info']),
        adverse_effects: get(['不良反应', 'adverse_effects']),
        contraindications: get(['禁忌', 'contraindications']),
        is_prescription: (() => {
          const v = get(['是否处方药', 'is_prescription']).toLowerCase();
          return v === '1' || v === '是' || v === 'true';
        })(),
        manufacturer: get(['生产厂家', 'manufacturer'])
      });
    }
    return rows;
  };

  const beforeUpload = (file) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result || '';
      const medicines = parseCSV(text);
      if (medicines.length === 0) {
        message.error('未能解析出有效数据，请检查 CSV 格式');
        return;
      }
      setLoading(true);
      importDrugs({ medicines })
        .then((res) => {
          message.success(res.message || '导入完成');
          if (typeof onSuccess === 'function') onSuccess();
          onClose();
        })
        .catch((err) => message.error(err.message || '导入失败'))
        .finally(() => setLoading(false));
    };
    reader.readAsText(file, 'UTF-8');
    return false;
  };

  return (
    <Modal
      title="批量导入药品"
      open={visible}
      onCancel={onClose}
      footer={null}
      destroyOnHidden
      width={520}
    >
      <Alert
        type="info"
        showIcon
        message="CSV 格式说明"
        description={
          <div style={{ fontSize: 12 }}>
            <p>第一行为表头，支持中英文：药品名称,规格,功效,用法用量,不良反应,禁忌,是否处方药,生产厂家</p>
            <p>是否处方药填 1/0 或 是/否。单次最多 200 条。</p>
          </div>
        }
        style={{ marginBottom: 16 }}
      />
      <Upload.Dragger
        accept=".csv"
        showUploadList={false}
        beforeUpload={beforeUpload}
        disabled={loading}
      >
        <p className="ant-upload-drag-icon">
          <InboxOutlined style={{ fontSize: 48, color: '#1890ff' }} />
        </p>
        <p className="ant-upload-text">点击或拖拽 CSV 文件到此区域</p>
        <p className="ant-upload-hint">仅支持 CSV 格式，UTF-8 编码</p>
      </Upload.Dragger>
    </Modal>
  );
}

export default DrugImport;
