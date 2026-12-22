import {mount} from './ui.js';
import {empty,commit,snapshot,normalize,ME} from './core.js';

const db=empty();
Object.assign(db.config,{enabled:true,profile:'local',every:0,autoReply:false});
const chat=[{name:'我',is_user:true,mes:'我转身离开了食堂。'},{name:'林晚晴',mes:'她站在原地，一直没有追出来。'}];
function seed(items,minutes){
    const s=snapshot(db,chat);
    commit(db,s,normalize({items},s.rows,ME),'ai',minutes);
}
seed([
    {kind:'event',by:'周宇',to:['陈曦','我','林晚晴'],text:'在食堂听见了争执的最后几句话。',source:'目击'},
    {kind:'dm',by:'林晚晴',to:['陈曦'],text:'其实我只是想问他，毕业后还回不回来。'},
    {kind:'moment',by:'林晚晴',to:['*'],text:'今天的晚霞好漂亮。可惜地铁开得太快了。'},
    {kind:'group',room:'摄影社',by:'周宇',to:['我','陈曦','周宇'],place:'图书馆',text:'明天六点，老站台集合，记得带相机。'},
    {kind:'dm',by:'林晚晴',to:['我'],text:'你的耳机还在我包里。'}
],0);
const post=db.batches[0].rows[2].id;
seed([
    {kind:'comment',by:'陈曦',parent:post,text:'下一站等我，一起去吃冰。'},
    {kind:'forum',by:'匿名同学',to:['*'],text:'中午在一食堂吵架的那两位，听说已经分手了？',rumor:true,source:'宿舍群转述'},
    {kind:'dm',by:'陈曦',to:['我'],text:'她走的时候好像在等你。'},
    {kind:'npc',by:'苏雨桐',to:[],text:'听到分手的传言，几次点开对话框又关掉。'}
],6);
db.seen=db.batches[0].rows.map(r=>r.id);
seed([{kind:'dm',by:'苏雨桐',to:['我'],text:'听说你心情不太好。要去河边走走吗？'}],4);
const sample={chat,chatId:'demo',name1:ME,name2:'林晚晴',chatMetadata:{puppySecondWorld:db},
    setExtensionPrompt(){},saveMetadataDebounced(){},saveSettingsDebounced(){},
    extensionSettings:{connectionManager:{profiles:[{name:'本地剧本 · 食堂之后',id:'local'}]}},
    eventTypes:{},eventSource:{on(){}},ConnectionManagerRequestService:{async sendRequest(id,messages){
        await new Promise(resolve=>setTimeout(resolve,480));
        if(messages.length===1)return {content:'{"minutes":0,"items":[]}'};
        const s=snapshot(db,chat), last=s.rows.at(-1);
        const scenes=[
            [{kind:'dm',by:'周宇',to:['我'],text:'你看论坛了吗？大家好像误会了。'},{kind:'event',by:'周宇',to:['陈曦'],text:'给陈曦发了论坛截图。',source:'匿名帖'}],
            [{kind:'comment',parent:db.batches[1].rows[1].id,by:'周宇',text:'别乱猜了，没人说他们分手了。'},{kind:'moment',by:'陈曦',to:['我'],text:'有些话，还是当面说清楚比较好。'}],
            [{kind:'group',room:'摄影社',by:'陈曦',to:['我','周宇','陈曦'],text:'今晚有人要去老站台吗？我正好也在。'},{kind:'dm',by:'林晚晴',to:['我'],place:'老站台',text:'我在老站台的长椅这边。你想过来聊聊吗？'}]
        ];
        let items=scenes[s.turn-3]||[];
        if(last?.by===ME&&last.kind==='dm')items=[{kind:'dm',by:last.to[0],to:[ME],text:'我看到消息了。见面说，好吗？'}];
        if(last?.by===ME&&['moment','forum'].includes(last.kind))items=[{kind:'comment',by:'陈曦',parent:last.id,text:'看到了，晚点再跟你聊。'}];
        return {content:JSON.stringify({minutes:8,items})};
    }}};
mount(document.getElementById('device'),()=>sample,true);
