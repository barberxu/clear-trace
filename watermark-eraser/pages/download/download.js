// pages/download/download.js - 下载页（支持云存储下载）
const app = getApp();
const DAILY_FREE_LIMIT = 3;
const STORAGE_KEY = 'watermark_usage';

Page({
  data: {
    videoSrc: '',
    platformName: '',
    processResult: null,
    isCloudResult: false,
    cloudFileID: '',

    dailyUsed: 0,
    dailyLimit: DAILY_FREE_LIMIT,
    needShare: false,
    shareUnlocked: false,
    adWatched: false,
    adLoading: false,
    isDownloading: false,

    showLimitModal: false,
    showShareModal: false,
  },

  onLoad() {
    this.checkDailyUsage();
    this.loadProcessResult();
  },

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

  loadProcessResult() {
    const result = app.globalData.processResult;
    if (!result) {
      wx.showToast({ title: '暂无处理结果', icon: 'none' });
      return;
    }

    if (result.type === 'cloud' && result.fileID) {
      this.setData({
        processResult: result,
        platformName: result.platform || '视频',
        isCloudResult: true,
        cloudFileID: result.fileID,
      });
      this.previewCloudVideo(result.fileID);
    } else {
      this.setData({
        processResult: result,
        videoSrc: result.src || '',
        platformName: result.platform || '视频',
        isCloudResult: false,
      });
    }
  },

  previewCloudVideo(fileID) {
    if (!wx.cloud) return;
    wx.cloud.getTempFileURL({
      fileList: [fileID],
    }).then(res => {
      if (res.fileList && res.fileList[0] && res.fileList[0].tempFileURL) {
        this.setData({ videoSrc: res.fileList[0].tempFileURL });
      }
    }).catch(err => console.error('获取云存储临时链接失败:', err));
  },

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

  watchAdUnlock() {
    this.setData({ showLimitModal: false, adLoading: true });
    app.showRewardedVideoAd().then((res) => {
      this.setData({ adLoading: false });
      if (res.isEnded) {
        this.setData({ adWatched: true, needShare: false });
        wx.showToast({ title: '✅ 已解锁', icon: 'success' });
      }
    }).catch(() => {
      this.setData({ adLoading: false });
      wx.showToast({ title: '需完整观看广告', icon: 'none' });
    });
  },

  saveVideo() {
    if (this.data.needShare) {
      this.setData({ showLimitModal: true });
      return;
    }
    if (this.data.isDownloading) {
      wx.showToast({ title: '正在下载中...', icon: 'none' });
      return;
    }
    if (this.data.isCloudResult && this.data.cloudFileID) {
      this.saveCloudVideo();
    } else {
      const filePath = this.data.videoSrc;
      if (!filePath) {
        wx.showToast({ title: '视频文件不存在', icon: 'none' });
        return;
      }
      this.saveToAlbum(filePath);
    }
  },

  saveCloudVideo() {
    if (!wx.cloud) {
      wx.showToast({ title: '云开发未初始化', icon: 'none' });
      return;
    }
    this.setData({ isDownloading: true });
    wx.showLoading({ title: '正在从云端下载...', mask: true });

    wx.cloud.downloadFile({
      fileID: this.data.cloudFileID,
    }).then(res => {
      wx.hideLoading();
      if (res.tempFilePath) {
        this.saveToAlbum(res.tempFilePath);
      } else {
        this.setData({ isDownloading: false });
        wx.showToast({ title: '下载失败', icon: 'none' });
      }
    }).catch(err => {
      wx.hideLoading();
      this.setData({ isDownloading: false });
      console.error('云存储下载失败:', err);
      wx.showToast({ title: '云端下载失败，请重试', icon: 'none' });
    });
  },

  saveToAlbum(filePath) {
    wx.showLoading({ title: '正在保存...', mask: true });
    wx.saveVideoToPhotosAlbum({
      filePath,
      success: () => {
        wx.hideLoading();
        this.setData({ isDownloading: false });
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
        this.setData({ isDownloading: false });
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

  closeModal() {
    this.setData({ showLimitModal: false, showShareModal: false });
  },

  goHome() {
    wx.navigateBack({ delta: 2, fail: () => wx.switchTab({ url: '/pages/home/home' }) });
  },

  goBackProcess() {
    wx.navigateBack({ delta: 1 });
  },
});
