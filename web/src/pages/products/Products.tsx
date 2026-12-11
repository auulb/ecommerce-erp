import { useEffect, useState } from 'react'
import {
  Table, Button, Card, Input, Select, Space, Tag, Modal, Form, InputNumber,
  Typography, message, Popconfirm, Badge, Row, Col,
} from 'antd'
import { PlusOutlined, SearchOutlined, EditOutlined, DeleteOutlined, AppstoreOutlined } from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'
import { productApi } from '../../api'
import type { Product, Category } from '../../types'
import { formatMoney } from '../../utils/format'
import './products.css'

const { Title, Text } = Typography

export default function Products() {
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState<Product[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [keyword, setKeyword] = useState('')
  const [categoryId, setCategoryId] = useState<number | undefined>()
  const [categories, setCategories] = useState<Category[]>([])
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Product | null>(null)
  const [form] = Form.useForm()

  useEffect(() => {
    loadCategories()
  }, [])

  useEffect(() => {
    loadData()
  }, [page, pageSize, keyword, categoryId])

  const loadCategories = async () => {
    try {
      setCategories(await productApi.categories())
    } catch (e) {}
  }

  const loadData = async () => {
    setLoading(true)
    try {
      const res = await productApi.list({ page, pageSize, keyword, categoryId })
      setData(res.list)
      setTotal(res.total)
    } finally {
      setLoading(false)
    }
  }

  const handleOpen = (record?: Product) => {
    setEditing(record || null)
    form.resetFields()
    if (record) {
      form.setFieldsValue({
        ...record,
        categoryId: record.categoryId,
        warning: record.inventory?.warning,
        location: record.inventory?.location,
        quantity: record.inventory?.quantity,
      })
    } else {
      form.setFieldsValue({ unit: '件', status: true, warning: 10, quantity: 0, price: 0, costPrice: 0 })
    }
    setModalOpen(true)
  }

  const handleSubmit = async () => {
    const values = await form.validateFields()
    try {
      if (editing) {
        await productApi.update(editing.id, values)
        message.success('商品更新成功')
      } else {
        await productApi.create(values)
        message.success('商品创建成功')
      }
      setModalOpen(false)
      loadData()
    } catch (e: any) {
      message.error(e.response?.data?.message || e.message || '操作失败')
    }
  }

  const handleDelete = async (id: number) => {
    try {
      await productApi.delete(id)
      message.success('商品删除成功')
      loadData()
    } catch (e: any) {
      message.error(e.response?.data?.message || '删除失败')
    }
  }

  const columns: ColumnsType<Product> = [
    {
      title: '商品信息', dataIndex: 'name', key: 'name', width: 280,
      render: (name: string, record) => (
        <div className="product-cell">
          <div className="product-icon"><AppstoreOutlined /></div>
          <div>
            <div className="product-name">{name}</div>
            <div className="product-sku">{record.sku} · {record.specification || '无规格'}</div>
          </div>
        </div>
      ),
    },
    { title: '分类', dataIndex: ['category', 'name'], key: 'category', width: 110, render: (v: string) => <Tag>{v}</Tag> },
    { title: '售价', dataIndex: 'price', key: 'price', width: 110, render: (v: number) => <Text strong style={{ color: '#fa541c' }}>{formatMoney(v)}</Text> },
    { title: '成本价', dataIndex: 'costPrice', key: 'costPrice', width: 100, render: (v: number) => <Text type="secondary">{formatMoney(v)}</Text> },
    {
      title: '库存', key: 'stock', width: 130,
      render: (_, record) => {
        const qty = record.inventory?.quantity ?? 0
        const warning = record.inventory?.warning ?? 10
        const status = qty === 0 ? 'error' : qty <= warning ? 'warning' : 'success'
        return <Badge status={status as any} text={<span>{qty} {record.unit}</span>} />
      },
    },
    { title: '状态', dataIndex: 'status', key: 'status', width: 90, render: (v: boolean) => <Tag color={v ? 'green' : 'default'}>{v ? '在售' : '已下架'}</Tag> },
    {
      title: '操作', key: 'action', width: 140, fixed: 'right',
      render: (_, record) => (
        <Space size="small">
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => handleOpen(record)}>编辑</Button>
          <Popconfirm title="确定删除该商品？" description="已产生订单的商品无法删除" onConfirm={() => handleDelete(record.id)}>
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <div className="products-page">
      <div className="page-header">
        <div>
          <Title level={2} className="page-title">商品管理</Title>
          <Text type="secondary">管理商品信息、价格与分类</Text>
        </div>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => handleOpen()}>新增商品</Button>
      </div>

      <Card className="content-card">
        <div className="table-toolbar">
          <div className="table-toolbar-left">
            <Input
              allowClear placeholder="搜索商品名称/SKU/规格" prefix={<SearchOutlined />}
              value={keyword} onChange={e => { setKeyword(e.target.value); setPage(1) }} style={{ width: 260 }}
            />
            <Select
              allowClear placeholder="全部分类" value={categoryId}
              onChange={v => { setCategoryId(v); setPage(1) }} style={{ width: 160 }}
              options={categories.map(c => ({ label: c.name, value: c.id }))}
            />
          </div>
          <Text type="secondary">共 {total} 个商品</Text>
        </div>

        <Table
          columns={columns} dataSource={data} loading={loading} rowKey="id"
          scroll={{ x: 1000 }}
          pagination={{
            current: page, pageSize, total,
            showSizeChanger: true, showQuickJumper: true,
            showTotal: (t) => `共 ${t} 条`,
            onChange: (p, ps) => { setPage(p); setPageSize(ps) },
          }}
        />
      </Card>

      <Modal
        title={editing ? '编辑商品' : '新增商品'} open={modalOpen}
        onOk={handleSubmit} onCancel={() => setModalOpen(false)} width={680} destroyOnClose
        okText="确定" cancelText="取消"
      >
        <Form form={form} layout="vertical" labelCol={{ span: 5 }} wrapperCol={{ span: 19 }}>
          <Row gutter={16}>
            <Col span={24}>
              <Form.Item name="name" label="商品名称" rules={[{ required: true, message: '请输入商品名称' }]}>
                <Input placeholder="请输入商品名称" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="sku" label="商品编码" rules={[{ required: true, message: '请输入商品编码' }]}>
                <Input placeholder="如 SKU-0031" disabled={!!editing} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="categoryId" label="商品分类" rules={[{ required: true, message: '请选择分类' }]}>
                <Select placeholder="请选择分类" options={categories.map(c => ({ label: c.name, value: c.id }))} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="specification" label="规格型号"><Input placeholder="如 12GB+256GB" /></Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="barcode" label="条形码"><Input placeholder="选填" /></Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="price" label="销售价" rules={[{ required: true }]}><InputNumber min={0} precision={2} style={{ width: '100%' }} prefix="¥" /></Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="costPrice" label="成本价"><InputNumber min={0} precision={2} style={{ width: '100%' }} prefix="¥" /></Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="unit" label="单位"><Input placeholder="件" /></Form.Item>
            </Col>
            {!editing && (
              <Col span={12}>
                <Form.Item name="quantity" label="初始库存"><InputNumber min={0} style={{ width: '100%' }} /></Form.Item>
              </Col>
            )}
            <Col span={12}>
              <Form.Item name="warning" label="库存预警阈值"><InputNumber min={0} style={{ width: '100%' }} /></Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="location" label="库位"><Input placeholder="如 A区-1-05" /></Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="status" label="状态">
                <Select options={[{ label: '在售', value: true }, { label: '下架', value: false }]} />
              </Form.Item>
            </Col>
            <Col span={24}>
              <Form.Item name="description" label="商品描述"><Input.TextArea rows={2} placeholder="选填" /></Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>
    </div>
  )
}
