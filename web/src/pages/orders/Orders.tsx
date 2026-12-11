import { useEffect, useState } from 'react'
import {
  Table, Button, Card, Input, Select, Space, Tag, Typography, message,
  Drawer, Descriptions, Divider, Modal, Form, InputNumber, Popconfirm, Row, Col, Statistic,
} from 'antd'
import { SearchOutlined, EyeOutlined, PlusOutlined } from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'
import { orderApi, productApi, customerApi } from '../../api'
import type { Order, OrderStatus, Product, Customer } from '../../types'
import { formatMoney, formatDate, ORDER_STATUS, PAY_METHOD } from '../../utils/format'
import './orders.css'

const { Title, Text } = Typography

export default function Orders() {
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState<Order[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [keyword, setKeyword] = useState('')
  const [status, setStatus] = useState<OrderStatus | undefined>()
  const [stats, setStats] = useState<Record<string, number>>({})

  const [detailOpen, setDetailOpen] = useState(false)
  const [current, setCurrent] = useState<Order | null>(null)

  const [createOpen, setCreateOpen] = useState(false)
  const [form] = Form.useForm()
  const [products, setProducts] = useState<Product[]>([])
  const [customers, setCustomers] = useState<Customer[]>([])
  const [orderItems, setOrderItems] = useState<Array<{ productId: number; quantity: number }>>([{ productId: 0, quantity: 1 }])
  const [previewTotal, setPreviewTotal] = useState(0)

  // 发货弹窗
  const [shipOpen, setShipOpen] = useState(false)
  const [shipOrderId, setShipOrderId] = useState<number | null>(null)
  const [shipForm] = Form.useForm()

  useEffect(() => { loadStats() }, [])
  useEffect(() => { loadData() }, [page, pageSize, keyword, status])

  const loadStats = async () => { try { setStats(await orderApi.stats()) } catch (e) {} }

  const loadData = async () => {
    setLoading(true)
    try {
      const res = await orderApi.list({ page, pageSize, keyword, status })
      setData(res.list)
      setTotal(res.total)
    } finally { setLoading(false) }
  }

  const viewDetail = async (id: number) => {
    try {
      setCurrent(await orderApi.detail(id))
      setDetailOpen(true)
    } catch (e) {}
  }

  // 执行状态变更
  const doStatusChange = async (id: number, newStatus: OrderStatus, extra: any = {}) => {
    try {
      await orderApi.updateStatus(id, { status: newStatus, ...extra })
      message.success('订单状态更新成功')
      loadData(); loadStats()
      if (detailOpen && current?.id === id) setCurrent(await orderApi.detail(id))
    } catch (e: any) {
      message.error(e.response?.data?.message || '操作失败')
    }
  }

  const handleStatus = async (id: number, newStatus: OrderStatus) => {
    if (newStatus === 'SHIPPED') {
      // 发货需要物流信息，打开弹窗
      setShipOrderId(id)
      shipForm.resetFields()
      setShipOpen(true)
      return
    }
    await doStatusChange(id, newStatus)
  }

  const submitShip = async () => {
    const values = await shipForm.validateFields()
    await doStatusChange(shipOrderId!, 'SHIPPED', { logistics: values.logistics, trackingNo: values.trackingNo })
    setShipOpen(false)
  }

  const openCreate = async () => {
    form.resetFields()
    setOrderItems([{ productId: 0, quantity: 1 }])
    setPreviewTotal(0)
    try {
      const [p, c] = await Promise.all([
        productApi.list({ page: 1, pageSize: 100, status: 'true' }),
        customerApi.list({ page: 1, pageSize: 100 }),
      ])
      setProducts(p.list)
      setCustomers(c.list)
    } catch (e) {}
    setCreateOpen(true)
  }

  const calcPreview = (items: Array<{ productId: number; quantity: number }>) => {
    const total = items.reduce((sum, item) => {
      const p = products.find(x => x.id === item.productId)
      return sum + (p ? Number(p.price) * item.quantity : 0)
    }, 0)
    setPreviewTotal(total)
  }

  const updateItem = (index: number, field: 'productId' | 'quantity', value: number) => {
    const next = [...orderItems]
    next[index][field] = value
    setOrderItems(next)
    calcPreview(next)
  }

  const submitOrder = async () => {
    const values = await form.validateFields()
    if (orderItems.some(i => !i.productId)) { message.warning('请选择商品'); return }
    try {
      await orderApi.create({ ...values, items: orderItems })
      message.success('订单创建成功')
      setCreateOpen(false)
      loadData(); loadStats()
    } catch (e: any) {
      message.error(e.response?.data?.message || '创建失败')
    }
  }

  const columns: ColumnsType<Order> = [
    { title: '订单号', dataIndex: 'orderNo', width: 190, render: (v: string) => <Text copyable style={{ fontSize: 13 }}>{v}</Text> },
    {
      title: '客户', key: 'customer', width: 130,
      render: (_, r) => <div><div>{r.customer?.name || r.receiverName}</div><div style={{ fontSize: 12, color: '#8c8c8c' }}>{r.receiverPhone}</div></div>,
    },
    { title: '商品数', key: 'itemCount', width: 90, render: (_, r) => `${r.items.length} 种` },
    { title: '实付金额', dataIndex: 'payableAmount', width: 120, render: (v: number) => <Text strong style={{ color: '#fa541c' }}>{formatMoney(v)}</Text> },
    { title: '支付方式', dataIndex: 'payMethod', width: 100, render: (v: string) => v ? PAY_METHOD[v] : '-' },
    { title: '状态', dataIndex: 'status', width: 100, render: (v: OrderStatus) => <Tag color={ORDER_STATUS[v]?.color}>{ORDER_STATUS[v]?.text}</Tag> },
    { title: '下单时间', dataIndex: 'createdAt', width: 150, render: (v: string) => formatDate(v) },
    {
      title: '操作', key: 'action', width: 200, fixed: 'right',
      render: (_, r) => (
        <Space size="small">
          <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => viewDetail(r.id)}>详情</Button>
          {r.status === 'PENDING' && <Popconfirm title="确认取消订单？" onConfirm={() => handleStatus(r.id, 'CANCELLED')}><Button type="link" size="small" danger>取消</Button></Popconfirm>}
          {r.status === 'PAID' && <Button type="link" size="small" onClick={() => handleStatus(r.id, 'SHIPPED')}>发货</Button>}
          {r.status === 'SHIPPED' && <Button type="link" size="small" onClick={() => handleStatus(r.id, 'COMPLETED')}>完成</Button>}
        </Space>
      ),
    },
  ]

  // 详情中的状态操作按钮
  const renderDetailActions = () => {
    if (!current) return null
    const s = current.status
    return (
      <Space>
        {s === 'PENDING' && <>
          <Button type="primary" onClick={() => handleStatus(current.id, 'PAID')}>标记已付款</Button>
          <Popconfirm title="确认取消订单？" onConfirm={() => handleStatus(current.id, 'CANCELLED')}><Button danger>取消订单</Button></Popconfirm>
        </>}
        {s === 'PAID' && <>
          <Button type="primary" onClick={() => handleStatus(current.id, 'SHIPPED')}>发货</Button>
          <Button danger onClick={() => handleStatus(current.id, 'REFUNDING')}>申请退款</Button>
        </>}
        {s === 'SHIPPED' && <Button type="primary" onClick={() => handleStatus(current.id, 'COMPLETED')}>确认完成</Button>}
        {s === 'COMPLETED' && <Button danger onClick={() => handleStatus(current.id, 'REFUNDING')}>申请退款</Button>}
        {s === 'REFUNDING' && <Button type="primary" onClick={() => handleStatus(current.id, 'REFUNDED')}>确认退款</Button>}
        {['CANCELLED', 'REFUNDED'].includes(s) && <Text type="secondary">订单已终结，无可用操作</Text>}
      </Space>
    )
  }

  return (
    <div className="orders-page">
      <div className="page-header">
        <div>
          <Title level={2} className="page-title">订单管理</Title>
          <Text type="secondary">订单履约全流程跟踪与管理</Text>
        </div>
        <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>新建订单</Button>
      </div>

      <Row gutter={[16, 16]} className="mb-16">
        {[
          { title: '待付款', key: 'PENDING', color: '#faad14' },
          { title: '待发货', key: 'PAID', color: '#1890ff' },
          { title: '已发货', key: 'SHIPPED', color: '#13c2c2' },
          { title: '已完成', key: 'COMPLETED', color: '#52c41a' },
        ].map(item => (
          <Col span={6} key={item.key}>
            <Card className="stat-card" size="small" onClick={() => { setStatus(item.key as OrderStatus); setPage(1) }} style={{ cursor: 'pointer' }}>
              <Statistic title={item.title} value={stats[item.key] || 0} suffix="单" valueStyle={{ color: item.color }} />
            </Card>
          </Col>
        ))}
      </Row>

      <Card className="content-card">
        <div className="table-toolbar">
          <div className="table-toolbar-left">
            <Input allowClear placeholder="搜索订单号/客户/手机号" prefix={<SearchOutlined />} value={keyword} onChange={e => { setKeyword(e.target.value); setPage(1) }} style={{ width: 250 }} />
            <Select allowClear placeholder="全部状态" value={status} onChange={v => { setStatus(v); setPage(1) }} style={{ width: 140 }}
              options={Object.entries(ORDER_STATUS).map(([k, v]) => ({ label: v.text, value: k }))} />
          </div>
          <Text type="secondary">共 {total} 笔订单</Text>
        </div>
        <Table columns={columns} dataSource={data} loading={loading} rowKey="id" scroll={{ x: 1200 }}
          pagination={{ current: page, pageSize, total, showSizeChanger: true, showQuickJumper: true, showTotal: t => `共 ${t} 条`, onChange: (p, ps) => { setPage(p); setPageSize(ps) } }}
        />
      </Card>

      {/* 订单详情抽屉 */}
      <Drawer title={`订单详情 - ${current?.orderNo || ''}`} width={640} open={detailOpen} onClose={() => setDetailOpen(false)}
        extra={renderDetailActions()}>
        {current && <>
          <Descriptions title="订单状态" bordered size="small" column={2}>
            <Descriptions.Item label="当前状态"><Tag color={ORDER_STATUS[current.status]?.color}>{ORDER_STATUS[current.status]?.text}</Tag></Descriptions.Item>
            <Descriptions.Item label="支付方式">{current.payMethod ? PAY_METHOD[current.payMethod] : '-'}</Descriptions.Item>
            <Descriptions.Item label="下单时间">{formatDate(current.createdAt)}</Descriptions.Item>
            <Descriptions.Item label="付款时间">{formatDate(current.paidAt)}</Descriptions.Item>
            <Descriptions.Item label="发货时间">{formatDate(current.shippedAt)}</Descriptions.Item>
            <Descriptions.Item label="完成时间">{formatDate(current.completedAt)}</Descriptions.Item>
            {current.trackingNo && <>
              <Descriptions.Item label="物流公司">{current.logistics}</Descriptions.Item>
              <Descriptions.Item label="运单号"><Text copyable>{current.trackingNo}</Text></Descriptions.Item>
            </>}
          </Descriptions>

          <Divider orientation="left">收货信息</Divider>
          <Descriptions column={1} size="small">
            <Descriptions.Item label="收货人">{current.receiverName}</Descriptions.Item>
            <Descriptions.Item label="手机号">{current.receiverPhone}</Descriptions.Item>
            <Descriptions.Item label="收货地址">{current.receiverAddress}</Descriptions.Item>
          </Descriptions>

          <Divider orientation="left">商品明细</Divider>
          <Table size="small" dataSource={current.items} rowKey="id" pagination={false}
            columns={[
              { title: '商品', dataIndex: 'productName' },
              { title: 'SKU', dataIndex: 'sku', width: 100 },
              { title: '数量', dataIndex: 'quantity', width: 60 },
              { title: '单价', dataIndex: 'price', width: 90, render: (v) => formatMoney(v) },
              { title: '小计', dataIndex: 'subtotal', width: 100, render: (v) => <Text strong>{formatMoney(v)}</Text> },
            ]}
            summary={() => (
              <Table.Summary.Row>
                <Table.Summary.Cell index={0} colSpan={4}><Text strong>合计</Text></Table.Summary.Cell>
                <Table.Summary.Cell index={1}><Text strong style={{ color: '#fa541c' }}>{formatMoney(current.totalAmount)}</Text></Table.Summary.Cell>
              </Table.Summary.Row>
            )}
          />
          <div className="order-summary">
            <div>商品总额：{formatMoney(current.totalAmount)}</div>
            <div>优惠金额：<Text style={{ color: '#52c41a' }}>-{formatMoney(current.discountAmount)}</Text></div>
            <div style={{ fontSize: 16, marginTop: 8 }}>实付金额：<Text strong style={{ color: '#fa541c', fontSize: 20 }}>{formatMoney(current.payableAmount)}</Text></div>
          </div>
        </>}
      </Drawer>

      {/* 新建订单 */}
      <Modal title="新建订单" open={createOpen} onOk={submitOrder} onCancel={() => setCreateOpen(false)} width={760} okText="创建订单" cancelText="取消">
        <Form form={form} layout="vertical">
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="customerId" label="客户" rules={[{ required: true, message: '请选择客户' }]}>
                <Select showSearch optionFilterProp="label" placeholder="选择客户" options={customers.map(c => ({ label: `${c.name} (${c.phone})`, value: c.id }))} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="payMethod" label="支付方式">
                <Select allowClear placeholder="不选则为待付款" options={Object.entries(PAY_METHOD).map(([k, v]) => ({ label: v, value: k }))} />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={8}><Form.Item name="receiverName" label="收货人" rules={[{ required: true }]}><Input /></Form.Item></Col>
            <Col span={8}><Form.Item name="receiverPhone" label="手机号" rules={[{ required: true }]}><Input /></Form.Item></Col>
            <Col span={8}><Form.Item name="receiverAddress" label="收货地址" rules={[{ required: true }]}><Input /></Form.Item></Col>
          </Row>

          <Divider orientation="left">商品明细</Divider>
          {orderItems.map((item, index) => (
            <Row gutter={8} key={index} align="middle" style={{ marginBottom: 8 }}>
              <Col span={15}>
                <Select showSearch optionFilterProp="label" placeholder="选择商品" value={item.productId || undefined}
                  onChange={v => updateItem(index, 'productId', v)}
                  options={products.map(p => ({ label: `${p.name} (¥${p.price})`, value: p.id }))} />
              </Col>
              <Col span={5}>
                <InputNumber min={1} value={item.quantity} onChange={v => updateItem(index, 'quantity', v || 1)} style={{ width: '100%' }} addonAfter="件" />
              </Col>
              <Col span={4}>
                {orderItems.length > 1 && <Button danger type="text" onClick={() => { const next = orderItems.filter((_, i) => i !== index); setOrderItems(next); calcPreview(next) }}>删除</Button>}
              </Col>
            </Row>
          ))}
          <Button type="dashed" block icon={<PlusOutlined />} onClick={() => { const next = [...orderItems, { productId: 0, quantity: 1 }]; setOrderItems(next); calcPreview(next) }} style={{ marginTop: 8 }}>添加商品</Button>
          <Form.Item name="remark" label="备注" style={{ marginTop: 16 }}><Input.TextArea rows={2} /></Form.Item>
          <div className="order-create-total">商品总额（未含会员折扣）：<Text strong style={{ color: '#fa541c', fontSize: 18 }}>{formatMoney(previewTotal)}</Text></div>
        </Form>
      </Modal>

      {/* 发货弹窗 */}
      <Modal title="订单发货" open={shipOpen} onOk={submitShip} onCancel={() => setShipOpen(false)} okText="确认发货" cancelText="取消" width={480}>
        <Form form={shipForm} layout="vertical" style={{ marginTop: 16 }}>
          <Form.Item name="logistics" label="物流公司" rules={[{ required: true, message: '请选择物流公司' }]}>
            <Select placeholder="请选择" options={['顺丰速运', '京东物流', '中通快递', '圆通速递', '韵达快递'].map(v => ({ label: v, value: v }))} />
          </Form.Item>
          <Form.Item name="trackingNo" label="运单号" rules={[{ required: true, message: '请输入运单号' }]}>
            <Input placeholder="请输入运单号" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
