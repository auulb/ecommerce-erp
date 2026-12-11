import { PrismaClient, Role, OrderStatus, PayMethod, StockType } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

// 确定性伪随机数生成器（保证每次 seed 数据一致）
let seedCounter = 20260101
function random() {
  seedCounter = (seedCounter * 9301 + 49297) % 233280
  return seedCounter / 233280
}
function randomInt(min: number, max: number) {
  return Math.floor(random() * (max - min + 1)) + min
}
function randomPick<T>(arr: T[]): T {
  return arr[Math.floor(random() * arr.length)]
}
function daysAgo(days: number, hour = 12) {
  const d = new Date()
  d.setDate(d.getDate() - days)
  d.setHours(hour, randomInt(0, 59), 0, 0)
  return d
}

const surnames = '王李张刘陈杨黄赵周吴徐孙马朱胡郭何高林罗'.split('')
const givenNames = ['伟','芳','娜','敏','静','秀英','丽','强','磊','军','洋','勇','艳','杰','娟','涛','明','超','秀兰','霞','平','刚','桂英']
const companySuffix = ['科技有限公司','贸易有限公司','电子商务有限公司','实业有限公司','网络科技有限公司']

function genName() {
  return randomPick(surnames) + randomPick(givenNames)
}
function genPhone() {
  return '1' + randomPick(['3','5','7','8','9']) + String(randomInt(100000000, 999999999))
}

async function main() {
  console.log('🌱 开始填充种子数据...')

  // 清空旧数据（按依赖顺序）
  await prisma.pointLog.deleteMany()
  await prisma.orderItem.deleteMany()
  await prisma.order.deleteMany()
  await prisma.stockLog.deleteMany()
  await prisma.inventory.deleteMany()
  await prisma.product.deleteMany()
  await prisma.category.deleteMany()
  await prisma.customer.deleteMany()
  await prisma.memberLevel.deleteMany()
  await prisma.user.deleteMany()

  // ============ 1. 用户 ============
  const hashedPwd = await bcrypt.hash('123456', 10)
  const users = await Promise.all([
    prisma.user.create({ data: { username: 'admin', passwordHash: hashedPwd, realName: '系统管理员', role: Role.ADMIN, phone: '13800000001', email: 'admin@erp.com' } }),
    prisma.user.create({ data: { username: 'manager', passwordHash: hashedPwd, realName: '陈经理', role: Role.MANAGER, phone: '13800000002' } }),
    prisma.user.create({ data: { username: 'staff', passwordHash: hashedPwd, realName: '小李', role: Role.STAFF, phone: '13800000003' } }),
  ])
  console.log(`  ✅ 用户 ${users.length} 个 (admin/manager/staff，密码均为 123456)`)

  // ============ 2. 商品分类 ============
  const categoryData = [
    { name: '手机数码', code: 'CAT-DIGITAL', sortOrder: 1 },
    { name: '电脑办公', code: 'CAT-COMPUTER', sortOrder: 2 },
    { name: '家用电器', code: 'CAT-APPLIANCE', sortOrder: 3 },
    { name: '服装鞋帽', code: 'CAT-CLOTHING', sortOrder: 4 },
    { name: '食品生鲜', code: 'CAT-FOOD', sortOrder: 5 },
    { name: '美妆个护', code: 'CAT-BEAUTY', sortOrder: 6 },
  ]
  const categories = []
  for (const c of categoryData) {
    categories.push(await prisma.category.create({ data: c }))
  }
  console.log(`  ✅ 分类 ${categories.length} 个`)

  // ============ 3. 商品 + 库存 ============
  const productData: Array<{ name: string; spec: string; price: number; cost: number; cat: number }> = [
    { name: '华为 Mate 60 Pro 智能手机', spec: '12GB+512GB 雅丹黑', price: 6999, cost: 5400, cat: 0 },
    { name: '苹果 iPhone 15 Pro', spec: '256GB 原色钛金属', price: 8999, cost: 7100, cat: 0 },
    { name: '小米 14 Ultra 旗舰手机', spec: '16GB+512GB 黑色', price: 6499, cost: 5100, cat: 0 },
    { name: 'OPPO Find X7 手机', spec: '12GB+256GB 海阔天空', price: 3999, cost: 3100, cat: 0 },
    { name: 'vivo X100 Pro 手机', spec: '16GB+512GB 星迹蓝', price: 4999, cost: 3900, cat: 0 },
    { name: '联想 ThinkPad X1 Carbon 笔记本', spec: 'i7/32GB/1TB', price: 12999, cost: 10500, cat: 1 },
    { name: '苹果 MacBook Air 13寸', spec: 'M3/16GB/256GB', price: 8999, cost: 7300, cat: 1 },
    { name: '戴尔 XPS 14 笔记本电脑', spec: 'i7/16GB/512GB', price: 10999, cost: 8800, cat: 1 },
    { name: '罗技 MX Master 3S 鼠标', spec: '无线蓝牙 石墨黑', price: 799, cost: 480, cat: 1 },
    { name: '三星 27寸 4K 显示器', spec: 'U270D 升降旋转', price: 2299, cost: 1700, cat: 1 },
    { name: '海尔 变频滚筒洗衣机', spec: '10公斤 EG100', price: 3299, cost: 2400, cat: 2 },
    { name: '美的 1.5匹 空调挂机', spec: 'KFR-35GW 新一级能效', price: 2699, cost: 1950, cat: 2 },
    { name: '格力 云佳 空调', spec: '1.5匹 变频冷暖', price: 2899, cost: 2100, cat: 2 },
    { name: '海信 65寸 4K 电视', spec: '65E3K 全面屏', price: 3599, cost: 2700, cat: 2 },
    { name: '戴森 V12 吸尘器', spec: 'Detect Slim 轻量版', price: 4690, cost: 3500, cat: 2 },
    { name: '优衣库 男士羽绒服', spec: 'L码 藏青色', price: 599, cost: 280, cat: 3 },
    { name: '耐克 Air Force 1 运动鞋', spec: '42码 纯白', price: 899, cost: 520, cat: 3 },
    { name: '阿迪达斯 三叶草卫衣', spec: 'M码 黑色', price: 699, cost: 380, cat: 3 },
    { name: '波司登 轻薄羽绒服', spec: 'XL码 经典黑', price: 1299, cost: 720, cat: 3 },
    { name: '李宁 䨻科技跑鞋', spec: '41码 荧光绿', price: 799, cost: 450, cat: 3 },
    { name: '五常大米 稻花香2号', spec: '5kg 礼盒装', price: 128, cost: 75, cat: 4 },
    { name: '阳澄湖大闸蟹 礼券', spec: '8只装 4两对', price: 588, cost: 380, cat: 4 },
    { name: '新疆库尔勒香梨', spec: '5斤 精选', price: 59, cost: 30, cat: 4 },
    { name: '伊利 金典有机纯牛奶', spec: '250ml*12盒', price: 88, cost: 55, cat: 4 },
    { name: '云南普洱 古树茶饼', spec: '357g 生茶', price: 398, cost: 220, cat: 4 },
    { name: '雅诗兰黛 小棕瓶精华', spec: '50ml 经典款', price: 1080, cost: 620, cat: 5 },
    { name: '兰蔻 菁纯面霜', spec: '60ml 滋润型', price: 1680, cost: 980, cat: 5 },
    { name: '欧莱雅 复颜玻尿酸水乳', spec: '套装 女士', price: 459, cost: 240, cat: 5 },
    { name: '海飞丝 去屑洗发水', spec: '750ml*2瓶', price: 128, cost: 68, cat: 5 },
    { name: '飞利浦 电动牙刷', spec: 'HX6730 声波震动', price: 399, cost: 210, cat: 5 },
  ]

  const products = []
  for (let i = 0; i < productData.length; i++) {
    const p = productData[i]
    const qty = randomInt(0, 200)
    const product = await prisma.product.create({
      data: {
        sku: `SKU-${String(i + 1).padStart(4, '0')}`,
        name: p.name,
        specification: p.spec,
        categoryId: categories[p.cat].id,
        unit: '件',
        price: p.price,
        costPrice: p.cost,
        barcode: `690${String(randomInt(100000000000, 999999999999))}`,
        image: null,
        status: true,
        inventory: {
          create: {
            quantity: qty,
            locked: 0,
            warning: 20,
            location: `A区-${String(randomInt(1, 5))}-${String(randomInt(1, 20)).padStart(2, '0')}`,
          },
        },
      },
      include: { inventory: true },
    })
    products.push(product)
    // 初始入库流水
    await prisma.stockLog.create({
      data: {
        productId: product.id,
        type: StockType.IN,
        quantity: qty,
        before: 0,
        after: qty,
        operatorId: users[2].id,
        relatedNo: `IN-${String(i + 1).padStart(4, '0')}`,
        remark: '期初库存入库',
        createdAt: daysAgo(180),
      },
    })
  }
  console.log(`  ✅ 商品 ${products.length} 个（含库存与入库流水）`)

  // ============ 4. 会员等级 ============
  const levelData = [
    { name: '普通会员', discount: 1.0, minPoints: 0, color: '#999999' },
    { name: '银卡会员', discount: 0.95, minPoints: 1000, color: '#C0C0C0' },
    { name: '金卡会员', discount: 0.9, minPoints: 5000, color: '#FFD700' },
    { name: '钻石会员', discount: 0.85, minPoints: 20000, color: '#00BFFF' },
  ]
  const levels = []
  for (const l of levelData) levels.push(await prisma.memberLevel.create({ data: l }))
  console.log(`  ✅ 会员等级 ${levels.length} 个`)

  // ============ 5. 客户 ============
  const customers = []
  const usedPhones = new Set<string>()
  for (let i = 0; i < 80; i++) {
    let phone = genPhone()
    while (usedPhones.has(phone)) phone = genPhone()
    usedPhones.add(phone)
    const points = randomInt(0, 30000)
    const levelIdx = points >= 20000 ? 3 : points >= 5000 ? 2 : points >= 1000 ? 1 : 0
    const customer = await prisma.customer.create({
      data: {
        name: genName(),
        phone,
        email: random() > 0.5 ? `customer${i + 1}@example.com` : null,
        gender: randomPick(['男', '女']),
        levelId: levels[levelIdx].id,
        points,
        totalSpent: Math.round(points * randomInt(2, 6)),
        address: `${randomPick(['北京市朝阳区','上海市浦东新区','广州市天河区','深圳市南山区','杭州市余杭区','成都市高新区'])}某路${randomInt(1, 200)}号`,
        status: random() > 0.1,
        createdAt: daysAgo(randomInt(1, 170)),
      },
    })
    customers.push(customer)
    if (points > 0) {
      await prisma.pointLog.create({
        data: { customerId: customer.id, change: points, balance: points, reason: '累计消费奖励', createdAt: daysAgo(randomInt(1, 100)) },
      })
    }
  }
  console.log(`  ✅ 客户 ${customers.length} 个（含积分流水）`)

  // ============ 6. 订单 ============
  let orderCount = 0
  let totalRevenue = 0
  const statusPool: OrderStatus[] = [
    OrderStatus.COMPLETED, OrderStatus.COMPLETED, OrderStatus.COMPLETED,
    OrderStatus.SHIPPED, OrderStatus.SHIPPED,
    OrderStatus.PAID, OrderStatus.PAID,
    OrderStatus.PENDING, OrderStatus.CANCELLED, OrderStatus.REFUNDING,
  ]
  const payPool = [PayMethod.WECHAT, PayMethod.ALIPAY, PayMethod.BANK, PayMethod.WECHAT, PayMethod.ALIPAY]

  for (let i = 0; i < 320; i++) {
    // 让近期订单更密集（近30天占比更高），便于看板展示趋势
    const days = i < 180 ? randomInt(0, 29) : randomInt(30, 150)
    const createdAt = daysAgo(days, randomInt(8, 22))
    const customer = randomPick(customers)
    const status = randomPick(statusPool)
    const itemCount = randomInt(1, 4)
    const chosen = new Set<number>()
    const items: Array<{ productId: number; productName: string; sku: string; quantity: number; price: number; subtotal: number }> = []
    let total = 0

    for (let j = 0; j < itemCount; j++) {
      let idx = randomInt(0, products.length - 1)
      while (chosen.has(idx)) idx = randomInt(0, products.length - 1)
      chosen.add(idx)
      const p = products[idx]
      const qty = randomInt(1, 3)
      const subtotal = Number(p.price) * qty
      total += subtotal
      items.push({ productId: p.id, productName: p.name, sku: p.sku, quantity: qty, price: Number(p.price), subtotal })
    }

    const discountRate = customer.level ? Number(levels.find(l => l.id === customer.levelId)!.discount) : 1
    const discountAmount = Math.round(total * (1 - discountRate) * 100) / 100
    const payable = Math.round((total - discountAmount) * 100) / 100
    const orderNo = `ORD${createdAt.getFullYear()}${String(createdAt.getMonth() + 1).padStart(2, '0')}${String(createdAt.getDate()).padStart(2, '0')}${String(1000 + i)}`

    const paidAt = [OrderStatus.PAID, OrderStatus.SHIPPED, OrderStatus.COMPLETED, OrderStatus.REFUNDING, OrderStatus.REFUNDED].includes(status)
      ? new Date(createdAt.getTime() + randomInt(5, 120) * 60000) : null
    const shippedAt = [OrderStatus.SHIPPED, OrderStatus.COMPLETED].includes(status)
      ? new Date(createdAt.getTime() + randomInt(1, 3) * 86400000) : null
    const completedAt = status === OrderStatus.COMPLETED
      ? new Date(createdAt.getTime() + randomInt(4, 8) * 86400000) : null

    const order = await prisma.order.create({
      data: {
        orderNo,
        customerId: customer.id,
        totalAmount: total,
        discountAmount,
        payableAmount: payable,
        status,
        payMethod: paidAt ? randomPick(payPool) : null,
        receiverName: customer.name,
        receiverPhone: customer.phone,
        receiverAddress: customer.address || '默认地址',
        trackingNo: shippedAt ? `SF${String(randomInt(100000000000, 999999999999))}` : null,
        logistics: shippedAt ? randomPick(['顺丰速运', '京东物流', '中通快递', '圆通速递']) : null,
        operatorId: users[2].id,
        remark: random() > 0.8 ? '客户要求工作日配送' : null,
        paidAt, shippedAt, completedAt,
        createdAt,
        items: { create: items },
      },
    })
    orderCount++

    // 已完成/发货/退款中订单记录库存出库流水（不改库存，避免数据错乱，仅作流水记录）
    if ([OrderStatus.SHIPPED, OrderStatus.COMPLETED, OrderStatus.REFUNDING].includes(status)) {
      for (const item of items) {
        await prisma.stockLog.create({
          data: {
            productId: item.productId,
            type: StockType.OUT,
            quantity: item.quantity,
            before: 0,
            after: 0,
            operatorId: users[2].id,
            relatedNo: orderNo,
            remark: '订单销售出库',
            createdAt: new Date(createdAt.getTime() + 3600000),
          },
        })
      }
    }

    if (paidAt && [OrderStatus.COMPLETED, OrderStatus.SHIPPED].includes(status)) {
      totalRevenue += payable
    }
  }
  console.log(`  ✅ 订单 ${orderCount} 个（含订单明细与库存流水），累计营收 ¥${totalRevenue.toFixed(2)}`)

  console.log('🎉 种子数据填充完成！')
  console.log('   登录账号：admin / manager / staff，密码统一为 123456')
}

main()
  .catch((e) => {
    console.error('❌ 种子数据填充失败:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
