import fs from 'node:fs';
const scripts=['city','core','controller','art','styles','models','life','ui','demo'].map(n=>fs.readFileSync(n+'.js','utf8').replace(/^import .*$/gm,'').replace(/^export /gm,'')).join('\n');
fs.writeFileSync(process.argv[2]||'demo.html',`<!doctype html>
<html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>第二世界 · 食堂之后</title>
<style>
*{box-sizing:border-box}body{margin:0;font:15px/1.85 "Microsoft YaHei UI",sans-serif;color:#25223d;background:radial-gradient(ellipse at 15% 40%,#fff9f3,transparent 53%),radial-gradient(ellipse at 90% 80%,#dbd7fa,transparent 55%),#f3f0fb;min-height:100dvh;display:flex;align-items:center;justify-content:center;gap:clamp(40px,8vw,146px);padding:24px}
aside{max-width:340px}h1{font-size:52px;line-height:1.25;margin:16px 0 22px;letter-spacing:2px}h3{font-size:13px;letter-spacing:3px;color:#6858af}p{color:#605b76;margin:16px 0 30px}b{color:#524091}small{display:block;margin-top:34px;color:#746e8d}#device{width:390px;height:min(760px,calc(100dvh - 48px));border-radius:38px;border:8px solid #222338;box-shadow:0 28px 62px #27244938;overflow:hidden}
@media(max-width:800px){body{flex-direction:column;gap:12px;padding:12px}aside{max-width:390px}aside p,aside small,h3,h1{display:none}aside div{font-size:12px;text-align:center}#device{height:calc(100dvh - 88px);max-width:98vw;border-width:4px}}
</style>
<aside><h3>PUPPY　/　SECOND WORLD</h3><h1>第二世界</h1><p>中午，你和林晚晴在食堂吵了一架。<br>傍晚，回家的列车刚刚过桥，手机亮了。</p>
<div>打开<b>生活</b>，点一份外卖送到老站台，再从<b>地图</b>出发。你也可以在<b>银行</b>查看扣款，或去<b>订单</b>等到送达。</div>
<small>离线体验 · 预设剧情，刷新即可重置。<br>此页面不调用模型，不会读取酒馆聊天。</small></aside>
<div id="device"></div><script type="module">${scripts}</script></html>`);
