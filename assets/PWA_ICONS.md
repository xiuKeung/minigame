# 安装图标与安卓开屏

页面图标的源文件为 `hanzi-mark.svg`、`times-mark.svg`、`minigame-mark.svg`。
安装图标由 `scripts/generate-pwa-icons.cjs` 生成，需要 Node.js 和 sharp：

```sh
node scripts/generate-pwa-icons.cjs
```

如 sharp 安装在其他目录，通过 `NODE_PATH` 指定其所在的 `node_modules`。

- `*-install.svg` 和普通 192/512 PNG：圆角主体外透明，不烘焙白色方底。
- `*-maskable.svg` 和 maskable PNG：整张图片不透明，背景与 manifest 的 `background_color` 相同。
- 两类图标的主体坐标、比例相同；重要内容放在中心半径 40% 的安全圆内。
- 180 PNG 用于 iOS，使用不透明的应用背景。
- 汉字使用 SVG 路径，不再依赖渲染机器的字体或重复叠加字形。

当前资源版本为 `v=3`。修改后同步更新 HTML、manifest、Service Worker
预缓存中的资源 URL，并递增对应缓存版本。保留 manifest 地址的路径、
`start_url`、`scope` 和已有 `id`，避免意外改变已安装应用的身份。

部署后先在浏览器访问应用，再在安卓上删除旧的已安装应用或桌面快捷方式，
从部署后的页面重新安装。Service Worker 更新并不保证系统立刻更新安装图标。
删除应用前注意备份学习记录；重新安装是否保留网站数据取决于浏览器及删除方式。

## 安卓验收

1. 三个应用分别检查桌面图标、冷启动、返回桌面后热启动。
2. 图标不出现白色方底；即使开屏使用完整 maskable 图片，外围底色也应融入开屏。
3. “汉”只有一套字形；图标主体不被圆形等系统遮罩裁切。
4. 背景与页面衔接自然。记录手机型号、系统、安装浏览器及版本。

启动图标的屏幕尺寸、缩放和淡出由浏览器/系统控制。资源修正不能保证移除
系统动画；仍出现第二次放大时，需用真机确认安装容器及其选用的资源。
