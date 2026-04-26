// app.js
App({
  globalData: {
    // 当前视频数据（本地或URL）
    currentVideo: null,
    // 处理结果
    processResult: null,
    // 广告状态
    adWatched: false,
  },

  onLaunch() {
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
  }
});
