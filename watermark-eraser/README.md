# AI修图宝 - 微信小程序

> 智能图片/视频去水印工具，支持豆包、即梦、通义、可灵等平台

## 📁 项目结构

```
watermark-eraser/
├── app.js                  # 全局应用入口
├── app.json                # 全局配置（页面路由、窗口、TabBar）
├── app.wxss                # 全局样式
├── sitemap.json             # SEO配置
├── project.config.json      # 开发者工具项目配置（已配置AppID）
├── pages/
│   ├── home/               # 首页（上传入口 + 平台选择）
│   ├── process/            # 处理页（核心去水印逻辑）
│   └── download/           # 下载页（看广告解锁）
└── images/                  # TabBar图标（需手动添加）
```

## 🔧 配置步骤

### 1. 替换广告位ID
在以下文件中，将 `YOUR_AD_UNIT_ID` 和 `YOUR_REWARDED_AD_UNIT_ID` 替换为实际的微信广告位ID：

- `pages/home/home.js` - 首页激励广告
- `pages/download/download.js` - 下载页激励广告

广告位申请：[微信公众平台 → 流量主](https://developers.weixin.qq.com/miniprogram/dev/framework/realide/integration.html)

### 2. 添加TabBar图标
在 `images/` 目录下添加以下图片（建议尺寸 81×81）：

| 文件名 | 说明 |
|--------|------|
| `tab_home.png` | 首页图标（未选中）|
| `tab_home_active.png` | 首页图标（选中）|
| `tab_tool.png` | 处理图标（未选中）|
| `tab_tool_active.png` | 处理图标（选中）|
| `tab_mine.png` | 我的图标（未选中）|
| `tab_mine_active.png` | 我的图标（选中）|

### 3. 替换AppID
`project.config.json` 中的 AppID 已配置：
```
"appid": "wx84ec7a219135554a"
```

### 4. 补充隐私政策
在微信公众平台「设置 → 隐私设置」中填写隐私政策URL。

## 🚀 功能说明

### 核心功能
- **图片去水印**：上传图片 → 选择平台预设 → 选择处理模式 → 生成无水印图片
- **视频去水印**：上传视频 → 选择平台/位置 → 批量处理帧 → 导出无水印视频
- **处理模式**：
  - 🔲 模糊处理（快速遮盖）
  - ✂️ 裁剪去除（效果最干净）
  - ✨ 智能填充（AI修复背景）

### 平台预设
| 平台 | 水印位置 |
|------|---------|
| 豆包 | 右下角「AI创作」文字 |
| 即梦 | 底部Logo+文字 |
| 通义 | 右上角图标 |
| 可灵 | 角标水印 |
| 自定义 | 手动框选 |

### 变现模式
- 看激励视频广告 → 免费下载无水印高清文件
- VIP会员免广告无限下载

## 📋 审核注意事项

⚠️ 微信对「去水印」类功能审核严格，上架时注意：
1. **不要在名称/简介中出现「去水印」字样**
2. **主功能定位为「图片编辑工具」**
3. **水印处理作为附加工具**
4. **隐私政策页面必须填写**
5. 建议先提交体验版测试，确认无审核问题后再提交审核

## 🛠️ 技术栈

- **框架**：微信小程序原生开发（WXML/WXSS/JS）
- **图片处理**：Canvas API + wx.canvasToTempFilePath
- **广告**：微信原生激励视频广告（RewardedVideoAd）
- **无服务器**：纯前端处理，零成本运行

## 📌 待优化项

- [ ] 接入真实激励视频广告
- [ ] AI智能填充（需要服务端Python支持）
- [ ] 视频逐帧处理能力
- [ ] VIP会员系统
- [ ] 用户历史记录
