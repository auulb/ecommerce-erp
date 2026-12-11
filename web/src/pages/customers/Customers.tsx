import { useEffect, useState } from 'react'
import {
  Table, Button, Card, Input, Select, Space, Tag, Typography, message,
  Drawer, Descriptions, Divider, Modal, Form, InputNumber, Popconfirm, Row, Col, Statistic, Avatar, List,
} from 'antd'
import { SearchOutlined, PlusOutlined, EyeOutlined, EditOutlined, DeleteOutlined, StarOutlined, TeamOutlined, CrownOutlined } from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'
import { customerApi } from '../../api'
import type { Customer, MemberLevel } from '../../types'
import { formatMoney, formatDate, ORDER_STATUS } from '../../utils/format'
import './customers.css'

const { Title, Text } = Typography

export default function Customers() {
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState<Customer[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [keyword, setKeyword] = useState('')
  const [levelId, setLevelId] = useState<number | undefined>()
  const [levels, setLevels] = useState<MemberLevel[]>([])

  const [detailOpen, setDetailOpen] = useState(false)
  const [current, setCurrent] = useState<Customer | null>(null)

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Customer | null>(null)
  const [form] = Form.useForm()

  const [pointOpen, setPointOpen] = useState(false)
  const [pointForm] = Form.useForm()

  useEffect(() => { loadLevels() }, [])
  useEffect(() => { loadData() }, [page, pageSize, keyword, levelId])

  const loadLevels = async () => { try { setLevels(await customerApi.levels()) } catch (e) {} }
  const loadData = async () => {
    setLoading(true)
    try {
      const res = await customerApi.list({ page, pageSize, keyword, levelId })
      setData(res.list)
      setTotal(res.total)
    } finally { setLoading(false) }
  }

  const viewDetail = async (id: number) => {
    try { setCurrent(await customerApi.detail(id)); setDetailOpen(true) } catch (e) {}
  }

  const handleOpen = (record?: Customer) => {
    setEditing(record || null)
    form.resetFields()
    if (record) form.setFieldsValue(record)
    else form.setFieldsValue({ gender: '男', status: true })
    setModalOpen(true)
  }

  const handleSubmit = async () => {
    const values = await form.validateFields()
    try {
      if (editing) { await customerApi.update(editing.id, values); message.success('客户更新成功') }
      else { await customerApi.create(values); message.success('客户创建成功') }
      setModalOpen(false)
      loadData()
    } catch (e: any) { message.error(e.response?.data?.message || '操作失败') }
  }

  const handleDelete = async (id: number) => {
    try { await customerApi.delete(id); message.success('客户删除成功'); loadData() }
    catch (e: any) { message.error(e.response?.data?.message || '删除失败') }
  }

  const openPoints = (record: Customer) => {
    setCurrent(record)
    pointForm.resetFields()
    setPointOpen(true)
  }

  const handlePoints = async () => {
    const values = await pointForm.validateFields()
    try {
      await customerApi.adjustPoints(current!.id, values.change, values.reason)
      message.success('积分调整成功')
      setPointOpen(false)
      loadData()
    } catch (e: any) { message.error(e.response?.data?.message || '调整失败') }
  }

  const columns: ColumnsType<Customer> = [
    {
      title: '客户', dataIndex: 'name', width: 200,
      render: (name: string, r) => (
        <div className="customer-cell">
          <Avatar style={{ background: r.gender === '女' ? '#f472b6' : '#2563eb' }}>{name.charAt(0)}</Avatar>
          <div><div style={{ fontWeight: 600 }}>{name}</div><div style={{ fontSize: 12, color: '#8c8c8c' }}>{r.phone}</div></div>
        </div>
      ),
    },
    {
      title: '会员等级', dataIndex: ['level', 'name'], width: 110,
      render: (v: string, r) => <Tag color={r.level?.color || '#999'}>{v || '普通会员'} {r.level && <StarOutlined />}</Tag>,
    },
    { title: '积分', dataIndex: 'points', width: 90, sorter: (a, b) => a.points - b.points, render: (v: number) => <Text strong style={{ color: '#faad14' }}>{v}</Text> },
    { title: '累计消费', dataIndex: 'totalSpent', width: 120, sorter: (a, b) => Number(a.totalSpent) - Number(b.totalSpent), render: (v: number) => formatMoney(v) },
    { title: '订单数', dataIndex: ['_count', 'orders'], width: 80, render: (v: number) => v ?? 0 },
    { title: '状态', dataIndex: 'status', width: 80, render: (v: boolean) => <Tag color={v ? 'green' : 'default'}>{v ? '正常' : '禁用'}</Tag> },
    { title: '注册时间', dataIndex: 'createdAt', width: 120, render: (v: string) => formatDate(v, 'YYYY-MM-DD') },
    {
      title: '操作', key: 'action', width: 220, fixed: 'right',
      render: (_, r) => (
        <Space size="small">
          <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => viewDetail(r.id)}>详情</Button>
          <Button type="link" size="small" icon={<StarOutlined />} onClick={() => openPoints(r)}>积分</Button>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => handleOpen(r)}>编辑</Button>
          <Popconfirm title="确定删除该客户？" onConfirm={() => handleDelete(r.id)}><Button type="link" size="small" danger icon={<DeleteOutlined />}>删除</Button></Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <div className="customers-page">
      <div className="page-header">
        <div>
          <Title level={2} className="page-title">客户管理</Title>
          <Text type="secondary">客户档案、会员等级与积分管理</Text>
        </div>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => handleOpen()}>新增客户</Button>
      </div>

      <Row gutter={[16, 16]} className="mb-16">
        {levels.slice(0, 4).map((l, i) => (
          <Col span={6} key={l.id}>
            <Card className="stat-card" size="small">
              <Statistic title={<span><CrownOutlined style={{ color: l.color }} /> {l.name}</span>} value={l._count?.customers || 0} suffix="人" valueStyle={{ color: l.color || '#2563eb' }} />
            </Card>
          </Col>
        ))}
      </Row>

      <Card className="content-card">
        <div className="table-toolbar">
          <div className="table-toolbar-left">
            <Input allowClear placeholder="搜索姓名/手机号/邮箱" prefix={<SearchOutlined />} value={keyword} onChange={e => { setKeyword(e.target.value); setPage(1) }} style={{ width: 240 }} />
            <Select allowClear placeholder="全部等级" value={levelId} onChange={v => { setLevelId(v); setPage(1) }} style={{ width: 140 }}
              options={levels.map(l => ({ label: l.name, value: l.id }))} />
          </div>
          <Text type="secondary">共 {total} 位客户</Text>
        </div>
        <Table columns={columns} dataSource={data} loading={loading} rowKey="id" scroll={{ x: 1100 }}
          pagination={{ current: page, pageSize, total, showSizeChanger: true, showTotal: t => `共 ${t} 条`, onChange: (p, ps) => { setPage(p); setPageSize(ps) } }}
        />
      </Card>

      {/* 客户详情 */}
      <Drawer title={`客户详情 - ${current?.name || ''}`} width={560} open={detailOpen} onClose={() => setDetailOpen(false)}>
        {current && <>
          <div className="customer-profile">
            <Avatar size={64} style={{ background: 'linear-gradient(135deg, #2563eb, #7c3aed)' }}>{current.name.charAt(0)}</Avatar>
            <div><Title level={4} style={{ margin: 0 }}>{current.name} <Tag color={current.level?.color || '#999'}>{current.level?.name || '普通会员'}</Tag></Title><Text type="secondary">{current.phone}</Text></div>
          </div>
          <Row gutter={16} className="mt-16">
            <Col span={8}><Card size="small"><Statistic title="积分" value={current.points} valueStyle={{ color: '#faad14' }} /></Card></Col>
            <Col span={8}><Card size="small"><Statistic title="累计消费" value={Number(current.totalSpent)} prefix="¥" valueStyle={{ color: '#fa541c' }} /></Card></Col>
            <Col span={8}><Card size="small"><Statistic title="订单数" value={current.orderCount || 0} valueStyle={{ color: '#2563eb' }} /></Card></Col>
          </Row>
          <Divider orientation="left">基本信息</Divider>
          <Descriptions column={1} size="small">
            <Descriptions.Item label="手机号">{current.phone}</Descriptions.Item>
            <Descriptions.Item label="邮箱">{current.email || '-'}</Descriptions.Item>
            <Descriptions.Item label="性别">{current.gender || '-'}</Descriptions.Item>
            <Descriptions.Item label="地址">{current.address || '-'}</Descriptions.Item>
            <Descriptions.Item label="注册时间">{formatDate(current.createdAt)}</Descriptions.Item>
          </Descriptions>
          <Divider orientation="left">最近订单</Divider>
          <List size="small" dataSource={current.orders || []} locale={{ emptyText: '暂无订单' }}
            renderItem={(o: any) => (
              <List.Item>
                <List.Item.Meta title={<Text>{o.orderNo}</Text>} description={formatDate(o.createdAt)} />
                <div><Text strong>{formatMoney(o.payableAmount)}</Text> <Tag color={ORDER_STATUS[o.status]?.color} style={{ marginLeft: 8 }}>{ORDER_STATUS[o.status]?.text}</Tag></div>
              </List.Item>
            )} />
          <Divider orientation="left">积分流水</Divider>
          <List size="small" dataSource={(current as any).pointLogs || []} locale={{ emptyText: '暂无积分记录' }}
            renderItem={(log: any) => (
              <List.Item>
                <List.Item.Meta title={log.reason} description={formatDate(log.createdAt)} />
                <Text strong style={{ color: log.change >= 0 ? '#52c41a' : '#fa541c' }}>{log.change >= 0 ? '+' : ''}{log.change}</Text>
              </List.Item>
            )} />
        </>}
      </Drawer>

      {/* 新增/编辑 */}
      <Modal title={editing ? '编辑客户' : '新增客户'} open={modalOpen} onOk={handleSubmit} onCancel={() => setModalOpen(false)} width={600} destroyOnClose okText="确定" cancelText="取消">
        <Form form={form} layout="vertical">
          <Row gutter={16}>
            <Col span={12}><Form.Item name="name" label="姓名" rules={[{ required: true, message: '请输入姓名' }]}><Input /></Form.Item></Col>
            <Col span={12}><Form.Item name="phone" label="手机号" rules={[{ required: true, message: '请输入手机号' }, { pattern: /^1\d{10}$/, message: '手机号格式不正确' }]}><Input /></Form.Item></Col>
            <Col span={12}><Form.Item name="email" label="邮箱"><Input /></Form.Item></Col>
            <Col span={12}><Form.Item name="gender" label="性别"><Select options={[{ label: '男', value: '男' }, { label: '女', value: '女' }]} /></Form.Item></Col>
            <Col span={12}><Form.Item name="levelId" label="会员等级"><Select allowClear options={levels.map(l => ({ label: l.name, value: l.id }))} /></Form.Item></Col>
            <Col span={12}><Form.Item name="status" label="状态"><Select options={[{ label: '正常', value: true }, { label: '禁用', value: false }]} /></Form.Item></Col>
            <Col span={24}><Form.Item name="address" label="地址"><Input /></Form.Item></Col>
            <Col span={24}><Form.Item name="remark" label="备注"><Input.TextArea rows={2} /></Form.Item></Col>
          </Row>
        </Form>
      </Modal>

      {/* 积分调整 */}
      <Modal title={`调整积分 - ${current?.name || ''}`} open={pointOpen} onOk={handlePoints} onCancel={() => setPointOpen(false)} destroyOnClose okText="确认" cancelText="取消">
        <Form form={pointForm} layout="vertical">
          <Form.Item label="当前积分"><Text strong style={{ fontSize: 18, color: '#faad14' }}>{current?.points || 0}</Text></Form.Item>
          <Form.Item name="change" label="变动值" rules={[{ required: true, message: '请输入变动值' }]} extra="正数增加，负数扣减">
            <InputNumber style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="reason" label="原因" rules={[{ required: true, message: '请输入原因' }]}><Input placeholder="如：活动奖励 / 积分兑换" /></Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
