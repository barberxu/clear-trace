// pages/mine/mine.js - 我的页面
const app = getApp();
const DAILY_FREE_LIMIT = 3;
const USAGE_KEY = 'watermark_usage';

Page({
  data: {
    totalProcessed: 0,
    totalDownloaded: 0,
    dailyUsed: 0,
    dailyLimit: DAILY_FREE_LIMIT,
    shareUnlocked: false,
  },

  onShow() {
    this.loadStats();
  },

  loadStats() {
    try {
      const stats = wx.getStorageSync('totalStats') || {};
      const today = new Date().toDateString();
      const stored = wx.getStorageSync(USAGE_KEY) || {};
      
      let dailyUsed = 0;
      let shareUnlocked = false;
      if (stored.date === today) {
        dailyUsed = stored.count || 0;
        shareUnlocked = stored.shareUnlocked || false;
      }

      this.setData({
        totalProcessed: stats.processed || 0,
        totalDownloaded: stats.downloaded || 0,
        dailyUsed,
        shareUnlocked,
      });
    } catch (e) {
      console.error('加载统计失败:', e);
    }
  },

  // 分享
  onShareAppMessage() {
    return {
      title: '发现一个超好用的视频去水印工具！',
      path: '/pages/home/home',
      imageUrl: '/images/share_cover.png',
    };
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
    // 优先使用微信内置反馈
    if (wx.createFeedbackButton) {
      wx.navigateTo({ url: '/pages/feedback/feedback' });
    } else {
      wx.showModal({
        title: '💬 意见反馈',
        content: '感谢您的支持！如有建议，欢迎通过小程序反馈功能联系我们',
        showCancel: false,
        confirmText: '好的',
      });
    }
  },

  // 关于我们
  goAbout() {
    wx.showModal({
      title: 'ℹ️ 关于视频去水印',
      content:
        '🎬 视频去水印工具\n\n' +
        '支持：抖音、快手、小红书、B站、豆包、即梦等平台\n\n' +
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

  // 清除本地数据
  clearData() {
    wx.showModal({
      title: '清除数据',
      content: '确定清除所有本地记录？此操作不可恢复。',
      confirmColor: '#FF6B35',
      success: (res) => {
        if (res.confirm) {
          wx.clearStorageSync();
          this.setData({
            totalProcessed: 0,
            totalDownloaded: 0,
            dailyUsed: 0,
            shareUnlocked: false,
          });
          wx.showToast({ title: '已清除', icon: 'success' });
        }
      }
    });
  },
});
