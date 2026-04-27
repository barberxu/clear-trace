// pages/home/home.js - 首页
const app = getApp();

Page({
  data: {
    inputType: '', // 'local' | 'url'
    videoUrl: '',
    urlPlaceholder: '粘贴视频链接，如抖音/快手分享链接',
    focusInput: false,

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
    // 检查剪贴板是否有视频链接
    this.checkClipboard();
  },

  onShow() {
    // 每次显示时重置输入状态
    if (app.globalData.currentVideo) {
      // 如果全局还有上次的数据，清除
      app.globalData.currentVideo = null;
      app.globalData.processResult = null;
    }
  },

  // 检查剪贴板
  checkClipboard() {
    if (!wx.getClipboardData) return;
    wx.getClipboardData({
      success: (res) => {
        const text = (res.data || '').trim();
        if (text && this.detectPlatform(text)) {
          this.setData({ videoUrl: text, inputType: 'url' });
          wx.showToast({
            title: '已从剪贴板识别链接',
            icon: 'none',
            duration: 2000,
          });
        }
      },
      fail: () => {},
    });
  },

  // 选择输入方式
  chooseLocal() {
    this.setData({ inputType: 'local' });
    this.pickLocalVideo();
  },

  chooseUrl() {
    this.setData({ inputType: 'url', focusInput: true });
  },

  // 本地视频选择
  pickLocalVideo() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['video'],
      sourceType: ['album', 'camera'],
      maxDuration: 300,
      camera: 'back',
      success: (res) => {
        const file = res.tempFiles[0];
        // 检查文件大小（限制200MB）
        if (file.size > 200 * 1024 * 1024) {
          wx.showToast({ title: '视频文件过大，请选择200MB以内的视频', icon: 'none', duration: 3000 });
          return;
        }

        app.globalData.currentVideo = {
          type: 'local',
          path: file.tempFilePath,
          size: file.size,
          duration: file.duration,
        };

        wx.navigateTo({ url: '/pages/process/process' });
      },
      fail: (err) => {
        if (err.errMsg && err.errMsg.indexOf('cancel') === -1) {
          wx.showToast({ title: '选择失败，请重试', icon: 'none' });
        }
      },
    });
  },

  // URL输入
  onUrlInput(e) {
    this.setData({ videoUrl: e.detail.value });
  },

  // 提交URL
  submitUrl() {
    let url = this.data.videoUrl.trim();
    if (!url) {
      wx.showToast({ title: '请输入视频链接', icon: 'none' });
      return;
    }

    url = url.replace(/\s/g, '');
    const detectedPlatform = this.detectPlatform(url);

    if (!detectedPlatform) {
      wx.showModal({
        title: '提示',
        content: '暂不支持该链接格式，目前支持抖音、快手、小红书、B站、豆包、即梦、微博等平台',
        showCancel: false,
        confirmText: '知道了',
        confirmColor: '#FF6B35',
      });
      return;
    }

    wx.showLoading({ title: '正在解析链接...', mask: true });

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
    const rules = [
      { keys: ['douyin.com', 'iesdouyin.com', 'v.douyin.com'], idx: 0 },
      { keys: ['kuaishou.com', 'v.kuaishou.com', 'gifshow.com'], idx: 1 },
      { keys: ['xiaohongshu.com', 'xhslink.com'], idx: 2 },
      { keys: ['bilibili.com', 'b23.tv'], idx: 3 },
      { keys: ['doubao.com', 'jianying.com'], idx: 4 },
      { keys: ['jimeng.jianying.com'], idx: 5 },
      { keys: ['weibo.com', 'weibo.cn'], idx: 6 },
    ];

    for (const rule of rules) {
      if (rule.keys.some(k => lower.indexOf(k) !== -1)) {
        return this.data.platformList[rule.idx];
      }
    }

    // 直链视频
    if (/\.mp4|\.m3u8|\.mov|\.avi/i.test(lower)) {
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
      this.setData({ inputType: 'url', focusInput: true });
    }
  },

  // 粘贴板快捷粘贴
  pasteFromClipboard() {
    wx.getClipboardData({
      success: (res) => {
        const text = (res.data || '').trim();
        if (text) {
          this.setData({ videoUrl: text });
          const platform = this.detectPlatform(text);
          if (platform) {
            wx.showToast({ title: '已识别为' + platform.name + '链接', icon: 'none', duration: 1500 });
          } else {
            wx.showToast({ title: '已粘贴', icon: 'none' });
          }
        } else {
          wx.showToast({ title: '剪贴板为空', icon: 'none' });
        }
      },
      fail: () => {
        wx.showToast({ title: '无法读取剪贴板', icon: 'none' });
      },
    });
  },

  // 清空输入
  clearUrl() {
    this.setData({ videoUrl: '', inputType: '' });
  },
});
