// pages/download/download.js - 下载页（重写，使用全局广告实例）
const app = getApp();
const DAILY_FREE_LIMIT = 3;
const STORAGE_KEY = 'watermark_usage';

Page({
  data: {
    videoSrc: '',
    platformName: '',
    processResult: null,
    
    dailyUsed: 0,
    dailyLimit: DAILY_FREE_LIMIT,
    needShare: false,
    shareUnlocked: false,
    adWatched: false,
    adLoading: false,
    
    showLimitModal: false,
    showShareModal: false,
  },

  onLoad() {
    this.checkDailyUsage();
    this.loadProcessResult();
  },

  // ====== 每日使用次数 ======
  checkDailyUsage() {
    try {
      const today = new Date().toDateString();
      const stored = wx.getStorageSync(STORAGE_KEY);
      
      if (stored && stored.date === today) {
        this.setData({
          dailyUsed: stored.count || 0,
          shareUnlocked: stored.shareUnlocked || false,
        });
      } else {
        wx.setStorageSync(STORAGE_KEY, { date: today, count: 0, shareUnlocked: false });
        this.setData({ dailyUsed: 0, shareUnlocked: false });
      }
      
      this.updateNeedShareStatus();
    } catch (e) {
      console.error('检查使用次数失败:', e);
    }
  },

  updateNeedShareStatus() {
    const { dailyUsed, dailyLimit, shareUnlocked, adWatched } = this.data;
    const needShare = dailyUsed >= dailyLimit && !shareUnlocked && !adWatched;
    this.setData({ needShare });
  },

  // ====== 加载处理结果 ======
  loadProcessResult() {
    const result = app.globalData.processResult;
    if (result) {
      this.setData({
        processResult: result,
        videoSrc: result.src,
        platformName: result.platform || '视频',
      });
    } else {
      wx.showToast({ title: '暂无处理结果', icon: 'none' });
    }
  },

  // ====== 分享解锁 ======
  onShareTap() {
    this.setData({ showLimitModal: false, showShareModal: true });
  },

  onShareAppMessage() {
    this.unlockByShare();
    return {
      title: '超好用的视频去水印工具，抖音快手都能用！',
      path: '/pages/home/home',
      imageUrl: '/images/share_cover.png',
    };
  },

  unlockByShare() {
    try {
      const today = new Date().toDateString();
      wx.setStorageSync(STORAGE_KEY, {
        date: today,
        count: this.data.dailyUsed,
        shareUnlocked: true,
      });
      
      this.setData({
        shareUnlocked: true,
        needShare: false,
        showShareModal: false,
      });
      
      wx.showToast({ title: '🎉 分享成功，已解锁！', icon: 'success' });
    } catch (e) {
      console.error('解锁失败:', e);
    }
  },

  // ====== 看广告解锁（使用全局广告实例）======
  watchAdUnlock() {
    this.setData({ showLimitModal: false, adLoading: true });
    
    app.showRewardedVideoAd().then((res) => {
      this.setData({ adLoading: false });
      if (res.isEnded) {
        this.setData({ adWatched: true, needShare: false });
        wx.showToast({ title: '✅ 广告观看完成，已解锁', icon: 'success' });
      }
    }).catch(() => {
      this.setData({ adLoading: false });
      wx.showToast({ title: '需完整观看广告', icon: 'none' });
    });
  },

  // ====== 保存视频 ======
  saveVideo() {
    if (this.data.needShare) {
      this.setData({ showLimitModal: true });
      return;
    }

    const filePath = this.data.videoSrc;
    if (!filePath) {
      wx.showToast({ title: '视频文件不存在', icon: 'none' });
      return;
    }

    wx.showLoading({ title: '正在保存...', mask: true });

    wx.saveVideoToPhotosAlbum({
      filePath: filePath,
      success: () => {
        wx.hideLoading();
        
        // 记录下载统计
        this.recordUsage();
        
        wx.showModal({
          title: '🎉 保存成功！',
          content: '无水印视频已保存到相册，去分享给朋友看看吧~',
          showCancel: false,
          confirmText: '太棒了',
          confirmColor: '#FF6B35',
        });
      },
      fail: (err) => {
        wx.hideLoading();
        
        if (err.errMsg && (err.errMsg.indexOf('auth deny') !== -1 || err.errMsg.indexOf('authorize') !== -1)) {
          wx.showModal({
            title: '需要相册权限',
            content: '请在设置中允许访问相册，才能保存视频',
            confirmText: '去设置',
            confirmColor: '#FF6B35',
            success: (res) => {
              if (res.confirm) wx.openSetting();
            }
          });
        } else {
          wx.showToast({ title: '保存失败，请重试', icon: 'none' });
        }
      }
    });
  },

  recordUsage() {
    try {
      const today = new Date().toDateString();
      const stored = wx.getStorageSync(STORAGE_KEY);
      const newCount = (stored && stored.count || 0) + 1;
      
      wx.setStorageSync(STORAGE_KEY, {
        date: today,
        count: newCount,
        shareUnlocked: (stored && stored.shareUnlocked) || false,
      });
      
      const totalStats = wx.getStorageSync('totalStats') || {};
      totalStats.downloaded = (totalStats.downloaded || 0) + 1;
      wx.setStorageSync('totalStats', totalStats);
      
      this.setData({ dailyUsed: newCount });
      this.updateNeedShareStatus();
    } catch (e) {
      console.error('记录使用失败:', e);
    }
  },

  // ====== 弹窗控制 ======
  closeModal() {
    this.setData({ showLimitModal: false, showShareModal: false });
  },

  // ====== 导航 ======
  goHome() {
    wx.navigateBack({ delta: 2, fail: () => wx.switchTab({ url: '/pages/home/home' }) });
  },

  goBackProcess() {
    wx.navigateBack({ delta: 1 });
  },
});
