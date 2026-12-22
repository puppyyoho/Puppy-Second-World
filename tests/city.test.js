import test from 'node:test';
import assert from 'node:assert/strict';
import {cityCommand,cityState,citySummary,amount} from '../city.js';
import {commit,empty,snapshot,uid,normalize,injection} from '../core.js';
import {fetchModels,modelIds} from '../models.js';
function fixture(){
    const db=empty(),chat=[{name:'夕',mes:'要吃点什么？'}];
    const state=()=>snapshot(db,chat);
    const read=()=>cityState(state().rows,state().time);
    const send=input=>{
        const s=state(),{row,minutes}=cityCommand(s,input,'玩家');
        return commit(db,s,[{...row,id:uid()}],'city',minutes);
    };
    const order=(who='')=>send({type:'order',name:'招牌牛肉面',count:2,dest:'老站台',who});
    return {read,send,order,state,chat,advance:n=>commit(db,state(),[],'ai',n)};
}
test('fractional amounts, overdraft and malformed amounts',()=>{
    const {send,read}=fixture();
    for(const invalid of ['-1','1.001','0','Infinity','0xFF','1e3',''])assert.throws(()=>amount(invalid));
    send({type:'income',amount:'0.10'});
    send({type:'transfer',who:'夕',amount:'0.20'});
    assert.equal(read().balance,99990);
    assert.throws(()=>send({type:'transfer',who:'夕',amount:'1000'}));
    assert.equal(read().ledger.length,2);
});
test('travel and API elapsed time settle an order exactly once, then gift it',()=>{
    const {order,send,read,state,advance}=fixture();
    order();
    assert.equal(read().balance,95740);
    send({type:'travel',dest:'老站台'});
    assert.equal(read().location.name,'老站台');assert.equal(read().bag.length,0);
    advance(1);advance(10);
    assert.equal(read().bag.length,1);
    assert.equal(state().rows.filter(x=>x.local?.type==='deliver').length,1);
    const id=read().orders[0].id;
    assert.throws(()=>send({type:'refund',id}));
    send({type:'use',who:'夕',id});
    assert.match(injection(state(),'夕'),/赠给夕/);
    assert.throws(()=>send({type:'use',id}));
});
test('order for NPC, privacy, no personal inventory, rollback',()=>{
    const {order,read,state,advance,chat}=fixture();
    order('夕');assert.doesNotMatch(injection(state(),'夕'),/下单/);
    advance(30);
    assert.equal(read().bag.length,0);assert.match(injection(state(),'夕'),/已送到/);
    assert.doesNotMatch(injection(state(),'甲'),/已送到/);
    chat[0].swipe_id=1;
    assert.equal(read().balance,100000);assert.equal(read().orders.length,0);
    chat[0].swipe_id=0;assert.equal(read().balance,95740);
});
test('refund prevents delivery and cannot be duplicated',()=>{
    const {order,read,send,advance}=fixture();
    order();const id=read().orders[0].id;send({type:'refund',id});
    assert.throws(()=>send({type:'refund',id}));advance(60);
    assert.equal(read().balance,100000);assert.equal(read().bag.length,0);
});
test('manual places, custom products, taxi fare and summary',()=>{
    const {send,state,read}=fixture();
    send({type:'place',name:'码头',x:85,y:85});
    send({type:'product',name:'夜航船票',amount:'5.25',store:'渡口',eta:5});
    send({type:'order',name:'夜航船票',count:1,dest:'码头'});
    send({type:'travel',dest:'码头',ride:true});
    assert.ok(read().balance<99475);
    assert.deepEqual(citySummary(state()).背包,[['夜航船票',1]]);
});
test('AI cannot create money or alter inventory',()=>{
    const rows=normalize({items:[{kind:'event',by:'夕',text:'钱到账了',local:{type:'income',cents:900}}]},[],'玩家');
    assert.equal(cityState(rows,10).balance,100000);
});
test('model discovery normalizes several provider formats',()=>{
    assert.deepEqual(modelIds({data:{data:[{id:'b'},'a','b',null,{}]}}),['a','b']);
    assert.deepEqual(modelIds({models:[{name:'ollama'}]}),['ollama']);
});
test('discovery for custom profile sends only status data to local backend',async t=>{
    let url,body;
    t.mock.method(globalThis,'fetch',async(u,o)=>{
        url=u;body=JSON.parse(o.body);
        return {ok:true,json:async()=>({data:[{id:'side-1'}]})};
    });
    const c={CONNECT_API_MAP:{custom:{selected:'openai',source:'custom'}},getRequestHeaders:()=>({})};
    const profile={api:'custom','custom-connection':{version:1,auth:{mode:'none'},credential:{mode:'none'},settings:{custom_url:'https://example.invalid/v1'}}};
    assert.deepEqual(await fetchModels(c,profile),['side-1']);
    assert.equal(url,'/api/backends/chat-completions/status');
    assert.equal(body.custom_url,'https://example.invalid/v1');
    assert.deepEqual(body.custom_auth.credential,{mode:'none'});
    assert.equal(body.messages,undefined);
    await assert.rejects(fetchModels(c,{api:'custom','custom-connection':{excluded:true}}));
});
