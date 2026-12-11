import { useState } from 'react'
import { Card, Form, Input, Button, Typography, message, Descriptions, Tag, Avatar, Space } from 'antd'
import { LockOutlined, UserOutlined, SafetyCertificateOutlined } from '@ant-design/icons'
import { authApi } from '../api'
import { useUserStore } from '../store/user'
import { ROLE_TEXT, formatDate } from '../utils/format'

const { Title, Text } = Typography

export default function Settings() {
  const { user } = useUserStore()
  const [form] = Form.useForm()
  const [loading, setLoading] = useState(false)

  const changePassword = async (values: any) => {
    setLoading(true)
    try {
      await authApi.changePassword(values.oldPassword, values.newPassword)
      message.success('密码修改成功')
      form.resetFields()
    } catch (e: any) {
      message.error(e.response?.data?.message || '修改失败')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <Title level={2} className="page-title">系统设置</Title>
          <Text type="secondary">账户信息与安全管理</Text>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: 16 }}>
        <Card title={<span><UserOutlined /> 个人信息</span>} className="content-card">
          <div style={{ textAlign: 'center', padding: '16px 0' }}>
            <Avatar size={72} style={{ background: 'linear-gradient(135deg, #2563eb, #7c3aed)', fontSize: 32 }}>
              {user?.realName?.charAt(0)}
            </Avatar>
            <div style={{ marginTop: 12, fontSize: 18, fontWeight: 600 }}>{user?.realName}</div>
            <Tag color="blue" style={{ marginTop: 8 }}>{ROLE_TEXT[user?.role || 'STAFF']}</Tag>
          </div>
          <Descriptions column={1} bordered size="small" style={{ marginTop: 16 }}>
            <Descriptions.Item label="账号">{user?.username}</Descriptions.Item>
            <Descriptions.Item label="姓名">{user?.realName}</Descriptions.Item>
            <Descriptions.Item label="角色">{ROLE_TEXT[user?.role || 'STAFF']}</Descriptions.Item>
          </Descriptions>
        </Card>

        <Card title={<span><LockOutlined /> 修改密码</span>} className="content-card">
          <Form form={form} layout="vertical" onFinish={changePassword} style={{ maxWidth: 360 }}>
            <Form.Item name="oldPassword" label="原密码" rules={[{ required: true, message: '请输入原密码' }]}>
              <Input.Password prefix={<LockOutlined />} placeholder="请输入原密码" />
            </Form.Item>
            <Form.Item name="newPassword" label="新密码" rules={[{ required: true, message: '请输入新密码' }, { min: 6, message: '密码至少6位' }]}>
              <Input.Password prefix={<LockOutlined />} placeholder="至少6位" />
            </Form.Item>
            <Form.Item name="confirmPassword" label="确认密码" dependencies={['newPassword']}
              rules={[{ required: true, message: '请确认密码' }, ({ getFieldValue }) => ({
                validator(_, value) {
                  if (!value || getFieldValue('newPassword') === value) return Promise.resolve()
                  return Promise.reject(new Error('两次输入的密码不一致'))
                },
              })]}>
              <Input.Password prefix={<LockOutlined />} placeholder="再次输入新密码" />
            </Form.Item>
            <Button type="primary" htmlType="submit" loading={loading} icon={<SafetyCertificateOutlined />}>确认修改</Button>
          </Form>
        </Card>
      </div>
    </div>
  )
}
