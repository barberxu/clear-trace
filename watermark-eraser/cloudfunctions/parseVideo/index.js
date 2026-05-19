const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

/**
 * 解析视频URL云函数（mock版）
 * 接受视频分享链接，返回视频信息
 */
exports.main = async (event, context) => {
  const { url } = event
  
  if (!url) {
    return { code: 400, message: '缺少视频链接' }
  }
  
  // TODO: 真实实现需要调用后端API解析短链接
  // 当前返回mock数据让前端跑通流程
  
  return {
    code: 0,
    data: {
      title: '示例视频',
      duration: 30,
      cover: 'https://via.placeholder.com/720x1280',
      videoUrl: 'https://www.w3schools.com/html/mov_bbb.mp4',  // 公开测试视频
      width: 720,
      height: 1280
    }
  }
}
