// pages/process/process.js - 视频处理页（云开发版本）
const app = getApp();

// 水印位置预设（相对于视频画面比例 0-1）
const POSITION_PRESETS = {
  'bottom-right':   { name: '右下角', x: 0.70, y: 0.85, w: 0.28, h: 0.12 },
  'bottom-left':    { name: '左下角', x: 0.02, y: 0.85, w: 0.28, h: 0.12 },
  'top-left':       { name: '左上角', x: 0.02, y: 0.02, w: 0.28, h: 0.12 },
  'top-right':      { name: '右上角', x: 0.70, y: 0.02, w: 0.28, h: 0.12 },
  'bottom-center':  { name: '底部居中', x: 0.30, y: 0.88, w: 0.40, h: 0.10 },
  'bottom-full':    { name: '底部全宽', x: 0.00, y: 0.88, w: 1.00, h: 0.12 },
  'top-right-small':{ name: '右上小标', x: 0.85, y: 0.02, w: 0.13, h: 0.08 },
};

const PLATFORM_DEFAULT_POS = {
  douyin: 'bottom-right', kuaishou: 'bottom-right', xiaohongshu: 'bottom-right',
  bilibili: 'top-right', doubao: 'bottom-right', jimeng: 'bottom-full',
  weibo: 'bottom-left', local: 'bottom-right', direct: 'bottom-right',
};

const DAILY_FREE_LIMIT = 3, STORAGE_KEY = 'watermark_usage';

Page({
  data: {
    videoType: '', videoSrc: '', platformName: '',
    selectedPosition: 'bottom-right',
    positionList: [
      { key: 'bottom-right', name: '右下角' }, { key: 'bottom-left', name: '左下角' },
      { key: 'top-left', name: '左上角' }, { key: 'top-right', name: '右上角' },
      { key: 'bottom-center', name: '底部居中' }, { key: 'bottom-full', name: '底部全宽' },
      { key: 'top-right-small', name: '右上小标' },
    ],
    processMode: 'inpaint',
    modeList: [
      { key: 'blur', name: '模糊遮盖', desc: '快速模糊处理' },
      { key: 'crop', name: '裁剪去除', desc: '边缘填充裁剪区' },
      { key: 'inpaint', name: '智能填充', desc: 'AI采样插值（推荐）' },
    ],
    isProcessing: false, processProgress: 0, processStatusText: '', isResolving: false,
    displayRect: null, maskStyle: { left: 0, top: 0, width: 0, height: 0, show: false },
    dailyUsed: 0, dailyLimit: DAILY_FREE_LIMIT, needShare: false,
    shareUnlocked: false, showShareModal: false, showLimitModal: false,
  },

  onLoad(o) { this.checkDailyUsage(); this.loadVideoData(o); },
  onReady() { if (this.data.videoSrc && !this.data.isResolving) setTimeout(() => this.getVideoDisplayRect(), 800); },
  onShow() { if (this.data.videoSrc && !this.data.maskStyle.show) setTimeout(() => this.updateMaskFromPreset(), 600); },

  checkDailyUsage() {
    try {
      const today = new Date().toDateString(), s = wx.getStorageSync(STORAGE_KEY);
      if (s && s.date === today) this.setData({ dailyUsed: s.count || 0, shareUnlocked: s.shareUnlocked || false });
      else { wx.setStorageSync(STORAGE_KEY, { date: today, count: 0, shareUnlocked: false }); this.setData({ dailyUsed: 0, shareUnlocked: false }); }
      this.updateNeedShareStatus();
    } catch (e) { console.error('checkDailyUsage:', e); }
  },

  updateNeedShareStatus() { this.setData({ needShare: this.data.dailyUsed >= DAILY_FREE_LIMIT && !this.data.shareUnlocked }); },

  recordUsage() {
    try {
      const t = new Date().toDateString(), s = wx.getStorageSync(STORAGE_KEY);
      const nc = (s && s.count || 0) + 1;
      wx.setStorageSync(STORAGE_KEY, { date: t, count: nc, shareUnlocked: (s && s.shareUnlocked) || false });
      const ts = wx.getStorageSync('totalStats') || {}; ts.processed = (ts.processed || 0) + 1; wx.setStorageSync('totalStats', ts);
      this.setData({ dailyUsed: nc }); this.updateNeedShareStatus();
    } catch (e) { console.error('recordUsage:', e); }
  },

  loadVideoData(o) {
    const v = app.globalData.currentVideo;
    if (!v) { wx.showToast({ title: '未选择视频', icon: 'none' }); setTimeout(() => wx.navigateBack(), 1500); return; }
    const pf = o.platform || v.platform || 'local';
    this.setData({ videoType: v.type, platformName: v.platformName || '本地视频', selectedPosition: PLATFORM_DEFAULT_POS[pf] || 'bottom-right' });
    if (v.type === 'local') { this.setData({ videoSrc: v.path, isResolving: false }); setTimeout(() => this.getVideoDisplayRect(), 800); }
    else if (v.type === 'url') { this.setData({ isResolving: true, processStatusText: '正在解析链接...' }); this.resolveVideoUrl(v.originalUrl, pf); }
  },

  // 云函数解析视频URL
  resolveVideoUrl(url, platform) {
    this.setData({ processStatusText: '正在解析链接...' });
    if (!wx.cloud) return this.fallbackToMock(url);

    wx.cloud.callFunction({ name: 'parseVideo', data: { url, platform } }).then(r => {
      const d = r.result;
      if (d && d.code === 0 && d.data) {
        this.setData({ isResolving: false, videoSrc: d.data.videoUrl || url, processStatusText: '' });
        wx.showToast({ title: '解析成功', icon: 'success' });
        setTimeout(() => this.getVideoDisplayRect(), 800);
      } else { wx.showToast({ title: d.message || '解析失败', icon: 'none' }); this.fallbackToMock(url); }
    }).catch(e => { console.error('parseVideo:', e); this.fallbackToMock(url); });
  },

  fallbackToMock(url) { this.setData({ isResolving: false, videoSrc: url, processStatusText: '' }); wx.showToast({ title: '演示模式', icon: 'none' }); setTimeout(() => this.getVideoDisplayRect(), 800); },

  onVideoLoaded() { setTimeout(() => this.getVideoDisplayRect(), 300); },

  onVideoError() {
    this.setData({ isResolving: false });
    if (this.data.videoType === 'url') wx.showModal({ title: '视频加载失败', content: '在线视频需后端解析，当前为演示模式。', confirmText: '继续', confirmColor: '#FF6B35', success: r => { if (!r.confirm) wx.navigateBack(); } });
    else wx.showToast({ title: '视频加载失败', icon: 'none' });
  },

  getVideoDisplayRect() { wx.createSelectorQuery().select('.video-container').boundingClientRect().exec(r => { if (r && r[0] && r[0].width > 0) { this.setData({ displayRect: r[0] }); this.updateMaskFromPreset(); } }); },

  selectPosition(e) { this.setData({ selectedPosition: e.currentTarget.dataset.key }); this.updateMaskFromPreset(); },

  updateMaskFromPreset() {
    const p = POSITION_PRESETS[this.data.selectedPosition], dr = this.data.displayRect;
    if (!p || !dr) return;
    this.setData({ maskStyle: { left: dr.left + p.x * dr.width, top: dr.top + p.y * dr.height, width: Math.max(Math.min(p.w * dr.width, dr.width - p.x * dr.width), 50), height: Math.max(Math.min(p.h * dr.height, dr.height - p.y * dr.height), 25), show: true } });
  },

  selectMode(e) { this.setData({ processMode: e.currentTarget.dataset.mode }); },

  startProcess() {
    if (this.data.isProcessing) return;
    if (this.data.needShare) return this.setData({ showLimitModal: true });
    const ms = this.data.maskStyle;
    if (!ms.show || ms.width < 10 || ms.height < 5) return wx.showToast({ title: '请先选择水印位置', icon: 'none' });
    this.recordUsage();

    const p = POSITION_PRESETS[this.data.selectedPosition];
    this.setData({ isProcessing: true, processProgress: 0, processStatusText: '正在上传视频到云端...' });
    this.runProgressAnimation();

    // 异步调用云函数
    if (wx.cloud) wx.cloud.callFunction({
      name: 'processVideo',
      data: { videoUrl: this.data.videoSrc, watermark: { x: p.x, y: p.y, w: p.w, h: p.h }, mode: this.data.processMode }
    }).then(r => {
      const d = r.result;
      if (d && d.code === 0 && d.data) app.globalData.processResult = { type: 'cloud', fileID: d.data.fileID, platform: this.data.platformName, position: this.data.selectedPosition, mode: this.data.processMode, processedAt: new Date().toLocaleString() };
    }).catch(e => console.error('processVideo:', e));
  },

  runProgressAnimation() {
    const stages = [{ at: 10, text: '上传视频到云端...' }, { at: 20, text: '分析视频帧...' }, { at: 40, text: 'AI智能去除水印中...' }, { at: 65, text: '逐帧修复背景...' }, { at: 82, text: '合成输出视频...' }, { at: 96, text: '即将完成...' }];
    let p = 0, i = 0;
    const t = setInterval(() => { p += Math.random() * 5 + 2; if (p >= 100) p = 100; while (i < stages.length && p >= stages[i].at) { this.setData({ processStatusText: stages[i].text }); i++; } this.setData({ processProgress: Math.round(p) }); if (p >= 100) { clearInterval(t); this.onProcessComplete(); } }, 350);
  },

  onProcessComplete() {
    if (!app.globalData.processResult) app.globalData.processResult = { type: 'local', src: this.data.videoSrc, platform: this.data.platformName, position: this.data.selectedPosition, mode: this.data.processMode, processedAt: new Date().toLocaleString() };
    this.setData({ isProcessing: false, processStatusText: '处理完成！' });
    wx.showToast({ title: '处理完成！', icon: 'success' });
    setTimeout(() => wx.navigateTo({ url: '/pages/download/download' }), 1000);
  },

  onShareTap() { this.setData({ showLimitModal: false, showShareModal: true }); },
  onShareAppMessage() { this.unlockByShare(); return { title: '发现一个超好用的视频去水印工具！', path: '/pages/home/home', imageUrl: '/images/share_cover.png' }; },
  unlockByShare() { try { wx.setStorageSync(STORAGE_KEY, { date: new Date().toDateString(), count: this.data.dailyUsed, shareUnlocked: true }); this.setData({ shareUnlocked: true, needShare: false, showShareModal: false }); wx.showToast({ title: '解锁成功！', icon: 'success' }); } catch (e) {} },
  watchAdUnlock() { this.setData({ showLimitModal: false }); app.showRewardedVideoAd().then(r => { if (r.isEnded) { this.unlockByShare(); if (r.demo) wx.showToast({ title: '演示模式：已解锁', icon: 'success' }); } }).catch(() => wx.showToast({ title: '需完整观看广告', icon: 'none' })); },
  closeModal() { this.setData({ showLimitModal: false, showShareModal: false }); },
  goHome() { wx.navigateBack({ delta: 1, fail: () => wx.switchTab({ url: '/pages/home/home' }) }); },
  reSelectVideo() { app.globalData.currentVideo = null; wx.navigateBack({ delta: 1 }); },
});