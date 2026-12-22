import {money,cityState,route} from './city.js';
import {clock,day,canSee} from './core.js';

const lifeNames={map:'地图',bank:'银行',shop:'商城',food:'外卖',orders:'订单',bag:'背包',
    place:'标记新地点',product:'添加商品',checkout:'确认订单',transfer:'转账',income:'记录收入',use:'使用或赠送',travel:'选择路线',refund:'取消订单'};
const lifeIcons={
    life:'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
    map:'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15',
    bank:'M2 9l10-6 10 6H2zm3 3v6m5-6v6m4-6v6m5-6v6M3 21h18',
    shop:'M5 8h14l2 13H3zm4 2V6a3 3 0 0 1 6 0v4',
    food:'M2 12h20q-1 8-10 8T2 12zm6 9h8M8 8c-3-3 3-3 0-6m5 6c-3-3 3-3 0-6M17 12l5-8',
    orders:'M5 3h14v18l-3-2-4 2-4-2-3 2zM9 8h6m-6 4h6m-6 4h3',
    bag:'M4 20V9a8 6 0 0 1 16 0v11q0 1-2 1H6q-2 0-2-1zM8 20v-7h8v7M9 8h6'
};
export const lifeIcon=(k,n=22)=>`<svg width="${n}" height="${n}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="${lifeIcons[k]}"/></svg>`;
const dateTime=t=>'第 '+day(t)+' 天 '+clock(t);
const prices=(o)=>'¥'+money(-o.cents);
export function lifePage(state,page,selection,origin,ui){
    const {esc,btn,field,emptyTip,pair}=ui;
    const city=cityState(state.rows,state.time);
    const {catalog,location,map,orders,ledger,bag,time,balance}=city;
    const activeOrders=orders.filter(o=>!o.deliver&&!o.refund);
    const go=(dest,text,cls='mini',v='')=>btn('life:'+dest+':'+v,text,cls);
    const panel=html=>'<div class="card">'+html+'</div>';
    const form=(type,html,submit)=>`<form id="city" data-command="${type}">${html}<button class="primary full">${submit}</button></form>`;
    const basic=(name,title,attrs='')=>field(name,title,'<input '+attrs+'>');
    const amountBox=basic('amount','虚拟金额（元）','required type="number" step="0.01" min="0.01" max="9999999.99" placeholder="0.00"');
    const who=basic('who','收件人 · 留空为自己','maxlength="32" placeholder="输入角色名"');
    const wait=n=>btn('wait:'+n,'等 '+n+' 分钟','mini');
    const wallet=`<div class="wallet"><small>虚拟账户余额 · CNY</small><strong>¥ ${money(balance)}</strong><div class="between"><span>${esc(location.name)}</span><span>${dateTime(time)}</span></div></div>`;
    const out=html=>({title:lifeNames[page]||'生活',body:html});
    const orderCard=o=>{
        const status=o.refund?'已退款':o.deliver?'已送达':o.due-time<=10?'即将送达':'配送中';
        const pending=!o.refund&&!o.deliver;
        return panel(pair('<b>'+esc(o.product.store)+'</b>','<span class="pill">'+status+'</span>')+
            '<p>'+esc(o.product.name)+' × '+o.count+'　'+prices(o)+'</p><small>'+esc(o.recipient)+' · '+esc(o.dest)+'<br>下单于 '+dateTime(o.created)+'</small>'+
            (pending?'<small>预计 '+dateTime(o.due)+' 送达</small><div class="space"></div>'+pair(go('refund','取消订单','secondary',o.id),wait(o.due-time)):''));
    };
    if(!page){
        const apps=['map','bank','shop','food','orders','bag'].map(k=>go(k,'<span class="tile '+k+'">'+lifeIcon(k,24)+'</span>'+lifeNames[k],'app')).join('');
        return out(wallet+'<div class="appgrid">'+apps+'</div>'+
            pair('<b>配送中 · '+activeOrders.length+'</b>',go('orders','全部订单'))+
            (activeOrders.length?orderCard(activeOrders[0]):'<small class="quiet">暂无在途订单。给自己或角色挑份礼物吧。</small>')+
            pair('<small>仅推进剧情时间</small>',wait(30)));
    }
    if(page==='map'){
        const latest=new Map();
        for(const r of state.rows){
            if(!r.place||r.rumor||r.by==='我'||!canSee(r)||time-r.time>1440)continue;
            latest.delete(r.by);latest.set(r.by,r);
        }
        const reports=[...latest.values()].reverse().slice(0,8).map(r=>{
            const i=map.findIndex(p=>p.name===r.place);
            return pair('<small>'+esc(r.by)+' · '+esc(r.place)+' · '+clock(r.time)+'</small>',
                i<0?go('place','标在地图','mini',r.place):map[i]===location?'<small>同一地点</small>':go('travel','路线','mini',i));
        }).join('');
        const markers=map.map((p,i)=>`<button type="button" aria-label="前往${esc(p.name)}" data-act="life:travel:${i}" class="pin ${p===location?'here':''}" style="left:${Number(p.x)}%;top:${Number(p.y)}%">${i+1}</button>`).join('');
        return out(pair('<b>当前位置 · '+esc(location.name)+'</b>',go('place','＋ 地点'))+
            `<div class="mapview"><svg viewBox="0 0 300 190" preserveAspectRatio="none"><rect width="300" height="190" fill="#e4e4f1"/><path d="M0 22h80v42H0zM189 86h83v67h-83zM103 148h39v42h-39z" fill="#bedfcf"/>
            <path d="M178 -10Q142 54 166 85T165 200" stroke="#9ecfe7" stroke-width="18" fill="none"/>
            <path d="M0 66L310 85M10 115L300 121M0 175L300 151M81 0L99 191M206 0L180 190M260 0L275 190M20 0L40 190M0 26L300 45M5 180L242 0" stroke="#fff" stroke-width="5"/></svg>${markers}</div>`+
            (reports?panel('<b>最近分享的位置</b><small>24 小时内的记录，可能已离开。</small>'+reports):'')+
            map.map((p,i)=>go('travel','<span class="pill">'+(i+1)+'</span><strong class="grow">'+esc(p.name)+'</strong><small>'+(p===location?'当前':route(location,p).distance+' m · 步行 '+route(location,p).minutes+' 分')+'</small>','row',i)).join(''));
    }
    if(page==='place')return out(form('place',basic('name','地点名称','required maxlength="14" value="'+esc(selection)+'"')+
        '<small>从左到右、从上到下各为 0 至 100。可标记剧情里的新地点。</small>'+
        '<div class="line">'+basic('x','横坐标','type="number" required min="6" max="94" value="85"')+basic('y','纵坐标','type="number" required min="6" max="94" value="85"')+'</div>','加入地图'));
    if(page==='travel'){
        const dest=map[selection];
        if(!dest||dest===location)return out(emptyTip('world','已在这里，或地点已随存档改变。'));
        const walk=route(location,dest),taxi=route(location,dest,true);
        const preview=`<svg viewBox="0 0 100 55" width="100%" role="img" aria-label="直线距离示意" style="border-radius:16px;background:#eceaf8">
            <defs><pattern id="blocks" width="16" height="12" patternUnits="userSpaceOnUse"><path d="M0 0H16V12H0Z" fill="none" stroke="white" stroke-width="2"/></pattern></defs>
            <rect width="100" height="55" fill="url(#blocks)"/>
            <path d="M${Number(location.x)} ${location.y*.55}L${Number(dest.x)} ${dest.y*.55}" stroke="#56449a" stroke-width="1.2" stroke-dasharray="2 1"/>
            <circle cx="${Number(location.x)}" cy="${location.y*.55}" r="2" fill="#dc5675"/>
            <circle cx="${Number(dest.x)}" cy="${dest.y*.55}" r="2" fill="#56449a"/>
        </svg>`;
        return out(preview+panel('<b>'+esc(location.name)+' → '+esc(dest.name)+'</b><p>'+walk.distance+' 米</p><small>出发后会立即推进剧情时间，并结算途中送达的订单。</small>')+
            btn('walk','步行 · '+walk.minutes+' 分钟 · 免费','secondary full')+'<div class="space"></div>'+btn('taxi','打车 · '+taxi.minutes+' 分钟 · ¥'+money(taxi.fare),'primary full'));
    }
    if(page==='bank'){
        return out(wallet+'<div class="line">'+go('transfer','向角色转账','primary grow')+go('income','＋ 收入','secondary grow')+'</div><div class="space"></div><b>账户明细</b>'+
            ledger.slice().reverse().map(r=>'<div class="row"><div class="grow">'+esc(r.text)+'<small>'+dateTime(r.time)+' · 余额 '+money(r.balance)+'</small></div><b class="'+(r.local.cents>0?'plus':'')+'">'+(r.local.cents>0?'+':'')+money(r.local.cents)+'</b></div>').join('')+
            pair('<small>初始虚拟余额</small>','<small>+1000.00</small>'));
    }
    if(page==='income'||page==='transfer')return out(form(page,'<small>仅更改本局的虚拟账户。当前余额 ¥'+money(balance)+'</small>'+
        (page==='transfer'?basic('who','收款角色','required maxlength="32"'):'')+amountBox+basic('note','备注','maxlength="48" placeholder="例如生活费、房租"'),page==='income'?'确认入账':'确认转账'));
    if(page==='food'||page==='shop'){
        return out(pair('<small>'+(page==='food'?'每单配送费 ¥3.00':'全场免运费')+'</small>',go('product','＋ 自定义商品'))+
            catalog.map((p,i)=>p.food!==(page==='food')?'':`<div class="row"><div class="product">${esc(p.icon)}</div><div class="grow"><b>${esc(p.name)}</b><small>${esc(p.store)} · ${p.eta} 分</small><strong>¥${money(p.cents)}</strong></div>${go('checkout','选购','mini',i)}</div>`).join(''));
    }
    if(page==='product')return out(form('product',basic('store','店铺','required maxlength="32"')+basic('name',origin==='food'?'餐品':'商品','required maxlength="32"')+
        amountBox+basic('eta','配送分钟数','required min="1" max="10080" type="number" value="30"'),'确认上架'));
    if(page==='checkout'){
        const p=catalog[selection];
        if(!p)return out(emptyTip('world','商品已随存档改变'));
        return out(form('order',panel('<b>'+esc(p.name)+' · ¥'+money(p.cents)+'</b><small>预计 '+dateTime(time+p.eta)+' 送达，配送费 ¥'+money(p.food?300:0)+'</small>')+
            basic('count','数量','type="number" min="1" max="99" value="1" required')+who+
            field('dest','送达地点','<select>'+map.map(x=>'<option '+(x===location?'selected':'')+'>'+esc(x.name)+'</option>').join('')+'</select>')+
            '<small>可用余额 ¥'+money(balance)+'</small><div class="space"></div>','确认下单 · ¥'+money(p.cents+(p.food?300:0))));
    }
    if(page==='orders')return out(orders.slice().reverse().map(orderCard).join('')||emptyTip('forum','还没有订单'));
    if(page==='refund'){
        const o=orders.find(x=>x.id===selection);
        return out(o?form('refund',panel('取消 '+esc(o.product.name)+' 的订单？将退回 '+prices(o)),'确认取消并退款'):'订单已变更');
    }
    if(page==='bag')return out(bag.map(o=>panel(pair('<b>'+esc(o.product.name)+' × '+o.count+'</b>',go('use','使用 / 赠送','mini',o.id))+'<small>送达地点 · '+esc(o.dest)+'</small>')).join('')||emptyTip('forum','自己下单并收到的物品会出现在这里。'));
    if(page==='use'){
        const o=bag.find(x=>x.id===selection);
        return out(o?form('use',panel(esc(o.product.name)+' × '+o.count)+basic('who','赠送给 · 留空自己使用','maxlength="32"'),'确认使用整份物品'):'物品已变更');
    }
    return out('');
}
