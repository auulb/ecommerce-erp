import { useEffect, useState } from 'react'
import {
  Table, Button, Card, Input, Select, Space, Tag, Modal, Form, InputNumber,
  Typography, message, Tabs, Statistic, Row, Col, Progress,
} from 'antd'
import { SearchOutlined, EditOutlined, WarningOutlined, CheckCircleOutlined, SwapOutlined } from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'
import { inventoryApi } from '../../api'
import type { StockLog } from '../../types'
import { formatDate, STOCK_TYPE } from '../../utils/format'
import './inventory.css'

const { Title, Text } = Typography

export default function Inventory() {
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState<any[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [keyword, setKeyword] = useState('')
  const [warningOnly, setWarningOnly] = useState(false)
  const [warnings, setWarnings] = useState<any>(null)
  const [activeTab, setActiveTab] = useState('stock')

  // 库存流水
  const [logs, setLogs] = useState<StockLog[]>([])
  const [logTotal, setLogTotal] = useState(0)
  const [logPage, setLogPage] = useState(1)

  const [modalOpen, setModalOpen] = useState(false)
  const [current, setCurrent] = useState<any>(null)
  const [form] = Form.useForm()

  useEffect(() => { loadWarnings() }, [])
  useEffect(() => { loadData() }, [page, pageSize, keyword, warningOnly])
  useEffect(() => { if (activeTab === 'logs') loadLogs() }, [activeTab, logPage])

  const loadWarnings = async () => {
    try { setWarnings(await inventoryApi.warnings()) } catch (e) {}
  }

  const loadData = async () => {
    setLoading(true)
    try {
      const res = await inventoryApi.list({ page, pageSize, keyword, warningOnly })
      setData(res.list)
      setTotal(res.total)
    } finally { setLoading(false) }
  }

  const loadLogs = async () => {
    setLoading(true)
    try {
      const res = await inventoryApi.logs({ page: logPage, pageSize: 10 })
      setLogs(res.list)
      setLogTotal(res.total)
    } finally { setLoading(false) }
  }

  const handleAdjust = (record: any, type: string) => {
    setCurrent({ ...record, type })
    form.resetFields()
    form.setFieldsValue({ type, quantity: type === 'ADJUST' ? record.quantity : 1 })
    setModalOpen(true)
  }

  const handleSubmit = async () => {
    const values = await form.validateFields()
    try {
      await inventoryApi.adjust({ productId: current.productId, type: values.type, quantity: values.quantity, remark: values.remark })
      message.success('库存调整成功')
      setModalOpen(false)
      loadData()
      loadWarnings()
    } catch (e: any) {
      message.error(e.response?.data?.message || '调整失败')
    }
  }

  const stockColumns: ColumnsType<any> = [
    {
      title: '商品信息', dataIndex: ['product', 'name'], width: 260,
      render: (name: string, record) => (
        <div>
          <div style={{ fontWeight: 600 }}>{name}</div>
          <div style={{ fontSize: 12, color: '#8c8c8c' }}>{record.product.sku}</div>
        </div>
      ),
    },
    { title: '库位', dataIndex: 'location', width: 100, render: (v: string) => v || '-' },
    {
      title: '当前库存', dataIndex: 'quantity', width: 110,
      render: (v: number, record) => <Text strong style={{ color: v <= record.warning ? '#fa541c' : '#262626' }}>{v}</Text>,
    },
    { title: '锁定库存', dataIndex: 'locked', width: 100, render: (v: number) => <Tag color="blue">{v}</Tag> },
    { title: '可用库存', dataIndex: 'available', width: 100, render: (v: number) => <Text strong>{v}</Text> },
    { title: '预警阈值', dataIndex: 'warning', width: 100 },
    {
      title: '状态', key: 'status', width: 100,
      render: (_, record) => {
        const map: any = { normal: { color: 'green', text: '正常' }, low: { color: 'orange', text: '库存偏低' }, out: { color: 'red', text: '已缺货' } }
        const s = map[record.warningStatus] || map.normal
        return <Tag color={s.color}>{s.text}</Tag>
      },
    },
    {
      title: '操作', key: 'action', width: 200,
      render: (_, record) => (
        <Space size="small">
          <Button size="small" type="link" icon={<SwapOutlined />} onClick={() => handleAdjust(record, 'IN')}>入库</Button>
          <Button size="small" type="link" onClick={() => handleAdjust(record, 'OUT')}>出库</Button>
          <Button size="small" type="link" onClick={() => handleAdjust(record, 'ADJUST')}>盘点</Button>
        </Space>
      ),
    },
  ]

  const logColumns: ColumnsType<StockLog> = [
    { title: '商品', dataIndex: ['product', 'name'], width: 220 },
    { title: '类型', dataIndex: 'type', width: 110, render: (v: string) => <Tag color={STOCK_TYPE[v]?.color}>{STOCK_TYPE[v]?.text}</Tag> },
    { title: '变动数量', dataIndex: 'quantity', width: 100, render: (v: number, r) => <Text strong style={{ color: ['IN', 'RETURN'].includes(r.type) ? '#52c41a' : '#fa541c' }}>{['IN', 'RETURN'].includes(r.type) ? '+' : '-'}{v}</Text> },
    { title: '变动前', dataIndex: 'before', width: 80 },
    { title: '变动后', dataIndex: 'after', width: 80 },
    { title: '关联单号', dataIndex: 'relatedNo', width: 150, render: (v: string) => v || '-' },
    { title: '备注', dataIndex: 'remark', width: 150, ellipsis: true },
    { title: '操作人', dataIndex: ['operator', 'realName'], width: 100 },
    { title: '时间', dataIndex: 'createdAt', width: 150, render: (v: string) => formatDate(v) },
  ]

  return (
    <div className="inventory-page">
      <div className="page-header">
        <div>
          <Title level={2} className="page-title">库存管理</Title>
          <Text type="secondary">实时库存监控、出入库操作与流水追溯</Text>
        </div>
      </div>

      <Row gutter={[16, 16]} className="mb-16">
        <Col span={8}>
          <Card className="stat-card" size="small">
            <Statistic title="库存预警商品" value={warnings?.lowCount || 0} suffix="个" valueStyle={{ color: '#faad14' }} prefix={<WarningOutlined />} />
          </Card>
        </Col>
        <Col span={8}>
          <Card className="stat-card" size="small">
            <Statistic title="缺货商品" value={warnings?.outCount || 0} suffix="个" valueStyle={{ color: '#fa541c' }} prefix={<WarningOutlined />} />
          </Card>
        </Col>
        <Col span={8}>
          <Card className="stat-card" size="small">
            <Statistic title="库存监控商品" value={total} suffix="个" valueStyle={{ color: '#2563eb' }} prefix={<CheckCircleOutlined />} />
          </Card>
        </Col>
      </Row>

      <Card className="content-card">
        <Tabs activeKey={activeTab} onChange={setActiveTab} items={[
          {
            key: 'stock', label: '库存列表', children: (
              <>
                <div className="table-toolbar">
                  <div className="table-toolbar-left">
                    <Input allowClear placeholder="搜索商品名称/SKU" prefix={<SearchOutlined />} value={keyword} onChange={e => { setKeyword(e.target.value); setPage(1) }} style={{ width: 240 }} />
                    <Button type={warningOnly ? 'primary' : 'default'} icon={<WarningOutlined />} onClick={() => { setWarningOnly(!warningOnly); setPage(1) }}>仅看预警</Button>
                  </div>
                </div>
                <Table columns={stockColumns} dataSource={data} loading={loading} rowKey="id" scroll={{ x: 1100 }}
                  pagination={{ current: page, pageSize, total, showSizeChanger: true, showTotal: t => `共 ${t} 条`, onChange: (p, ps) => { setPage(p); setPageSize(ps) } }}
                />
              </>
            ),
          },
          {
            key: 'logs', label: '库存流水', children: (
              <Table columns={logColumns} dataSource={logs} loading={loading} rowKey="id" scroll={{ x: 1200 }}
                pagination={{ current: logPage, pageSize: 10, total: logTotal, showTotal: t => `共 ${t} 条`, onChange: p => setLogPage(p) }}
              />
            ),
          },
        ]} />
      </Card>

      <Modal
        title={`库存调整 - ${current?.product?.name || ''}`} open={modalOpen}
        onOk={handleSubmit} onCancel={() => setModalOpen(false)} destroyOnClose
        okText="确认调整" cancelText="取消"
      >
        <Form form={form} layout="vertical">
          <Form.Item name="type" label="调整类型">
            <Select disabled options={[
              { label: '采购入库', value: 'IN' }, { label: '销售出库', value: 'OUT' },
              { label: '退货入库', value: 'RETURN' }, { label: '库存盘点（直接设为该值）', value: 'ADJUST' },
            ]} />
          </Form.Item>
          <Form.Item name="quantity" label="数量" rules={[{ required: true, message: '请输入数量' }]}>
            <InputNumber min={0} precision={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="remark" label="备注"><Input.TextArea rows={2} placeholder="选填" /></Form.Item>
          {current && <div className="adjust-info">当前库存：<Text strong>{current.quantity}</Text> · 预警阈值：<Text strong>{current.warning}</Text></div>}
        </Form>
      </Modal>
    </div>
  )
}
