// app.js - 视频去水印小程序入口
App({
  globalData: {
    currentVideo: null,    // 当前选择的视频数据
    processResult: null,   // 处理结果
    adWatched: false,      // 是否已观看广告
    rewardedVideoAd: null, // 激励视频广告实例（全局复用）
    apiBase: 'https://clear-trace-api-vvtvfjkgqq.cn-hangzhou.fcapp.run',
    useRealApi: false,     // 切换：true=真实API，false=mock演示
  },

  onLaunch() {
    // 版本更新检测
    const updateManager = wx.getUpdateManager();
    updateManager.onUpdateReady(() => {
      wx.showModal({
        title: '更新提示',
        content: '新版本已准备好，是否重启应用？',
        success: (res) => {
          if (res.confirm) updateManager.applyUpdate();
        }
      });
    });

    updateManager.onUpdateFailed(() => {
      console.warn('新版本下载失败，请检查网络后重试');
    });

    // 预加载激励视频广告
    this.initRewardedVideoAd();
  },

  // 初始化激励视频广告（全局单例）
  initRewardedVideoAd() {
    if (!wx.createRewardedVideoAd) {
      console.warn('当前微信版本不支持激励视频广告');
      return;
    }

    // 使用测试广告位ID，上线前替换为真实ID
    const adUnitId = 'adunit-0000000000000000';
    
    try {
      const rewardedVideoAd = wx.createRewardedVideoAd({ adUnitId });
      
      rewardedVideoAd.onError((err) => {
        console.warn('激励视频广告错误:', err.errCode, err.errMsg);
      });

      rewardedVideoAd.onLoad(() => {
        console.log('激励视频广告加载成功');
      });

      this.globalData.rewardedVideoAd = rewardedVideoAd;
    } catch (e) {
      console.error('创建激励视频广告失败:', e);
    }
  },

  // 展示激励视频广告（Promise封装）
  showRewardedVideoAd() {
    return new Promise((resolve, reject) => {
      const ad = this.globalData.rewardedVideoAd;
      
      if (!ad) {
        // 广告不可用，演示模式直接解锁
        console.warn('广告实例不存在，演示模式直接解锁');
        resolve({ isEnded: true, demo: true });
        return;
      }

      const onClose = (res) => {
        ad.offClose(onClose);
        ad.offError(onError);
        if (res && res.isEnded) {
          resolve({ isEnded: true, demo: false });
        } else {
          reject(new Error('用户未完整观看广告'));
        }
      };

      const onError = (err) => {
        ad.offClose(onClose);
        ad.offError(onError);
        console.error('广告展示失败:', err);
        // 演示模式：广告加载失败时直接解锁
        resolve({ isEnded: true, demo: true });
      };

      ad.onClose(onClose);
      ad.onError(onError);

      ad.show().catch(() => {
        // 先加载再展示
        ad.load().then(() => ad.show()).catch(() => {
          ad.offClose(onClose);
          ad.offError(onError);
          // 演示模式
          resolve({ isEnded: true, demo: true });
        });
      });
    });
  },
});
