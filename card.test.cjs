const assert=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const base=__dirname,html=fs.readFileSync(path.join(base,'index.html'),'utf8'),js=fs.readFileSync(path.join(base,'app.js'),'utf8'),qr=require('./offline-qr.js');
const HASH='#card=AABBCCDDEEFF&key='+('ab'.repeat(16)),BASE='https://t9-14.github.io/Yiyos-Loyalty-Online/';
const key='yiyo:customer-card:v1';
function boot({hash='',memory={},result=null,offline=false}={}){
 const els={};for(const m of html.matchAll(/id="([^"]+)"/g))els[m[1]]={hidden:false,textContent:'',setAttribute(){}};
 let requests=0,loc={hash,href:BASE+hash,reload(){loc.reloaded=true;}},callbacks={};
 let localStorage={getItem:k=>memory[k]??null,setItem:(k,v)=>memory[k]=v,removeItem:k=>delete memory[k]};
 const window={YIYO_CONFIG:{supabaseUrl:'https://test.supabase.co',publishableKey:'sb_publishable_'+('A'.repeat(20)),customerUrl:BASE},addEventListener:(name,fn)=>callbacks[name]=fn};
 const context={window,location:loc,localStorage,history:{replaceState:(_,__,v)=>{loc.hash=v.includes('#')?'#'+v.split('#')[1]:'';loc.href=v;}},document:{getElementById:id=>els[id],addEventListener(){},hidden:false},qrcode:qr,navigator:{},fetch:async()=>{requests++;if(offline)throw Error('offline');return {ok:true,json:async()=>result};},AbortController,setTimeout,clearTimeout,Date,URL,confirm:()=>true};
 vm.runInNewContext(js,context);return {els,memory,loc,callbacks,requests:()=>requests};
}
const settle=()=>new Promise(r=>setImmediate(r));
test('card is saved only on explicit request and can reopen without a QR scan',async()=>{
 const a=boot({hash:HASH});await settle();assert.equal(a.memory[key],undefined);
 assert.equal(a.els.saveCard.hidden,false);a.els.saveCard.onclick();assert.equal(a.memory[key],HASH);
 const b=boot({memory:a.memory,offline:true});await settle();assert.equal(b.els.card.hidden,false);assert.equal(b.els.cardId.textContent,'AABBCCDDEEFF');assert.match(b.els.qr.src,/^data:image\/gif/);assert.match(b.els.status.textContent,/offline/i);
 assert.equal(b.els.count.textContent,'Balance pending');
 b.els.forgetCard.onclick();assert.equal(b.memory[key],undefined);
});
test('malformed explicit link does not reopen an unrelated saved card',()=>{
 const a=boot({hash:'#wrong',memory:{[key]:HASH}});assert.equal(a.requests(),0);assert.match(a.els.status.textContent,/Invalid card link/);
});
test('valid synced balance and daily-stamp status, not a mock balance',async()=>{
 const a=boot({hash:HASH,result:{card_id:'AABBCCDDEEFF',stamps:1,target:10,label:'One eligible drink',synced_at:'2026-12-31T00:00:00Z'}});await settle();
 assert.equal(a.els.count.textContent,'1 of 10 stamps');assert.equal(a.els.rewardText.textContent,'');assert.equal(a.els.status.textContent,'');
 assert.match(a.els.saveQr.href,/^data:image\/gif/);
});
test('offline cache never handles API or other origin requests and only precaches public shell',async()=>{
 const callbacks={},cached=[];let response;
 const fake={registration:{scope:BASE},addEventListener:(name,fn)=>callbacks[name]=fn,skipWaiting:()=>Promise.resolve(),clients:{claim:()=>Promise.resolve()}};
 const cache={addAll:async(files)=>cached.push(...files),match:async()=>({cached:true})};
 vm.runInNewContext(fs.readFileSync(path.join(base,'sw.js'),'utf8'),{self:fake,caches:{open:async()=>cache,keys:async()=>[]},URL,Request,fetch:async()=>{throw Error('offline')}});
 let install;callbacks.install({waitUntil:p=>install=p});await install;
 assert.ok(cached.some(x=>x.url===BASE+'index.html'&&x.cache==='reload'));assert.ok(!cached.some(x=>x.url.includes('supabase')||x.url.includes('#')));
 callbacks.fetch({request:{method:'POST',url:'https://test.supabase.co/rest/v1/rpc/loyalty_card'},respondWith:()=>assert.fail('API response must not be cached')});
 callbacks.fetch({request:{method:'GET',url:BASE,mode:'navigate'},respondWith:p=>response=p});assert.equal((await response).cached,true);
});

test('scanning a card into an already open browser tab reloads the new fragment',()=>{const a=boot();a.loc.hash=HASH;a.callbacks.hashchange();assert.equal(a.loc.reloaded,true);});

test('first sync uses one compact status while retaining the QR',async()=>{
 const a=boot({hash:HASH});await settle();
 assert.equal(a.els.count.textContent,'Balance pending');
 assert.equal(a.els.rewardBox.hidden,true);
 assert.equal(a.els.status.textContent,'Waiting for cashier sync.');
 assert.match(a.els.qr.src,/^data:image\/gif/);
});
test('reward-ready balance still shows clear redemption guidance',async()=>{
 const a=boot({hash:HASH,result:{card_id:'AABBCCDDEEFF',stamps:10,target:10,label:'One eligible drink',synced_at:'2026-12-31T00:00:00Z'}});await settle();
 assert.equal(a.els.rewardBox.hidden,false);
 assert.equal(a.els.rewardTitle.textContent,'Reward ready');
 assert.match(a.els.rewardText.textContent,/One eligible drink/);
});
