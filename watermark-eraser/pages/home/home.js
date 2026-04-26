// pages/home/home.js
const app = getApp();

Page({
  data: {
    // 视频来源类型
    inputType: '', // 'local' | 'url'
    
    // URL 输入
    videoUrl: '',
    urlPlaceholder: '粘贴视频链接，如抖音/快手分享链接',
    
    // 支持的平台列表
    platformList: [
      { key: 'douyin', name: '抖音', icon: '🎵', desc: '支持分享链接解析', color: '#000000' },
      { key: 'kuaishou', name: '快手', icon: '⚡', desc: '支持短视频去水印', color: '#FF4906' },
      { key: 'xiaohongshu', name: '小红书', icon: '📕', desc: '支持笔记视频提取', color: '#FE2C55' },
      { key: 'bilibili', name: 'B站', icon: '📺', desc: '支持BV号/AV号视频', color: '#00A1D6' },
      { key: 'doubao', name: '豆包', icon: '🤖', desc: 'AI生成视频水印', color: '#5E6AD2' },
      { key: 'jimeng', name: '即梦', icon: '🎨', desc: 'AI创作视频处理', color: '#7C3AED' },
      { key: 'weibo', name: '微博', icon: '🌐', desc: '微博视频无水印', color: '#E6162D' },
      { key: 'local', name: '本地视频', icon: '📁', desc: '从相册选择视频文件', color: '#4CAF50' },
    ],
  },

  onLoad() {
    const cache = wx.getStorageSync('lastPlatform');
    if (cache) this.setData({ selectedPlatform: cache });
  },

  // ====== 选择输入方式 ======
  chooseLocal() {
    this.setData({ inputType: 'local' });
    this.pickLocalVideo();
  },

  chooseUrl() {
    this.setData({ inputType: 'url' });
  },

  // ====== 本地视频选择 ======
  pickLocalVideo() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['video'],
      sourceType: ['album', 'camera'],
      maxDuration: 300, // 最长5分钟
      camera: 'back',
      success: (res) => {
        const file = res.tempFiles[0];
        console.log('选中本地视频:', file.tempFilePath, '大小:', file.size, '时长:', file.duration);
        
        app.globalData.currentVideo = {
          type: 'local',
          path: file.tempFilePath,
          size: file.size,
          duration: file.duration,
        };
        
        wx.navigateTo({
          url: '/pages/process/process',
        });
      },
      fail: (err) => {
        if (err.errMsg && err.errMsg.indexOf('cancel') === -1) {
          wx.showToast({ title: '选择失败，请重试', icon: 'none' });
        }
      },
    });
  },

  // ====== URL 解析提交 ======
  onUrlInput(e) {
    this.setData({ videoUrl: e.detail.value });
  },

  submitUrl() {
    let url = this.data.videoUrl.trim();
    if (!url) {
      wx.showToast({ title: '请输入视频链接', icon: 'none' });
      return;
    }

    // 清理常见格式
    url = url.replace(/\s/g, '');

    // 检测平台并标准化URL
    const detectedPlatform = this.detectPlatform(url);
    
    if (!detectedPlatform) {
      wx.showToast({ title: '暂不支持该平台链接', icon: 'none' });
      return;
    }

    wx.showLoading({ title: '正在解析链接...', mask: true });

    // 保存到全局数据，跳转处理页
    app.globalData.currentVideo = {
      type: 'url',
      originalUrl: url,
      platform: detectedPlatform.key,
      platformName: detectedPlatform.name,
    };

    wx.hideLoading();
    
    wx.navigateTo({
      url: '/pages/process/process?platform=' + detectedPlatform.key,
    });
  },

  // 平台检测
  detectPlatform(url) {
    const lower = url.toLowerCase();
    if (lower.indexOf('douyin.com') !== -1 || lower.indexOf('iesdouyin.com') !== -1 || lower.indexOf('v.douyin.com') !== -1) {
      return this.data.platformList[0]; // 抖音
    }
    if (lower.indexOf('kuaishou.com') !== -1 || lower.indexOf('v.kuaishou.com') !== -1) {
      return this.data.platformList[1]; // 快手
    }
    if (lower.indexOf('xiaohongshu.com') !== -1 || lower.indexOf('xhslink.com') !== -1) {
      return this.data.platformList[2]; // 小红书
    }
    if (lower.indexOf('bilibili.com') !== -1 || lower.indexOf('b23.tv') !== -1) {
      return this.data.platformList[3]; // B站
    }
    if (lower.indexOf('doubao.com') !== -1 || lower.indexOf('jianying.com') !== -1) {
      return this.data.platformList[4]; // 豆包
    }
    if (lower.indexOf('jimeng.jianying.com') !== -1) {
      return this.data.platformList[5]; // 即梦
    }
    if (lower.indexOf('weibo.com') !== -1 || lower.indexOf('weibo.cn') !== -1) {
      return this.data.platformList[6]; // 微博
    }
    // 如果是直接的 .mp4/.m3u8 链接
    if (lower.match(/\.mp4|m3u8|\.mov|\.avi/)) {
      return { key: 'direct', name: '直链视频', icon: '🔗', desc: '直接视频地址' };
    }
    return null;
  },

  // 快捷平台点击
  tapPlatform(e) {
    const key = e.currentTarget.dataset.key;
    if (key === 'local') {
      this.pickLocalVideo();
    } else {
      this.setData({ inputType: 'url' });
      // 聚焦到输入框
      this.setData({ focusInput: true });
    }
  },

  // 粘贴板快捷粘贴
  async pasteFromClipboard() {
    try {
      const res = await wx.getClipboardData();
      const text = res.data.trim();
      if (text) {
        this.setData({ videoUrl: text });
        
        // 自动检测平台
        const platform = this.detectPlatform(text);
        if (platform) {
          wx.showToast({
            title: '已识别为' + platform.name + '链接',
            icon: 'none',
            duration: 1500,
          });
        }
      } else {
        wx.showToast({ title: '剪贴板为空', icon: 'none' });
      }
    } catch (e) {
      wx.showToast({ title: '无法读取剪贴板', icon: 'none' });
    }
  },

  // 广告相关
  onAdTap() {
    if (wx.createRewardedVideoAd) {
      const videoAd = wx.createRewardedVideoAd({
        adUnitId: 'YOUR_AD_UNIT_ID',
      });
      videoAd.onClose((res) => {
        if (res.isEnded) {
          app.globalData.adWatched = true;
          wx.showToast({ title: '感谢支持！可免费下载', icon: 'success', duration: 2000 });
        }
      });
      videoAd.show().catch(() => videoAd.load().then(() => videoAd.show()));
    }
  },
});
