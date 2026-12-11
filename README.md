# 云ERP · 电商业务管理系统

> 一个**完整可运行**的全栈电商 ERP 项目，面向全栈工程师求职展示。涵盖商品、库存、订单、客户、数据看板五大核心业务模块，采用企业级技术栈与工程实践。

![技术栈](https://img.shields.io/badge/React-18-blue) ![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue) ![Node.js](https://img.shields.io/badge/Node.js-22-green) ![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-blue) ![Prisma](https://img.shields.io/badge/Prisma-5.22-orange)

---

## 📋 目录

- [项目亮点（面试可讲）](#-项目亮点面试可讲)
- [技术架构](#-技术架构)
- [功能展示](#-功能展示)
- [数据模型](#-数据模型)
- [本地运行](#-本地运行)
- [演示账号](#-演示账号)
- [API 接口](#-api-接口)
- [项目结构](#-项目结构)
- [面试常见问题准备](#-面试常见问题准备)

---

## 🌟 项目亮点（面试可讲）

这个项目不是简单的 CRUD 玩具，而是**对每个业务场景做了真实工程考量**：

| 亮点 | 说明 | 面试可展开的技术点 |
|------|------|-------------------|
| **事务性订单履约** | 创建订单、库存扣减、流水记录在同一数据库事务内完成，失败自动回滚 | 数据库事务 ACID、并发一致性、Prisma 事务 |
| **库存状态机** | 库存分为可用量/锁定量，订单占用锁定库存，发货释放，取消回滚 | 库存模型设计、超卖问题、状态流转 |
| **订单状态机** | 严格校验状态流转（待付款→已付款→已发货→已完成），非法流转被拒绝 | 状态机设计、业务规则约束 |
| **权限控制** | JWT + 角色（ADMIN/MANAGER/STAFF）三级权限，前后端双重校验 | JWT 认证、RBAC 权限模型、路由守卫 |
| **统一 API 规范** | 统一响应格式、全局错误处理、Prisma 错误码映射、参数校验 | RESTful 设计、错误码设计、拦截器 |
| **数据可视化看板** | 销售趋势、订单分布、品类占比等 6 类聚合查询 + ECharts 图表 | SQL 聚合、Prisma groupBy、数据建模 |
| **真实业务数据** | 种子脚本生成 30 商品 / 80 客户 / 320 订单，带完整关联与时间序列 | 数据造伪、业务建模 |
| **类型安全** | 前后端全 TypeScript，共享类型定义，编译期捕获错误 | TypeScript 工程化 |

---

## 🏗 技术架构

```
┌─────────────────────────────────────────────────────────────┐
│                      前端 (web/)                             │
│  React 18 + TypeScript + Vite 6 + Ant Design 5 + Zustand     │
│  React Router 6 + Axios + ECharts                           │
└─────────────────────────┬───────────────────────────────────┘
                          │ HTTP / REST (JSON)
                          │ Vite 代理 /api → localhost:3001
┌─────────────────────────▼───────────────────────────────────┐
│                      后端 (server/)                          │
│  Node.js + Express 4 + TypeScript + Prisma ORM               │
│  JWT 认证 · Helmet 安全 · Morgan 日志 · 全局错误处理          │
└─────────────────────────┬───────────────────────────────────┘
                          │ Prisma (TCP 5432)
┌─────────────────────────▼───────────────────────────────────┐
│              PostgreSQL 16 (Docker / 本地)                   │
│  9 张业务表 · 外键约束 · 索引优化 · 枚举类型                   │
└─────────────────────────────────────────────────────────────┘
```

**为什么不选 NestJS？** 这个项目刻意使用 Express，是为了让代码结构清晰可见、没有过多框架魔法，面试时更容易讲清楚每一层的职责。如果你熟悉 NestJS，可以很自然地把它和业务模块对应起来。

---

## 🎯 功能展示

### 1. 数据看板 `/`
- 今日/本月销售额、订单数、客户数、库存预警等核心指标卡片
- 近 14 天销售趋势图（折线 + 柱状组合）
- 订单状态分布环形图
- 商品销售 TOP6 排行、品类销售占比图

### 2. 商品管理 `/products`
- 商品列表：分页、多条件搜索（名称/SKU/规格）、分类筛选
- 新增/编辑/删除商品，库存与预警阈值联动
- 分类管理，商品已产生订单时禁止删除（业务约束）

### 3. 库存管理 `/inventory`
- 库存列表：可用库存、锁定库存、预警状态实时展示
- 采购入库、销售出库、退货入库、库存盘点四种操作
- 库存流水追溯：记录每次变动的前后值、操作人、关联单号
- 一键筛选预警商品

### 4. 订单管理 `/orders`
- 订单列表：状态/关键词/时间筛选，状态统计卡片
- 订单详情抽屉：收货信息、商品明细、金额汇总、物流信息
- 订单状态流转：待付款→已付款→已发货（填物流）→已完成，支持取消/退款
- 新建订单：选择客户（自动应用会员折扣）、添加商品、校验库存

### 5. 客户管理 `/customers`
- 客户列表：会员等级、积分、累计消费、订单数展示
- 客户详情：基本信息 + 最近订单 + 积分流水
- 会员等级体系（普通/银卡/金卡/钻石），不同折扣率
- 积分手动调整（带流水记录）

### 6. 系统设置 `/settings`
- 个人信息展示、修改密码

---

## 🗄 数据模型

```
User ──┬── Order (操作员)
       └── StockLog (操作员)

Category ──< Product ──┬── Inventory (1:1)
                       ├── OrderItem ──> Order ──> Customer ──> MemberLevel
                       └── StockLog          │         │
                                             │         └── PointLog
                                             └── User (操作员)
```

核心表：

| 表 | 说明 | 关键字段 |
|----|------|---------|
| `users` | 系统用户 | role(ADMIN/MANAGER/STAFF) |
| `categories` | 商品分类 | code 唯一 |
| `products` | 商品 | sku 唯一、price/costPrice |
| `inventories` | 库存 | quantity/locked/warning |
| `stock_logs` | 库存流水 | type/quantity/before/after |
| `orders` | 订单 | orderNo/status/金额三方 |
| `order_items` | 订单明细 | 商品快照(名称/SKU/价格) |
| `customers` | 客户 | points/totalSpent/levelId |
| `member_levels` | 会员等级 | discount/minPoints |
| `point_logs` | 积分流水 | change/balance |

**设计要点**：订单明细冗余存储商品名称、SKU 和价格快照——因为商品信息可能变动，但订单历史必须忠实反映下单当时的状态。这是电商系统的经典设计。

---

## 🚀 本地运行

### 前置要求
- Node.js ≥ 18（推荐 20+）
- PostgreSQL 16（Docker 或本地安装，二选一）

### 方式一：Docker 启动数据库（推荐）

```bash
# 1. 进入项目目录
cd ecommerce-erp

# 2. 安装依赖
npm install

# 3. 启动 PostgreSQL 容器
npm run db:up

# 4. 初始化数据库（迁移 + 种子数据）
npm run db:setup

# 5. 启动前后端（同时启动）
npm run dev
```

访问：
- 前端：http://localhost:5173
- 后端 API：http://localhost:3001/api/health

### 方式二：本地 PostgreSQL

如果本地已安装 PostgreSQL，先创建数据库和用户：

```sql
CREATE USER erp_user WITH PASSWORD 'erp_pass_2026';
CREATE DATABASE ecommerce_erp OWNER erp_user;
```

然后修改 `server/.env` 中的 `DATABASE_URL`，再执行上述第 2、4、5 步。

### 常用命令

| 命令 | 说明 |
|------|------|
| `npm run dev` | 同时启动前后端开发服务器 |
| `npm run dev:server` | 只启动后端 |
| `npm run dev:web` | 只启动前端 |
| `npm run db:migrate` | 执行数据库迁移 |
| `npm run db:seed` | 重新填充种子数据 |
| `npm run db:studio` | 打开 Prisma Studio 可视化数据库 |
| `npm run build` | 生产构建 |

> 环境变量模板见 `.env.example`。JWT 密钥在生产环境务必更换。

---

## 👤 演示账号

| 账号 | 密码 | 角色 | 说明 |
|------|------|------|------|
| `admin` | `123456` | 超级管理员 | 全部权限 |
| `manager` | `123456` | 运营经理 | 运营操作 |
| `staff` | `123456` | 普通员工 | 基础操作 |

登录页已默认填入 admin / 123456，一键登录。

---

## 📡 API 接口

基础路径：`http://localhost:3001/api`  
认证方式：请求头 `Authorization: Bearer <token>`（登录接口除外）

### 认证
| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/auth/login` | 登录 |
| GET | `/auth/me` | 当前用户 |
| POST | `/auth/change-password` | 修改密码 |

### 商品
| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/products` | 商品列表（分页/筛选） |
| GET | `/products/:id` | 商品详情 |
| POST | `/products` | 创建商品 |
| PUT | `/products/:id` | 更新商品 |
| DELETE | `/products/:id` | 删除商品 |
| GET | `/products/categories` | 分类列表 |

### 库存
| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/inventory` | 库存列表 |
| GET | `/inventory/logs` | 库存流水 |
| GET | `/inventory/warnings` | 库存预警统计 |
| POST | `/inventory/adjust` | 库存调整 |

### 订单
| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/orders` | 订单列表（分页/筛选） |
| GET | `/orders/:id` | 订单详情 |
| POST | `/orders` | 创建订单（事务） |
| PUT | `/orders/:id/status` | 更新订单状态 |
| GET | `/orders/stats` | 状态统计 |

### 客户
| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/customers` | 客户列表 |
| GET | `/customers/:id` | 客户详情 |
| POST | `/customers` | 创建客户 |
| PUT | `/customers/:id` | 更新客户 |
| DELETE | `/customers/:id` | 删除客户 |
| POST | `/customers/:id/points` | 调整积分 |
| GET | `/customers/levels` | 会员等级 |

### 数据看板
| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/dashboard/overview` | 核心指标 |
| GET | `/dashboard/sales-trend` | 销售趋势 |
| GET | `/dashboard/order-distribution` | 订单分布 |
| GET | `/dashboard/top-products` | 商品排行 |
| GET | `/dashboard/category-sales` | 品类销售 |
| GET | `/dashboard/customer-growth` | 客户增长 |

**统一响应格式**：
```json
{
  "code": 0,
  "message": "success",
  "data": { ... }
}
```
分页数据：`data: { list: [], total, page, pageSize, totalPages }`

---

## 📁 项目结构

```
ecommerce-erp/
├── server/                     # 后端
│   ├── prisma/
│   │   ├── schema.prisma       # 数据模型
│   │   └── seed.ts             # 种子数据
│   └── src/
│       ├── config/             # 配置
│       ├── middleware/         # 认证/权限/错误处理
│       ├── modules/            # 业务模块（每个含 controller + routes）
│       │   ├── auth/
│       │   ├── products/
│       │   ├── inventory/
│       │   ├── orders/
│       │   ├── customers/
│       │   └── dashboard/
│       ├── types/              # TypeScript 类型
│       ├── utils/              # 工具类
│       └── index.ts            # 入口
├── web/                        # 前端
│   └── src/
│       ├── api/                # API 封装 + Axios 拦截器
│       ├── components/         # 公共组件
│       ├── layouts/            # 主布局
│       ├── pages/              # 页面
│       │   ├── login/
│       │   ├── dashboard/
│       │   ├── products/
│       │   ├── inventory/
│       │   ├── orders/
│       │   └── customers/
│       ├── router/             # 路由守卫
│       ├── store/              # Zustand 状态
│       ├── types/              # 类型定义
│       ├── utils/              # 格式化工具
│       └── main.tsx            # 入口
├── docker-compose.yml          # PostgreSQL 容器
├── .env.example                # 环境变量模板
└── README.md
```

---

## 💡 面试常见问题准备

<details>
<summary><b>Q1：如何防止超卖？</b></summary>

本项目采用「数据库事务 + 库存校验 + 行级更新」方案：创建订单时在事务内先校验可用库存（quantity - locked），再用 Prisma 的原子更新（`decrement`/`increment`）扣减库存并增加锁定量。若校验失败直接抛错，事务回滚。

进阶方案可讨论：
- 高并发场景用 Redis 预扣库存 + 消息队列削峰
- 乐观锁（version 字段）或悲观锁（SELECT FOR UPDATE）
- 分布式锁（Redlock）
</details>

<details>
<summary><b>Q2：为什么订单明细要冗余商品信息？</b></summary>

因为商品的名称、价格会随时间变化，但订单是历史凭证，必须记录下单那一刻的真实信息（快照）。若只存 productId 关联，商品改价后历史订单金额就会对不上，造成财务纠纷。这是电商系统的标准设计——**快照冗余**。
</details>

<details>
<summary><b>Q3：JWT 认证流程和安全性？</b></summary>

登录成功后服务端签发 JWT（含用户 id/role，设置过期时间），前端存 localStorage 并在每次请求头携带。服务端 auth 中间件验证签名和过期时间，role 中间件做角色校验。

安全性考量：生产环境应使用 HTTPS、HttpOnly Cookie 存储、密钥定期轮换、登出黑名单（Redis）等。项目 README 中已说明这些生产增强点。
</details>

<details>
<summary><b>Q4：Prisma 相比原生 SQL 的优劣？</b></summary>

优势：类型安全（编译期检查）、迁移管理方便、关系查询简洁、防止 SQL 注入。劣势：复杂聚合查询仍需 `$queryRaw`（本项目品类销售统计就用到了原生 SQL）。这是一个权衡。
</details>

<details>
<summary><b>Q5：如果让你继续优化，会做哪些？</b></summary>

- 引入 Redis 缓存热点数据（商品详情、看板统计）
- 订单创建幂等性（防重复提交）
- 消息队列处理发货通知、积分发放等异步流程
- 单元测试 + E2E 测试（Vitest + Supertest）
- Docker Compose 一键编排前后端 + 数据库
- CI/CD 流水线
</details>

---

## 📝 备注

- 这是一个**求职展示项目**，业务数据为脚本生成的模拟数据，代码结构、设计模式和工程实践是重点。
- 所有核心流程均已真实实现并可交互，不是静态 Demo。
- 如有问题或建议，欢迎反馈。

**祝你求职顺利！** 🎯
