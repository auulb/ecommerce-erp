// Vercel Serverless Function 入口
// 使用 server 构建产物（server/dist），由 npm run build 生成
module.exports = async function handler(req, res) {
  const mod = await import('../server/dist/app.js')
  const app = mod.default || mod.app
  return app(req, res)
}
