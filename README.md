# 暖账本

一个适合手机端使用的轻量级记账 App，基于原生 HTML5 + TailwindCSS + JavaScript 实现，数据默认保存在浏览器 localStorage；在 Capacitor Android 环境中优先使用 Preferences 原生存储，保障记账数据在 Android App 中可靠持久化。

## 功能概览

- 支持微信、支付宝、美团、拼多多、淘宝及自定义其他消费平台
- 记账字段：平台、金额、消费分类、日期时间、备注
- 首页仪表盘：本月总支出、平台消费统计、占比图
- 账单列表：按平台筛选、按时间排序、编辑、删除
- 统计分析：平台占比与近 6 个月支出趋势
- 本地存储：优先使用 Capacitor Preferences，浏览器环境回退到 localStorage
- 导出：可导出 JSON 备份文件
- UI：无蓝色主题、柔和暖色、圆角卡片、悬浮动画、移动端大按钮

## 目录结构

```text
warm-ledger/
├── index.html
├── styles.css
├── app.js
├── package.json
├── capacitor.config.json
├── .gitignore
├── README.md
└── .vscode/  （可选）
```

## 运行方式

### 方法 1：直接打开网页

双击打开 index.html 即可运行。

### 方法 2：本地静态服务器

```bash
cd 你的项目目录
python -m http.server 8000
```

然后在浏览器访问：

```text
http://localhost:8000
```

## Capacitor 适配步骤

### 1. 安装 Node.js

确保已安装 Node.js 18+。

### 2. 初始化项目并安装依赖

```bash
npm init -y
npm install @capacitor/core @capacitor/cli @capacitor/android @capacitor/preferences
```

### 3. 创建 Capacitor 配置

项目根目录创建 capacitor.config.json：

```json
{
  "appId": "com.warmledger.app",
  "appName": "暖账本",
  "webDir": ".",
  "bundledWebRuntime": false,
  "server": {
    "androidScheme": "https"
  }
}
```

### 4. 初始化 Android 平台

```bash
npx cap add android
```

### 5. 同步 Web 资源到 Android 项目

```bash
npx cap sync android
```

### 6. 打开 Android Studio

```bash
npx cap open android
```

然后在 Android Studio 中：

- 选择 Build > Build Bundle(s) / APK(s) > Build APK
- 生成的 APK 出现在 android/app/build/outputs/apk/debug/

## 手机原生存储适配

在 app.js 中已加入兼容逻辑：

- 若运行在 Capacitor Android 环境中，优先使用 Preferences 插件
- 若未运行在原生容器中，则回退到浏览器 localStorage
- 保持原有记账业务逻辑不变，仅增强存储兼容性

示例：

```javascript
if (window.Capacitor && window.Capacitor.isPluginAvailable('Preferences')) {
  const prefs = window.Capacitor.Plugins.Preferences;
  await prefs.set({ key: STORAGE_KEY, value: JSON.stringify(state.bills) });
}
```

## 保留业务逻辑说明

本项目未改动原有记账业务流程：

- 记账新增/编辑/删除
- 平台筛选
- 分类与备注
- 本月支出统计与平台占比
- JSON 导出备份
- 历史账单列表

仅新增了 App 适配与移动端体验优化。

## GitHub 提交步骤

```bash
git init
git add .
git commit -m "feat: initialize warm ledger app"
git branch -M main
git remote add origin https://github.com/你的用户名/你的仓库名.git
git push -u origin main
```

## 备注

- 这是纯前端离线应用，适合后续打包成 Android / iOS native app。
- 如果后续要发布应用商店，建议再继续接入签名、版本管理和应用图标等内容。
