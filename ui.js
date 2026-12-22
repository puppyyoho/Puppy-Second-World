import {ME,clock,day,kinds,roomKey,canSee,clamp} from './core.js';
import {createController} from './controller.js';
import {icon,avatar,dusk} from './art.js';
import {profileModel,fetchModels} from './models.js';
import {lifePage,lifeIcon} from './life.js';
import {cityState,money} from './city.js';
import {css} from './styles.js';

const esc=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
const btn=(action,body,cls='',title='')=>`<button type="button" class="${cls}" data-act="${esc(action)}" aria-label="${esc(title||body.replace(/<[^>]*>/g,''))}">${body}</button>`;
const round=(action,i,title)=>btn(action,icon(i,18),'round',title);
const badge=n=>n?`<span class="badge">${Math.min(99,n)}</span>`:'';
const tabs={chat:'消息',moment:'朋友圈',forum:'论坛',life:'生活',world:'世界'};
const pair=(a,b)=>`<div class="between">${a}${b}</div>`;
const emptyTip=(i,t)=>`<div class="empty">${icon(i,32)}<p>${t}</p></div>`;
const field=(name,label,body)=>`<label>${label}${body.replace('<input','<input name="'+name+'"').replace('<select','<select name="'+name+'"').replace('<textarea','<textarea name="'+name+'"')}</label>`;
const postTypes=['moment','forum'];
const isChat=r=>['dm','group'].includes(r.kind);
const stamp=(r,state)=>(day(r.time)===day(state.time)?'':'第'+day(r.time)+'日 ')+clock(r.time);

function settings(m,models){
    const f=m.cfg;
    const check=(name,label)=>`<label class="between">${label}<input type="checkbox" name="${name}" ${f[name]?'checked':''}></label>`;
    const num=(name,label,min,max)=>field(name,label,`<input required type="number" min="${min}" max="${max}" value="${f[name]}">`);
    const option=(val,label,sel)=>`<option value="${esc(val)}" ${sel?'selected':''}>${esc(label)}</option>`;
    return `<form id="config">
        ${m.demo?'<div class="card">离线体验使用内置剧情，不连接网络。刷新页面可重置。</div>':''}
        ${check('enabled','启用当前聊天的第二世界')}
        ${field('profile','副 API · 酒馆连接配置','<select>'+option('','请选择配置',false)+m.profileList.map(p=>option(p.id,p.name,f.profile===p.id)).join('')+'</select>')}
        <div class="between"><b>副 API 模型</b>${btn('models','拉取模型','mini')}</div>
        <div class="space"></div>
        <select aria-label="模型列表" name="pick">${option('','跟随连接配置',false)}${models.map(id=>option(id,id,id===f.model)).join('')}</select>
        <input name="model" maxlength="256" aria-label="模型 ID" value="${esc(f.model)}" placeholder="也可直接输入模型 ID，留空跟随配置">
        <small id="modelInfo">配置默认模型 · ${esc(profileModel(m.profileList.find(x=>x.id===f.profile))||'未指定')}</small>
        <div class="space"></div>
        <small>在酒馆「连接管理器」中保存副模型配置。推演会将近期正文、世界记录、人物状态与补充设定发送给所选服务。</small>
        ${field('every','自动推演间隔','<select>'+[0,1,3,5].map(v=>option(v,v?'每 '+v+' 次角色回复':'仅手动推进',v===f.every)).join('')+'</select>')}
        ${check('autoReply','手机发言后自动推演')}
        ${check('inject','将相关记录注入正文')}
        ${check('phone','显示社交和生活应用')}
        ${check('card','附带角色描述前 1600 字')}
        <div class="line">${num('context','近期正文条数',1,20)}${num('tokens','输出 Token',256,8192)}</div>
        ${num('daily','每日请求上限 · 今日已用 '+m.count+' 次',1,500)}
        <small>次数按酒馆账户共享，含测试和失败请求。上限取当前聊天的设置。</small>
        ${field('note','补充世界设定','<textarea rows="3" maxlength="1200" placeholder="地点、人物关系、初始时间、叙事风格…">'+esc(f.note)+'</textarea>')}
        <div class="line"><button class="primary grow" type="submit">保存设置</button><button class="secondary" name="test" type="submit">保存并测试</button></div>
        <div class="space"></div>
        <details><summary>查看正文注入内容</summary><p>${esc(m.prompt||'暂无注入内容')}</p></details>
        <div class="space"></div>
        ${btn('undo','撤回最近一次世界更新','secondary full')}
        </form>`;
}

export function mount(host,context,demo=false){
    const root=host.attachShadow({mode:'open'});
    let open=demo,tab='chat',detail='',room='',god=false,reply='',hint='',lastPage='',identity='';
    let modelList=[],lookup=null,selection='',origin='',lifeStamp='';
    function clearModels(){
        lookup?.abort();lookup=null;modelList=[];
    }
    const ctl=createController(context,render,demo);
    const $=s=>root.querySelector(s);
    function nav(next=''){
        detail=next;hint='';render();
    }
    function lifeAction(command){
        const m=ctl.read();
        if(lifeStamp!==m.state.stamp){nav();return}
        const s=cityState(m.state.rows,m.state.time);
        const t=command.type;
        try{
            if(t==='travel')command.dest=s.map[selection]?.name;
            if(t==='order')command.name=s.catalog[selection]?.name;
            if(t==='product')command.food=origin==='food';
            if(t==='use'||t==='refund')command.id=selection;
            ctl.city(command);
            const next={transfer:'bank',income:'bank',travel:'map',place:'map',product:origin,order:'orders',use:'bag',refund:'orders',wait:detail};
            origin='';selection='';nav(next[t]);
        }catch(error){hint=error.message;render()}
    }
    function render(reset=false){
        const m=ctl.read(), {state,cfg}=m;
        const key=JSON.stringify([m.c.characterId,m.c.groupId,m.c.chatId]);
        if(reset||key!==identity){
            clearModels();detail=room=reply=hint=lastPage='';god=false;tab=cfg.phone?'chat':'world';identity=key;
        }
        if(!cfg.phone)tab='world';
        if(tab==='life'&&detail!=='settings'){
            if(lifeStamp!==state.stamp&&lifeStamp&&['travel','checkout','product','use','refund'].includes(detail)){
                detail='';origin='';selection='';hint='世界已更新，请重新选择';
            }
            lifeStamp=state.stamp;
        }
        const page=JSON.stringify([tab,detail,room,reply,open,god]);
        const same=page===lastPage;
        const old=$('.scroll');
        const pos=same&&old?old.scrollTop:0;
        const bottom=old&&old.scrollHeight-old.scrollTop-old.clientHeight<32;
        const fields=same?[...root.querySelectorAll('input,textarea,select')].map(e=>[e.name,e.value,e.checked,root.activeElement===e,e.selectionStart]):[];
        lastPage=page;
        const all=state.rows, visible=all.filter(r=>canSee(r)), unread=r=>r.by!==ME&&!m.db.seen.includes(r.id);
        const channels=visible.filter(isChat);
        const count=channels.filter(unread).length;
        const style='<style>'+css+'</style>';
        if(!open){
            root.innerHTML=style+btn('open',icon('phone',23)+(cfg.phone?badge(count):''),'fab','打开第二世界');
            return;
        }
        const mode=demo?'离线体验':cfg.enabled?'世界在线':'尚未启用';
        const top=`<div class="hero">${dusk()}<div class="top"><div class="line">${icon('world',18)} 第二世界</div><div class="line">${round('settings','settings','设置')}${demo?'':round('close','close','收起')}</div></div><div class="now">${clock(state.time)}</div><div class="sub">第 ${day(state.time)} 天　·　${mode}</div></div>`;
        const bar=`<nav>${Object.entries(tabs).filter(([k])=>cfg.phone||k==='world').map(([k,t])=>btn('tab:'+k,(k==='life'?lifeIcon('life'):icon(k))+t+(k==='chat'?badge(count):''),tab===k?'on':'',t)).join('')}</nav>`;
        const add=round('new','plus',tab==='chat'?'新建聊天':'发布');
        const run=btn('run',icon('play',14)+(m.busy?'推演中':'推进一轮'),'mini');
        let title=tabs[tab],body='',footer='';
        const list=new Map();
        for(const r of channels){
            const k=roomKey(r);
            const items=list.get(k)||[];
            items.push(r);list.delete(k);list.set(k,items);
        }
        const msgBox=(placeholder)=>`<form id="message" class="compose"><input name="text" autocomplete="off" maxlength="600" required placeholder="${placeholder}"><button class="primary" aria-label="发送">${icon('send',19)}</button></form>`;
        if(!m.valid){
            body=emptyTip('world','请先打开一个有正文的酒馆聊天。');
        }else if(detail==='settings'){
            title='世界设置';const chosen=fields.find(([n])=>n==='model')?.[1]??cfg.model;
            body=settings(m,chosen&&!modelList.includes(chosen)?[chosen,...modelList]:modelList);
        }else if(tab==='life'){
            ({title,body}=lifePage(state,detail,selection,origin,{esc,btn,field,emptyTip,pair}));
        }else if(detail==='room'){
            title=room;
            const msgs=list.get(room)||[];
            ctl.seen(msgs.map(r=>r.id));
            body=msgs.map(r=>`<div class="bubble ${r.by===ME?'mine':''}">${avatar(r.by)}<div><small>${esc(r.by)} · ${stamp(r,state)}${r.place?' · '+esc(r.place):''}</small><p>${esc(r.text)}</p></div></div>`).join('')||emptyTip('chat','还没有消息');
            if(msgs.length)footer=msgBox('发送消息…');
        }else if(detail==='new'||detail==='director'||detail==='reply'){
            title=detail==='director'?'导演干预':detail==='reply'?'发表评论':tab==='chat'?'发起聊天':tab==='moment'?'发朋友圈':'发布帖子';
            const target=visible.find(r=>r.id===reply);
            const extra=detail==='director'?'<p>写下幕后事件或人物行动，交给下一次副 API 推演。内容不直接注入正文。</p>':
                detail==='reply'?`<div class="card"><b>${esc(target?.by)}</b><p>${esc(target?.text)}</p></div>`:
                tab==='chat'?field('to','收件人','<input required placeholder="输入角色名，群聊用顿号分隔" maxlength="240">')+field('room','群名 · 私聊留空','<input maxlength="40">'):
                tab==='moment'?field('to','可见范围','<input placeholder="留空公开，或用顿号分隔姓名" maxlength="240">'):'<small>论坛帖子公开可见。</small>';
            body=`<form id="write">${extra}${field('text','内容','<textarea rows="5" maxlength="600" required placeholder="写点什么…"></textarea>')}<button class="primary full">${detail==='director'?'加入世界记录':'发送'}</button></form>`;
        }else if(tab==='chat'){
            body=[...list].reverse().map(([k,rows])=>{
                const r=rows.at(-1);
                return btn('room:'+k,avatar(k)+'<div class="grow">'+pair('<strong class="cut">'+esc(k)+'</strong>','<small>'+stamp(r,state)+'</small>')+pair('<span class="preview cut">'+esc((r.kind==='group'||r.by===ME?r.by+'：':'')+r.text)+'</span>',badge(rows.filter(unread).length))+'</div>','row',k);
            }).join('')||emptyTip('chat','这里会收到角色私信和群消息。点右上角 ＋ 就能主动联系角色。');
        }else if(postTypes.includes(tab)){
            body=visible.filter(r=>r.kind===tab).reverse().map(r=>{
                const children=visible.filter(x=>x.parent===r.id), likes=children.filter(x=>x.kind==='like'), comments=children.filter(x=>x.kind==='comment');
                return `<article class="card"><div class="line">${avatar(r.by)}<div><b>${esc(r.by)}</b><small>${stamp(r,state)} · ${r.to.includes('*')?'公开':'部分可见'}</small></div></div>
                    <p>${esc(r.text)}</p><div class="meta">${btn('like:'+r.id,icon('heart',17)+likes.length,likes.some(x=>x.by===ME)?'liked':'','点赞')}${btn('reply:'+r.id,icon('chat',17)+'评论 '+comments.length)}</div>
                    ${comments.length?'<div class="reply">'+comments.map(x=>'<p><b>'+esc(x.by)+'：</b>'+esc(x.text)+'</p>').join('')+'</div>':''}</article>`;
            }).join('')||emptyTip(tab,'暂时没人发布。点 ＋ 写下第一条动态吧。');
        }else{
            const rows=god?all:visible.filter(r=>!['npc','director'].includes(r.kind));
            body=`<div class="between"><small>第 ${state.turn} 轮 · ${rows.length} 条记录</small><div class="line">${btn('god',god?'退出上帝视角':'上帝视角','mini')}${god?btn('director','导演','mini'):''}</div></div><div class="space"></div>`+
                (rows.slice().reverse().map(r=>`<div class="card"><div class="line wrap"><span class="pill">${kinds[r.kind]}</span><b>${esc(r.by)}</b><small>${stamp(r,state)}</small></div><p>${esc(r.text)}</p>
                ${god?'<small>'+esc([r.rumor?'传闻':'',r.room,r.to.includes('*')?'公开':r.to.length?'知情 · '+r.to.join('、'):'仅本人',r.source].filter(Boolean).join(' / '))+'</small>':''}</div>`).join('')||emptyTip('world','推进一轮，看看故事之外发生了什么。'));
        }
        const header=detail?`<header>${round('back','back','返回')}<b class="cut">${esc(title)}</b>${demo?icon('world',18):round('close','close','收起')}</header>`:top;
        const tip=hint||m.status;
        const alert=tip?`<div class="notice"><span>${esc(tip)}</span>${m.busy?btn('cancel','取消'):btn('dismiss',icon('close',14),'','知道了')}</div>`:'';
        const toolbar=detail?'':`<div class="title"><h2>${title}</h2><div class="line">${cfg.enabled?run:btn('settings','配置副 API','mini')}${['world','life'].includes(tab)?'':add}</div></div>`;
        root.innerHTML=style+`<section class="phone ${demo?'demo':''}" aria-label="第二世界">${header}<div class="panel">${toolbar}${alert}<div class="scroll">${body}</div>${footer}</div>${detail?'':bar}</section>`;
        for(const [name,val,checked,focus,start] of fields){
            const el=$( '[name="'+name+'"]');
            if(!el)continue;
            el.value=val;el.checked=checked;
            if(focus){el.focus();if(start!=null)el.setSelectionRange(start,start)}
        }
        if($('#modelInfo')){
            const current=m.profileList.find(x=>x.id===$('[name=profile]').value);
            $('#modelInfo').textContent='配置默认模型 · '+(profileModel(current)||'未指定');
            $('[name=pick]').value=$('[name=model]').value;
        }
        updateTotal();
        const sc=$('.scroll');
        sc.scrollTop=detail==='room'&&(!same||bottom)?sc.scrollHeight:pos;
    }
    function updateTotal(){
        const input=$('#city [name=count]');
        if(!input)return;
        const s=ctl.read().state;
        const p=cityState(s.rows,s.time).catalog[selection];
        if(p)$('#city .primary').textContent='确认下单 · ¥'+money(p.cents*clamp(input.value,1,99)+(p.food?300:0));
    }
    async function discover(){
        const profile=ctl.read().profileList.find(x=>x.id===$('[name=profile]').value);
        if(!profile){hint='请先选择副 API 配置';render();return}
        lookup?.abort();
        const req=lookup=new AbortController();
        const timer=setTimeout(()=>req.abort(),25000);
        hint='正在拉取模型…';render();
        try{
            const ids=demo?['校园剧本 · 离线模拟']:await fetchModels(context(),profile,req.signal);
            if(lookup!==req||detail!=='settings')return;
            modelList=ids;
            hint='已拉取 '+ids.length+' 个模型，请在列表中选择';
        }catch{
            if(lookup!==req||detail!=='settings')return;
            hint='未取得模型列表。请检查连接，或直接输入模型 ID。';
        }finally{
            clearTimeout(timer);
            if(req===lookup){
                lookup=null;
                if(detail==='settings'){
                    render();

                }
            }
        }
    }
    root.addEventListener('change',e=>{
        if(e.target.name==='profile'){
            clearModels();hint='';
            $('[name=model]').value='';
            $('[name=pick]').innerHTML='<option value="">跟随连接配置</option>';
            render();

        }
        if(e.target.name==='pick')$('[name=model]').value=e.target.value;
    });
    root.addEventListener('input',e=>{
        if(e.target.name==='count')updateTotal();
        if(e.target.name==='model'){
            const pick=$('[name=pick]');
            pick.value=e.target.value;
            if(!e.target.value)pick.value='';
        }
    });
    root.addEventListener('click',e=>{
        const b=e.target.closest('[data-act]');
        if(!b)return;
        const a=b.dataset.act, arg=a.slice(a.indexOf(':')+1);
        hint='';
        if(a.startsWith('life:')){
            const [,next,...parts]=a.split(':');const value=parts.join(':');
            origin=detail;selection=value;nav(next);return;
        }
        if(a==='back'&&tab==='life'&&detail!=='settings'){
            const parent=origin;origin='';selection='';nav(parent);return;
        }
        if(a==='walk'||a==='taxi'){lifeAction({type:'travel',ride:a==='taxi'});return}
        if(a.startsWith('wait:')){lifeAction({type:'wait',minutes:Number(arg)});return}
        if(a==='models'){void discover();return}
        if(['back','close','settings'].includes(a))clearModels();
        if(a==='close'){open=false;god=false;nav();return}
        if(a==='open'){open=true;nav();return}
        if(a==='cancel'){ctl.cancel();render();return}
        if(a==='dismiss'){ctl.dismiss();render();return}
        if(a==='run'){void ctl.run();return}
        if(a==='undo'){
            if(confirm('撤回当前分支最近一次世界更新及依赖它的分支记录？不会更改酒馆正文。'))ctl.undo();
            return;
        }
        if(a==='god'){god=!god;render();return}
        if(a.startsWith('tab:')){tab=arg;god=false;nav();return}
        if(a.startsWith('room:')){room=arg;nav('room');return}
        if(a.startsWith('like:')){
            if(!ctl.read().state.rows.some(x=>x.parent===arg&&x.kind==='like'&&x.by===ME))ctl.act({kind:'like',text:'赞',parent:arg});
            return;
        }
        if(a.startsWith('reply:')){reply=arg;nav('reply');return}
        nav(a==='back'?'':a);
    });
    root.addEventListener('submit',e=>{
        e.preventDefault();
        const form=e.target, data=Object.fromEntries(new FormData(form)), m=ctl.read();
        const warn=text=>{hint=text;render()};
        hint='';
        if(form.id==='city'){lifeAction({...data,type:form.dataset.command});return}
        if(form.id==='config'){
            clearModels();
            const config={...data,model:data.model.trim()};
            delete config.pick;
            for(const field of form.querySelectorAll('[type=checkbox]'))config[field.name]=field.checked;
            for(const key of ['tokens','context','daily','every'])config[key]=Number(data[key]);
            if((config.enabled||e.submitter?.name==='test')&&!config.profile)return warn('请先选择副 API 配置');
            detail='';ctl.configure(config);
            if(e.submitter?.name==='test')void ctl.run(true);
            return;
        }
        const text=data.text.trim();
        if(!text)return warn('请先填写内容');
        const to=[...new Set((data.to||'').split(/[、，,]/).map(x=>x.trim()).filter(Boolean))];
        let item={text};
        if(detail==='director')item.kind='director';
        else if(detail==='reply')Object.assign(item,{kind:'comment',parent:reply});
        else if(detail==='room'){
            const prev=m.state.rows.findLast(r=>isChat(r)&&canSee(r)&&roomKey(r)===room);
            if(!prev)return warn('该对话已随分支切换');
            Object.assign(item,{kind:prev.kind,room:prev.room,to:prev.kind==='group'?[...new Set([...prev.to,prev.by,ME])]:[room]});
        }else if(tab==='chat'){
            if(!to.length||to.some(x=>[ME,m.c.name1,'*'].includes(x)||x.length>36))return warn('请填写有效的其他角色名');
            const group=data.room.trim();
            if(!group&&to.length>1)return warn('请给群聊起个名字');
            item={kind:group?'group':'dm',text,to:group?[...to,ME]:to,room:group};
        }else item={kind:tab,text,to:to.length?to:['*']};
        if(isChat(item)){room=roomKey({...item,by:ME});detail='room'}
        else detail='';
        form.reset();
        try{ctl.act(item);if(detail==='room')$('.scroll').scrollTop=$('.scroll').scrollHeight}
        catch{warn('当前操作未保存，请检查可见范围或原帖')}
    });
    host.addEventListener('keydown',e=>{
        e.stopPropagation();
        if(e.key==='Escape'&&!demo){open=false;god=false;nav()}
    });
    ctl.bind();
    render();
    return ctl;
}
