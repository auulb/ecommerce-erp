import { useState } from 'react'
import { Outlet, useNavigate, useLocation, NavLink } from 'react-router-dom'
import { Layout, Menu, Avatar, Dropdown, Button, theme, Badge, Tooltip } from 'antd'
import {
  DashboardOutlined, AppstoreOutlined, DatabaseOutlined, ShoppingCartOutlined,
  TeamOutlined, MenuFoldOutlined, MenuUnfoldOutlined, LogoutOutlined,
  SettingOutlined, UserOutlined, BellOutlined, ShopOutlined,
} from '@ant-design/icons'
import { useUserStore } from '../store/user'
import { ROLE_TEXT } from '../utils/format'
import './layout.css'

const { Header, Sider, Content } = Layout

const menuItems = [
  { key: '/', icon: <DashboardOutlined />, label: '数据看板' },
  { key: '/products', icon: <AppstoreOutlined />, label: '商品管理' },
  { key: '/inventory', icon: <DatabaseOutlined />, label: '库存管理' },
  { key: '/orders', icon: <ShoppingCartOutlined />, label: '订单管理' },
  { key: '/customers', icon: <TeamOutlined />, label: '客户管理' },
]

export default function MainLayout() {
  const [collapsed, setCollapsed] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const { user, logout } = useUserStore()
  const { token: themeToken } = theme.useToken()

  // 根据路径确定选中的菜单
  const selectedKey = '/' + location.pathname.split('/')[1]

  const handleMenuClick = ({ key }: { key: string }) => {
    navigate(key)
  }

  const userMenu = {
    items: [
      { key: 'profile', icon: <UserOutlined />, label: `个人中心 (${user?.realName})` },
      { key: 'settings', icon: <SettingOutlined />, label: '系统设置' },
      { type: 'divider' as const },
      { key: 'logout', icon: <LogoutOutlined />, label: '退出登录', danger: true },
    ],
    onClick: ({ key }: { key: string }) => {
      if (key === 'logout') {
        logout()
        navigate('/login', { replace: true })
      } else {
        navigate('/settings')
      }
    },
  }

  return (
    <Layout className="main-layout">
      <Sider trigger={null} collapsible collapsed={collapsed} theme="dark" width={220} className="app-sider">
        <div className="app-logo" onClick={() => navigate('/')}>
          <span className="logo-icon"><ShopOutlined /></span>
          {!collapsed && <span className="logo-text">云ERP 管理系统</span>}
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[selectedKey]}
          items={menuItems}
          onClick={handleMenuClick}
        />
        {!collapsed && (
          <div className="sider-footer">
            <div className="sider-footer-card">
              <div className="sider-footer-title">💡 演示提示</div>
              <div className="sider-footer-desc">所有数据均可交互操作，支持新增、编辑与状态流转</div>
            </div>
          </div>
        )}
      </Sider>

      <Layout>
        <Header className="app-header" style={{ background: themeToken.colorBgContainer }}>
          <div className="header-left">
            <Button
              type="text"
              icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
              onClick={() => setCollapsed(!collapsed)}
              className="collapse-btn"
            />
            <span className="header-title">电商业务管理平台</span>
          </div>
          <div className="header-right">
            <Tooltip title="通知">
              <Badge count={3} size="small">
                <Button type="text" icon={<BellOutlined />} className="header-icon-btn" />
              </Badge>
            </Tooltip>
            <div className="header-divider" />
            <Dropdown menu={userMenu} placement="bottomRight">
              <div className="user-info">
                <Avatar size={36} style={{ background: 'linear-gradient(135deg, #2563eb, #7c3aed)' }}>
                  {user?.realName?.charAt(0) || 'U'}
                </Avatar>
                <div className="user-meta">
                  <span className="user-name">{user?.realName}</span>
                  <span className="user-role">{ROLE_TEXT[user?.role || 'STAFF']}</span>
                </div>
              </div>
            </Dropdown>
          </div>
        </Header>

        <Content className="app-content">
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  )
}
