import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Form, Input, Button, Checkbox, message, Typography } from 'antd'
import { UserOutlined, LockOutlined, ShopOutlined } from '@ant-design/icons'
import { authApi } from '../../api'
import { useUserStore } from '../../store/user'
import './login.css'

const { Title, Text } = Typography

export default function Login() {
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const { setUser, setToken } = useUserStore()

  const onFinish = async (values: any) => {
    setLoading(true)
    try {
      const res = await authApi.login(values.username, values.password)
      setToken(res.token)
      setUser(res.user)
      message.success('登录成功，欢迎回来！')
      navigate('/', { replace: true })
    } catch (error) {
      // 错误已在拦截器处理
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-page">
      <div className="login-left">
        <div className="login-brand">
          <div className="brand-icon"><ShopOutlined /></div>
          <span>云ERP</span>
        </div>
        <div className="login-hero">
          <Title level={1}>电商业务，一屏掌控</Title>
          <Title level={4} type="secondary" style={{ fontWeight: 400 }}>
            商品 · 库存 · 订单 · 客户 · 数据，全链路一体化管理
          </Title>
          <div className="hero-features">
            <span>📦 智能库存预警</span>
            <span>🚀 高效订单履约</span>
            <span>📊 实时数据洞察</span>
          </div>
        </div>
        <div className="login-footer-text">© 2026 云ERP · 全栈项目演示</div>
      </div>

      <div className="login-right">
        <div className="login-form-wrapper">
          <div className="login-form-header">
            <Title level={2}>欢迎登录</Title>
            <Text type="secondary">请输入账号和密码进入管理后台</Text>
          </div>
          <Form name="login" onFinish={onFinish} initialValues={{ username: 'admin', password: '123456', remember: true }} size="large" layout="vertical">
            <Form.Item name="username" label="账号" rules={[{ required: true, message: '请输入账号' }]}>
              <Input prefix={<UserOutlined />} placeholder="请输入账号" autoComplete="username" />
            </Form.Item>
            <Form.Item name="password" label="密码" rules={[{ required: true, message: '请输入密码' }]}>
              <Input.Password prefix={<LockOutlined />} placeholder="请输入密码" autoComplete="current-password" />
            </Form.Item>
            <Form.Item>
              <div className="login-form-row">
                <Checkbox>记住我</Checkbox>
                <a onClick={() => message.info('演示账号：admin / manager / staff，密码 123456')}>忘记密码？</a>
              </div>
            </Form.Item>
            <Form.Item>
              <Button type="primary" htmlType="submit" loading={loading} block className="login-btn">
                登 录
              </Button>
            </Form.Item>
          </Form>
          <div className="login-tip">
            <Text type="secondary">演示账号：</Text>
            <Text code>admin</Text> / <Text code>manager</Text> / <Text code>staff</Text>
            <Text type="secondary">，密码统一为 </Text>
            <Text code>123456</Text>
          </div>
        </div>
      </div>
    </div>
  )
}
