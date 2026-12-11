import app from './app.js'
import { config } from './config/index.js'
import { prisma } from './utils/prisma.js'

// 本地开发 / 传统服务器部署：启动监听端口
// Vercel Serverless / Services 环境下只导出 app，不监听端口
async function start() {
  try {
    await prisma.$connect()
    console.log('✅ 数据库连接成功')
    app.listen(config.port, () => {
      console.log(`🚀 电商ERP服务已启动: http://localhost:${config.port}`)
      console.log(`   健康检查: http://localhost:${config.port}/api/health`)
    })
  } catch (error) {
    console.error('❌ 服务启动失败:', error)
    process.exit(1)
  }
}

if (!process.env.VERCEL) {
  start()
}

export { app }
export default app
