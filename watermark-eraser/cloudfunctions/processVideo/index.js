const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

/**
 * 视频去水印处理云函数（mock版）
 * 接受视频URL和水印位置，返回处理后的视频
 */
exports.main = async (event, context) => {
  const { videoUrl, watermark } = event
  
  if (!videoUrl) {
    return { code: 400, message: '缺少视频链接' }
  }
  
  // TODO: 真实实现需要：
  // 1. 下载视频到临时目录
  // 2. 用FFmpeg处理（裁剪/模糊水印区域）
  // 3. 上传到云存储
  // 4. 返回云存储文件ID
  
  // 当前返回mock数据
  const fileID = `cloud://cloudbase-d2g4siksh24e9f4ae.636c-cloudbase-d2g4siksh24e9f4ae-1252143388/processed_${Date.now()}.mp4`
  
  return {
    code: 0,
    data: {
      fileID: fileID,  // 云存储文件ID
      duration: 30
    }
  }
}
