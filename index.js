import {mount} from './ui.js';

function boot(){
    if(document.getElementById('puppy-second-world'))return;
    const host=document.createElement('div');
    host.id='puppy-second-world';
    host.style.cssText='position:fixed;right:0;bottom:0;z-index:3000;width:0;height:0';
    document.body.append(host);
    mount(host,()=>SillyTavern.getContext());
}
const context=SillyTavern.getContext();
context.eventSource.on(context.eventTypes.APP_READY,boot);
