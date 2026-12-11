import dayjs from 'dayjs'

/** 格式化金额 */
export const formatMoney = (value: number | string) => {
  const num = Number(value || 0)
  return `¥${num.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

/** 格式化日期 */
export const formatDate = (value?: string, format = 'YYYY-MM-DD HH:mm') => {
  return value ? dayjs(value).format(format) : '-'
}

/** 订单状态映射 */
export const ORDER_STATUS: Record<string, { text: string; color: string }> = {
  PENDING: { text: '待付款', color: 'orange' },
  PAID: { text: '待发货', color: 'blue' },
  SHIPPED: { text: '已发货', color: 'cyan' },
  COMPLETED: { text: '已完成', color: 'green' },
  CANCELLED: { text: '已取消', color: 'default' },
  REFUNDING: { text: '退款中', color: 'red' },
  REFUNDED: { text: '已退款', color: 'volcano' },
}

export const PAY_METHOD: Record<string, string> = {
  WECHAT: '微信支付',
  ALIPAY: '支付宝',
  BANK: '银行卡',
  CASH: '货到付款',
}

export const STOCK_TYPE: Record<string, { text: string; color: string }> = {
  IN: { text: '采购入库', color: 'green' },
  OUT: { text: '销售出库', color: 'red' },
  RETURN: { text: '退货入库', color: 'blue' },
  ADJUST: { text: '库存盘点', color: 'orange' },
}

export const ROLE_TEXT: Record<string, string> = {
  ADMIN: '超级管理员',
  MANAGER: '运营经理',
  STAFF: '普通员工',
}
