import {defaults,empty,clean,clamp,normalize,snapshot,commit,injection,buildRequest,parseResult} from './core.js';

import {cityCommand} from './city.js';
import {uid} from './core.js';
const KEY='puppySecondWorld';
export function createController(context,render,demo=false){
    let task=null, timer, status='', generation=false, pending=false;
    const identity=c=>JSON.stringify([c.groupId,c.characterId,c.chatId]);
    function read(){
        const c=context(), db=c.chatMetadata[KEY]??empty();
        const cfg={...defaults,...db.config};
        const state=snapshot(db,c.chat), speaker=c.groupId?'':c.name2;
        const date=new Date().toLocaleDateString('sv-SE');
        const account=c.extensionSettings[KEY]||{};
        return {c,db,cfg,state,profileList:c.extensionSettings.connectionManager?.profiles||[],
            valid:!!c.chatId&&!!c.chat.length,busy:!!task,status,demo,date,count:account.date===date?account.count:0,
            prompt:cfg.inject&&cfg.enabled?injection(state,speaker):''};
    }
    function inject(){
        const m=read();
        m.c.setExtensionPrompt(KEY,m.valid?m.prompt:'',1,1,false,0);
    }
    function save(m){
        if(!m.valid)return;
        m.c.chatMetadata[KEY]=m.db;
        m.c.saveMetadataDebounced();
        inject();
    }
    function cancel(){
        clearTimeout(timer);
        if(task)task.abort();
        task=null;
        pending=false;
        status='';
    }
    function schedule(){
        clearTimeout(timer);
        timer=setTimeout(()=>{void run()},900);
    }
    function configure(config){
        cancel();
        const m=read();
        if(!m.valid)return;
        m.db.config={...m.cfg,...config};
        save(m);
        status='设置已保存';
        render();
    }
    function act(item){
        const m=read();
        if(!m.valid)return;
        const rows=normalize({items:[item]},m.state.rows,m.c.name1,true);
        if(!rows.length)return;
        cancel();
        commit(m.db,m.state,rows,'player');
        save(m);
        if(m.cfg.enabled&&m.cfg.autoReply&&item.kind!=='like')schedule();
        render();
    }
    function city(input){
        const m=read();
        if(!m.valid)throw Error('请先打开聊天');
        const {row,minutes}=cityCommand(m.state,input,m.c.name1);
        cancel();
        const node=commit(m.db,m.state,[{...row,id:uid()}],'city',minutes);
        save(m);
        status=node.rows.length>1?'已送达 '+(node.rows.length-1)+' 笔订单':row.text;
    }
    function seen(ids){
        const m=read();
        if(!m.valid||!ids.some(id=>!m.db.seen.includes(id)))return;
        m.db.seen=[...new Set([...m.db.seen,...ids])].slice(-3000);
        save(m);
    }
    function undo(){
        cancel();
        const m=read(), last=m.state.batches.at(-1);
        if(!last)return;
        const drop=new Set([last.id]);
        m.db.batches=m.db.batches.filter(b=>{
            if(drop.has(b.parent))drop.add(b.id);
            return !drop.has(b.id);
        });
        save(m);
        status='已撤回最近一次世界更新';
        render(true);
    }
    async function run(test=false){
        clearTimeout(timer);
        if(task)return;
        const m=read(), {cfg,c,state}=m;
        const fail=s=>{status=s;render()};
        if(!m.valid)return fail('请先打开有正文的聊天');
        if(!test&&!cfg.enabled)return fail('请先在设置中启用当前聊天');
        if(!m.profileList.some(p=>p.id===cfg.profile))return fail('请先选择并保存副 API 连接配置');
        if(!c.ConnectionManagerRequestService?.sendRequest)return fail('请检查酒馆版本与连接管理器');
        if(m.count>=cfg.daily&&!demo)return fail('已达到今日请求上限');
        if(generation&&!test){pending=true;return fail('等待正文生成结束')}
        const ctrl=task=new AbortController();
        const timeout=setTimeout(()=>ctrl.abort(),90000);
        status=test?'测试连接中…':'世界推演中…';
        c.extensionSettings[KEY]={date:m.date,count:m.count+1};
        c.saveSettingsDebounced();
        render();
        try{
            const messages=test?[{role:'user',content:'仅返回以下 JSON 对象，不要解释或添加 Markdown：{"minutes":0,"items":[]}'}]:buildRequest(c,state,cfg);
            const result=await c.ConnectionManagerRequestService.sendRequest(cfg.profile,messages,cfg.tokens,
                {stream:false,signal:ctrl.signal,extractData:true,includePreset:false},cfg.model?.trim()?{model:cfg.model.trim()}:{});
            if(task!==ctrl)return;
            if(ctrl.signal.aborted)throw Error('请求超时');
            const now=read();
            if(identity(c)!==identity(now.c)||now.state.stamp!==state.stamp||generation){
                status='剧情已改变，已忽略旧结果';
                return;
            }
            const data=parseResult(result);
            if(test){
                if(data.items.length)throw Error('副 API 没有按要求返回空的 items 数组，请检查副模型配置。');
                status='连接成功，JSON 格式检查通过';
                return;
            }
            const rows=normalize(data,state.rows,c.name1);
            commit(now.db,now.state,rows,'ai',clamp(data.minutes,0,10080,5));
            save(now);
            status=rows.length?'已更新世界记录':'这一轮风平浪静';
        }catch(err){
            if(task===ctrl)status=ctrl.signal.aborted?'请求超时，未写入世界':(
                /^(副 API|没有可用)/.test(err?.message)?clean(err.message,100):'请求失败，请检查配置、密钥和网络');
        }finally{
            clearTimeout(timeout);
            if(task===ctrl){task=null;render()}
        }
    }
    function refresh(reset=false){
        cancel();
        if(reset)generation=false;
        inject();
        render(reset);
    }
    function bind(){
        const c=context();
        const on=(name,fn)=>{if(c.eventTypes[name])c.eventSource.on(c.eventTypes[name],fn)};
        on('CHAT_CHANGED',()=>refresh(true));
        for(const key of ['MESSAGE_SWIPED','MESSAGE_SWIPE_DELETED','MESSAGE_DELETED','MESSAGE_UPDATED','MESSAGE_EDITED','MESSAGE_SENT']){
            on(key,()=>refresh());
        }
        on('GENERATION_STARTED',(type,opts,dry)=>{
            if(dry||['quiet','impersonate'].includes(type))return;
            generation=true;
            if(task)cancel();
            inject();
        });
        on('GENERATION_AFTER_COMMANDS',inject);
        on('GENERATION_STOPPED',()=>{generation=false;refresh()});
        on('MESSAGE_RECEIVED',()=>{
            const {cfg,state,c,valid}=read();
            if(!valid||!cfg.enabled||!cfg.every||c.chat.at(-1)?.is_system)return;
            const start=state.batches.findLast(b=>b.kind==='ai')?.depth??0;
            if(c.chat.slice(start).filter(m=>!m.is_user&&!m.is_system).length>=cfg.every)schedule();
        });
        on('GENERATION_ENDED',()=>{
            generation=false;
            if(pending){pending=false;schedule()}
            inject();
            render();
        });
        inject();
    }
    return {read,configure,run,act,city,undo,seen,refresh,bind,cancel,dismiss(){if(!task)status=''}};
}
