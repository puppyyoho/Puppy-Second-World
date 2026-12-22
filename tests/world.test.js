import test from 'node:test';
import assert from 'node:assert/strict';
import {empty,snapshot,normalize,commit,injection,parseResult,canSee,buildRequest} from '../core.js';
import {createController} from '../controller.js';

function mock(){
    let calls=[],prompts=[],events={},counter=0;
    const ctx={chatId:'A',chat:[{name:'甲',mes:'屋外下雨了。'}],name1:'小白',name2:'甲',chatMetadata:{},
        eventTypes:new Proxy({},{get:(_,key)=>key}),eventSource:{on:(k,f)=>events[k]=f},
        extensionSettings:{connectionManager:{profiles:[{id:'side'}]}},
        setExtensionPrompt(k,v){prompts.push(v)},saveMetadataDebounced(){counter++},saveSettingsDebounced(){},
        ConnectionManagerRequestService:{async sendRequest(...args){
            calls.push(args);
            return {content:JSON.stringify({minutes:5,items:[{kind:'dm',by:'甲',to:['小白'],text:'带伞了吗？'}]})};
        }}};
    const ctl=createController(()=>ctx,()=>{});
    ctl.bind();
    return {ctx,ctl,events,prompts,calls,saves:()=>counter};
}
test('two swipes, edits and deletions restore their own histories',()=>{
    const db=empty(),chat=[{name:'甲',mes:'开头'}];
    const add=text=>commit(db,snapshot(db,chat),[{text}],'ai',3);
    const read=()=>snapshot(db,chat).rows.map(r=>r.text);
    add('a');chat.push({name:'甲',mes:'结尾',swipe_id:0});add('b');
    chat[1].swipe_id=1;assert.deepEqual(read(),['a']);add('c');
    assert.deepEqual(read(),['a','c']);
    chat[1].swipe_id=0;assert.deepEqual(read(),['a','b']);
    chat[0].mes='修改';assert.deepEqual(read(),[]);
    chat[0].mes='开头';chat.pop();assert.deepEqual(read(),['a']);
});
test('private posts and replies inherit their audience and reject outsiders',()=>{
    const [p]=normalize({items:[{kind:'moment',by:'乙',text:'秘密',to:['甲']}]},[],'玩家');
    const [r]=normalize({items:[{kind:'comment',parent:p.id,by:'甲',text:'好的'}]},[p],'玩家');
    assert.equal(canSee(p),false);assert.equal(canSee(r),false);assert.ok(canSee(r,'乙'));
    assert.throws(()=>normalize({items:[{kind:'comment',parent:p.id,by:'丙',text:'偷听'}]},[p],'玩家'));
});
test('hidden NPC state, unrelated DMs and director notes stay out of main context',()=>{
    const rows=normalize({items:[{kind:'npc',by:'甲',text:'内心'},{kind:'dm',by:'乙',to:['丙'],text:'乙丙的私密内容'},
        {kind:'forum',by:'乙',text:'{{danger}}',rumor:true},{kind:'dm',by:'甲',to:['我'],text:'带伞'}]},[],'玩家');
    rows.push({kind:'director',by:'我',text:'导演',to:[]});
    const state={rows:rows.map(r=>({...r,time:15}))};
    const out=injection(state,'甲');
    assert.doesNotMatch(out,/内心|乙丙的私密内容|导演|\{\{/);
    assert.match(out,/带伞/);assert.match(out,/未经证实/);
    assert.doesNotMatch(injection(state,''),/带伞/);
});
test('bad JSON, wildcard DM and fake player actions fail closed',()=>{
    assert.throws(()=>parseResult('not JSON'));
    assert.deepEqual(parseResult('~~~json\n{"items":[]}\n~~~').items,[]);
    for(const row of [{kind:'dm',by:'甲',to:['*']},{kind:'forum',by:'玩家'},{kind:'unknown',by:'a'}])
        assert.throws(()=>normalize({items:[{...row,text:'test'}]},[],'玩家'));
});
test('default off, correct profile, test contains no story, daily cap and undo',async()=>{
    const {ctl,calls,prompts,saves}=mock();
    await ctl.run();assert.equal(calls.length,0);
    ctl.configure({enabled:true,profile:'side',model:'selected-model',daily:2});
    await ctl.run(true);
    assert.doesNotMatch(JSON.stringify(calls[0][1]),/下雨/);
    await ctl.run();await ctl.run();
    assert.equal(calls.length,2);
    assert.deepEqual(calls[0][4],{model:'selected-model'});
    assert.deepEqual(calls[1][4],{model:'selected-model'});assert.equal(calls[1][0],'side');assert.match(prompts.at(-1),/带伞/);
    assert.ok(saves()>0);assert.equal(ctl.read().state.turn,1);
    ctl.undo();assert.equal(ctl.read().state.turn,0);assert.equal(prompts.at(-1),'');
});
test('stale response is discarded even if transport ignores abort',async()=>{
    const {ctl,ctx,events}=mock();
    ctl.configure({enabled:true,profile:'side'});
    const old=ctx.chatMetadata;
    const promise=ctl.run();ctx.chatId='B';ctx.chatMetadata={};events.CHAT_CHANGED();
    await promise;
    assert.equal(old.puppySecondWorld.batches.length,0);assert.deepEqual(ctx.chatMetadata,{});
});
test('errors do not mutate world, provider details are not displayed',async()=>{
    const {ctl,ctx}=mock();ctl.configure({enabled:true,profile:'side'});
    ctx.ConnectionManagerRequestService.sendRequest=async()=>({content:'???'});
    await ctl.run();assert.match(ctl.read().status,/不符合/);
    ctx.ConnectionManagerRequestService.sendRequest=async()=>{throw Error('secret')};
    await ctl.run();assert.doesNotMatch(ctl.read().status,/secret/);
    assert.equal(ctl.read().state.turn,0);
});
test('only selected chat window is sent and role description is opt-in',()=>{
    const {ctx,ctl}=mock();ctx.characterId=0;ctx.characters=[{description:'私密卡片'}];
    ctx.chat.push({is_user:true,name:'小白',mes:'第二条'});
    const body=JSON.stringify(buildRequest(ctx,ctl.read().state,{context:1}));
    assert.doesNotMatch(body,/下雨|私密卡片/);assert.match(body,/第二条/);
});
test('auto generation runs once and does not replay for existing swipe',async()=>{
    const {ctl,ctx,events,calls}=mock();ctl.configure({enabled:true,profile:'side',every:1});
    events.GENERATION_STARTED('normal');events.MESSAGE_RECEIVED();events.MESSAGE_RECEIVED();events.GENERATION_ENDED();
    await new Promise(r=>setTimeout(r,1000));assert.equal(calls.length,1);
    ctx.chat[0].swipe_id=1;events.MESSAGE_SWIPED();assert.equal(ctl.read().state.turn,0);
    ctx.chat[0].swipe_id=0;events.MESSAGE_SWIPED();assert.equal(ctl.read().state.turn,1);
});
