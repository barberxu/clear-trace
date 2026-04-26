// pages/mine/mine.js
const app = getApp();
const DAILY_FREE_LIMIT = 3;
const USAGE_KEY = 'watermark_usage';

Page({
  data: {
    totalProcessed: 0,      // 总处理次数
    totalDownloaded: 0,    // 总下载次数
    dailyUsed: 0,          // 今日已用
    dailyLimit: DAILY_FREE_LIMIT,
  },

  onShow() {
    this.loadStats();
  },

  loadStats() {
    try {
      // 读取总统计
      const stats = wx.getStorageSync('totalStats') || {};
      this.setData({
        totalProcessed: stats.processed || 0,
        totalDownloaded: stats.downloaded || 0,
      });

      // 读取今日使用情况
      const today = new Date().toDateString();
      const stored = wx.getStorageSync(USAGE_KEY) || {};
      
      let dailyUsed = 0;
      if (stored.date === today) {
        dailyUsed = stored.count || 0;
      }

      this.setData({ dailyUsed });
    } catch (e) {
      console.error('加载统计失败:', e);
    }
  },

  // 使用帮助
  goHelp() {
    wx.showModal({
      title: '📖 使用帮助',
      content:
        '1. 选择本地视频或粘贴视频链接\n' +
        '2. 选择水印所在位置\n' +
        '3. 选择处理方式（推荐智能填充）\n' +
        '4. 点击开始处理\n' +
        '5. 看广告后免费下载\n\n' +
        '💡 每天免费3次，分享好友可解锁更多',
      showCancel: false,
      confirmText: '知道了',
      confirmColor: '#FF6B35',
    });
  },

  // 意见反馈
  goFeedback() {
    wx.showModal({
      title: '💬 意见反馈',
      content: '感谢您的支持！如有建议，欢迎通过以下方式联系我们：\n\n📧 请在微信内搜索反馈渠道',
      showCancel: false,
      confirmText: '好的',
    });
  },

  // 关于我们
  goAbout() {
    wx.showModal({
      title: 'ℹ️ 关于视频去水印',
      content:
        '🎬 视频去水印工具\n\n' +
        '支持：抖音、快手、小红书、B站、豆包、即梦等平台视频去水印\n\n' +
        '📌 功能特点：\n' +
        '• 本地视频处理\n' +
        '• 在线链接解析\n' +
        '• 多种水印位置预设\n' +
        '• 智能去水印算法\n' +
        '• 完全免费使用\n\n' +
        '⚠️ 本工具仅供学习交流，请尊重原创版权',
      showCancel: false,
      confirmText: '知道了',
      confirmColor: '#FF6B35',
    });
  },

  // 清除本地数据（调试用）
  clearData() {
    wx.showModal({
      title: '清除数据',
      content: '确定清除所有本地记录？',
      success: (res) => {
        if (res.confirm) {
          wx.clearStorageSync();
          this.setData({
            totalProcessed: 0,
            totalDownloaded: 0,
            dailyUsed: 0,
          });
          wx.showToast({ title: '已清除', icon: 'success' });
        }
      }
    });
  },
});
