// Model discovery goes through the same-origin SillyTavern backend only.
export function profileModel(profile){
    return profile?.['custom-connection']?.settings?.custom_model||profile?.model||'';
}
export function modelIds(result){
    const list=[result,result?.data,result?.data?.data,result?.models,result?.data?.models].find(Array.isArray)||[];
    return [...new Set(list.map(x=>typeof x==='string'?x:x?.id||x?.model||x?.name)
        .filter(x=>typeof x==='string'&&x.trim()&&x.length<=256).map(x=>x.trim()))].sort((a,b)=>a.localeCompare(b));
}
export async function fetchModels(c,profile,signal){
    const api=c.CONNECT_API_MAP?.[profile.api]??c.ConnectionManagerRequestService.validateProfile(profile);
    const text=api.selected==='textgenerationwebui';
    const url=text?'/api/backends/text-completions/status':'/api/backends/chat-completions/status';
    const body={secret_id:profile['secret-id']};
    const endpoint=profile['api-url'];
    if(text){
        if(!api.type||!endpoint)throw Error('endpoint');
        Object.assign(body,{api_type:api.type,api_server:endpoint});
    }else{
        if(!api.source)throw Error('unsupported');
        body.chat_completion_source=api.source;
        if(api.source==='custom'){
            let snap=profile['custom-connection'];
            if(snap?.excluded)throw Error('excluded');
            if(!snap&&c.chatCompletionSettings?.custom_provider_state?.active){
                const {resolveLegacyCustomConnection}=await import('/scripts/custom-providers.js');
                snap=resolveLegacyCustomConnection(c.chatCompletionSettings,profile);
            }
            if(snap){
                if(snap.version!==1||!snap.credential||snap.credential.mode==='unbound')throw Error('credential');
                body.custom_auth={version:1,auth:snap.auth,credential:snap.credential};
                body.custom_include_headers=snap.settings.custom_include_headers;
                body.custom_url=snap.settings.custom_url;
                delete body.secret_id;
            }else body.custom_url=endpoint;
            if(!body.custom_url)throw Error('endpoint');
        }else{
            if(profile.proxy&&profile.proxy!=='None'){
                const {proxies}=await import('/scripts/openai.js');
                const proxy=proxies.find(x=>x.name===profile.proxy);
                if(!proxy)throw Error('proxy');
                Object.assign(body,{reverse_proxy:proxy.url,proxy_password:proxy.password});
            }
            const key={siliconflow:'siliconflow_endpoint',zai:'zai_endpoint',minimax:'minimax_endpoint',pollinations:'pollinations_endpoint',vertexai:'vertexai_region'}[api.source];
            if(key&&endpoint)body[key]=endpoint;
        }
    }
    const res=await fetch(url,{method:'POST',headers:c.getRequestHeaders(),body:JSON.stringify(body),cache:'no-store',signal});
    if(!res.ok)throw Error('status');
    const json=await res.json();
    const ids=modelIds(json);
    if(json.error||!ids.length)throw Error('no models');
    return ids;
}
