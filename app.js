'use strict';
const el=id=>document.getElementById(id),cfg=window.YIYO_CONFIG||{},cup='<svg viewBox="0 0 24 24"><path d="M4 7h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 8h2a2 2 0 0 1 0 4h-2M3 21h16M9 3h3"/></svg>';
const key='yiyo:customer-card:v1',cardPattern=/^#card=([0-9A-F]{12})&key=([a-f0-9]{32})$/;
const base=cfg.customerUrl||location.href.split('#')[0],say=v=>el('status').textContent=v;
function saved(){try{return localStorage.getItem(key)||'';}catch{return '';}}
const initialHash=location.hash;
let match=cardPattern.exec(initialHash||saved()),pending=false,shown=false;
if(!initialHash&&match)history.replaceState(null,'',base+match[0]);
function valid(c){return c&&match&&c.card_id===match[1]&&Number.isSafeInteger(c.stamps)&&c.stamps>=0&&(c.target===null||(Number.isInteger(c.target)&&c.target>=1&&c.target<=99))&&typeof c.label==='string'&&typeof c.synced_at==='string'&&Number.isFinite(Date.parse(c.synced_at));}
function resetBalance(){shown=false;el('count').textContent='Balance not yet available';el('bar').hidden=true;el('stamps').innerHTML='';el('rewardTitle').textContent='Waiting for first sync';el('rewardText').textContent='Waiting for your cashier to sync.';el('synced').textContent='';}
function render(c){if(!valid(c))throw Error('Invalid balance');shown=true;const n=c.stamps,t=c.target;el('count').textContent=t===null?n+' stamps':n+' of '+t+' stamps';el('bar').hidden=t===null;el('bar').max=t||10;el('bar').value=Math.min(n,t||10);el('stamps').innerHTML=Array.from({length:Math.min(t||10,10)},(_,i)=>'<span class="stamp'+(i<n?' filled':'')+'">'+(i<n?cup:i+1)+'</span>').join('');el('rewardTitle').textContent=t===null?'Reward not configured':n>=t?'Reward ready':(t-n)+' stamp'+(t-n===1?'':'s')+' to go';el('rewardText').textContent=t===null?'Ask the cashier about rewards.':n>=t?'Show the cashier to claim '+c.label+'.':c.label+' after '+t+' daily stamps.';el('synced').textContent='Last store sync: '+new Date(c.synced_at).toLocaleString();}
function updateSaved(){const current=!!match&&saved()===match[0];el('saveCard').hidden=current;el('forgetCard').hidden=!current;el('savedNote').textContent=current?'Card saved on this browser.':'Save only on your personal phone.';}
async function load(){if(!match||pending)return;const requested=match[0];if(!/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(cfg.supabaseUrl)||!/^sb_publishable_[A-Za-z0-9_-]{10,250}$/.test(cfg.publishableKey)){say('Online connection unavailable. Show your QR to the cashier.');return;}
 pending=true;el('refresh').disabled=true;say('Checking balance…');
 const timer=new AbortController(),timeout=setTimeout(()=>timer.abort(),10000);
 try{const r=await fetch(cfg.supabaseUrl.replace(/\/$/,'')+'/rest/v1/rpc/loyalty_card',{method:'POST',headers:{apikey:cfg.publishableKey,'Content-Type':'application/json'},body:JSON.stringify({p_token:match[2]}),cache:'no-store',signal:timer.signal});if(!r.ok)throw Error();const c=await r.json();if(!match||match[0]!==requested)return;if(c===null){resetBalance();say('Card not yet synced. Check with the cashier.');return;}render(c);say('Balance loaded. Offline stamps appear after the store syncs.');}
 catch{if(match&&match[0]===requested)say(shown?'Unable to refresh. Showing the last synced balance.':'Unable to connect. You can still show your QR.');}
 finally{clearTimeout(timeout);pending=false;el('refresh').disabled=false;}}
if(match){
 el('welcome').hidden=true;el('card').hidden=false;resetBalance();el('cardId').textContent=match[1];
 const q=qrcode(0,'M');q.addData(base+match[0]);q.make();const image=q.createDataURL(7,28);el('qr').src=image;el('saveQr').href=image;
 updateSaved();el('saveCard').onclick=()=>{if(!match)return;try{const old=saved();if(old&&old!==match[0]&&!confirm('Replace the previously saved card on this phone?'))return;localStorage.setItem(key,match[0]);updateSaved();}catch{el('savedNote').textContent='Could not save in this browser. Save the QR image instead.';}};
 el('forgetCard').onclick=()=>{try{localStorage.removeItem(key);}catch{el('savedNote').textContent='Could not remove the saved card. Clear this site’s browser data.';return;}match=null;history.replaceState(null,'',base);el('card').hidden=true;el('welcome').hidden=false;el('qr').removeAttribute?.('src');el('saveQr').removeAttribute?.('href');resetBalance();say('Saved card removed from this browser.');};
 el('refresh').onclick=load;load();window.addEventListener('online',load);document.addEventListener('visibilitychange',()=>{if(!document.hidden)load();});
}else{say(initialHash?'Invalid card link. Ask the cashier for your personal QR.':'No card selected yet.');}
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
// A scanned QR can reuse an already-open tab and change only the URL fragment.
window.addEventListener('hashchange',()=>location.reload());
