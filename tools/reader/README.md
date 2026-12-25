# CentBrowser 页面读取器 0.1.0

在本目录运行。复用父项目的 puppeteer-core。当前安装的 26.3.0 要求 Node ≥22.12，本机使用 Node 24。请先确认 127.0.0.1:9222 对应本人已登录的 CentBrowser，不要把调试端口开放到公网。程序不会核验该端口所属的进程。启动新实例只用 D:/Program/CentBrowser/chrome.exe，可用 READER_BROWSER 指定其他安装位置的 CentBrowser。

```powershell
node cli.mjs https://example.org/a https://example.org/b --out pages.json
node cli.mjs https://example.org/a --domain example.org --window --text
node --test reader.test.mjs
```

默认每行输出一条 JSON，含标题、正文和链接。--text 只改变终端输出。--out 每页原子保存，重用同一文件会跳过成功项，重读失败或不完整项。请为不同任务使用不同文件，勿同时写入同一文件。输出可能含私人正文和链接，请妥善保管。

- 默认无头模式用自建空白页查询所列主机根路径适用的 Cookie，随即断开，在临时 CentBrowser 的无痕上下文中使用。不会复制本地存储。仅子域有效的 Cookie 需显式列出该子域，限定其他路径的 Cookie 可能缺失。
- --window 在现有浏览器新建一个窗口，串行读取，共用登录状态和历史记录。退出只关闭自建页面。若启用保留最后一个标签，CentBrowser 可能自行留下新标签页。
- --domain 可重复，显式指定时替代网址推导的主机列表。允许所列域及其子域，拦截域外请求、非 GET、图片、音视频和字体。依赖外部 CDN 的页面可能需要补充域名。默认并发 3，同一允许域的文档请求间隔 800–1500 毫秒，每次读取限时 30 秒。
- 遇到 401、403、429 或识别出的登录、验证页会停止全部任务，CLI 返回 2。请自行在浏览器完成验证。页面识别依靠标题、文字和表单特征，可能误判或漏判。

```js
import { openReader } from './index.mjs'
const reader = await openReader({ domains: ['example.org'] })
try {
  const result = await reader.read('https://example.org/', {
    ready: () => !!document.querySelector('main'),
    extract: () => ({ text: document.querySelector('main').innerText }),
    complete: r => r.text.length > 0
  })
  console.log(reader.stats())
} finally { await reader.close() }
```

ready 和 extract 在页面内运行，只传可信、自包含的只读函数。extract 返回可序列化对象。可设 scroll 为最大滚动次数，按 items、links 或 text 的长度判断增长。complete 在 Node 中执行，未通过会重读一次。批量调用 readMany(urls, recipe, { file, onProgress })，回调参数为网址和结果。

不要开启协议调试日志，也不要把凭据放进网址或配方结果。检测到原样回显的已知 Cookie 值会拒绝结果，短值可能误判。程序无法保证识别站点编码后的敏感内容。测试使用独立临时配置和随机端口。
