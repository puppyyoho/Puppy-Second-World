export const css=`
:host{all:initial;color-scheme:light;font:14px/1.55 "Microsoft YaHei UI","PingFang SC",system-ui,sans-serif;--ink:#232338;--muted:#73758b;--accent:#5944b6;--line:#ebebf2;--paper:#faf9fd;color:var(--ink)}
*{box-sizing:border-box}
button,input,select,textarea{font:inherit;color:inherit}
button{display:inline-flex;align-items:center;justify-content:center;gap:6px;border:0;background:none;padding:0;cursor:pointer;transition:background .15s,transform .15s}
button:active{transform:scale(.96)}
button:disabled{opacity:.45;cursor:default}
button:hover{filter:brightness(.92)}
button:focus-visible{outline:2px solid #877df0;outline-offset:-2px}
svg{flex:none;display:block}
h1,h2,p{margin:0}
h2{font-size:18px;letter-spacing:.5px}
p{line-height:1.7;white-space:pre-wrap;overflow-wrap:anywhere}
small,.meta{color:var(--muted);font-size:12px}
small{display:block}
.fab{position:fixed;bottom:106px;right:12px;width:44px;height:44px;background:#51439d;color:white;border:1px solid #dfd8ff77;border-radius:16px;box-shadow:0 4px 22px #15102844}
.phone{width:min(392px,calc(100vw - 16px));height:min(746px,calc(100dvh - 28px));position:fixed;right:12px;bottom:14px;border-radius:30px;box-shadow:0 18px 86px #16133155;display:flex;flex-direction:column;background:var(--paper);overflow:hidden;border:1px solid #dcd9eb}
.demo{position:relative;bottom:auto;right:auto;width:100%;height:100%;border:none;box-shadow:none}
.hero{flex:none;height:clamp(138px,23vh,182px);position:relative;color:white;background:#333766}
.dusk{position:absolute;inset:0;width:100%;height:100%}
.top,.line,.between,header,nav,.compose,.row,.title{display:flex;align-items:center;gap:10px;min-width:0}
.between,.top,.title,header{justify-content:space-between}
.top{position:relative;padding:13px 17px 0 21px;font-size:12px;letter-spacing:1px;font-weight:600}
.round{width:34px;height:34px;border-radius:50%;background:#eeeafb;color:var(--accent);flex:none}
.hero .round{background:#26204c44;color:white}
.now{position:relative;margin:2px 22px;font-size:43px;font-weight:400;line-height:1.14;font-family:Arial,sans-serif;letter-spacing:-1.5px}
.sub{position:relative;margin:4px 24px;font-size:12px;color:#fff;text-shadow:0 1px 4px #302854}
.panel{display:flex;flex-direction:column;background:var(--paper);min-height:0;flex:1;position:relative}
.hero+.panel{border-radius:21px 21px 0 0;margin-top:-14px}
.title{padding:17px 20px 11px;flex:none}
.title h2{font-size:20px}
.grow{flex:1;min-width:0}
.mini,.primary,.secondary{padding:8px 13px;font-weight:600;font-size:13px;border-radius:12px;color:var(--accent);background:#ebe8fa}
.primary{background:var(--accent);color:white}
.mini{padding:6px 10px;font-size:12px}
.scroll{overflow-y:auto;overscroll-behavior:contain;flex:1;min-height:0;scrollbar-width:thin;padding:0 17px 16px}
.row{width:100%;padding:15px 3px;border-bottom:1px solid var(--line);text-align:left;gap:12px}
.row:hover{background:#f1eefb}
.avatar{width:46px;height:46px}
.row strong{font-size:15px}
.cut{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;display:block}
.preview{color:#737486;font-size:13px;margin-top:3px}
.badge{display:inline-grid;place-items:center;background:#e0546d;color:white;font:bold 11px Arial;min-width:18px;height:18px;padding:0 4px;border-radius:12px}
nav{background:white;justify-content:space-around;border-top:1px solid var(--line);padding:8px 6px calc(9px + env(safe-area-inset-bottom));flex:none}
nav button{flex-direction:column;font-size:11px;gap:3px;padding:4px 0 1px;color:#797a8d;width:24%;position:relative}
nav .on,.liked{color:var(--accent);font-weight:700}
nav .badge{position:absolute;top:0;left:56%;border:1px solid white}
.card{background:white;border:1px solid var(--line);border-radius:18px;padding:14px;margin:5px 0 12px;overflow-wrap:anywhere}
.card p{margin:9px 0}
.card .avatar,.bubble .avatar{width:35px;height:35px}
.card b,.bubble b{overflow-wrap:anywhere}
.meta{display:flex;align-items:center;gap:10px}
.reply{background:#f6f5fb;padding:8px 10px;border-radius:10px;font-size:13px;margin-top:10px}
.reply b{color:var(--accent)}
.reply p{margin:1px 0}
header{padding:14px 16px;background:white;border-bottom:1px solid var(--line);margin-bottom:12px}
header b{font-size:16px}
.empty{color:var(--muted);text-align:center;padding:24px 10px;font-size:13px}
.empty p{margin:12px auto;max-width:250px}
.empty svg{margin:auto;color:#9085c9}
.space{height:12px}
.bubble{display:flex;gap:8px;margin:12px 0}
.bubble>div{max-width:76%}
.bubble p{margin-top:4px;padding:9px 12px;background:white;border:1px solid var(--line);border-radius:4px 15px 15px 15px}
.mine{flex-direction:row-reverse}
.mine small{text-align:right}
.mine p{background:var(--accent);color:white;border-radius:15px 4px 15px 15px}
input,select,textarea{background:white;border:1px solid #dbd9ea;border-radius:10px;padding:10px 11px;min-width:0;width:100%;outline-color:var(--accent)}
textarea{resize:vertical}
label{display:block;font-weight:600;font-size:13px;margin:13px 0}
label input,label textarea,label select{margin-top:5px;font-weight:400}
input[type=checkbox]{width:18px;height:18px;accent-color:var(--accent);margin:0}
.compose{padding:10px 13px;background:white;border-top:1px solid var(--line)}
.compose .primary{width:42px;height:42px;flex:none}
.full{width:100%;padding:12px}
.notice{font-size:12px;background:#eeebff;color:#503f93;display:flex;align-items:center;justify-content:space-between;padding:6px 14px}
.pill{display:inline-block;border-radius:7px;background:#efedf9;color:#6552a5;font-size:11px;padding:2px 7px}
.wrap{flex-wrap:wrap}
.wallet{padding:17px 18px;color:white;border-radius:19px;background:radial-gradient(ellipse at 95% -20%,#ab97fe 0%,transparent 65%),linear-gradient(140deg,#343269,#58489c);margin:4px 0 14px;font-size:12px}
.wallet strong{display:block;font:500 29px/1.6 Arial;margin:1px 0 6px;letter-spacing:.3px}
.wallet small{color:#e3deff}
.appgrid{display:grid;grid-template-columns:repeat(3,1fr);gap:9px;margin:0 0 16px}
.app{padding:10px 0;flex-direction:column;background:white;border-radius:16px;border:1px solid var(--line);font-size:13px;font-weight:600}
.tile{display:grid;place-items:center;width:40px;height:40px;border-radius:14px;background:#eeeaff;color:#6951bc}
.tile.map,.plus{color:#147863}.tile.map{background:#ddf4ed}.tile.bank{background:#e3ebff;color:#335bb4}
.tile.shop{background:#ffe5ec;color:#b04473}.tile.food{background:#ffecdb;color:#ad5715}
.tile.orders{background:#daf0fc;color:#247195}
.quiet{padding:12px 0}
.product{display:grid;place-items:center;background:#eeedf8;border-radius:15px;width:55px;height:58px;font-size:28px;flex:none}
.row .grow,.row strong{overflow-wrap:anywhere}
.mapview{height:204px;position:relative;border-radius:17px;overflow:hidden;margin:12px 0}
.mapview svg{width:100%;height:100%}
.pin{position:absolute;transform:translate(-50%,-50%);width:25px;height:25px;border:2px solid white;border-radius:50%;background:#554994;color:white;box-shadow:0 3px 6px #29254b43;font-size:12px}
.pin:active{transform:translate(-50%,-50%) scale(.92)}
.pin.here{background:#db5270;box-shadow:0 0 0 5px #db527044}
#config [name=model]{margin:6px 0}
@media(max-height:640px){.hero{height:110px}.now{font-size:27px}.sub{display:none}.top{padding-top:6px}}
@media(max-width:440px){.phone:not(.demo){right:8px;bottom:8px;height:calc(100dvh - 16px)}input,select,textarea{font-size:16px}}
`;
