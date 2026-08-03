import React, { useRef, useState } from 'react';
import { Button, Space, message } from 'antd';
import { UndoOutlined } from '@ant-design/icons';

/**
 * 电子签名组件（Canvas 签名板）
 */
function PrescriptionSignature({ onSave, disabled }) {
  const canvasRef = useRef(null);
  const [drawing, setDrawing] = useState(false);
  const [hasContent, setHasContent] = useState(false);

  const getCanvas = () => canvasRef.current;
  const getCtx = () => {
    const c = getCanvas();
    return c ? c.getContext('2d') : null;
  };

  const startDraw = (e) => {
    if (disabled) return;
    const ctx = getCtx();
    if (!ctx) return;
    setDrawing(true);
    const rect = getCanvas().getBoundingClientRect();
    const scaleX = getCanvas().width / rect.width;
    const scaleY = getCanvas().height / rect.height;
    ctx.beginPath();
    ctx.moveTo((e.clientX - rect.left) * scaleX, (e.clientY - rect.top) * scaleY);
  };

  const draw = (e) => {
    if (!drawing || disabled) return;
    const ctx = getCtx();
    if (!ctx) return;
    const rect = getCanvas().getBoundingClientRect();
    const scaleX = getCanvas().width / rect.width;
    const scaleY = getCanvas().height / rect.height;
    ctx.lineTo((e.clientX - rect.left) * scaleX, (e.clientY - rect.top) * scaleY);
    ctx.stroke();
    setHasContent(true);
  };

  const endDraw = () => setDrawing(false);

  const clear = () => {
    const ctx = getCtx();
    const c = getCanvas();
    if (!ctx || !c) return;
    ctx.clearRect(0, 0, c.width, c.height);
    setHasContent(false);
  };

  const save = () => {
    const c = getCanvas();
    if (!c || !hasContent) {
      message.warning('请先签名');
      return;
    }
    try {
      const dataUrl = c.toDataURL('image/png');
      if (typeof onSave === 'function') onSave(dataUrl);
    } catch (err) {
      message.error('保存失败');
    }
  };

  React.useEffect(() => {
    const c = getCanvas();
    if (!c) return;
    const ctx = c.getContext('2d');
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
  }, []);

  return (
    <div>
      <canvas
        ref={canvasRef}
        width={320}
        height={120}
        style={{
          border: '1px solid #d9d9d9',
          borderRadius: 4,
          cursor: disabled ? 'not-allowed' : 'crosshair',
          display: 'block'
        }}
        onMouseDown={startDraw}
        onMouseMove={draw}
        onMouseUp={endDraw}
        onMouseLeave={endDraw}
        onTouchStart={(e) => {
          e.preventDefault();
          const t = e.touches[0];
          const ev = { clientX: t.clientX, clientY: t.clientY };
          startDraw(ev);
        }}
        onTouchMove={(e) => {
          e.preventDefault();
          const t = e.touches[0];
          const ev = { clientX: t.clientX, clientY: t.clientY };
          draw(ev);
        }}
        onTouchEnd={(e) => {
          e.preventDefault();
          endDraw();
        }}
      />
      <Space style={{ marginTop: 8 }}>
        <Button size="small" icon={<UndoOutlined />} onClick={clear} disabled={disabled}>
          清空
        </Button>
        <Button type="primary" size="small" onClick={save} disabled={disabled || !hasContent}>
          确认签名
        </Button>
      </Space>
    </div>
  );
}

export default PrescriptionSignature;
