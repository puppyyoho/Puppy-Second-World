// All monetary values are integer cents of fictional currency.
export const money=cents=>(cents/100).toFixed(2);
export const places=[
    ['住处',18,24],['一食堂',47,19],['老站台',78,27],['市集',32,53],
    ['河畔公园',70,60],['图书馆',17,81],['咖啡馆',53,84]
].map(([name,x,y])=>({name,x,y}));
export const goods=[
    ['晴雨两用伞',3900,'☂','青石杂货店',160],['胶片相机',29900,'📷','光影照相馆',360],
    ['手写明信片',600,'💌','橘子文具社',90],['满天星花束',6800,'💐','街角花房',45],
    ['草莓蛋糕',3200,'🍰','甜点研究所',26],['招牌牛肉面',1980,'🍜','巷口面馆',24],
    ['冰美式',1350,'☕','桥下咖啡',16],['照烧鸡腿饭',2590,'🍱','深夜食堂',30]
].map(([name,cents,icon,store,eta],i)=>({name,cents,icon,store,eta,food:i>=4}));
const start=100000;
function check(ok,msg){if(!ok)throw Error(msg)}
function label(v,n=32){
    const s=typeof v==='string'?v.trim():'';
    check(s&&s.length<=n&&s!=='*','请填写有效的名称');
    return s;
}
export function amount(value){
    const s=String(value).trim();
    check(/^\d{1,7}(?:\.\d{1,2})?$/.test(s),'金额须为正数，最多两位小数');
    const n=Math.round(Number(s)*100);
    check(n>0,'金额须大于零');
    return n;
}
export function cityState(rows,time){
    const map=[...places], catalog=[...goods],ledger=[],orders=[],bag=[];
    let balance=start,location=map[0];
    for(const r of rows){
        const a=r.local;
        if(!a)continue;
        if(a.type==='place')map.push(a.place);
        if(a.type==='product')catalog.push(a.product);
        if(a.type==='travel')location=map.find(v=>v.name===a.dest)||location;
        if(a.cents){
            balance+=a.cents;
            ledger.push({...r,balance});
        }
        if(a.type==='order')orders.push({id:r.id,...a,created:r.time});
        if(['refund','deliver','use'].includes(a.type)){
            const item=orders.find(o=>o.id===a.id);
            if(item)item[a.type]=true;
        }
    }
    for(const o of orders)if(o.deliver&&!o.use&&o.recipient==='我')bag.push(o);
    return {map,catalog,ledger,balance,location,orders,bag,time};
}
export function route(a,b,ride=false){
    const distance=Math.round(Math.hypot(a.x-b.x,a.y-b.y)*28);
    return {distance,minutes:Math.max(1,Math.ceil(distance/(ride?350:75)))+(ride?3:0),
        fare:ride?800+Math.ceil(distance/500)*100:0};
}
function event(local,text,to=[]){
    return {kind:'event',by:'我',to,text,local,source:'生活记录'};
}
// The model has no way to submit a ledger entry. Every command is validated here.
export function cityCommand(state,input,player){
    const {map,catalog,location,balance,orders,bag,time}=cityState(state.rows,state.time);
    const type=input.type;
    let minutes=0,row;
    const npc=name=>{
        const s=label(name);
        check(s!=='我'&&s!==player,'请填写另一位角色的姓名');
        return s;
    };
    if(type==='place'){
        const name=label(input.name,14);
        check(!map.some(p=>p.name===name),'这个地点已存在');
        const x=Number(input.x),y=Number(input.y);
        check([x,y].every(v=>Number.isInteger(v)&&v>=6&&v<=94),'坐标范围为 6 至 94');
        check(!map.some(p=>Math.hypot(p.x-x,p.y-y)<9),'这里已有地点，请稍微移开');
        row=event({type,place:{name,x,y}},'在地图上标记了'+name);
    }else if(type==='travel'){
        const dest=map.find(p=>p.name===input.dest);
        check(dest&&dest!==location,'请选择其他目的地');
        const trip=route(location,dest,input.ride);
        minutes=trip.minutes;
        row=event({type,dest:dest.name,cents:-trip.fare},'从'+location.name+(input.ride?'打车':'步行')+'前往'+dest.name+'，用时'+minutes+'分钟，已到达。');
    }else if(type==='wait'){
        minutes=Number(input.minutes);
        check(Number.isInteger(minutes)&&minutes>0&&minutes<=10080,'请选择有效时长');
        row=event({type},'等待了'+minutes+'分钟');
    }else if(type==='income'||type==='transfer'){
        const cents=amount(input.amount);
        const note=String(input.note||'').trim().slice(0,48);
        const who=type==='transfer'?npc(input.who):'';
        row=event({type,cents:who?-cents:cents,who},(who?'向'+who+'转账':'记入收入')+' ¥'+money(cents)+(note?' · '+note:''),who?[who]:[]);
    }else if(type==='product'){
        const name=label(input.name);
        const eta=Number(input.eta);
        check(!catalog.some(p=>p.name===name),'商品已存在');
        check(Number.isInteger(eta)&&eta>=1&&eta<=10080,'配送时间须为 1 至 10080 分钟');
        const product={name,eta,cents:amount(input.amount),store:label(input.store),food:!!input.food,icon:input.food?'🥡':'📦'};
        row=event({type,product},product.store+'上架了'+name);
    }else if(type==='order'){
        const product=catalog.find(p=>p.name===input.name);
        const dest=map.find(p=>p.name===input.dest);
        check(product&&dest,'商品或地址不存在，请重新选择');
        const recipient=!input.who?.trim()||input.who.trim()===player||input.who.trim()==='我'?'我':npc(input.who);
        const count=Number(input.count);
        check(Number.isInteger(count)&&count>0&&count<=99,'数量须为 1 至 99');
        const fee=product.food?300:0;
        const total=product.cents*count+fee;
        row=event({type,product,count,recipient,dest:dest.name,due:time+product.eta,cents:-total,fee},
            '下单'+product.name+' × '+count+'，收件人 '+recipient+'，送至'+dest.name+'，实付 ¥'+money(total));
    }else if(type==='refund'){
        const o=orders.find(x=>x.id===input.id);
        check(o&&!o.refund&&!o.deliver&&o.due>time,'该订单已不能取消');
        row=event({type,id:o.id,cents:-o.cents},'取消订单 · '+o.product.name+'，款项已退回');
    }else if(type==='use'){
        const o=bag.find(x=>x.id===input.id);
        check(o,'物品已不在背包中');
        const who=input.who?.trim()?npc(input.who):'';
        row=event({type,id:o.id},(who?'赠给'+who+'：':'使用了')+o.product.name+' × '+o.count,who?[who]:[]);
    }else throw Error('未知操作');
    check(balance+(row.local.cents||0)>=0,'余额不足，未扣款');
    return {row,minutes};
}
export function arrivals(state,until){
    return cityState(state.rows,state.time).orders.filter(o=>!o.deliver&&!o.refund&&o.due<=until)
        .sort((a,b)=>a.due-b.due).map(o=>({
            kind:'event',by:o.product.store,to:o.recipient==='我'?['我']:['我',o.recipient],
            text:o.product.name+' × '+o.count+' 已送到'+o.dest+'，收件人：'+o.recipient+'。',
            source:'配送通知',local:{type:'deliver',id:o.id}
        }));
}
export function citySummary(state){
    if(!state.rows.some(r=>r.local))return undefined;
    const s=cityState(state.rows,state.time);
    return {位置:s.location.name,虚拟余额:money(s.balance),地图:s.map.map(x=>x.name).slice(-32),
        在途:s.orders.filter(o=>!o.deliver&&!o.refund).slice(-8).map(o=>[o.product.name,o.recipient,o.dest,o.due-s.time]),
        背包:s.bag.slice(-12).map(o=>[o.product.name,o.count])};
}
