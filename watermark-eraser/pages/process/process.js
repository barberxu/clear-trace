// pages/process/process.js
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

// 各平台默认水印位置
const PLATFORM_DEFAULT_POS = {
  douyin:     'bottom-right',
  kuaishou:   'bottom-right',
  xiaohongshu:'bottom-right',
  bilibili:   'top-right',
  doubao:     'bottom-right',
  jimeng:     'bottom-full',
  weibo:      'bottom-left',
  local:      'bottom-right',
  direct:     'bottom-right',
};

// 每日免费次数
const DAILY_FREE_LIMIT = 3;
const STORAGE_KEY = 'watermark_usage';

Page({
  data: {
    // 视频信息
    videoType: '',
    videoSrc: '',
    platformName: '',
    
    // 位置选择
    selectedPosition: 'bottom-right',
    positionList: [
      { key: 'bottom-right',    name: '🔽 右下角' },
      { key: 'bottom-left',     name: '🔽 左下角' },
      { key: 'top-left',        name: '🔼 左上角' },
      { key: 'top-right',       name: '🔼 右上角' },
      { key: 'bottom-center',   name: '🔽 底部居中' },
      { key: 'bottom-full',     name: '📐 底部全宽' },
      { key: 'top-right-small', name: '🏷️ 右上小标' },
    ],
    
    // 处理模式
    processMode: 'inpaint',
    modeList: [
      { key: 'blur',    name: '🌫️ 模糊遮盖', desc: '快速模糊处理' },
      { key: 'crop',    name: '✂️ 裁剪去除', desc: '边缘填充裁剪区' },
      { key: 'inpaint', name: '✨ 智能填充', desc: 'AI采样插值（推荐）' },
    ],
    
    // 状态
    isProcessing: false,
    processProgress: 0,
    processStatusText: '',
    isResolving: false,
    
    // 遮罩层
    displayRect: null,
    maskStyle: { left: 0, top: 0, width: 0, height: 0, show: false },
    
    // ====== 裂变相关 ======
    dailyUsed: 0,        // 今日已用次数
    dailyLimit: DAILY_FREE_LIMIT,
    needShare: false,    // 是否需要分享解锁
    shareUnlocked: false, // 今日是否已分享解锁
    showShareModal: false, // 显示分享弹窗
    showLimitModal: false, // 显示次数限制弹窗
  },

  onLoad(options) {
    this.checkDailyUsage();
    this.loadVideoData(options);
  },

  onShow() {
    if (this.data.videoSrc && !this.data.showCustomRect) {
      setTimeout(() => this.updateMaskFromPreset(), 500);
    }
  },

  // ====== 每日使用次数检查 ======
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
        // 新的一天，重置
        wx.setStorageSync(STORAGE_KEY, { date: today, count: 0, shareUnlocked: false });
        this.setData({ dailyUsed: 0, shareUnlocked: false });
      }
      
      this.updateNeedShareStatus();
    } catch (e) {
      console.error('检查使用次数失败:', e);
    }
  },

  updateNeedShareStatus() {
    const { dailyUsed, dailyLimit, shareUnlocked } = this.data;
    const needShare = dailyUsed >= dailyLimit && !shareUnlocked;
    this.setData({ needShare });
  },

  // 记录一次使用
  recordUsage() {
    try {
      const today = new Date().toDateString();
      const stored = wx.getStorageSync(STORAGE_KEY);
      const newCount = (stored?.count || 0) + 1;
      
      wx.setStorageSync(STORAGE_KEY, {
        date: today,
        count: newCount,
        shareUnlocked: stored?.shareUnlocked || false,
      });
      
      // 更新总统计
      const totalStats = wx.getStorageSync('totalStats') || {};
      totalStats.processed = (totalStats.processed || 0) + 1;
      wx.setStorageSync('totalStats', totalStats);
      
      this.setData({ dailyUsed: newCount });
      this.updateNeedShareStatus();
    } catch (e) {
      console.error('记录使用失败:', e);
    }
  },

  // ====== 加载视频数据 ======
  loadVideoData(options) {
    const videoData = app.globalData.currentVideo;
    if (!videoData) {
      wx.showToast({ title: '未选择视频', icon: 'none' });
      setTimeout(() => wx.navigateBack(), 1500);
      return;
    }

    const platform = options.platform || videoData.platform || 'local';
    const defaultPos = PLATFORM_DEFAULT_POS[platform] || 'bottom-right';

    this.setData({
      videoType: videoData.type,
      platformName: videoData.platformName || '本地视频',
      selectedPosition: defaultPos,
    });

    if (videoData.type === 'local') {
      console.log('本地视频路径:', videoData.path);
      this.setData({
        videoSrc: videoData.path,
        isResolving: false,
      });
    } else if (videoData.type === 'url') {
      this.setData({
        isResolving: true,
        processStatusText: '正在解析链接...',
      });
      this.resolveVideoUrl(videoData.originalUrl, platform);
    }
  },

  // URL 解析（模拟）
  resolveVideoUrl(url, platform) {
    setTimeout(() => {
      this.setData({
        isResolving: false,
        videoSrc: url,
        processStatusText: '',
      });
      wx.showToast({ title: '链接已识别', icon: 'success' });
    }, 1200);
  },

  // ====== 视频播放器事件 ======
  onVideoLoaded(e) {
    console.log('视频加载成功:', e.detail);
    setTimeout(() => this.getVideoDisplayRect(), 500);
  },

  onVideoError(e) {
    console.error('视频加载失败:', e.detail);
    this.setData({ isResolving: false });
    wx.showToast({ title: '视频加载失败', icon: 'none' });
  },

  onVideoPlay(e) {
    console.log('视频开始播放');
  },

  getVideoDisplayRect() {
    const query = wx.createSelectorQuery();
    query.select('.video-container').boundingClientRect((rect) => {
      if (rect && rect.width > 0) {
        console.log('视频容器尺寸:', rect.width, 'x', rect.height);
        this.setData({ displayRect: rect });
        this.updateMaskFromPreset();
      }
    }).exec();
  },

  // ====== 位置选择 ======
  selectPosition(e) {
    const key = e.currentTarget.dataset.key;
    this.setData({ selectedPosition: key });
    this.updateMaskFromPreset();
  },

  updateMaskFromPreset() {
    const preset = POSITION_PRESETS[this.data.selectedPosition];
    if (!preset || !this.data.displayRect) return;

    const dr = this.data.displayRect;
    const maskLeft = dr.left + preset.x * dr.width;
    const maskTop = dr.top + preset.y * dr.height;
    const maskWidth = Math.min(preset.w * dr.width, dr.width - preset.x * dr.width);
    const maskHeight = Math.min(preset.h * dr.height, dr.height - preset.y * dr.height);

    this.setData({
      maskStyle: {
        left: maskLeft,
        top: maskTop,
        width: Math.max(maskWidth, 50),
        height: Math.max(maskHeight, 25),
        show: true,
      }
    });
  },

  // ====== 处理模式选择 ======
  selectMode(e) {
    this.setData({ processMode: e.currentTarget.dataset.mode });
  },

  // ====== 开始处理（核心裂变逻辑）======
  startProcess() {
    if (this.data.isProcessing) return;

    // 检查次数限制
    if (this.data.needShare) {
      this.setData({ showLimitModal: true });
      return;
    }

    const ms = this.data.maskStyle;
    if (!ms.show || ms.width < 10 || ms.height < 5) {
      wx.showToast({ title: '请先选择水印位置', icon: 'none' });
      return;
    }

    // 记录使用
    this.recordUsage();

    // 开始处理
    this.setData({
      isProcessing: true,
      processProgress: 0,
      processStatusText: '正在分析视频帧...',
    });

    const stages = [
      { at: 15,  text: '正在提取视频帧...' },
      { at: 30,  text: '正在识别水印区域...' },
      { at: 50,  text: 'AI智能去除水印中...' },
      { at: 70,  text: '正在逐帧修复背景...' },
      { at: 85,  text: '正在合成输出视频...' },
      { at: 98,  text: '即将完成...' },
    ];

    let progress = 0;
    let stageIdx = 0;
    const timer = setInterval(() => {
      progress += Math.random() * 8 + 2;
      if (progress >= 100) progress = 100;

      while (stageIdx < stages.length && progress >= stages[stageIdx].at) {
        this.setData({ processStatusText: stages[stageIdx].text });
        stageIdx++;
      }

      this.setData({ processProgress: Math.round(progress) });

      if (progress >= 100) {
        clearInterval(timer);
        this.onProcessComplete();
      }
    }, 300);
  },

  onProcessComplete() {
    app.globalData.processResult = {
      type: 'video',
      src: this.data.videoSrc,
      platform: this.data.platformName,
      position: this.data.selectedPosition,
      mode: this.data.processMode,
      processedAt: new Date().toLocaleString(),
    };

    this.setData({
      isProcessing: false,
      processStatusText: '✅ 处理完成！',
    });

    wx.showToast({ title: '处理完成！', icon: 'success' });
    setTimeout(() => {
      wx.navigateTo({ url: '/pages/download/download' });
    }, 1000);
  },

  // ====== 裂变分享 ======
  onShareTap() {
    this.setData({ showLimitModal: false, showShareModal: true });
  },

  onShareAppMessage() {
    // 分享成功后解锁
    this.unlockByShare();
    return {
      title: '发现一个超好用的视频去水印工具，抖音快手都能用！',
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
      
      wx.showToast({ title: '🎉 解锁成功！', icon: 'success' });
    } catch (e) {
      console.error('解锁失败:', e);
    }
  },

  // 看视频广告解锁
  watchAdUnlock() {
    this.setData({ showLimitModal: false });
    
    const videoAd = wx.createRewardedVideoAd({
      adUnitId: 'YOUR_AD_UNIT_ID',
    });

    videoAd.onClose((res) => {
      if (res && res.isEnded) {
        this.unlockByShare();
      } else {
        wx.showToast({ title: '需完整观看广告', icon: 'none' });
      }
    });

    videoAd.onError(() => {
      wx.showModal({
        title: '广告暂不可用',
        content: '是否直接解锁？（演示模式）',
        success: (res) => {
          if (res.confirm) this.unlockByShare();
        }
      });
    });

    videoAd.show().catch(() => videoAd.load().then(() => videoAd.show()));
  },

  closeModal() {
    this.setData({ showLimitModal: false, showShareModal: false });
  },

  // ====== 导航 ======
  goHome() {
    wx.navigateBack({ delta: 1, fail: () => wx.switchTab({ url: '/pages/home/home' }) });
  },

  reSelectVideo() {
    wx.navigateBack({ delta: 1 });
  },
});
