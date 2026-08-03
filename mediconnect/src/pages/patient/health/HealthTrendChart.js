import React, { useEffect, useRef, useMemo } from 'react';
import { Card, Select, Typography } from 'antd';
import * as echarts from 'echarts';
import { HEALTH_REF, RANGE_OPTIONS } from '../../../utils/constants';
import { toDateStr, getCutoffDate } from '../../../utils/format';

const { Text } = Typography;

/**
 * 健康趋势图（ECharts 折线图）
 * 支持多时间范围筛选；超出参考区间仅做颜色提示
 */
function HealthTrendChart({ dataSource = [], loading }) {
  const chartRef = useRef(null);
  const instanceRef = useRef(null);
  const [range, setRange] = React.useState('7');

  const filtered = useMemo(() => {
    if (!Array.isArray(dataSource) || dataSource.length === 0) return [];
    const withRecordDate = dataSource.filter((r) => toDateStr(r.record_date));
    const sorted = [...withRecordDate].sort((a, b) =>
      (toDateStr(a.record_date) || '').localeCompare(toDateStr(b.record_date) || '')
    );
    const cutoffStr = getCutoffDate(range);
    return sorted.filter((r) => (toDateStr(r.record_date) || '') >= cutoffStr);
  }, [dataSource, range]);

  const chartData = useMemo(() => {
    const dates = [...new Set(filtered.map((r) => toDateStr(r.record_date)).filter(Boolean))].sort();
    const systolic = dates.map((d) => {
      const row = filtered.find((r) => toDateStr(r.record_date) === d);
      return row?.systolic ?? (row?.blood_pressure ? parseInt(row.blood_pressure.split('/')[0], 10) : null);
    });
    const diastolic = dates.map((d) => {
      const row = filtered.find((r) => toDateStr(r.record_date) === d);
      return row?.diastolic ?? (row?.blood_pressure ? parseInt(row.blood_pressure.split('/')[1], 10) : null);
    });
    const blood_sugar = dates.map((d) => {
      const row = filtered.find((r) => toDateStr(r.record_date) === d);
      return row?.blood_sugar ?? null;
    });
    const heart_rate = dates.map((d) => {
      const row = filtered.find((r) => toDateStr(r.record_date) === d);
      return row?.heart_rate ?? null;
    });
    return { dates, systolic, diastolic, blood_sugar, heart_rate };
  }, [filtered]);

  useEffect(() => {
    if (!chartRef.current) return;
    if (!instanceRef.current) instanceRef.current = echarts.init(chartRef.current);
    const chart = instanceRef.current;
    const { dates, systolic, diastolic, blood_sugar, heart_rate } = chartData;

    if (dates.length === 0) {
      chart.clear();
      return;
    }

    const COLORS = {
      systolic: { normal: '#5470c6', abnormal: '#c23531' },
      diastolic: { normal: '#91cc75', abnormal: '#d48265' },
      blood_sugar: { normal: '#fac858', abnormal: '#e68a17' },
      heart_rate: { normal: '#73c0de', abnormal: '#9b59b6' },
    };

    function makeSeries(name, data, key, extra) {
      return {
        name,
        type: 'line',
        data,
        smooth: true,
        ...extra,
        itemStyle: {
          color: (params) => {
            const v = params.value;
            if (v == null) return COLORS[key].normal;
            const ref = HEALTH_REF[key];
            return v >= ref.min && v <= ref.max ? COLORS[key].normal : COLORS[key].abnormal;
          }
        }
      };
    }

    const series = [];
    if (systolic.some((v) => v != null)) series.push(makeSeries('收缩压', systolic, 'systolic'));
    if (diastolic.some((v) => v != null)) series.push(makeSeries('舒张压', diastolic, 'diastolic'));
    if (blood_sugar.some((v) => v != null)) series.push(makeSeries('血糖', blood_sugar, 'blood_sugar', { yAxisIndex: 1 }));
    if (heart_rate.some((v) => v != null)) series.push(makeSeries('心率', heart_rate, 'heart_rate'));

    const option = {
      tooltip: { trigger: 'axis' },
      legend: { bottom: 0, data: series.map((s) => s.name) },
      grid: { left: 50, right: 50, top: 24, bottom: 48 },
      xAxis: {
        type: 'category',
        data: dates,
        axisLabel: {
          rotate: 45,
          formatter: (value) => {
            if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value.replace(/-/g, '/');
            return value;
          }
        }
      },
      yAxis: [
        { type: 'value', name: '血压/心率', splitLine: { lineStyle: { type: 'dashed', opacity: 0.5 } } },
        { type: 'value', name: '血糖', splitLine: { show: false } }
      ],
      series
    };
    chart.setOption(option, true);
  }, [chartData]);

  useEffect(() => {
    const resize = () => instanceRef.current?.resize();
    window.addEventListener('resize', resize);
    return () => {
      window.removeEventListener('resize', resize);
      instanceRef.current?.dispose();
      instanceRef.current = null;
    };
  }, []);

  return (
    <Card
      title="健康趋势"
      extra={
        <Select
          value={range}
          onChange={setRange}
          options={RANGE_OPTIONS}
          style={{ width: 140 }}
        />
      }
    >
      <Text type="secondary" style={{ fontSize: 12, display: 'block', marginBottom: 8 }}>
        健康参考信息：图中仅做参考区间内/外颜色区分，不构成医学结论。
      </Text>
      <div style={{ position: 'relative' }}>
        <div ref={chartRef} style={{ width: '100%', height: 320 }} />
        {loading && (
          <div style={{ position: 'absolute', inset: 0, background: 'rgba(255,255,255,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            加载中...
          </div>
        )}
      </div>
    </Card>
  );
}

export default HealthTrendChart;
