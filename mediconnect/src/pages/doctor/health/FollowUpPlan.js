import React from 'react';
import { Form, Input, DatePicker } from 'antd';

const { TextArea } = Input;

/**
 * 随访计划管理：下次随访时间 + 随访备注
 * 仅医生可编辑，可与健康评估同表单一起提交
 */
function FollowUpPlan() {
  return (
    <>
      <Form.Item name="next_followup_date" label="下次随访时间">
        <DatePicker style={{ width: '100%' }} />
      </Form.Item>
      <Form.Item name="followup_remark" label="随访备注">
        <TextArea rows={2} placeholder="填写随访备注" />
      </Form.Item>
    </>
  );
}

export default FollowUpPlan;
