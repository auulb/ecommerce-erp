import { useEffect, useState } from 'react'
import { Row, Col, Card, Statistic, Typography, Spin, Tag, Progress, List, Avatar } from 'antd'
import {
  ArrowUpOutlined, ShoppingCartOutlined, DollarOutlined, TeamOutlined,
  AppstoreOutlined, WarningOutlined, TruckOutlined, RiseOutlined,
} from '@ant-design/icons'
import ReactECharts from 'echarts-for-react'
import { dashboardApi } from '../../api'
import type { DashboardOverview } from '../../types'
import { formatMoney, ORDER_STATUS } from '../../utils/format'
import './dashboard.css'

const { Title, Text } = Typography

export default function Dashboard() {
  const [loading, setLoading] = useState(true)
  const [overview, setOverview] = useState<DashboardOverview | null>(null)
  const [trend, setTrend] = useState<any[]>([])
  const [distribution, setDistribution] = useState<any[]>([])
  const [topProducts, setTopProducts] = useState<any[]>([])
  const [categorySales, setCategorySales] = useState<any[]>([])

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    setLoading(true)
    try {
      const [ov, tr, dist, top, cat] = await Promise.all([
        dashboardApi.overview(),
        dashboardApi.salesTrend(14),
        dashboardApi.orderDistribution(),
        dashboardApi.topProducts(6),
        dashboardApi.categorySales(),
      ])
      setOverview(ov)
      setTrend(tr)
      setDistribution(dist)
      setTopProducts(top)
      setCategorySales(cat)
    } finally {
      setLoading(false)
    }
  }

  // 销售趋势图配置
  const trendOption = {
    tooltip: { trigger: 'axis', axisPointer: { type: 'cross' } },
    legend: { data: ['销售额', '订单数'], top: 0 },
    grid: { left: 20, right: 20, bottom: 20, top: 40, containLabel: true },
    xAxis: { type: 'category', data: trend.map(t => t.date.slice(5)), boundaryGap: false, axisLine: { lineStyle: { color: '#e5e7eb' } }, axisLabel: { color: '#8c8c8c' } },
    yAxis: [
      { type: 'value', name: '销售额(¥)', axisLabel: { color: '#8c8c8c', formatter: (v: number) => v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v }, splitLine: { lineStyle: { color: '#f0f0f0' } } },
      { type: 'value', name: '订单数', axisLabel: { color: '#8c8c8c' }, splitLine: { show: false } },
    ],
    series: [
      {
        name: '销售额', type: 'line', smooth: true, data: trend.map(t => t.sales),
        areaStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: 'rgba(37,99,235,0.3)' }, { offset: 1, color: 'rgba(37,99,235,0.02)' }] } },
        lineStyle: { color: '#2563eb', width: 3 }, itemStyle: { color: '#2563eb' },
      },
      { name: '订单数', type: 'bar', yAxisIndex: 1, data: trend.map(t => t.orders), itemStyle: { color: '#93c5fd', borderRadius: [4, 4, 0, 0] }, barMaxWidth: 20 },
    ],
  }

  // 订单状态饼图配置
  const pieOption = {
    tooltip: { trigger: 'item', formatter: '{b}: {c} 单 ({d}%)' },
    legend: { orient: 'vertical', right: 10, top: 'center', textStyle: { color: '#595959' } },
    series: [{
      type: 'pie', radius: ['45%', '70%'], center: ['35%', '50%'],
      avoidLabelOverlap: false,
      itemStyle: { borderRadius: 6, borderColor: '#fff', borderWidth: 2 },
      label: { show: false },
      emphasis: { label: { show: true, fontSize: 14, fontWeight: 'bold' } },
      data: distribution.map((d: any) => ({
        name: d.name, value: d.count,
        itemStyle: { color: ({ PAID: '#1890ff', SHIPPED: '#13c2c2', COMPLETED: '#52c41a', PENDING: '#faad14', CANCELLED: '#d9d9d9', REFUNDING: '#ff4d4f', REFUNDED: '#fa541c' } as Record<string, string>)[d.status] },
      })),
    }],
  }

  // 分类销售柱状图
  const categoryOption = {
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, formatter: (p: any) => `${p[0].name}<br/>销售额: ¥${p[0].value.toLocaleString()}` },
    grid: { left: 20, right: 20, bottom: 20, top: 20, containLabel: true },
    xAxis: { type: 'category', data: categorySales.map(c => c.name), axisLabel: { color: '#8c8c8c', interval: 0, rotate: categorySales.length > 5 ? 20 : 0 } },
    yAxis: { type: 'value', axisLabel: { color: '#8c8c8c', formatter: (v: number) => `¥${(v / 1000).toFixed(0)}k` }, splitLine: { lineStyle: { color: '#f0f0f0' } } },
    series: [{
      type: 'bar', data: categorySales.map(c => c.revenue), barMaxWidth: 40,
      itemStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: '#7c3aed' }, { offset: 1, color: '#2563eb' }] }, borderRadius: [6, 6, 0, 0] },
    }],
  }

  if (loading) {
    return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh' }}><Spin size="large" tip="加载数据中..." /></div>
  }

  return (
    <div className="dashboard-page">
      <div className="page-header">
        <div>
          <Title level={2} className="page-title">数据看板</Title>
          <Text type="secondary">实时掌握店铺经营状况与核心指标</Text>
        </div>
        <Tag color="green" icon={<RiseOutlined />}>数据实时更新</Tag>
      </div>

      {/* 核心指标卡片 */}
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <Card className="stat-card">
            <Statistic title="今日销售额" value={overview?.today.sales || 0} prefix={<span style={{ color: '#2563eb' }}>¥</span>} precision={2} valueStyle={{ color: '#2563eb' }} />
            <div className="stat-footer"><Text type="secondary">今日订单 </Text><Text strong>{overview?.today.orders || 0}</Text><Text type="secondary"> 笔</Text></div>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card className="stat-card">
            <Statistic title="本月销售额" value={overview?.month.sales || 0} prefix={<span style={{ color: '#7c3aed' }}>¥</span>} precision={2} valueStyle={{ color: '#7c3aed' }} />
            <div className="stat-footer"><ArrowUpOutlined style={{ color: '#52c41a' }} /><Text type="secondary"> 本月订单 </Text><Text strong>{overview?.month.orders || 0}</Text><Text type="secondary"> 笔</Text></div>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card className="stat-card">
            <Statistic title="客户总数" value={overview?.customers || 0} suffix="人" valueStyle={{ color: '#08979c' }} />
            <div className="stat-footer"><Text type="secondary">在售商品 </Text><Text strong>{overview?.products || 0}</Text><Text type="secondary"> 个</Text></div>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card className="stat-card">
            <Statistic title="库存预警" value={overview?.lowStock || 0} suffix="个" valueStyle={{ color: '#fa541c' }} />
            <div className="stat-footer"><Text type="secondary">待发货 </Text><Text strong>{overview?.pendingShip || 0}</Text><Text type="secondary"> 单</Text></div>
          </Card>
        </Col>
      </Row>

      {/* 快捷提示 */}
      <Row gutter={[16, 16]} className="mt-16">
        <Col span={24}>
          <Card size="small" className="alert-card">
            <WarningOutlined style={{ color: '#faad14', fontSize: 18, marginRight: 8 }} />
            <Text>当前有 </Text><Text strong type="danger">{overview?.lowStock || 0}</Text><Text> 个商品库存低于预警线，</Text>
            <Text strong>{overview?.pendingShip || 0}</Text><Text> 个订单待发货，请及时前往处理。</Text>
          </Card>
        </Col>
      </Row>

      {/* 图表区 */}
      <Row gutter={[16, 16]} className="mt-16">
        <Col xs={24} lg={16}>
          <Card title="销售趋势（近14天）" className="content-card">
            <ReactECharts option={trendOption} style={{ height: 320 }} notMerge />
          </Card>
        </Col>
        <Col xs={24} lg={8}>
          <Card title="订单状态分布" className="content-card">
            <ReactECharts option={pieOption} style={{ height: 320 }} notMerge />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} className="mt-16">
        <Col xs={24} lg={14}>
          <Card title="商品销售排行 TOP 6" className="content-card">
            <List
              dataSource={topProducts}
              renderItem={(item, index) => (
                <List.Item>
                  <List.Item.Meta
                    avatar={<Avatar style={{ background: index < 3 ? '#2563eb' : '#bfbfbf', fontWeight: 700 }}>{index + 1}</Avatar>}
                    title={<Text strong>{item.name}</Text>}
                    description={<Text type="secondary">{item.sku}</Text>}
                  />
                  <div className="top-product-stats">
                    <div><Text type="secondary">销量 </Text><Text strong>{item.quantity}</Text></div>
                    <div><Text type="secondary">销售额 </Text><Text strong style={{ color: '#2563eb' }}>{formatMoney(item.revenue)}</Text></div>
                  </div>
                </List.Item>
              )}
            />
          </Card>
        </Col>
        <Col xs={24} lg={10}>
          <Card title="各品类销售占比" className="content-card">
            <ReactECharts option={categoryOption} style={{ height: 320 }} notMerge />
          </Card>
        </Col>
      </Row>
    </div>
  )
}
