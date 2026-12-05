(function(){
'use strict';
var KEY='mahal_db_v1';
var $=function(s,r){return (r||document).querySelector(s)};
var $$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,6)}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function num(v){v=parseFloat(String(v).replace(/[٠-٩]/g,function(d){return '٠١٢٣٤٥٦٧٨٩'.indexOf(d)}));return isNaN(v)?0:v}
function money(n){n=Math.round((n||0)*100)/100;return n.toLocaleString('en-US',{maximumFractionDigits:2})+' ج.م'}
function today(){var d=new Date();return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2)}
function fdate(ts){var d=new Date(ts);return d.toLocaleDateString('ar-EG',{day:'numeric',month:'short'})+' '+d.toLocaleTimeString('ar-EG',{hour:'2-digit',minute:'2-digit'})}
function dayKey(ts){var d=new Date(ts);return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2)}

var db;
function fresh(){return{shop:{name:'طيور الحرية',phone:'27712221 · 26424774 · 01226803121 · 01145071416',address:'١٢ شارع سوهاج - هارون الرشيد',logo:'',owner:'د. جمال',taxRate:0,lowDefault:5,currency:'ج.م'},
 products:[],customers:[],suppliers:[],sales:[],purchases:[],payments:[],expenses:[],notifs:[],
 settings:{notifyOn:{sale:true,purchase:true,payment:true,expense:true,lowstock:true,debt:true,daily:true,product:true,party:true,settings:true,return:true},bigSale:5000,lastDaily:''},seq:{sale:0,purchase:0},cash:[],closes:[],returns:[],preturns:[],coaExtra:[]}}
function norm(){var f=fresh();db.products.forEach(function(p){if(!p.variants||!p.variants.length)p.variants=[{id:'v0',size:'',color:'',stock:p.stock||0}];p.stock=p.variants.reduce(function(x,v){return x+v.stock},0)});for(var k in f){if(db[k]==null)db[k]=f[k]}for(var k2 in f.settings){if(db.settings[k2]==null)db.settings[k2]=f.settings[k2]}}
db=fresh();
/* ===== encryption at rest: AES-GCM, key from owner password (PBKDF2). Nothing leaves the phone. ===== */
var EK='mahal_enc_v1',cryptoKey=null,saltB=null,saveT=null;
function b64(u){var s='';u=new Uint8Array(u);for(var i=0;i<u.length;i++)s+=String.fromCharCode(u[i]);return btoa(s)}
function unb64(s){var b=atob(s),u=new Uint8Array(b.length);for(var i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u}
function deriveKey(pw,salt){var enc=new TextEncoder();return crypto.subtle.importKey('raw',enc.encode(pw),'PBKDF2',false,['deriveKey']).then(function(m){return crypto.subtle.deriveKey({name:'PBKDF2',salt:salt,iterations:200000,hash:'SHA-256'},m,{name:'AES-GCM',length:256},false,['encrypt','decrypt','wrapKey','unwrapKey'])})}
var meta={w:null,r:null};
function genDK(){return crypto.subtle.generateKey({name:'AES-GCM',length:256},true,['encrypt','decrypt'])}
function wrapDK(dk,kek){var iv=crypto.getRandomValues(new Uint8Array(12));return crypto.subtle.wrapKey('raw',dk,kek,{name:'AES-GCM',iv:iv}).then(function(w){return {i:b64(iv),d:b64(w)}})}
function unwrapDK(w,kek){return crypto.subtle.unwrapKey('raw',unb64(w.d),kek,{name:'AES-GCM',iv:unb64(w.i)},{name:'AES-GCM',length:256},true,['encrypt','decrypt'])}
function encryptNow(){if(!cryptoKey)return Promise.resolve();var iv=crypto.getRandomValues(new Uint8Array(12));var data=new TextEncoder().encode(JSON.stringify(db));
 return crypto.subtle.encrypt({name:'AES-GCM',iv:iv},cryptoKey,data).then(function(ct){try{localStorage.setItem(EK,JSON.stringify({v:2,s:b64(saltB),i:b64(iv),d:b64(ct),w:meta.w,r:meta.r}))}catch(e){try{toast('⚠️ مفيش مساحة للحفظ. خد نسخة احتياطية حالاً')}catch(e2){}}})}
function save(){if(!cryptoKey)return;clearTimeout(saveT);saveT=setTimeout(encryptNow,150)}
window.addEventListener('pagehide',function(){clearTimeout(saveT);encryptNow()});
function decData(dk,raw){return crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(raw.i)},dk,unb64(raw.d))}
function unlock(pw){var raw=JSON.parse(localStorage.getItem(EK));saltB=unb64(raw.s);
 return deriveKey(pw,saltB).then(function(k){
  if(raw.v===2){return unwrapDK(raw.w,k).then(function(dk){return decData(dk,raw).then(function(pt){cryptoKey=dk;meta={w:raw.w,r:raw.r||null};db=JSON.parse(new TextDecoder().decode(pt));norm()})})}
  return decData(k,raw).then(function(pt){db=JSON.parse(new TextDecoder().decode(pt));norm();return genDK().then(function(dk){cryptoKey=dk;return wrapDK(dk,k)}).then(function(w){meta={w:w,r:null};return encryptNow()})})})}
function setup(pw){saltB=crypto.getRandomValues(new Uint8Array(16));return deriveKey(pw,saltB).then(function(k){return genDK().then(function(dk){cryptoKey=dk;db=fresh();return wrapDK(dk,k)})}).then(function(w){meta={w:w,r:null};return encryptNow()})}
var showProfit=false;
function checkPw(pw){var raw=JSON.parse(localStorage.getItem(EK));return deriveKey(pw,unb64(raw.s)).then(function(k){return raw.v===2?unwrapDK(raw.w,k):decData(k,raw)})}
function requirePw(cb){openModal('كلمة سر صاحب المحل','<p class="muted mb8">العملية دي محتاجة كلمة السر</p><input class="input mb8" id="rp-p" type="password" placeholder="كلمة السر"><div id="rp-e" class="red small mb8"></div><button class="btn btn-p" id="rp-ok">تأكيد</button>',function(b){var go_=function(){checkPw($('#rp-p',b).value).then(function(){closeModal();cb()}).catch(function(){$('#rp-e',b).textContent='كلمة السر غلط'})};$('#rp-ok',b).onclick=go_;$('#rp-p',b).onkeydown=function(e){if(e.key==='Enter')go_()};$('#rp-p',b).focus()})}
function confirmPw(msg,yes,cb){confirmBox(msg,yes,function(){requirePw(cb)})}
function pv(txt){return showProfit?txt:'<span data-hp="1" style="cursor:pointer">🔒 ••••</span>'}
function bindHp(v){$$('[data-hp]',v).forEach(function(e){e.onclick=function(){requirePw(function(){showProfit=true;render()})}})}
function changePw(){requirePw(function(){openModal('تغيير كلمة السر','<input class="input mb8" id="np1" type="password" placeholder="كلمة السر الجديدة"><input class="input mb8" id="np2" type="password" placeholder="أعد الكلمة الجديدة"><div id="np-e" class="red small mb8"></div><button class="btn btn-p" id="np-ok">حفظ</button>',function(b){$('#np-ok',b).onclick=function(){var a=$('#np1',b).value;if(a.length<6){$('#np-e',b).textContent='6 حروف على الأقل';return}if(a!==$('#np2',b).value){$('#np-e',b).textContent='الكلمتين مش متطابقتين';return}
 saltB=crypto.getRandomValues(new Uint8Array(16));deriveKey(a,saltB).then(function(k){return wrapDK(cryptoKey,k)}).then(function(w){meta.w=w;return encryptNow()}).then(function(){closeModal();toast('اتغيرت كلمة السر');notify('settings','🔑 اتغيرت كلمة السر','','settings')})}})})}
function lockNow(){showProfit=false;clearTimeout(saveT);var p=encryptNow();db=fresh();cryptoKey=null;meta={w:null,r:null};stack=[];cart=null;pcart=null;return p.then(function(){showLock()})}
var PK='ledgro_prof',AK='ledgro_admin';
function profs(){var l=[];try{l=JSON.parse(localStorage.getItem(PK)||'[]')}catch(e){}if(localStorage.getItem('mahal_enc_v1')&&!l.some(function(x){return x.id==='main'})){l.unshift({id:'main',label:''});localStorage.setItem(PK,JSON.stringify(l))}return l}
function setProf(id){EK=id==='main'?'mahal_enc_v1':'mahal_enc_p_'+id}
function adminEnc(pw,salt){return deriveKey(pw,salt).then(function(k){var iv=crypto.getRandomValues(new Uint8Array(12));return crypto.subtle.encrypt({name:'AES-GCM',iv:iv},k,new TextEncoder().encode('ledgro-admin')).then(function(ct){return {s:b64(salt),i:b64(iv),d:b64(ct)}})})}
function adminCheck(pw){var r=JSON.parse(localStorage.getItem(AK));return deriveKey(pw,unb64(r.s)).then(function(k){return crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(r.i)},k,unb64(r.d))})}
function showKeyModal(k){openModal('مفتاح الاسترجاع','<p class="mb8">اكتب المفتاح ده على ورقة واحفظها في مكان آمن. مش هيظهر تاني.</p><div style="font-size:22px;font-weight:700;letter-spacing:1px;direction:ltr;text-align:center;background:#ecfdf5;border-radius:12px;padding:14px;margin-bottom:10px;user-select:all">'+k+'</div><p class="muted small mb8" style="color:#b45309">أي حد معاه المفتاح ده يقدر يفتح بيانات المحل. لو ضاعت كلمة السر والمفتاح مع بعض، البيانات مش هترجع.</p><button class="btn btn-p" id="rk-ok">كتبته</button>',function(b){$('#rk-ok',b).onclick=function(){closeModal()}})}
function makeRecovery(cb){var al='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',by=crypto.getRandomValues(new Uint8Array(20)),k='';for(var i=0;i<20;i++){k+=al[by[i]%al.length]}
 var rs=crypto.getRandomValues(new Uint8Array(16));return deriveKey(k,rs).then(function(rk){return wrapDK(cryptoKey,rk)}).then(function(w){meta.r={s:b64(rs),i:w.i,d:w.d};return encryptNow()}).then(function(){cb(k.replace(/(.{5})(?=.)/g,'$1-'))})}
function promptRecovery(){if(!cryptoKey||meta.r)return;openModal('احمِ بياناتك','<p class="mb8">لو نسيت كلمة السر مفيش حد يقدر يرجعلك البيانات. اعمل مفتاح استرجاع دلوقتي واكتبه على ورقة.</p><button class="btn btn-p mb8" id="rk-go">اعمل مفتاح استرجاع</button><button class="btn btn-grey" id="rk-later">لاحقاً</button>',function(b){$('#rk-later',b).onclick=closeModal;$('#rk-go',b).onclick=function(){makeRecovery(function(k){closeModal();showKeyModal(k)})}})}
function recoverScreen(selId){setProf(selId);var o=lockBox('<p class="bold mb8">استرجاع الحساب</p><p class="muted small" style="margin-bottom:10px">اكتب مفتاح الاسترجاع واختار كلمة سر جديدة. بياناتك هتفضل زي ما هي.</p><input class="input" id="rc-k" placeholder="XXXXX-XXXXX-XXXXX-XXXXX" style="margin-bottom:10px;direction:ltr"><input class="input" id="rc-p" type="password" placeholder="كلمة سر جديدة (6+)" style="margin-bottom:10px"><input class="input" id="rc-p2" type="password" placeholder="أعد كلمة السر" style="margin-bottom:10px"><button class="btn btn-p" id="rc-ok">استرجاع</button><button class="btn btn-grey mt8" id="rc-b" style="font-size:13px">رجوع</button>');
 $('#rc-b').onclick=function(){showLock(selId)};
 $('#rc-ok').onclick=function(){var e=$('#lk-e'),key=$('#rc-k').value.toUpperCase().replace(/[^A-Z0-9]/g,''),np=$('#rc-p').value;
  if(np.length<6){e.textContent='كلمة السر 6 حروف على الأقل';return}if(np!==$('#rc-p2').value){e.textContent='الكلمتين مش متطابقتين';return}
  var raw=JSON.parse(localStorage.getItem(EK));if(!raw.r){e.textContent='الحساب ده مفيهوش مفتاح استرجاع';return}
  deriveKey(key,unb64(raw.r.s)).then(function(rk){return unwrapDK({i:raw.r.i,d:raw.r.d},rk)}).then(function(dk){return decData(dk,raw).then(function(pt){db=JSON.parse(new TextDecoder().decode(pt));norm();cryptoKey=dk;meta={w:raw.w,r:raw.r};saltB=crypto.getRandomValues(new Uint8Array(16));return deriveKey(np,saltB)}).then(function(k){return wrapDK(dk,k)}).then(function(w){meta.w=w;return encryptNow()}).then(function(){o.remove();render();toast('اتغيرت كلمة السر وبياناتك زي ما هي');dailySummary()})}).catch(function(){e.textContent='مفتاح الاسترجاع غلط'})}}
function adminResetShop(id,label,pw,owner,done){setProf(id);saltB=crypto.getRandomValues(new Uint8Array(16));deriveKey(pw,saltB).then(function(k){return genDK().then(function(dk){cryptoKey=dk;db=fresh();db.shop.name=label;db.shop.owner=owner;return wrapDK(dk,k)})}).then(function(w){meta={w:w,r:null};localStorage.removeItem(EK);return encryptNow()}).then(function(){cryptoKey=null;meta={w:null,r:null};db=fresh();done()})}
function lockBox(inner){var o=document.getElementById('lock');if(!o){o=document.createElement('div');o.id='lock';document.body.appendChild(o)}
 o.style.cssText='position:fixed;inset:0;z-index:100;background:linear-gradient(160deg,#064e3b,#047857);display:flex;align-items:center;justify-content:center;padding:24px;overflow:auto';
 o.innerHTML='<div style="background:#fff;border-radius:20px;padding:24px;width:100%;max-width:380px;text-align:center"><div style="font-size:44px">🔐</div><div style="font-size:20px;font-weight:700;margin:6px 0">Hesabk Pro · حسابك برو</div>'+inner+'<div id="lk-e" class="red small mt8"></div></div>';return o}
var ADMLINK='<button class="btn btn-grey mt8" id="lk-adm" style="font-size:13px">دخول مدير التطبيق</button>';
function showLock(selId){
 var pl=profs(),adm=!!localStorage.getItem(AK);
 if(!selId&&pl.length===1)selId=pl[0].id;
 var o;
 if(!selId&&pl.length>1){
  o=lockBox('<p class="muted" style="margin-bottom:10px">اختار حسابك</p>'+pl.map(function(p){return '<button class="btn btn-line mb8" data-pid="'+esc(p.id)+'">'+esc(p.label||'المحل')+'</button>'}).join('')+ADMLINK);
  $$('[data-pid]',o).forEach(function(b){b.onclick=function(){showLock(b.getAttribute('data-pid'))}});
 }else if(!selId){
  if(adm){o=lockBox('<p class="muted">مفيش حسابات على الجهاز ده لسه. مدير التطبيق بس هو اللي يضيف صاحب محل.</p>'+ADMLINK)}
  else{o=lockBox('<p class="muted" style="margin-bottom:14px">ابدأ محلك في دقيقة. بياناتك بتتشفر على موبايلك وماحدش يقدر يشوفها غيرك.</p><input class="input" id="lk-sn" placeholder="اسم المحل" value="طيور الحرية" style="margin-bottom:10px"><input class="input" id="lk-on" placeholder="اسم صاحب المحل" value="د. جمال" style="margin-bottom:10px"><input class="input" id="lk-ph" placeholder="تليفون المحل (اختياري)" inputmode="tel" value="27712221 · 26424774 · 01226803121 · 01145071416" style="margin-bottom:10px"><input class="input" id="lk-ad" placeholder="عنوان المحل (اختياري)" value="١٢ شارع سوهاج - هارون الرشيد" style="margin-bottom:10px"><input class="input" id="lk-p" type="password" placeholder="كلمة السر (6 حروف على الأقل)" style="margin-bottom:10px"><input class="input" id="lk-p2" type="password" placeholder="أعد كلمة السر" style="margin-bottom:10px"><p class="muted" style="margin-bottom:10px;color:#b45309">⚠️ لو نسيتها مفيش أي طريقة لاسترجاع البيانات.</p><button class="btn btn-p" id="lk-ok">إنشاء وبدء</button>'+ADMLINK);
   var go1=function(){var pw=$('#lk-p').value,e=$('#lk-e');var sn=$('#lk-sn').value.trim(),on=$('#lk-on').value.trim();if(!sn||!on){e.textContent='اكتب اسم المحل واسم صاحب المحل';return}if(pw.length<6){e.textContent='كلمة السر 6 حروف على الأقل';return}if(pw!==$('#lk-p2').value){e.textContent='الكلمتين مش متطابقتين';return}
    var l=profs();l.push({id:'main',label:''});localStorage.setItem(PK,JSON.stringify(l));setProf('main');setup(pw).then(function(){db.shop.name=sn;db.shop.owner=on;var ph=$('#lk-ph'),ad=$('#lk-ad');if(ph)db.shop.phone=ph.value.trim();if(ad)db.shop.address=ad.value.trim();return encryptNow()}).then(function(){o.remove();render();toast('أهلاً '+on+'. محلك جاهز');notify('settings','🎉 أهلاً بيك في Hesabk Pro','محل '+sn+' جاهز. ابدأ بإضافة أول صنف','settings')})};
   $('#lk-ok').onclick=go1}
 }else{
  setProf(selId);var cur=pl.filter(function(p){return p.id===selId})[0]||{};
  o=lockBox('<p class="muted" style="margin-bottom:14px">'+(cur.label?esc(cur.label)+' · ':'')+'اكتب كلمة السر لفتح حسابات المحل</p><input class="input" id="lk-p" type="password" placeholder="كلمة السر" style="margin-bottom:10px"><button class="btn btn-p" id="lk-ok">فتح</button>'+'<button class="btn btn-grey mt8" id="lk-fg" style="font-size:13px">نسيت كلمة السر؟</button>'+(pl.length>1?'<button class="btn btn-grey mt8" id="lk-back" style="font-size:13px">رجوع</button>':'')+ADMLINK);
  var go_=function(){var pw=$('#lk-p').value,e=$('#lk-e');unlock(pw).then(function(){o.remove();render();dailySummary();setTimeout(promptRecovery,700)}).catch(function(){e.textContent='كلمة السر غلط'})};
  $('#lk-ok').onclick=go_;$('#lk-p').onkeydown=function(ev){if(ev.key==='Enter')go_()};if($('#lk-back'))$('#lk-back').onclick=function(){showLock()};$('#lk-fg').onclick=function(){recoverScreen(selId)}}
 if($('#lk-adm'))$('#lk-adm').onclick=function(){adminLogin(selId)};
}
function adminLogin(back){
 var adm=!!localStorage.getItem(AK);
 var o=lockBox('<p class="muted" style="margin-bottom:10px">مدير التطبيق: Mohamed Maged</p><input class="input" id="ad-p" type="password" placeholder="كلمة سر المدير" style="margin-bottom:10px">'+(adm?'':'<input class="input" id="ad-p2" type="password" placeholder="أعد كلمة السر" style="margin-bottom:10px"><p class="muted" style="margin-bottom:10px;color:#b45309">أول كلمة سر تتحط هنا هي كلمة المدير. اعملها قبل ما تدي الموبايل لحد. مفيش استرجاع لو اتنست.</p>')+'<button class="btn btn-p" id="ad-ok">'+(adm?'دخول':'إنشاء')+'</button><button class="btn btn-grey mt8" id="ad-back" style="font-size:13px">رجوع</button>');
 $('#ad-back').onclick=function(){showLock(back)};
 $('#ad-ok').onclick=function(){var pw=$('#ad-p').value,e=$('#lk-e');
  if(adm){adminCheck(pw).then(function(){adminPanel()}).catch(function(){e.textContent='كلمة السر غلط'})}
  else{if(pw.length<8){e.textContent='كلمة سر المدير 8 حروف على الأقل';return}if(pw!==$('#ad-p2').value){e.textContent='الكلمتين مش متطابقتين';return}
   adminEnc(pw,crypto.getRandomValues(new Uint8Array(16))).then(function(r){localStorage.setItem(AK,JSON.stringify(r));adminPanel()})}}}
function adminPanel(){
 var pl=profs();
 var o=lockBox('<p class="bold" style="margin-bottom:4px">لوحة مدير التطبيق</p><p class="muted small" style="margin-bottom:10px">تقدر تضيف أو تشيل أصحاب محلات. مش بتقدر تشوف بياناتهم.</p>'+(pl.length?pl.map(function(p){return '<div class="row mb8" style="justify-content:space-between"><span>'+esc(p.label||'المحل الأساسي')+'</span><span><button class="btn btn-grey" style="width:auto;padding:4px 10px;margin-left:6px" data-rs="'+esc(p.id)+'">تصفير كلمة السر</button><button class="btn btn-red" style="width:auto;padding:4px 12px" data-del="'+esc(p.id)+'">حذف</button></span></div>'}).join(''):'<p class="muted mb8">مفيش أصحاب محلات</p>')+'<hr style="margin:10px 0"><p class="bold small mb8">إضافة صاحب محل</p><input class="input mb8" id="ao-s" placeholder="اسم المحل"><input class="input mb8" id="ao-o" placeholder="اسم صاحب المحل"><input class="input mb8" id="ao-p" type="text" placeholder="كلمة سر مؤقتة (6+ حروف)"><button class="btn btn-p" id="ao-ok">إضافة</button><button class="btn btn-grey mt8" id="ao-x" style="font-size:13px">خروج</button>');
 $('#ao-x').onclick=function(){showLock()};
 $$('[data-rs]',o).forEach(function(b){b.onclick=function(){var e=$('#lk-e'),pw=$('#ao-p').value,own=$('#ao-o').value.trim()||'المالك';if(pw.length<6){e.textContent='اكتب كلمة سر جديدة 6+ في خانة كلمة السر المؤقتة أولاً';return}
  if(!b.dataset.c){b.dataset.c=1;b.textContent='هيمسح بيانات المحل! اضغط للتأكيد';return}
  var id=b.getAttribute('data-rs'),lb=(profs().filter(function(p){return p.id===id})[0]||{}).label||'المحل';adminResetShop(id,lb,pw,own,function(){adminPanel();toast('اتصفّرت كلمة سر '+lb+' وبياناته اتمسحت')})}});
 $$('[data-del]',o).forEach(function(b){b.onclick=function(){if(!b.dataset.c){b.dataset.c=1;b.textContent='تأكيد المسح؟';return}{var id=b.getAttribute('data-del');setProf(id);localStorage.removeItem(EK);localStorage.setItem(PK,JSON.stringify(profs().filter(function(p){return p.id!==id})));adminPanel()}}});
 $('#ao-ok').onclick=function(){var s=$('#ao-s').value.trim(),n=$('#ao-o').value.trim(),pw=$('#ao-p').value,e=$('#lk-e');
  if(!s||!n){e.textContent='اكتب اسم المحل والمالك';return}if(pw.length<6){e.textContent='كلمة السر 6 حروف على الأقل';return}
  var id=uid();setProf(id);saltB=crypto.getRandomValues(new Uint8Array(16));
  deriveKey(pw,saltB).then(function(k){return genDK().then(function(dk){cryptoKey=dk;db=fresh();db.shop.name=s;db.shop.owner=n;db.shop.phone='';return wrapDK(dk,k)})}).then(function(w){meta={w:w,r:null};return encryptNow()}).then(function(){cryptoKey=null;meta={w:null,r:null};db=fresh();var l=profs();l.push({id:id,label:s});localStorage.setItem(PK,JSON.stringify(l));adminPanel();toast('اتضاف: '+s)})}}

var hiddenAt=0;document.addEventListener('visibilitychange',function(){if(document.hidden)hiddenAt=Date.now();else if(cryptoKey&&hiddenAt&&Date.now()-hiddenAt>60000)lockNow()});

/* ===== notifications (owner) ===== */
function notify(type,title,body,flag){
 var n={id:uid(),ts:Date.now(),type:type,title:title,body:body,read:false};
 db.notifs.unshift(n);if(db.notifs.length>300)db.notifs.length=300;save();updateBadge();
 var on=db.settings.notifyOn[flag||type];
 if(on!==false&&window.AndroidApp&&window.AndroidApp.notify){try{window.AndroidApp.notify(title,body)}catch(e){}}
}
function updateBadge(){var c=db.notifs.filter(function(n){return !n.read}).length;var b=$('#bell-badge');b.textContent=c>99?'99+':c;b.classList.toggle('hidden',!c)}

/* ===== helpers on data ===== */
function byId(arr,id){for(var i=0;i<arr.length;i++)if(arr[i].id===id)return arr[i];return null}
function cashLog(amt,label,ref){if(!amt)return;db.cash.push({ts:Date.now(),amt:amt,label:label,ref:ref||''})}
function eff(s){return s.total-(s.ret||0)}
function vLabel(v){return [v.size,v.color].filter(Boolean).join(' / ')}
function getVar(p,vid){for(var i=0;i<p.variants.length;i++)if(p.variants[i].id===vid)return p.variants[i];return p.variants[0]}
function restock(p){p.stock=Math.round(p.variants.reduce(function(x,v){return x+v.stock},0)*1000)/1000}
function adjVar(pid,vid,d){var p=byId(db.products,pid);if(!p)return null;var v=getVar(p,vid);v.stock=Math.round((v.stock+d)*1000)/1000;restock(p);return {p:p,v:v}}
function custBal(id){ // positive = customer owes us
 var b=0;db.sales.forEach(function(s){if(s.customerId===id&&!s.void)b+=eff(s)-s.paid});
 db.payments.forEach(function(p){if(p.party==='customer'&&p.partyId===id)b-=p.amount});return b}
function supBal(id){ // positive = we owe supplier
 var b=0;db.purchases.forEach(function(s){if(s.supplierId===id)b+=s.total-s.paid-(s.ret||0)});
 db.payments.forEach(function(p){if(p.party==='supplier'&&p.partyId===id)b-=p.amount});return b}
function stockValue(){var v=0;db.products.forEach(function(p){v+=Math.max(0,p.stock)*p.cost});return v}
function pieces(){return db.products.reduce(function(x,p){return x+Math.max(0,p.stock)},0)}
function lowStock(){return db.products.filter(function(p){return p.stock<=(p.low!=null?p.low:db.shop.lowDefault)})}
function saleProfit(s){var p=0;s.items.forEach(function(i){p+=(i.price-i.cost)*i.qty});return p-(s.discount||0)-(s.retProfit||0)}
function periodSales(from,to){return db.sales.filter(function(s){return s.ts>=from&&s.ts<to&&!s.void})}
function startOfDay(d){d=d?new Date(d):new Date();d.setHours(0,0,0,0);return d.getTime()}
function startOfMonth(){var d=new Date();d.setDate(1);d.setHours(0,0,0,0);return d.getTime()}
var DAY=86400000;

/* ===== UI plumbing ===== */
var stack=[],curTab='home';
function toast(msg){var t=$('#toast');t.textContent=msg;t.classList.remove('hidden');clearTimeout(toast.t);toast.t=setTimeout(function(){t.classList.add('hidden')},2200)}
function openModal(title,html,onMount){$('#modal-title').textContent=title;$('#modal-body').innerHTML=html;$('#modal-wrap').classList.remove('hidden');if(onMount)onMount($('#modal-body'))}
function closeModal(){$('#modal-wrap').classList.add('hidden');$('#modal-body').innerHTML=''}
$('#modal-x').onclick=closeModal;$('#modal-overlay').onclick=closeModal;
function confirmBox(msg,yes,cb){openModal('تأكيد','<p class="mb12">'+esc(msg)+'</p><div class="btn-row"><button class="btn btn-grey" id="c-no">إلغاء</button><button class="btn btn-red" id="c-yes">'+esc(yes||'تأكيد')+'</button></div>',function(b){$('#c-no',b).onclick=closeModal;$('#c-yes',b).onclick=function(){closeModal();cb()}})}
function setTitle(t,sub,back){$('#tb-title').textContent=t;$('#tb-sub').textContent=sub||'';$('#tb-back').classList.toggle('hidden',!back)}
function go(name,arg,push){
 if(push)stack.push({name:curName,arg:curArg});
 curName=name;curArg=arg;render()}
var curName='home',curArg=null;
function goTab(t){stack=[];curTab=t;curName=t;curArg=null;render()}
$('#tb-back').onclick=back;
function back(){if(!$('#modal-wrap').classList.contains('hidden')){closeModal();return true}
 if(stack.length){var s=stack.pop();curName=s.name;curArg=s.arg;render();return true}
 if(curName!=='home'){goTab('home');return true}return false}
window.__back=back;
$$('#bottomnav .nav-btn').forEach(function(b){b.onclick=function(){var n=b.dataset.nav;if(n==='sale'){stack=[];curTab='home';go('sale',null,false);return}goTab(n)}});
$('#tb-bell').onclick=function(){go('notifs',null,true)};
$('#tb-more').onclick=function(){go('more',null,true)};

function render(){
 var v=$('#view');document.body.classList.remove('print-mode');
 var tabMap={home:'home',invoices:'invoices',products:'products',accounts:'accounts'};
 $$('#bottomnav .nav-btn').forEach(function(b){b.classList.toggle('active',b.dataset.nav===curTab&&b.dataset.nav!=='sale')});
 var R=routes[curName]||routes.home;v.innerHTML='';R(v,curArg);v.scrollTop=0;updateBadge()}
var routes={};

/* ===== HOME ===== */
routes.home=function(v){
 setTitle(db.shop.name,db.shop.owner?'صاحب المحل: '+db.shop.owner:'صاحب المحل: (اسم المالك)',false);
 var t0=startOfDay(),t1=t0+DAY,m0=startOfMonth();
 var ts=periodSales(t0,t1),ms=periodSales(m0,t1);
 var sum=function(a,f){return a.reduce(function(x,s){return x+f(s)},0)};
 var todayTotal=sum(ts,eff),todayProfit=sum(ts,saleProfit);
 var monthTotal=sum(ms,eff),monthProfit=sum(ms,saleProfit);
 var owedToUs=0;db.customers.forEach(function(c){var b=custBal(c.id);if(b>0)owedToUs+=b});
 var weOwe=0;db.suppliers.forEach(function(c){var b=supBal(c.id);if(b>0)weOwe+=b});
 var todayExp=db.expenses.filter(function(e){return e.ts>=t0&&e.ts<t1}).reduce(function(x,e){return x+e.amount},0);
 var low=lowStock();
 var h='<div class="hero"><div class="h-name">'+esc(db.shop.owner?'أهلاً '+db.shop.owner:'أهلاً بك')+' 👋</div><div class="h-date">'+new Date().toLocaleDateString('ar-EG',{weekday:'long',day:'numeric',month:'long'})+'</div>'+
 '<div class="hero-grid"><div class="hero-cell"><div class="v">'+money(todayTotal)+'</div><div class="k">مبيعات اليوم ('+ts.length+')</div></div><div class="hero-cell"><div class="v">'+pv(money(todayProfit-todayExp))+'</div><div class="k">صافي ربح اليوم</div></div></div></div>';
 h+='<div class="qa-grid">'+
 qa('🛒','#d1fae5','بيع','sale')+qa('📥','#dbeafe','شراء','purchase')+qa('💵','#fef3c7','مصروف','expense')+qa('📊','#ede9fe','تقارير','reports')+'</div>';
 h+='<div class="stat-grid">'+
 '<div class="stat"><span class="ic">📅</span><div class="k">مبيعات الشهر</div><div class="v">'+money(monthTotal)+'</div></div>'+
 '<div class="stat"><span class="ic">💰</span><div class="k">ربح الشهر</div><div class="v green">'+pv(money(monthProfit))+'</div></div>'+
 '<div class="stat"><span class="ic">🧑‍🤝‍🧑</span><div class="k">ليك عند العملاء</div><div class="v gold">'+money(owedToUs)+'</div></div>'+
 '<div class="stat"><span class="ic">🏭</span><div class="k">عليك للموردين</div><div class="v red">'+money(weOwe)+'</div></div>'+
 '<div class="stat"><span class="ic">📦</span><div class="k">قيمة المخزون ('+pieces()+' قطعة)</div><div class="v">'+money(stockValue())+'</div></div>'+
 '<div class="stat"><span class="ic">⚠️</span><div class="k">أصناف قاربت تخلص</div><div class="v '+(low.length?'red':'')+'">'+low.length+'</div></div></div>';
 if(low.length){h+='<div class="card"><div class="bold mb8">⚠️ محتاجة تتجدد</div>'+low.slice(0,5).map(function(p){return '<div class="rpt-row"><span>'+esc(p.name)+'</span><span class="red bold">'+p.stock+' '+esc(p.unit||'')+'</span></div>'}).join('')+'</div>'}
 h+=chart7();
 var recent=db.sales.slice(-4).reverse();
 h+='<div class="page-title">آخر العمليات</div>';
 h+=recent.length?recent.map(saleRow).join(''):'<div class="empty"><span class="big">🧾</span>لسه مفيش مبيعات. دوس على زرار + بيع</div>';
 v.innerHTML=h;
 $$('.qa',v).forEach(function(b){b.onclick=function(){go(b.dataset.go,null,true)}});bindHp(v);
 bindRows(v);
 if(!db.products.length){var c=document.createElement('div');c.className='card';c.innerHTML='<div class="bold mb8">ابدأ في 3 خطوات</div><p class="muted mb8">1) اضبط بيانات المحل من ⚙️  2) ضيف أصنافك  3) اعمل أول فاتورة بيع</p><button class="btn btn-p" id="st-add">ضيف أول صنف</button>';v.insertBefore(c,v.children[1]);$('#st-add',c).onclick=function(){productForm()}}
};
function qa(ic,bg,t,go){return '<button class="qa" data-go="'+go+'"><div class="ic" style="background:'+bg+'">'+ic+'</div><span class="t">'+t+'</span></button>'}
function bindRows(v){$$('[data-sale]',v).forEach(function(e){e.onclick=function(){go('saleView',e.dataset.sale,true)}});$$('[data-pur]',v).forEach(function(e){e.onclick=function(){go('purView',e.dataset.pur,true)}})}
function saleRow(s){var c=s.customerId?byId(db.customers,s.customerId):null;var due=eff(s)-s.paid;
 return '<div class="list-item" data-sale="'+s.id+'"><div class="li-ic" style="background:#d1fae5">🧾</div><div class="li-main"><div class="li-t">فاتورة #'+s.no+(s.void?' (ملغاة)':'')+'</div><div class="li-s">'+esc(c?c.name:'عميل نقدي')+' · '+fdate(s.ts)+'</div></div><div class="li-end"><div class="bold">'+money(eff(s))+'</div>'+(s.ret?'<span class="chip gold">مرتجع</span> ':'')+(due>0&&!s.void?'<span class="chip red">متبقي '+money(due)+'</span>':'<span class="chip">مدفوعة</span>')+'</div></div>'}

/* ===== PRODUCTS ===== */
routes.products=function(v,arg){
 setTitle('الأصناف','المخزون والأسعار',false);
 var q=(arg&&arg.q)||'';
 v.innerHTML='<div class="searchbar"><span class="s-ic">🔍</span><input class="input" id="p-q" placeholder="ابحث بالاسم أو الباركود" value="'+esc(q)+'"></div><div class="btn-row mb12"><button class="btn btn-p" id="p-add">＋ صنف جديد</button><button class="btn btn-line" id="p-low">⚠️ الناقص</button></div><div id="p-list"></div>';
 function draw(){var qq=$('#p-q').value.trim().toLowerCase();
  var list=db.products.filter(function(p){return !qq||p.name.toLowerCase().indexOf(qq)>-1||(p.barcode||'').indexOf(qq)>-1}).sort(function(a,b){return a.name.localeCompare(b.name,'ar')});
  $('#p-list').innerHTML=list.length?list.map(function(p){var lo=p.stock<=(p.low!=null?p.low:db.shop.lowDefault);
   return '<div class="list-item" data-p="'+p.id+'"><div class="li-ic" style="background:'+(lo?'#fee2e2':'#ecfdf5')+'">📦</div><div class="li-main"><div class="li-t">'+esc(p.name)+'</div><div class="li-s">شراء '+money(p.cost)+' · بيع '+money(p.price)+'</div></div><div class="li-end"><div class="bold '+(lo?'red':'')+'">'+p.stock+' '+esc(p.unit||'')+'</div></div></div>'}).join(''):'<div class="empty"><span class="big">📦</span>مفيش أصناف'+(qq?' بالاسم ده':' لسه')+'</div>';
  $$('[data-p]',$('#p-list')).forEach(function(e){e.onclick=function(){go('productView',e.dataset.p,true)}})}
 $('#p-q').oninput=draw;$('#p-add').onclick=function(){productForm()};
 $('#p-low').onclick=function(){var l=lowStock();openModal('أصناف ناقصة',l.length?l.map(function(p){return '<div class="rpt-row"><span>'+esc(p.name)+'</span><b class="red">'+p.stock+'</b></div>'}).join(''):'<p class="center muted">كل الأصناف كويسة 👍</p>')};
 draw()};
function productForm(p){var e=!!p;p=p||{name:'',barcode:'',unit:'قطعة',cost:'',price:'',stock:'',low:''};
 openModal(e?'تعديل صنف':'صنف جديد','<label class="f"><span>اسم الصنف</span><input class="input" id="f-n" value="'+esc(p.name)+'"></label>'+
 '<div class="f-row"><label class="f"><span>سعر الشراء</span><input class="input" id="f-c" type="number" inputmode="decimal" value="'+esc(p.cost)+'"></label><label class="f"><span>سعر البيع</span><input class="input" id="f-p" type="number" inputmode="decimal" value="'+esc(p.price)+'"></label></div>'+
 '<div class="f-row"><label class="f"><span>الكمية الحالية</span><input class="input" id="f-s" type="number" inputmode="decimal" value="'+esc(p.stock)+'"></label><label class="f"><span>الوحدة</span><input class="input" id="f-u" value="'+esc(p.unit||'')+'"></label></div>'+
 '<div class="f-row"><label class="f"><span>حد التنبيه</span><input class="input" id="f-l" type="number" inputmode="decimal" placeholder="'+db.shop.lowDefault+'" value="'+esc(p.low==null?'':p.low)+'"></label><label class="f"><span>باركود (اختياري)</span><input class="input" id="f-b" value="'+esc(p.barcode||'')+'"></label></div>'+
 '<button class="btn btn-p" id="f-ok">حفظ</button>',function(b){$('#f-ok',b).onclick=function(){
  var n=$('#f-n',b).value.trim();if(!n){toast('اكتب اسم الصنف');return}
  var price=num($('#f-p',b).value);if(price<=0){toast('اكتب سعر البيع');return}
  var o=e?p:{id:uid(),ts:Date.now()};o.name=n;o.cost=num($('#f-c',b).value);o.price=price;o.stock=num($('#f-s',b).value);o.unit=$('#f-u',b).value.trim()||'قطعة';
  var l=$('#f-l',b).value.trim();o.low=l===''?null:num(l);o.barcode=$('#f-b',b).value.trim();
  if(!e)db.products.push(o);save();closeModal();toast('اتحفظ');notify('product',(e?'✏️ تعديل صنف: ':'➕ صنف جديد: ')+o.name,'بيع '+money(o.price)+' · كمية '+o.stock,'product');render()}})}
routes.productView=function(v,id){var p=byId(db.products,id);if(!p){back();return}
 setTitle(p.name,'تفاصيل الصنف',true);
 var sold=0,rev=0;db.sales.forEach(function(s){if(s.void)return;s.items.forEach(function(i){if(i.pid===id){sold+=i.qty;rev+=i.qty*i.price}})});
 v.innerHTML='<div class="card"><div class="rpt-row"><span>المخزون</span><b>'+p.stock+' '+esc(p.unit)+'</b></div><div class="rpt-row"><span>سعر الشراء</span><b>'+money(p.cost)+'</b></div><div class="rpt-row"><span>سعر البيع</span><b>'+money(p.price)+'</b></div><div class="rpt-row"><span>هامش الربح</span><b class="green">'+money(p.price-p.cost)+'</b></div><div class="rpt-row"><span>اتباع</span><b>'+sold+'</b></div><div class="rpt-row"><span>إجمالي المبيعات</span><b>'+money(rev)+'</b></div></div>'+
 '<div class="btn-row mb8"><button class="btn btn-p" id="pv-e">تعديل</button><button class="btn btn-line" id="pv-adj">جرد / تعديل كمية</button></div><button class="btn btn-red" id="pv-d">حذف الصنف</button>';
 $('#pv-e').onclick=function(){productForm(p)};
 $('#pv-adj').onclick=function(){openModal('تعديل الكمية','<label class="f"><span>الكمية الفعلية الآن</span><input class="input" id="a-q" type="number" inputmode="decimal" value="'+p.stock+'"></label><button class="btn btn-p" id="a-ok">حفظ</button>',function(b){$('#a-ok',b).onclick=function(){var old=p.stock;p.variants=[{id:'v0',size:'',color:'',stock:num($('#a-q',b).value)}];restock(p);save();closeModal();notify('stock','جرد: '+p.name,'اتغيرت الكمية من '+old+' إلى '+p.stock,'lowstock');checkLow(p);render()}})};
 $('#pv-d').onclick=function(){confirmPw('حذف '+p.name+'؟ الفواتير القديمة مش هتتأثر.','حذف',function(){db.products=db.products.filter(function(x){return x.id!==id});save();notify('product','🗑 اتحذف صنف',p.name,'product');toast('اتحذف');back()})}};
function checkLow(p){var lim=p.low!=null?p.low:db.shop.lowDefault;if(p.stock<=lim)notify('lowstock','⚠️ '+p.name+' قارب على الخلاص','المتبقي '+p.stock+' '+(p.unit||''),'lowstock')}

/* ===== PARTIES (customers + suppliers) ===== */
var accTab='customer';
routes.accounts=function(v){
 setTitle('الحسابات','العملاء والموردين',false);
 v.innerHTML='<div class="seg"><button data-t="customer" class="'+(accTab==='customer'?'on':'')+'">👥 العملاء</button><button data-t="supplier" class="'+(accTab==='supplier'?'on':'')+'">🏭 الموردين</button></div><button class="btn btn-p mb12" id="ac-add">＋ '+(accTab==='customer'?'عميل جديد':'مورد جديد')+'</button><div id="ac-list"></div>';
 $$('.seg button',v).forEach(function(b){b.onclick=function(){accTab=b.dataset.t;render()}});
 $('#ac-add').onclick=function(){partyForm(accTab)};
 var arr=accTab==='customer'?db.customers:db.suppliers;
 $('#ac-list').innerHTML=arr.length?arr.map(function(c){var b=accTab==='customer'?custBal(c.id):supBal(c.id);
  return '<div class="list-item" data-id="'+c.id+'"><div class="li-ic" style="background:#eff6ff">'+(accTab==='customer'?'👤':'🏭')+'</div><div class="li-main"><div class="li-t">'+esc(c.name)+'</div><div class="li-s">'+esc(c.phone||'بدون رقم')+'</div></div><div class="li-end">'+(b>0?'<span class="chip red">'+(accTab==='customer'?'عليه ':'عليك ')+money(b)+'</span>':b<0?'<span class="chip gold">رصيد '+money(-b)+'</span>':'<span class="chip">متساوي</span>')+'</div></div>'}).join(''):'<div class="empty"><span class="big">'+(accTab==='customer'?'👥':'🏭')+'</span>لسه مفيش حد</div>';
 $$('[data-id]',v).forEach(function(e){e.onclick=function(){go('partyView',{kind:accTab,id:e.dataset.id},true)}})};
function partyForm(kind,c,cb){var e=!!c;c=c||{name:'',phone:'',note:'',limit:''};
 openModal(e?'تعديل':(kind==='customer'?'عميل جديد':'مورد جديد'),'<label class="f"><span>الاسم</span><input class="input" id="pf-n" value="'+esc(c.name)+'"></label><label class="f"><span>رقم الموبايل</span><input class="input" id="pf-p" type="tel" value="'+esc(c.phone)+'"></label>'+(kind==='customer'?'<label class="f"><span>حد الدين (اختياري)</span><input class="input" id="pf-l" type="number" inputmode="decimal" value="'+esc(c.limit)+'"></label>':'')+(kind==='customer'?'<label class="f"><span>نوع العميل</span><select class="input" id="pf-ty"><option value="retail"'+(c.type==='wholesale'?'':' selected')+'>قطاعي</option><option value="wholesale"'+(c.type==='wholesale'?' selected':'')+'>جملة (تاجر)</option></select></label>':'')+'<label class="f"><span>ملاحظة</span><input class="input" id="pf-t" value="'+esc(c.note||'')+'"></label><button class="btn btn-p" id="pf-ok">حفظ</button>',function(b){$('#pf-ok',b).onclick=function(){var n=$('#pf-n',b).value.trim();if(!n){toast('اكتب الاسم');return}
  var o=e?c:{id:uid(),ts:Date.now()};o.name=n;o.phone=$('#pf-p',b).value.trim();o.note=$('#pf-t',b).value.trim();if(kind==='customer')o.type=$('#pf-ty',b).value;if(kind==='customer')o.limit=$('#pf-l',b).value===''?'':num($('#pf-l',b).value);
  if(!e)(kind==='customer'?db.customers:db.suppliers).push(o);save();notify('party',(e?'✏️ تعديل ':'➕ ')+(kind==='customer'?'عميل: ':'مورد: ')+o.name,o.phone||'','party');closeModal();toast('اتحفظ');if(cb)cb(o);else render()}})}
routes.partyView=function(v,a){var isC=a.kind==='customer';var c=byId(isC?db.customers:db.suppliers,a.id);if(!c){back();return}
 setTitle(c.name,isC?'حساب عميل':'حساب مورد',true);
 var bal=isC?custBal(c.id):supBal(c.id);
 var ev=[];
 if(isC)db.sales.forEach(function(s){if(s.customerId===c.id&&!s.void)ev.push({ts:s.ts,t:'فاتورة #'+s.no,amt:s.total,paid:s.paid,k:'sale',id:s.id})});
 else db.purchases.forEach(function(s){if(s.supplierId===c.id)ev.push({ts:s.ts,t:'شراء #'+s.no,amt:s.total,paid:s.paid,k:'pur',id:s.id})});
 db.payments.forEach(function(p){if(p.party===a.kind&&p.partyId===c.id)ev.push({ts:p.ts,t:'دفعة'+(p.note?' · '+p.note:''),pay:p.amount,k:'pay'})});
 ev.sort(function(x,y){return y.ts-x.ts});
 v.innerHTML='<div class="hero"><div class="h-name">'+esc(c.name)+'</div><div class="h-date">'+esc(c.phone||'')+'</div><div class="hero-grid"><div class="hero-cell"><div class="v">'+money(Math.abs(bal))+'</div><div class="k">'+(bal>0?(isC?'عليه':'عليك'):bal<0?'رصيد زيادة':'الحساب متساوي')+'</div></div></div></div>'+
 '<div class="btn-row mb12"><button class="btn btn-p" id="pv-pay">'+(isC?'💵 استلام دفعة':'💸 سداد دفعة')+'</button>'+(c.phone?'<a class="btn btn-line" href="tel:'+esc(c.phone)+'" style="text-decoration:none">📞 اتصل</a>':'')+'</div>'+
 '<div class="btn-row mb8"><button class="btn btn-line" id="pv-st">📤 كشف حساب</button>'+(isC&&c.phone&&bal>0?'<button class="btn btn-g" id="pv-wa">💬 تذكير واتساب</button>':'')+'</div><div class="btn-row mb12"><button class="btn btn-grey" id="pv-e">تعديل</button><button class="btn btn-red" id="pv-d">حذف</button></div>'+
 '<div class="page-title">كشف الحساب</div>'+(ev.length?ev.map(function(e){return '<div class="list-item" '+(e.k==='sale'?'data-sale="'+e.id+'"':e.k==='pur'?'data-pur="'+e.id+'"':'')+'><div class="li-ic" style="background:'+(e.k==='pay'?'#fef3c7':'#d1fae5')+'">'+(e.k==='pay'?'💵':'🧾')+'</div><div class="li-main"><div class="li-t">'+esc(e.t)+'</div><div class="li-s">'+fdate(e.ts)+'</div></div><div class="li-end">'+(e.k==='pay'?'<b class="green">-'+money(e.pay)+'</b>':'<b>'+money(e.amt)+'</b><div class="small muted">مدفوع '+money(e.paid)+'</div>')+'</div></div>'}).join(''):'<div class="empty">مفيش حركات</div>');
 bindRows(v);
 $('#pv-pay').onclick=function(){openModal(isC?'استلام دفعة':'سداد دفعة','<label class="f"><span>المبلغ</span><input class="input" id="py-a" type="number" inputmode="decimal" value="'+(bal>0?bal:'')+'"></label><label class="f"><span>ملاحظة</span><input class="input" id="py-n"></label><button class="btn btn-p" id="py-ok">حفظ</button>',function(b){$('#py-ok',b).onclick=function(){var amt=num($('#py-a',b).value);if(amt<=0){toast('اكتب مبلغ');return}
  db.payments.push({id:uid(),ts:Date.now(),party:a.kind,partyId:c.id,amount:amt,note:$('#py-n',b).value.trim()});cashLog(isC?amt:-amt,(isC?'دفعة من ':'سداد لـ ')+c.name,(isC?'ar:':'ap:')+c.id);save();closeModal();
  notify('payment',(isC?'💵 دفعة من ':'💸 سداد لـ ')+c.name,money(amt)+' · المتبقي '+money(Math.max(0,(isC?custBal(c.id):supBal(c.id)))),'payment');render()}})};
 $('#pv-e').onclick=function(){partyForm(a.kind,c)};
 $('#pv-st').onclick=function(){var L=[db.shop.name+' - كشف حساب: '+c.name,'التاريخ: '+fdate(Date.now()),''];ev.slice().sort(function(x,y){return x.ts-y.ts}).forEach(function(e){L.push(fdate(e.ts)+' | '+e.t+' | '+(e.pay!=null?(isC?'دفعة ':'سداد ')+money(e.pay):'إجمالي '+money(e.amt)+' / مدفوع '+money(e.paid)))});L.push('');L.push((bal>0?(isC?'المتبقي عليك: ':'المتبقي لك عندنا: '):bal<0?'رصيد زيادة: ':'الحساب متساوي ')+(bal?money(Math.abs(bal)):''));var txt=L.join('\n');if(window.AndroidApp&&window.AndroidApp.share)window.AndroidApp.share(txt);else if(navigator.share)navigator.share({text:txt});else{toast('المشاركة مش متاحة هنا')}};
 var wa=$('#pv-wa');if(wa)wa.onclick=function(){var ph=c.phone.replace(/\D/g,'');if(ph.indexOf('0')===0)ph='2'+ph;var m='أهلاً '+c.name+'، تذكير ودي بالمبلغ المتبقي '+money(bal)+' في '+db.shop.name+'. شكراً لتعاملك معانا.';openLink('https://wa.me/'+ph+'?text='+encodeURIComponent(m))};
 $('#pv-d').onclick=function(){confirmPw('حذف '+c.name+'؟ الفواتير هتفضل موجودة.','حذف',function(){if(isC)db.customers=db.customers.filter(function(x){return x.id!==c.id});else db.suppliers=db.suppliers.filter(function(x){return x.id!==c.id});save();back()})}};
function doPrint(){if(window.AndroidApp&&window.AndroidApp.print)window.AndroidApp.print();else window.print()}
function openLink(u){if(window.AndroidApp&&window.AndroidApp.open)window.AndroidApp.open(u);else window.open(u,'_blank')}

/* ===== SALE builder ===== */
var cart=null;
function newCart(){return{items:[],customerId:'',discount:0,discPct:0,mode:'retail',paid:null,note:''}}
routes.sale=function(v){
 setTitle('فاتورة بيع جديدة','',true);if(!cart)cart=newCart();
 v.innerHTML='<label class="f"><span>العميل</span><div class="row"><select class="input grow" id="s-c"><option value="">عميل نقدي</option>'+db.customers.map(function(c){return '<option value="'+c.id+'"'+(cart.customerId===c.id?' selected':'')+'>'+esc(c.name)+'</option>'}).join('')+'</select><button class="btn btn-line btn-sm" id="s-nc">＋</button></div></label>'+
 '<div class="seg" id="s-mode"><button data-md="retail" class="'+(cart.mode==='retail'?'on':'')+'">قطاعي</button><button data-md="wholesale" class="'+(cart.mode==='wholesale'?'on':'')+'">جملة</button></div>'+
 '<div class="suggest"><div class="searchbar" style="margin-bottom:0"><span class="s-ic">🔍</span><input class="input" id="s-q" placeholder="ابحث عن صنف أو اكتب الباركود" autocomplete="off"></div><div id="s-sg" class="suggest-list hidden"></div></div>'+
 '<div class="mt12" id="s-items"></div><div id="s-foot"></div>';
 function setMode(m){cart.mode=m;cart.items.forEach(function(i){var p=byId(db.products,i.pid);if(p)i.price=unitPrice(p,m)});$$('#s-mode button').forEach(function(b){b.classList.toggle('on',b.dataset.md===m)});drawItems();drawFoot()}
 $$('#s-mode button').forEach(function(b){b.onclick=function(){setMode(b.dataset.md)}});
 $('#s-c').onchange=function(){cart.customerId=this.value;var cc=byId(db.customers,this.value);if(cc&&cc.type==='wholesale')setMode('wholesale');else drawFoot()};
 $('#s-nc').onclick=function(){partyForm('customer',null,function(o){cart.customerId=o.id;render()})};
 var q=$('#s-q'),sg=$('#s-sg');
 q.oninput=function(){var t=q.value.trim().toLowerCase();if(!t){sg.classList.add('hidden');return}
  var m=db.products.filter(function(p){return p.name.toLowerCase().indexOf(t)>-1||(p.barcode||'')===t}).slice(0,8);
  sg.innerHTML=m.length?m.map(function(p){return '<div class="suggest-item" data-p="'+p.id+'"><span>'+esc(p.name)+'</span><span class="muted">'+money(p.price)+' · متاح '+p.stock+'</span></div>'}).join(''):'<div class="suggest-item muted">مفيش نتيجة</div>';
  sg.classList.remove('hidden');$$('[data-p]',sg).forEach(function(e){e.onclick=function(){addToCart(e.dataset.p);q.value='';sg.classList.add('hidden')}})};
 drawItems();drawFoot()};
function unitPrice(p,mode){if(mode==='wholesale'&&p.wholesale>0)return p.wholesale;if(p.offer>0&&p.offer<p.price)return p.offer;return p.price}
function addToCart(pid){var p=byId(db.products,pid);if(!p)return;var it=null;cart.items.forEach(function(i){if(i.pid===pid)it=i});
 if(it)it.qty+=1;else cart.items.push({pid:pid,name:p.name,qty:1,price:p.price,cost:p.cost,unit:p.unit});drawItems();drawFoot()}
function cartTotal(){var s=0;cart.items.forEach(function(i){s+=i.qty*i.price});var d=Math.min((cart.discount||0)+s*(cart.discPct||0)/100,s);d=Math.round(d*100)/100;var after=s-d;var tax=after*(db.shop.taxRate||0)/100;return{sub:s,disc:d,tax:tax,total:after+tax}}
function drawItems(){var el=$('#s-items');if(!el)return;
 el.innerHTML=cart.items.length?cart.items.map(function(i,ix){return '<div class="inv-item"><div class="grow"><div class="bold small">'+esc(i.name)+'</div><div class="row mt8"><input class="input" style="width:90px;padding:6px 8px" type="number" inputmode="decimal" value="'+i.price+'" data-pr="'+ix+'"><span class="muted">× '+money(i.qty*i.price)+'</span></div></div><div class="qty-box"><button data-m="'+ix+'">−</button><span class="q">'+i.qty+'</span><button data-pl="'+ix+'">＋</button></div><button class="icon-btn" style="background:#fee2e2;color:#dc2626" data-x="'+ix+'">✕</button></div>'}).join(''):'<div class="empty"><span class="big">🛒</span>ضيف أصناف للفاتورة</div>';
 $$('[data-m]',el).forEach(function(b){b.onclick=function(){var i=cart.items[b.dataset.m];i.qty=Math.max(1,i.qty-1);drawItems();drawFoot()}});
 $$('[data-pl]',el).forEach(function(b){b.onclick=function(){cart.items[b.dataset.pl].qty+=1;drawItems();drawFoot()}});
 $$('[data-x]',el).forEach(function(b){b.onclick=function(){cart.items.splice(b.dataset.x,1);drawItems();drawFoot()}});
 $$('[data-pr]',el).forEach(function(b){b.onchange=function(){cart.items[b.dataset.pr].price=num(b.value);drawItems();drawFoot()}})}
function cartSig(){return JSON.stringify([cart.items.map(function(i){return [i.pid,i.vid,i.qty,i.price]}),cart.discount,cart.discPct,cart.customerId])}
function drawFoot(){var el=$('#s-foot');if(!el)return;var t=cartTotal();var sg=cartSig();if(cart.psig!==sg)cart.paid=null;
 var cc=cart.customerId?byId(db.customers,cart.customerId):null,bal=cc?custBal(cc.id):0,credit=bal<0?-bal:0,useCr=Math.min(credit,t.total);
 var paid=cart.paid==null?t.total-useCr:cart.paid;
 el.innerHTML='<div class="f-row"><label class="f"><span>خصم (ج.م)</span><input class="input" id="s-d" type="number" inputmode="decimal" value="'+(cart.discount||'')+'"></label><label class="f"><span>خصم %</span><input class="input" id="s-dp" type="number" inputmode="decimal" value="'+(cart.discPct||'')+'"></label></div><div class="f-row"><label class="f"><span>المدفوع</span><input class="input" id="s-p" type="number" inputmode="decimal" value="'+paid+'"></label></div>'+
 '<div class="card small">'+'<div class="rpt-row"><span>المجموع</span><b>'+money(t.sub)+'</b></div>'+(t.disc?'<div class="rpt-row"><span>الخصم</span><b class="red">-'+money(t.disc)+'</b></div><div class="rpt-row"><span>بعد الخصم</span><b>'+money(t.sub-t.disc)+'</b></div>':'')+(t.tax?'<div class="rpt-row"><span>ضريبة '+db.shop.taxRate+'%</span><b>'+money(t.tax)+'</b></div>':'')+'</div>'+(useCr?'<div class="card small gold bold">رصيد العميل '+money(credit)+' اتخصم منه '+money(useCr)+' تلقائي</div>':'')+(bal>0?'<div class="card small red bold">دين سابق على العميل '+money(bal)+' · بعد الفاتورة '+money(bal+Math.max(0,t.total-paid))+'</div>':'')+'<div class="total-bar"><div><div class="small">الإجمالي'+(t.tax?' (شامل ضريبة '+db.shop.taxRate+'%)':'')+'</div><div class="tv">'+money(t.total)+'</div></div><div class="small">المتبقي<br><b>'+money(Math.max(0,t.total-paid))+'</b></div></div>'+
 '<button class="btn btn-p" id="s-ok">✔ حفظ الفاتورة</button><button class="btn btn-grey mt8" id="s-clr">مسح</button>';
 $('#s-d').onchange=function(){cart.discount=num(this.value);cart.paid=null;drawFoot()};
 $('#s-dp').onchange=function(){cart.discPct=Math.min(100,num(this.value));cart.paid=null;drawFoot()};
 $('#s-p').onchange=function(){cart.paid=num(this.value);cart.psig=cartSig();drawFoot()};
 $('#s-clr').onclick=function(){cart=newCart();render()};
 $('#s-ok').onclick=saveSale}
function saveSale(){
 if(!cart.items.length){toast('الفاتورة فاضية');return}
 var t=cartTotal();if(cart.psig!==cartSig())cart.paid=null;var cc0=cart.customerId?byId(db.customers,cart.customerId):null,bal0=cc0?custBal(cc0.id):0;var paid=cart.paid==null?t.total-Math.min(bal0<0?-bal0:0,t.total):cart.paid;
 if(paid<0)paid=0;if(paid>t.total)paid=t.total;
 var c=cart.customerId?byId(db.customers,cart.customerId):null;
 if(paid<t.total&&!c){toast('اختار عميل لو فيه متبقي (آجل)');return}
 for(var i=0;i<cart.items.length;i++){var it=cart.items[i],p=byId(db.products,it.pid),vv=p&&getVar(p,it.vid);if(vv&&vv.stock<it.qty){if(!window.confirm('المتاح من '+it.name+' ('+vv.stock+') أقل من المطلوب. تكمل؟'))return}}
 if(c&&c.limit!==''&&c.limit!=null&&custBal(c.id)+(t.total-paid)>c.limit){if(!window.confirm('العميل هيعدي حد الدين ('+money(c.limit)+'). تكمل؟'))return}
 db.seq.sale++;
 var s={id:uid(),no:db.seq.sale,ts:Date.now(),customerId:cart.customerId||'',items:cart.items.map(function(x){return{pid:x.pid,vid:x.vid,name:x.name,qty:x.qty,price:x.price,list:x.list,cost:x.cost,unit:x.unit}}),discount:t.disc,tax:t.tax,total:t.total,paid:paid};
 db.sales.push(s);cashLog(paid,'بيع #'+s.no,'ar:'+(s.customerId||''));var lows=[];
 s.items.forEach(function(it){var r=adjVar(it.pid,it.vid,-it.qty);if(r){lows.push(r.p);if(r.v.stock<=0)notify('lowstock','🚫 خلص: '+it.name,'المقاس/اللون ده خلص من المخزون','lowstock')}});save();
 notify('sale','🧾 بيع جديد #'+s.no+' — '+money(s.total),(c?c.name:'عميل نقدي')+' · '+s.items.length+' صنف'+(s.total-paid>0?' · متبقي '+money(s.total-paid):''),'sale');
 if(db.settings.bigSale&&s.total>=db.settings.bigSale)notify('sale','💎 فاتورة كبيرة',money(s.total)+' (#'+s.no+')','sale');
 if(s.total-paid>0)notify('debt','📝 بيع آجل',(c?c.name:'')+' عليه '+money(s.total-paid),'debt');
 lows.forEach(checkLow);
 cart=null;stack=[];curTab='invoices';go('saleView',s.id,false)}
routes.saleView=function(v,id){var s=byId(db.sales,id);if(!s){back();return}
 setTitle('فاتورة #'+s.no,'',true);var c=s.customerId?byId(db.customers,s.customerId):null;
 v.innerHTML=invoiceHtml(s,c,'فاتورة بيع')+'<div class="no-print"><div class="btn-row mb8"><button class="btn btn-p" id="i-pr">📄 حفظ PDF / طباعة</button><button class="btn btn-g" id="i-sh">📤 مشاركة</button></div>'+
 (s.total-s.paid>0&&!s.void?'<button class="btn btn-line mb8" id="i-pay">💵 تحصيل المتبقي</button>':'')+
 (!s.void?'<button class="btn btn-red" id="i-void">إلغاء الفاتورة (يرجع المخزون)</button>':'')+'</div>';
 $('#i-pr').onclick=function(){doPrint()};
 $('#i-sh').onclick=function(){var txt=invoiceText(s,c);if(window.AndroidApp&&window.AndroidApp.share)window.AndroidApp.share(txt);else if(navigator.share)navigator.share({text:txt});else{toast('مش متاح')}};
 var ip=$('#i-pay');if(ip)ip.onclick=function(){var due=s.total-s.paid;openModal('تحصيل','<label class="f"><span>المبلغ</span><input class="input" id="q-a" type="number" inputmode="decimal" value="'+due+'"></label><button class="btn btn-p" id="q-ok">حفظ</button>',function(b){$('#q-ok',b).onclick=function(){var a=Math.min(num($('#q-a',b).value),due);if(a<=0)return;s.paid+=a;save();closeModal();notify('payment','💵 تحصيل على فاتورة #'+s.no,money(a)+(c?' من '+c.name:''),'payment');render()}})};
 var iv=$('#i-void');if(iv)iv.onclick=function(){confirmPw('إلغاء فاتورة #'+s.no+'؟','إلغاء الفاتورة',function(){s.void=true;s.items.forEach(function(it){adjVar(it.pid,it.vid,it.qty-(it.rq||0))});save();notify('sale','🚫 اتلغت فاتورة #'+s.no,money(s.total),'sale');render()})}};
function invoiceText(s,c){var l=[db.shop.name,'فاتورة #'+s.no+' - '+fdate(s.ts)];if(c)l.push('العميل: '+c.name);l.push('');s.items.forEach(function(i){l.push(i.name+' × '+i.qty+' = '+(Math.round(i.qty*i.price*100)/100))});l.push('');if(s.discount)l.push('خصم: '+money(s.discount));l.push('الإجمالي: '+money(s.total));l.push('المدفوع: '+money(s.paid));if(s.total-s.paid>0)l.push('المتبقي: '+money(s.total-s.paid));return l.join('\n')}

/* ===== INVOICES list ===== */
var invTab='sales';
routes.invoices=function(v){
 setTitle('الفواتير','المبيعات والمشتريات',false);
 v.innerHTML='<div class="seg"><button data-t="sales" class="'+(invTab==='sales'?'on':'')+'">🧾 المبيعات</button><button data-t="purchases" class="'+(invTab==='purchases'?'on':'')+'">📥 المشتريات</button></div><div class="searchbar"><span class="s-ic">🔍</span><input class="input" id="iv-q" placeholder="رقم الفاتورة أو اسم"></div><div id="iv-l"></div>';
 $$('.seg button',v).forEach(function(b){b.onclick=function(){invTab=b.dataset.t;render()}});
 function draw(){var q=$('#iv-q').value.trim().toLowerCase();var arr=(invTab==='sales'?db.sales:db.purchases).slice().reverse().filter(function(s){if(!q)return true;var p=invTab==='sales'?byId(db.customers,s.customerId):byId(db.suppliers,s.supplierId);return String(s.no)===q||(p&&p.name.toLowerCase().indexOf(q)>-1)});
  $('#iv-l').innerHTML=arr.length?arr.map(invTab==='sales'?saleRow:purRow).join(''):'<div class="empty"><span class="big">🧾</span>مفيش فواتير</div>';bindRows($('#iv-l'))}
 $('#iv-q').oninput=draw;draw()};
function purRow(s){var c=s.supplierId?byId(db.suppliers,s.supplierId):null;var due=s.total-(s.ret||0)-s.paid;
 return '<div class="list-item" data-pur="'+s.id+'"><div class="li-ic" style="background:#dbeafe">📥</div><div class="li-main"><div class="li-t">شراء #'+s.no+'</div><div class="li-s">'+esc(c?c.name:'مورد نقدي')+' · '+fdate(s.ts)+'</div></div><div class="li-end"><div class="bold">'+money(s.total)+'</div>'+(due>0?'<span class="chip red">عليك '+money(due)+'</span>':'<span class="chip">مدفوعة</span>')+'</div></div>'}

/* ===== PURCHASE ===== */
var pcart=null;
function newPCart(){return{items:[],supplierId:'',paid:null}}
routes.purchase=function(v){
 setTitle('فاتورة شراء','تزود المخزون',true);if(!pcart)pcart=newPCart();
 v.innerHTML='<label class="f"><span>المورد</span><div class="row"><select class="input grow" id="u-c"><option value="">مورد نقدي</option>'+db.suppliers.map(function(c){return '<option value="'+c.id+'"'+(pcart.supplierId===c.id?' selected':'')+'>'+esc(c.name)+'</option>'}).join('')+'</select><button class="btn btn-line btn-sm" id="u-nc">＋</button></div></label>'+
 '<div class="suggest"><div class="searchbar" style="margin-bottom:0"><span class="s-ic">🔍</span><input class="input" id="u-q" placeholder="ابحث عن صنف" autocomplete="off"></div><div id="u-sg" class="suggest-list hidden"></div></div><button class="btn btn-line mt8" id="u-new">＋ صنف جديد مش موجود</button>'+
 '<div class="mt12" id="u-items"></div><div id="u-foot"></div>';
 $('#u-c').onchange=function(){pcart.supplierId=this.value};
 $('#u-nc').onclick=function(){partyForm('supplier',null,function(o){pcart.supplierId=o.id;render()})};
 $('#u-new').onclick=function(){productForm();};
 var q=$('#u-q'),sg=$('#u-sg');
 q.oninput=function(){var t=q.value.trim().toLowerCase();if(!t){sg.classList.add('hidden');return}
  var m=db.products.filter(function(p){return p.name.toLowerCase().indexOf(t)>-1||(p.barcode||'')===t}).slice(0,8);
  sg.innerHTML=m.length?m.map(function(p){return '<div class="suggest-item" data-p="'+p.id+'"><span>'+esc(p.name)+'</span><span class="muted">آخر شراء '+money(p.cost)+'</span></div>'}).join(''):'<div class="suggest-item muted">مفيش نتيجة</div>';
  sg.classList.remove('hidden');$$('[data-p]',sg).forEach(function(e){e.onclick=function(){var p=byId(db.products,e.dataset.p);q.value='';sg.classList.add('hidden');pickVariant(p,true,function(v){var nm=p.name+(vLabel(v)?' ('+vLabel(v)+')':'');var it=null;pcart.items.forEach(function(i){if(i.pid===p.id&&i.vid===v.id)it=i});if(it)it.qty+=1;else pcart.items.push({pid:p.id,vid:v.id,name:nm,qty:1,price:p.cost,cost:p.cost,unit:p.unit});drawP()})}})};
 drawP()};
function pTotal(){return pcart.items.reduce(function(x,i){return x+i.qty*i.price},0)}
function drawP(){var el=$('#u-items');if(!el)return;
 el.innerHTML=pcart.items.length?pcart.items.map(function(i,ix){return '<div class="inv-item"><div class="grow"><div class="bold small">'+esc(i.name)+'</div><div class="row mt8"><input class="input" style="width:90px;padding:6px 8px" type="number" inputmode="decimal" value="'+i.price+'" data-pr="'+ix+'"><span class="muted">سعر الشراء</span></div></div><div class="qty-box"><button data-m="'+ix+'">−</button><span class="q">'+i.qty+'</span><button data-pl="'+ix+'">＋</button></div><button class="icon-btn" style="background:#fee2e2;color:#dc2626" data-x="'+ix+'">✕</button></div>'}).join(''):'<div class="empty"><span class="big">📥</span>ضيف أصناف اللي اشتريتها</div>';
 $$('[data-m]',el).forEach(function(b){b.onclick=function(){pcart.items[b.dataset.m].qty=Math.max(1,pcart.items[b.dataset.m].qty-1);drawP()}});
 $$('[data-pl]',el).forEach(function(b){b.onclick=function(){pcart.items[b.dataset.pl].qty+=1;drawP()}});
 $$('[data-x]',el).forEach(function(b){b.onclick=function(){pcart.items.splice(b.dataset.x,1);drawP()}});
 $$('[data-pr]',el).forEach(function(b){b.onchange=function(){pcart.items[b.dataset.pr].price=num(b.value);drawP()}});
 var psg=JSON.stringify(pcart.items.map(function(i){return [i.pid,i.vid,i.qty,i.price]}));if(pcart.psig!==psg)pcart.paid=null;var t=pTotal(),paid=pcart.paid==null?t:pcart.paid;
 $('#u-foot').innerHTML='<label class="f"><span>المدفوع للمورد</span><input class="input" id="u-p" type="number" inputmode="decimal" value="'+paid+'"></label><div class="total-bar"><div><div class="small">الإجمالي</div><div class="tv">'+money(t)+'</div></div><div class="small">متبقي<br><b>'+money(Math.max(0,t-paid))+'</b></div></div><button class="btn btn-p" id="u-ok">✔ حفظ فاتورة الشراء</button>';
 $('#u-p').onchange=function(){pcart.paid=num(this.value);pcart.psig=JSON.stringify(pcart.items.map(function(i){return [i.pid,i.vid,i.qty,i.price]}));drawP()};
 $('#u-ok').onclick=function(){if(!pcart.items.length){toast('الفاتورة فاضية');return}var psg2=JSON.stringify(pcart.items.map(function(i){return [i.pid,i.vid,i.qty,i.price]}));if(pcart.psig!==psg2)pcart.paid=null;var t=pTotal(),paid=Math.min(pcart.paid==null?t:pcart.paid,t);
  if(paid<t&&!pcart.supplierId){toast('اختار مورد لو فيه متبقي');return}
  db.seq.purchase++;var s={id:uid(),no:db.seq.purchase,ts:Date.now(),supplierId:pcart.supplierId,items:pcart.items.map(function(x){return{pid:x.pid,vid:x.vid,name:x.name,qty:x.qty,price:x.price,unit:x.unit}}),total:t,paid:paid};
  db.purchases.push(s);cashLog(-paid,'شراء #'+s.no,'ap:'+(s.supplierId||''));s.items.forEach(function(it){var pp=byId(db.products,it.pid),old=pp?Math.max(0,pp.stock):0,oc=pp?pp.cost:0;var r=adjVar(it.pid,it.vid,it.qty);if(r)r.p.cost=old>0?Math.round((old*oc+it.qty*it.price)/(old+it.qty)*100)/100:it.price});save();
  var sup=s.supplierId?byId(db.suppliers,s.supplierId):null;
  notify('purchase','📥 شراء جديد #'+s.no+' — '+money(t),(sup?sup.name:'مورد نقدي')+(t-paid>0?' · عليك '+money(t-paid):''),'purchase');
  pcart=null;stack=[];curTab='invoices';invTab='purchases';go('purView',s.id,false)}}
routes.purView=function(v,id){var s=byId(db.purchases,id);if(!s){back();return}
 setTitle('شراء #'+s.no,'',true);var c=s.supplierId?byId(db.suppliers,s.supplierId):null;
 v.innerHTML=invoiceHtml(s,c,'فاتورة شراء')+(db.preturns.filter(function(r){return r.pid===s.id}).map(function(r){return '<div class="card center gold bold" data-pret="'+r.id+'" style="cursor:pointer">إشعار مرتجع '+money(r.val)+' ›</div>'}).join(''))+'<div class="no-print"><button class="btn btn-p mb8" id="i-pr">📄 حفظ PDF / طباعة</button>'+(s.total-(s.ret||0)-s.paid>0?'<button class="btn btn-line mb8" id="i-pay">💸 سداد المتبقي</button>':'')+'<button class="btn btn-line mb8" id="i-rt">↩️ مرتجع مشتريات</button></div>';
 $('#i-pr').onclick=function(){doPrint()};$('#i-rt').onclick=function(){purReturnForm(s)};$$('[data-pret]',v).forEach(function(e){e.onclick=function(){go('pretView',e.dataset.pret,true)}});
 var ip=$('#i-pay');if(ip)ip.onclick=function(){var due=s.total-(s.ret||0)-s.paid;openModal('سداد','<label class="f"><span>المبلغ</span><input class="input" id="q-a" type="number" inputmode="decimal" value="'+due+'"></label><button class="btn btn-p" id="q-ok">حفظ</button>',function(b){$('#q-ok',b).onclick=function(){var a=Math.min(num($('#q-a',b).value),due);if(a<=0)return;s.paid+=a;cashLog(-a,'سداد شراء #'+s.no,'ap:'+(s.supplierId||''));save();closeModal();notify('payment','💸 سداد على شراء #'+s.no,money(a),'payment');render()}})}};

/* ===== EXPENSE ===== */
routes.expense=function(v){
 setTitle('المصروفات','',true);
 var cats=['إيجار','كهرباء ومياه','مرتبات','نقل','صيانة','إنترنت وموبايل','أخرى'];
 var list=db.expenses.slice().reverse().slice(0,40);
 v.innerHTML='<div class="card"><label class="f"><span>النوع</span><select class="input" id="e-c">'+cats.map(function(c){return '<option>'+c+'</option>'}).join('')+'</select></label><div class="f-row"><label class="f"><span>المبلغ</span><input class="input" id="e-a" type="number" inputmode="decimal"></label><label class="f"><span>ملاحظة</span><input class="input" id="e-n"></label></div><button class="btn btn-p" id="e-ok">حفظ المصروف</button></div><div class="page-title">آخر المصروفات</div>'+
 (list.length?list.map(function(e,ix){return '<div class="list-item"><div class="li-ic" style="background:#fef3c7">💵</div><div class="li-main"><div class="li-t">'+esc(e.cat)+'</div><div class="li-s">'+esc(e.note||'')+' · '+fdate(e.ts)+'</div></div><div class="li-end"><b class="red">'+money(e.amount)+'</b></div></div>'}).join(''):'<div class="empty">لسه مفيش مصروفات</div>');
 $('#e-ok').onclick=function(){var a=num($('#e-a').value);if(a<=0){toast('اكتب المبلغ');return}
  var e={id:uid(),ts:Date.now(),cat:$('#e-c').value,amount:a,note:$('#e-n').value.trim()};db.expenses.push(e);cashLog(-a,'مصروف: '+e.cat,'exp:'+e.cat);save();
  notify('expense','💵 مصروف: '+e.cat,money(a)+(e.note?' · '+e.note:''),'expense');render()}};

/* ===== REPORTS ===== */
var rptRange='today';
routes.reports=function(v){
 setTitle('التقارير','',true);
 var t0=startOfDay(),from,to=t0+DAY;if(rptRange==='today')from=t0;else if(rptRange==='week')from=t0-6*DAY;else if(rptRange==='month')from=startOfMonth();else from=0;
 var ss=periodSales(from,to);var rev=0,profit=0,disc=0,cnt=ss.length;var retTot=0;ss.forEach(function(s){rev+=eff(s);retTot+=s.ret||0;profit+=saleProfit(s);disc+=s.discount||0});
 var exp=db.expenses.filter(function(e){return e.ts>=from&&e.ts<to}).reduce(function(x,e){return x+e.amount},0);
 var pur=db.purchases.filter(function(e){return e.ts>=from&&e.ts<to}).reduce(function(x,e){return x+e.total},0);
 var prod={};ss.forEach(function(s){s.items.forEach(function(i){var o=prod[i.name]||(prod[i.name]={q:0,r:0});o.q+=i.qty;o.r+=i.qty*i.price})});
 var top=Object.keys(prod).map(function(k){return{n:k,q:prod[k].q,r:prod[k].r}}).sort(function(a,b){return b.r-a.r}).slice(0,6);
 var cats={};db.expenses.filter(function(e){return e.ts>=from&&e.ts<to}).forEach(function(e){cats[e.cat]=(cats[e.cat]||0)+e.amount});
 v.innerHTML='<div class="seg"><button data-r="today" class="'+(rptRange==='today'?'on':'')+'">اليوم</button><button data-r="week" class="'+(rptRange==='week'?'on':'')+'">7 أيام</button><button data-r="month" class="'+(rptRange==='month'?'on':'')+'">الشهر</button><button data-r="all" class="'+(rptRange==='all'?'on':'')+'">الكل</button></div>'+
 '<div class="card"><div class="rpt-row"><span>عدد الفواتير</span><b>'+cnt+'</b></div><div class="rpt-row"><span>إجمالي المبيعات</span><b>'+money(rev)+'</b></div><div class="rpt-row"><span>مرتجعات</span><b>'+money(retTot)+'</b></div><div class="rpt-row"><span>إجمالي الخصومات</span><b>'+money(disc)+'</b></div><div class="rpt-row"><span>مجمل الربح</span><b class="green">'+pv(money(profit))+'</b></div><div class="rpt-row"><span>المصروفات</span><b class="red">'+money(exp)+'</b></div><div class="rpt-row"><span><b>صافي الربح</b></span><b class="'+(profit-exp>=0?'green':'red')+'">'+pv(money(profit-exp))+'</b></div><div class="rpt-row"><span>مشتريات الفترة</span><b>'+money(pur)+'</b></div></div>'+
 '<div class="page-title">الأكثر مبيعاً</div><div class="card">'+(top.length?top.map(function(t){return '<div class="rpt-row"><span>'+esc(t.n)+' <span class="muted">('+t.q+')</span></span><b>'+money(t.r)+'</b></div>'}).join(''):'<div class="muted center">مفيش بيانات</div>')+'</div>'+
 (Object.keys(cats).length?'<div class="page-title">المصروفات حسب النوع</div><div class="card">'+Object.keys(cats).map(function(k){return '<div class="rpt-row"><span>'+esc(k)+'</span><b>'+money(cats[k])+'</b></div>'}).join('')+'</div>':'')+
 '<button class="btn btn-p mb8" id="r-ac">📚 المحاسبة: ميزان المراجعة والقيود</button><button class="btn btn-line mb8" id="r-cl">🔒 إقفال اليوم والكاش</button><button class="btn btn-line" id="r-csv">📄 تصدير المبيعات Excel (CSV)</button>';
 $$('.seg button',v).forEach(function(b){b.onclick=function(){rptRange=b.dataset.r;render()}});bindHp(v);
 $('#r-cl').onclick=function(){go('close',null,true)};$('#r-ac').onclick=function(){go('acct',null,true)};
 $('#r-csv').onclick=function(){var rows=[['رقم','التاريخ','العميل','الإجمالي','المدفوع','المتبقي']];ss.forEach(function(s){var c=s.customerId?byId(db.customers,s.customerId):null;rows.push([s.no,dayKey(s.ts),c?c.name:'نقدي',eff(s),s.paid,eff(s)-s.paid])});
  var csv='\ufeff'+rows.map(function(r){return r.map(function(x){return '"'+String(x).replace(/"/g,'""')+'"'}).join(',')}).join('\n');
  if(window.AndroidApp&&window.AndroidApp.saveFile)window.AndroidApp.saveFile('sales.csv',csv);else{var a=document.createElement('a');a.href='data:text/csv;charset=utf-8,'+encodeURIComponent(csv);a.download='sales.csv';a.click()}}};

/* ===== NOTIFICATIONS ===== */
routes.notifs=function(v){
 setTitle('الإشعارات','كل حاجة بتحصل في المحل',true);
 db.notifs.forEach(function(n){n.read=true});save();updateBadge();
 var col={sale:'#10b981',purchase:'#3b82f6',payment:'#f59e0b',expense:'#ef4444',lowstock:'#ef4444',debt:'#f59e0b',stock:'#6b7280',daily:'#8b5cf6'};
 v.innerHTML=db.notifs.length?db.notifs.map(function(n){return '<div class="notif-item"><div class="dot" style="background:'+(col[n.type]||'#999')+'"></div><div class="grow"><div class="bold small">'+esc(n.title)+'</div><div class="muted">'+esc(n.body)+'</div><div class="muted" style="font-size:11px;margin-top:3px">'+fdate(n.ts)+'</div></div></div>'}).join(''):'<div class="empty"><span class="big">🔔</span>لسه مفيش إشعارات</div>'};

/* ===== MORE / SETTINGS ===== */
routes.more=function(v){
 setTitle('الإعدادات','بيانات المحل والنسخ الاحتياطي',true);var s=db.shop,n=db.settings.notifyOn;
 var sw=function(k,t){return '<div class="sw-row"><span>'+t+'</span><label class="sw"><input type="checkbox" data-n="'+k+'" '+(n[k]!==false?'checked':'')+'><span class="sl"></span></label></div>'};
 v.innerHTML='<div class="card"><div class="bold mb12">بيانات المحل</div><label class="f"><span>اسم المحل</span><input class="input" id="m-n" value="'+esc(s.name)+'"></label><label class="f"><span>اسم صاحب المحل</span><input class="input" id="m-o" value="'+esc(s.owner)+'"></label><div class="f-row"><label class="f"><span>التليفون</span><input class="input" id="m-p" type="tel" value="'+esc(s.phone)+'"></label><label class="f"><span>ضريبة % (0 = بدون)</span><input class="input" id="m-t" type="number" inputmode="decimal" value="'+s.taxRate+'"></label></div><label class="f"><span>شعار الفاتورة</span><select class="input" id="m-lg"><option value="" '+(s.logo?'':'selected')+'>بدون شعار</option><option value="birds" '+(s.logo==='birds'?'selected':'')+'>طيور الحرية</option></select></label><label class="f"><span>العنوان</span><input class="input" id="m-a" value="'+esc(s.address)+'"></label><div class="f-row"><label class="f"><span>حد تنبيه المخزون</span><input class="input" id="m-l" type="number" value="'+s.lowDefault+'"></label><label class="f"><span>تنبيه الفاتورة الكبيرة</span><input class="input" id="m-b" type="number" value="'+db.settings.bigSale+'"></label></div><button class="btn btn-p" id="m-ok">حفظ</button></div>'+
 '<div class="card"><div class="bold mb8">إشعارات صاحب المحل</div>'+sw('sale','كل عملية بيع')+sw('purchase','كل عملية شراء')+sw('payment','الدفعات والتحصيل')+sw('expense','المصروفات')+sw('lowstock','نقص المخزون')+sw('debt','البيع الآجل')+sw('product','الأصناف (إضافة/تعديل/حذف)')+sw('party','العملاء والموردين')+sw('settings','تعديل الإعدادات')+sw('return','المرتجعات والاستبدال')+sw('daily','ملخص اليوم')+'</div>'+
 '<div class="card"><div class="bold mb8">نسخة احتياطية</div><p class="muted mb8">البيانات محفوظة على الجهاز. خد نسخة بشكل دوري.</p><div class="btn-row"><button class="btn btn-line" id="m-ex">تصدير</button><button class="btn btn-line" id="m-im">استيراد</button></div></div>'+
 '<div class="card"><button class="btn btn-line mb8" id="m-pw">🔑 تغيير كلمة السر</button><button class="btn btn-line mb8" id="m-rk">🛟 مفتاح الاسترجاع (إنشاء مفتاح جديد)</button><button class="btn btn-grey mb8" id="m-lk">🔒 قفل التطبيق الآن</button><button class="btn btn-red" id="m-rs">مسح كل البيانات</button></div><div class="center muted">حسابات المحل · الإصدار 4.0</div>';
 $('#m-ok').onclick=function(){s.name=$('#m-n').value.trim()||'محلي';s.owner=$('#m-o').value.trim();s.phone=$('#m-p').value.trim();s.address=$('#m-a').value.trim();s.logo=$('#m-lg').value;s.taxRate=num($('#m-t').value);s.lowDefault=num($('#m-l').value);db.settings.bigSale=num($('#m-b').value);save();notify('settings','⚙️ اتعدلت بيانات المحل',s.name,'settings');toast('اتحفظ')};
 $$('[data-n]',v).forEach(function(c){c.onchange=function(){db.settings.notifyOn[c.dataset.n]=c.checked;save()}});
 $('#m-ex').onclick=function(){requirePw(doExport)};
 function doExport(){db.settings.lastBackup=Date.now();save();var j=JSON.stringify(db);if(window.AndroidApp&&window.AndroidApp.saveFile)window.AndroidApp.saveFile('mahal-backup-'+today()+'.json',j);else{var a=document.createElement('a');a.href='data:application/json;charset=utf-8,'+encodeURIComponent(j);a.download='mahal-backup.json';a.click()}};
 $('#m-pw').onclick=changePw;$('#m-rk').onclick=function(){requirePw(function(){makeRecovery(showKeyModal)})};
 $('#m-im').onclick=function(){$('#import-file').click()};
 $('#import-file').onchange=function(){var f=this.files[0];if(!f)return;var r=new FileReader();r.onload=function(){try{var d=JSON.parse(r.result);if(!d.shop||!d.products)throw 0;db=d;norm();save();toast('تم الاستيراد');goTab('home')}catch(e){toast('الملف غير صالح')}};r.readAsText(f)};
 $('#m-lk').onclick=lockNow;
 $('#m-rs').onclick=function(){confirmPw('هتمسح كل الأصناف والفواتير والحسابات. متأكد؟','امسح كل حاجة',function(){var id_=EK==='mahal_enc_v1'?'main':EK.replace('mahal_enc_p_','');localStorage.removeItem(EK);localStorage.setItem(PK,JSON.stringify(profs().filter(function(p){return p.id!==id_})));cryptoKey=null;db=fresh();showLock()})}};

/* ===== daily summary ===== */
function backupNag(){var lb=db.settings.lastBackup||0,fn=db.settings.firstUse;if(!fn){db.settings.firstUse=Date.now();save();return}if(Date.now()-Math.max(lb,fn)>7*864e5&&Date.now()-(db.settings.lastNag||0)>864e5){db.settings.lastNag=Date.now();notify('settings','💾 خد نسخة احتياطية','عدى أسبوع من آخر نسخة. من الإعدادات اختار تصدير نسخة احتياطية.','settings')}}
function dailySummary(){backupNag();var td=today();if(db.settings.lastDaily===td)return;var h=new Date().getHours();if(h<21)return;
 var t0=startOfDay(),ss=periodSales(t0,t0+DAY);if(!ss.length&&!db.expenses.length)return;
 var rev=ss.reduce(function(x,s){return x+s.total},0),pr=ss.reduce(function(x,s){return x+saleProfit(s)},0);
 var ex=db.expenses.filter(function(e){return e.ts>=t0}).reduce(function(x,e){return x+e.amount},0);
 db.settings.lastDaily=td;save();notify('daily','📊 ملخص اليوم','مبيعات '+money(rev)+' · صافي ربح '+money(pr-ex)+' · '+ss.length+' فاتورة','daily')}

/* ===== boot ===== */
/* ===== CLOTHING: variants (size/color), brand, season, returns & exchanges ===== */
var SEASONS=['كل المواسم','صيفي','شتوي','خريف/ربيع'];
function pickVariant(p,allowNew,cb){
 if(p.variants.length===1&&!vLabel(p.variants[0])&&!allowNew){cb(p.variants[0]);return}
 openModal(p.name,'<p class="muted mb8">اختار المقاس / اللون</p><div id="pk">'+p.variants.map(function(v){return '<div class="list-item" data-v="'+v.id+'"><div class="li-main"><div class="li-t">'+esc(vLabel(v)||'عادي')+'</div></div><div class="li-end"><span class="chip '+(v.stock<=0?'red':'')+'">'+v.stock+' متاح</span></div></div>'}).join('')+'</div>'+(allowNew?'<div class="card"><div class="bold small mb8">＋ مقاس / لون جديد</div><div class="f-row"><label class="f"><span>المقاس</span><input class="input" id="nv-s"></label><label class="f"><span>اللون</span><input class="input" id="nv-c"></label></div><button class="btn btn-line" id="nv-ok">إضافة واختيار</button></div>':''),function(b){
  $$('[data-v]',b).forEach(function(e){e.onclick=function(){var v=getVar(p,e.dataset.v);closeModal();cb(v)}});
  var nb=$('#nv-ok',b);if(nb)nb.onclick=function(){var sz=$('#nv-s',b).value.trim(),cl=$('#nv-c',b).value.trim();if(!sz&&!cl){toast('اكتب مقاس أو لون');return}
   var ex=null;p.variants.forEach(function(v){if(v.size===sz&&v.color===cl)ex=v});if(!ex){ex={id:uid(),size:sz,color:cl,stock:0};p.variants=p.variants.filter(function(v){return !(v.id==='v0'&&v.stock===0&&!v.size&&!v.color)});p.variants.push(ex);save()}closeModal();cb(ex)}})}
function unitPrice(p,mode){if(mode==='wholesale'&&p.wholesale>0)return p.wholesale;if(p.offer>0&&p.offer<p.price)return p.offer;return p.price}
function addToCart(pid){var p=byId(db.products,pid);if(!p)return;
 pickVariant(p,false,function(v){var nm=p.name+(vLabel(v)?' ('+vLabel(v)+')':'');var it=null;cart.items.forEach(function(i){if(i.pid===pid&&i.vid===v.id)it=i});
  if(it)it.qty+=1;else cart.items.push({pid:pid,vid:v.id,name:nm,qty:1,price:unitPrice(p,cart.mode),list:p.price,cost:p.cost,unit:p.unit});drawItems();drawFoot()})}
function splitList(t){return String(t||'').split(/[,،\/\s]+/).map(function(x){return x.trim()}).filter(Boolean)}
function productForm(p){var e=!!p;p=p||{name:'',brand:'',cat:'',season:SEASONS[0],barcode:'',unit:'قطعة',cost:'',price:'',low:'',variants:[]};
 var vs=p.variants.map(function(v){return{id:v.id,size:v.size,color:v.color,stock:v.stock}});
 openModal(e?'تعديل صنف':'صنف جديد','<label class="f"><span>اسم الصنف (مثال: دجاج بلدي)</span><input class="input" id="f-n" value="'+esc(p.name)+'"></label>'+
 '<div class="f-row"><label class="f"><span>الماركة</span><input class="input" id="f-br" value="'+esc(p.brand||'')+'"></label><label class="f"><span>القسم</span><input class="input" id="f-ct" placeholder="دواجن / رومي / أرانب / حمام / فليه / توريدات" value="'+esc(p.cat||'')+'"></label></div>'+
 '<label class="f"><span>الموسم</span><select class="input" id="f-se">'+SEASONS.map(function(x){return '<option'+(x===p.season?' selected':'')+'>'+x+'</option>'}).join('')+'</select></label>'+
 '<div class="f-row"><label class="f"><span>سعر الشراء (التكلفة)</span><input class="input" id="f-c" type="number" inputmode="decimal" value="'+esc(p.cost)+'"></label><label class="f"><span>سعر القطاعي</span><input class="input" id="f-p" type="number" inputmode="decimal" value="'+esc(p.price)+'"></label></div>'+
 '<div class="f-row"><label class="f"><span>سعر الجملة</span><input class="input" id="f-w" type="number" inputmode="decimal" value="'+esc(p.wholesale||'')+'"></label><label class="f"><span>سعر بعد الخصم (عرض)</span><input class="input" id="f-o" type="number" inputmode="decimal" value="'+esc(p.offer||'')+'"></label></div>'+
 '<div class="card" style="background:#f9fafb"><div class="bold small mb8">المقاسات والألوان</div><div class="f-row"><label class="f"><span>المقاسات (بفاصلة)</span><input class="input" id="f-sz" placeholder="S,M,L,XL أو 38,40,42"></label><label class="f"><span>الألوان (بفاصلة)</span><input class="input" id="f-cl" placeholder="أسود,أبيض"></label></div><button class="btn btn-line btn-sm" id="f-gen">＋ توليد الأنواع</button><div id="f-vs" class="mt12"></div></div>'+
 '<div class="f-row"><label class="f"><span>حد التنبيه (إجمالي)</span><input class="input" id="f-l" type="number" inputmode="decimal" placeholder="'+db.shop.lowDefault+'" value="'+esc(p.low==null?'':p.low)+'"></label><label class="f"><span>باركود</span><input class="input" id="f-b" value="'+esc(p.barcode||'')+'"></label></div><button class="btn btn-p" id="f-ok">حفظ</button>',function(b){
  function drawV(){var el=$('#f-vs',b);el.innerHTML=vs.length?vs.map(function(v,i){return '<div class="row mb8"><span class="grow bold small">'+esc(vLabel(v)||'عادي')+'</span><input class="input" style="width:80px;padding:6px 8px" type="number" inputmode="decimal" data-q="'+i+'" value="'+v.stock+'"><button class="icon-btn" style="background:#fee2e2;color:#dc2626;width:32px;height:32px" data-d="'+i+'">✕</button></div>'}).join(''):'<p class="muted">لو الصنف من غير مقاسات سيبها فاضية واكتب الكمية تحت</p><label class="f"><span>الكمية</span><input class="input" id="f-q0" type="number" inputmode="decimal" value="0"></label>';
   $$('[data-q]',el).forEach(function(x){x.onchange=function(){vs[x.dataset.q].stock=num(x.value)}});$$('[data-d]',el).forEach(function(x){x.onclick=function(){vs.splice(x.dataset.d,1);drawV()}})}
  $('#f-gen',b).onclick=function(){var sz=splitList($('#f-sz',b).value),cl=splitList($('#f-cl',b).value);if(!sz.length&&!cl.length){toast('اكتب مقاسات أو ألوان');return}
   if(!sz.length)sz=[''];if(!cl.length)cl=[''];sz.forEach(function(a){cl.forEach(function(c){var ex=vs.some(function(v){return v.size===a&&v.color===c});if(!ex)vs.push({id:uid()+Math.random().toString(36).slice(2,4),size:a,color:c,stock:0})})});$('#f-sz',b).value='';$('#f-cl',b).value='';drawV()};
  drawV();
  $('#f-ok',b).onclick=function(){var n=$('#f-n',b).value.trim();if(!n){toast('اكتب اسم الصنف');return}var price=num($('#f-p',b).value);if(price<=0){toast('اكتب سعر البيع');return}
   if(!vs.length){var q0=$('#f-q0',b);vs=[{id:'v0',size:'',color:'',stock:q0?num(q0.value):0}]}
   var o=e?p:{id:uid(),ts:Date.now()};o.name=n;o.brand=$('#f-br',b).value.trim();o.cat=$('#f-ct',b).value.trim();o.season=$('#f-se',b).value;o.cost=num($('#f-c',b).value);o.price=price;o.wholesale=num($('#f-w',b).value);o.offer=num($('#f-o',b).value);o.unit='قطعة';
   var l=$('#f-l',b).value.trim();o.low=l===''?null:num(l);o.barcode=$('#f-b',b).value.trim();o.variants=vs;restock(o);
   if(!e)db.products.push(o);save();closeModal();toast('اتحفظ');notify('product',(e?'✏️ تعديل صنف: ':'➕ صنف جديد: ')+o.name,'بيع '+money(o.price)+' · '+o.variants.length+' نوع · '+o.stock+' قطعة','product');render()}})}
routes.products=function(v,arg){
 setTitle('الأصناف','المخزون والمقاسات',false);
 v.innerHTML='<div class="searchbar"><span class="s-ic">🔍</span><input class="input" id="p-q" placeholder="ابحث بالاسم أو الماركة أو القسم أو الباركود"></div><div class="btn-row mb12"><button class="btn btn-p" id="p-add">＋ صنف جديد</button><button class="btn btn-line" id="p-low">⚠️ الناقص</button></div><div id="p-list"></div>';
 function draw(){var qq=$('#p-q').value.trim().toLowerCase();
  var list=db.products.filter(function(p){return !qq||(p.name+' '+(p.brand||'')+' '+(p.cat||'')+' '+(p.season||'')).toLowerCase().indexOf(qq)>-1||(p.barcode||'')===qq||p.variants.some(function(x){return vLabel(x).toLowerCase().indexOf(qq)>-1})}).sort(function(a,b){return a.name.localeCompare(b.name,'ar')});
  $('#p-list').innerHTML=list.length?list.map(function(p){var lo=p.stock<=(p.low!=null?p.low:db.shop.lowDefault);
   return '<div class="list-item" data-p="'+p.id+'"><div class="li-ic" style="background:'+(lo?'#fee2e2':'#ecfdf5')+'">👕</div><div class="li-main"><div class="li-t">'+esc(p.name)+'</div><div class="li-s">'+esc([p.brand,p.cat,p.season!==SEASONS[0]?p.season:''].filter(Boolean).join(' · '))+(p.variants.length>1?' · '+p.variants.length+' نوع':'')+'<br>بيع '+money(p.price)+'</div></div><div class="li-end"><div class="bold '+(lo?'red':'')+'">'+p.stock+' قطعة</div></div></div>'}).join(''):'<div class="empty"><span class="big">👕</span>مفيش أصناف'+(qq?' بالاسم ده':' لسه')+'</div>';
  $$('[data-p]',$('#p-list')).forEach(function(e){e.onclick=function(){go('productView',e.dataset.p,true)}})}
 $('#p-q').oninput=draw;$('#p-add').onclick=function(){productForm()};
 $('#p-low').onclick=function(){var l=[];db.products.forEach(function(p){p.variants.forEach(function(x){if(x.stock<=0||x.stock<=2&&p.variants.length>1)l.push({n:p.name+(vLabel(x)?' ('+vLabel(x)+')':''),s:x.stock})})});openModal('خلص أو قارب',l.length?l.map(function(x){return '<div class="rpt-row"><span>'+esc(x.n)+'</span><b class="red">'+x.s+'</b></div>'}).join(''):'<p class="center muted">كل الأنواع متوفرة 👍</p>')};
 draw()};
routes.productView=function(v,id){var p=byId(db.products,id);if(!p){back();return}
 setTitle(p.name,'تفاصيل الصنف',true);
 var sold=0,rev=0;db.sales.forEach(function(s){if(s.void)return;s.items.forEach(function(i){if(i.pid===id){sold+=i.qty-(i.rq||0);rev+=(i.qty-(i.rq||0))*i.price}})});
 v.innerHTML='<div class="card"><div class="rpt-row"><span>إجمالي المخزون</span><b>'+p.stock+' قطعة</b></div>'+(p.brand?'<div class="rpt-row"><span>الماركة</span><b>'+esc(p.brand)+'</b></div>':'')+(p.cat?'<div class="rpt-row"><span>القسم</span><b>'+esc(p.cat)+'</b></div>':'')+'<div class="rpt-row"><span>الموسم</span><b>'+esc(p.season||'')+'</b></div><div class="rpt-row"><span>سعر الشراء</span><b>'+pv(money(p.cost))+'</b></div><div class="rpt-row"><span>سعر القطاعي</span><b>'+money(p.price)+'</b></div>'+(p.wholesale?'<div class="rpt-row"><span>سعر الجملة</span><b>'+money(p.wholesale)+'</b></div>':'')+(p.offer?'<div class="rpt-row"><span>سعر بعد الخصم</span><b class="gold">'+money(p.offer)+'</b></div>':'')+'<div class="rpt-row"><span>هامش الربح (قطاعي)</span><b class="green">'+pv(money(p.price-p.cost))+'</b></div><div class="rpt-row"><span>اتباع (بعد المرتجع)</span><b>'+sold+'</b></div><div class="rpt-row"><span>إجمالي المبيعات</span><b>'+money(rev)+'</b></div></div>'+
 '<div class="page-title">المقاسات والألوان</div><div class="card">'+p.variants.map(function(x){return '<div class="rpt-row"><span>'+esc(vLabel(x)||'عادي')+'</span><span><b class="'+(x.stock<=0?'red':'')+'">'+x.stock+'</b> <button class="btn btn-grey btn-sm" data-adj="'+x.id+'">جرد</button></span></div>'}).join('')+'</div>'+
 '<div class="btn-row mb8"><button class="btn btn-p" id="pv-e">تعديل</button></div><button class="btn btn-red" id="pv-d">حذف الصنف</button>';
 $('#pv-e').onclick=function(){productForm(p)};bindHp(v);
 $$('[data-adj]',v).forEach(function(bt){bt.onclick=function(){var x=getVar(p,bt.dataset.adj);openModal('جرد '+(vLabel(x)||p.name),'<label class="f"><span>الكمية الفعلية</span><input class="input" id="a-q" type="number" inputmode="decimal" value="'+x.stock+'"></label><button class="btn btn-p" id="a-ok">حفظ</button>',function(b){$('#a-ok',b).onclick=function(){var old=x.stock;x.stock=num($('#a-q',b).value);restock(p);save();closeModal();notify('stock','جرد: '+p.name+(vLabel(x)?' ('+vLabel(x)+')':''),'اتغيرت الكمية من '+old+' إلى '+x.stock,'lowstock');checkLow(p);render()}})}});
 $('#pv-d').onclick=function(){confirmPw('حذف '+p.name+'؟ الفواتير القديمة مش هتتأثر.','حذف',function(){db.products=db.products.filter(function(x){return x.id!==id});save();notify('product','🗑 اتحذف صنف',p.name,'product');toast('اتحذف');back()})}};
/* returns / exchanges */
function returnForm(s){
 var c=s.customerId?byId(db.customers,s.customerId):null;
 openModal('مرتجع / استبدال #'+s.no,'<p class="muted mb8">اكتب كمية المرتجع لكل صنف</p>'+s.items.map(function(it,i){var left=it.qty-(it.rq||0);return '<div class="row mb8"><span class="grow small bold">'+esc(it.name)+'<br><span class="muted">اتباع '+it.qty+' · متبقي للإرجاع '+left+'</span></span><input class="input" style="width:70px" type="number" inputmode="numeric" min="0" max="'+left+'" value="0" data-r="'+i+'" '+(left<=0?'disabled':'')+'></div>'}).join('')+
 '<label class="f mt8"><span>طريقة التسوية</span><select class="input" id="rt-m"><option value="cash">رد فلوس للعميل</option>'+(c?'<option value="credit">رصيد للعميل (استبدال)</option>':'')+'</select></label><button class="btn btn-p" id="rt-ok">تأكيد المرتجع</button>',function(b){
  $('#rt-ok',b).onclick=function(){var val=0,rp=0,n=0,lines=[];
   $$('[data-r]',b).forEach(function(x){var i=+x.dataset.r,it=s.items[i],left=it.qty-(it.rq||0),q=Math.min(left,Math.max(0,Math.floor(num(x.value))));if(q>0){n+=q;val+=q*it.price;rp+=q*(it.price-it.cost);lines.push([it,q])}});var totI=s.items.reduce(function(a,i){return a+i.qty*i.price},0);if(totI>0&&s.discount)rp-=s.discount*(val/totI);
   if(!n){toast('اكتب كمية');return}
   var tot=s.items.reduce(function(a,i){return a+i.qty*i.price},0);var ratio=tot>0?(s.total/Math.max(tot,0.0001)):1; // keep discount/tax proportion
   var rv=Math.round(val*ratio*100)/100;
   lines.forEach(function(l){l[0].rq=(l[0].rq||0)+l[1];adjVar(l[0].pid,l[0].vid,l[1])});
   s.ret=(s.ret||0)+rv;s.retProfit=(s.retProfit||0)+rp;var rcost=0,rrev=0;lines.forEach(function(l){rcost+=l[1]*l[0].cost});var rtax=s.total>0?rv*(s.tax||0)/s.total:0;var rec={id:uid(),ts:Date.now(),sid:s.id,no:s.no,cid:s.customerId||'',val:rv,tax:rtax,cost:rcost,items:lines.map(function(l){return {name:l[0].name,qty:l[1],price:l[0].price}})};db.returns.push(rec);
   var mode=$('#rt-m',b).value,due=eff(s)-s.paid,refund=0;
   if(mode==='cash'&&due<0){refund=-due;s.paid-=refund;s.refunded=(s.refunded||0)+refund;cashLog(-refund,'مرتجع #'+s.no,'ar:'+(s.customerId||''))}rec.refund=refund;rec.mode=mode;
   save();closeModal();notify('return','↩️ مرتجع على فاتورة #'+s.no,n+' قطعة · '+money(rv)+(refund?' · اتردّ '+money(refund):mode==='credit'?' · رصيد للعميل':''),'return');
   if(mode==='credit')toast('اتسجل رصيد للعميل. اعمل فاتورة بيع جديدة للبديل وهيتخصم تلقائي');go('retView',rec.id,true)}})}
routes.saleView=function(v,id){var s=byId(db.sales,id);if(!s){back();return}
 setTitle('فاتورة #'+s.no,'',true);var c=s.customerId?byId(db.customers,s.customerId):null;var due=eff(s)-s.paid;
 v.innerHTML=invoiceHtml(s,c,'فاتورة بيع')+(s.ret?'<div class="card center gold bold">مرتجعات '+money(s.ret)+(s.refunded?' · اتردّ '+money(s.refunded):'')+'</div>':'')+db.returns.filter(function(r){return r.sid===s.id}).map(function(r){return '<div class="card center bold" data-ret="'+r.id+'" style="cursor:pointer">إشعار مرتجع '+money(r.val)+' ‹ PDF</div>'}).join('')+'<div class="no-print"><div class="btn-row mb8"><button class="btn btn-p" id="i-pr">📄 حفظ PDF / طباعة</button><button class="btn btn-g" id="i-sh">📤 مشاركة</button></div>'+
 (due>0&&!s.void?'<button class="btn btn-line mb8" id="i-pay">💵 تحصيل المتبقي</button>':'')+
 (!s.void?'<button class="btn btn-line mb8" id="i-rt">↩️ مرتجع / استبدال</button><button class="btn btn-red" id="i-void">إلغاء الفاتورة (يرجع المخزون)</button>':'')+'</div>';
 $('#i-pr').onclick=doPrint;
 $('#i-sh').onclick=function(){var txt=invoiceText(s,c);if(window.AndroidApp&&window.AndroidApp.share)window.AndroidApp.share(txt);else if(navigator.share)navigator.share({text:txt});else toast('مش متاح')};
 var ip=$('#i-pay');if(ip)ip.onclick=function(){openModal('تحصيل','<label class="f"><span>المبلغ</span><input class="input" id="q-a" type="number" inputmode="decimal" value="'+due+'"></label><button class="btn btn-p" id="q-ok">حفظ</button>',function(b){$('#q-ok',b).onclick=function(){var a=Math.min(num($('#q-a',b).value),due);if(a<=0)return;s.paid+=a;cashLog(a,'تحصيل #'+s.no,'ar:'+(s.customerId||''));save();closeModal();notify('payment','💵 تحصيل على فاتورة #'+s.no,money(a)+(c?' من '+c.name:''),'payment');render()}})};
 $$('[data-ret]',v).forEach(function(e){e.onclick=function(){go('retView',e.dataset.ret,true)}});var rt=$('#i-rt');if(rt)rt.onclick=function(){returnForm(s)};
 var iv=$('#i-void');if(iv)iv.onclick=function(){confirmPw('إلغاء فاتورة #'+s.no+'؟','إلغاء الفاتورة',function(){s.void=true;s.items.forEach(function(it){adjVar(it.pid,it.vid,it.qty-(it.rq||0))});if(s.paid>0)cashLog(-s.paid,'إلغاء #'+s.no,'ar:'+(s.customerId||''));save();notify('sale','🚫 اتلغت فاتورة #'+s.no,money(s.total),'sale');render()})}};


/* ===== v1.4 chart + v1.5 daily close ===== */
function chart7(){var t0=startOfDay(),days=[],mx=1;
 for(var i=6;i>=0;i--){var a=t0-i*DAY,tot=periodSales(a,a+DAY).reduce(function(x,s){return x+eff(s)},0);days.push({a:a,t:tot});if(tot>mx)mx=tot}
 return '<div class="card"><div class="bold mb8">مبيعات آخر 7 أيام</div><div style="display:flex;align-items:flex-end;gap:6px;height:110px">'+days.map(function(d){var h=Math.max(3,Math.round(d.t/mx*90));return '<div style="flex:1;text-align:center"><div class="muted" style="font-size:9px">'+(d.t?Math.round(d.t):'')+'</div><div style="height:'+h+'px;background:linear-gradient(#10b981,#047857);border-radius:6px 6px 2px 2px;margin:2px 0"></div><div class="muted" style="font-size:10px">'+new Date(d.a).toLocaleDateString('ar-EG',{weekday:'short'})+'</div></div>'}).join('')+'</div></div>'}
routes.close=function(v){
 setTitle('إقفال اليوم','الكاش والجرد',true);
 var t0=startOfDay(),mv=db.cash.filter(function(c){return c.ts>=t0&&c.ts<t0+DAY});
 var inn=0,out=0;mv.forEach(function(c){if(c.amt>0)inn+=c.amt;else out-=c.amt});
 var last=db.closes.length?db.closes[db.closes.length-1]:null;var open=last?last.counted:0;
 var expected=open+inn-out;
 var ss=periodSales(t0,t0+DAY),rev=ss.reduce(function(x,s){return x+eff(s)},0),pr=ss.reduce(function(x,s){return x+saleProfit(s)},0);
 v.innerHTML='<div class="card"><div class="rpt-row"><span>رصيد أول اليوم (آخر إقفال)</span><b>'+money(open)+'</b></div><div class="rpt-row"><span>داخل</span><b class="green">'+money(inn)+'</b></div><div class="rpt-row"><span>خارج</span><b class="red">'+money(out)+'</b></div><div class="rpt-row"><span><b>المفروض في الدرج</b></span><b>'+money(expected)+'</b></div><div class="rpt-row"><span>فواتير اليوم</span><b>'+ss.length+' · '+money(rev)+'</b></div></div>'+
 '<div class="card"><label class="f"><span>الكاش الفعلي في الدرج</span><input class="input" id="cl-c" type="number" inputmode="decimal" value="'+expected+'"></label><div id="cl-d" class="muted mb8"></div><button class="btn btn-p" id="cl-ok">✔ إقفال اليوم</button></div>'+
 '<div class="page-title">حركات اليوم</div>'+(mv.length?mv.slice().reverse().map(function(c){return '<div class="rpt-row"><span>'+esc(c.label)+' <span class="muted">'+new Date(c.ts).toLocaleTimeString('ar-EG',{hour:'2-digit',minute:'2-digit'})+'</span></span><b class="'+(c.amt>0?'green':'red')+'">'+(c.amt>0?'+':'')+money(c.amt)+'</b></div>'}).join(''):'<div class="empty">مفيش حركات كاش النهارده</div>')+
 (db.closes.length?'<div class="page-title">آخر الإقفالات</div>'+db.closes.slice(-5).reverse().map(function(c){return '<div class="rpt-row"><span>'+fdate(c.ts)+'</span><b class="'+(c.diff===0?'green':'red')+'">'+(c.diff===0?'مظبوط':(c.diff>0?'زيادة ':'عجز ')+money(Math.abs(c.diff)))+'</b></div>'}).join(''):'');
 function upd(){var d=num($('#cl-c').value)-expected;$('#cl-d').textContent=d===0?'مظبوط ✅':(d>0?'زيادة ':'عجز ')+money(Math.abs(d));$('#cl-d').className=d===0?'green small mb8':'red small mb8'}
 $('#cl-c').oninput=upd;upd();
 $('#cl-ok').onclick=function(){var cn=num($('#cl-c').value),d=cn-expected;db.closes.push({ts:Date.now(),expected:expected,counted:cn,diff:d,sales:rev,profit:pr});save();notify('daily','🔒 اتقفل اليوم','مبيعات '+money(rev)+' · الكاش '+money(cn)+(d?(d>0?' · زيادة ':' · عجز ')+money(Math.abs(d)):' · مظبوط'),'daily');toast('اتقفل اليوم');render()}};

showLock();setInterval(function(){if(cryptoKey)dailySummary()},600000);
/* ===== ACCOUNTING (auto journal derived from real transactions) ===== */
var COA=[
 {c:'1',n:'الأصول'},{c:'11',n:'النقدية',p:'1'},{c:'1101',n:'الصندوق',p:'11',t:'A'},
 {c:'12',n:'العملاء',p:'1'},{c:'1201',n:'ذمم العملاء',p:'12',t:'A',sub:'cust'},
 {c:'13',n:'المخزون',p:'1'},{c:'1301',n:'مخزون البضاعة',p:'13',t:'A'},
 {c:'2',n:'الخصوم'},{c:'21',n:'الموردون',p:'2'},{c:'2101',n:'ذمم الموردين',p:'21',t:'L',sub:'sup'},
 {c:'22',n:'الضرائب',p:'2'},{c:'2201',n:'ضريبة المبيعات المستحقة',p:'22',t:'L'},
 {c:'3',n:'حقوق الملكية'},{c:'31',n:'رأس المال',p:'3'},{c:'3101',n:'رأس المال والأرصدة الافتتاحية وفروق الجرد',p:'31',t:'E'},
 {c:'4',n:'الإيرادات'},{c:'41',n:'إيرادات المبيعات',p:'4'},{c:'4101',n:'المبيعات',p:'41',t:'R'},{c:'4102',n:'مردودات المبيعات',p:'41',t:'R'},{c:'4103',n:'خصم مسموح به',p:'41',t:'R'},
 {c:'5',n:'تكلفة المبيعات'},{c:'51',n:'تكلفة البضاعة',p:'5'},{c:'5101',n:'تكلفة البضاعة المباعة',p:'51',t:'X'},
 {c:'6',n:'المصروفات'},{c:'61',n:'مصروفات التشغيل',p:'6'}];
function r2(x){return Math.round(x*100)/100}
function expCats(){var m={};db.expenses.forEach(function(e){m[e.cat]=1});db.cash.forEach(function(c){if(/^exp:/.test(c.ref||''))m[c.ref.slice(4)]=1});return Object.keys(m).sort()}
function acctName(c){var a=COA.filter(function(x){return x.c===c})[0];return a?a.n:c}
function buildJournal(){
 var J=[];var add=function(ts,acc,dr,cr,desc,sub){dr=r2(dr);cr=r2(cr);if(!dr&&!cr)return;J.push({ts:ts,acc:acc,sub:sub||'',dr:dr,cr:cr,desc:desc})};
 var retBySale={};db.returns.forEach(function(r){retBySale[r.sid]=1});
 db.sales.forEach(function(s){if(s.void)return;
  var cost=0;s.items.forEach(function(i){cost+=i.qty*i.cost});var disc=s.discount||0,tax=s.tax||0,sub=s.total+disc-tax;var d='فاتورة بيع #'+s.no;
  add(s.ts,'1201',s.total,0,d,s.customerId||'');add(s.ts,'4101',0,sub,d);add(s.ts,'4103',disc,0,d);add(s.ts,'2201',0,tax,d);
  add(s.ts,'5101',cost,0,d);add(s.ts,'1301',0,cost,d);
  if(s.ret>0&&!retBySale[s.id]){var rt=s.total>0?s.ret*tax/s.total:0,rc=0;s.items.forEach(function(i){rc+=(i.rq||0)*i.cost});var dd='مرتجع على فاتورة #'+s.no;
   add(s.ts,'4102',s.ret-rt,0,dd);add(s.ts,'2201',rt,0,dd);add(s.ts,'1201',0,s.ret,dd,s.customerId||'');add(s.ts,'1301',rc,0,dd);add(s.ts,'5101',0,rc,dd)}});
 db.returns.forEach(function(r){var s=byId(db.sales,r.sid);if(!s||s.void)return;var dd='مرتجع على فاتورة #'+r.no;
  add(r.ts,'4102',r.val-r.tax,0,dd);add(r.ts,'2201',r.tax,0,dd);add(r.ts,'1201',0,r.val,dd,r.cid);add(r.ts,'1301',r.cost,0,dd);add(r.ts,'5101',0,r.cost,dd)});
 db.purchases.forEach(function(p){var d='فاتورة شراء #'+p.no;add(p.ts,'1301',p.total,0,d);add(p.ts,'2101',0,p.total,d,p.supplierId||'')});
 db.preturns.forEach(function(r){var d='مرتجع مشتريات #'+r.no;add(r.ts,'2101',r.val,0,d,r.sup||'');add(r.ts,'1301',0,r.val,d)});
 var cats=expCats();
 db.cash.forEach(function(c){var ref=c.ref||'',lb=c.label||'',k,id='';
  if(ref){k=ref.split(':')[0];id=ref.slice(k.length+1)}else if(/^(بيع|تحصيل|مرتجع|إلغاء) #|^دفعة من/.test(lb))k='ar';else if(/^(شراء|سداد)/.test(lb))k='ap';else if(/^مصروف/.test(lb)){k='exp';id=lb.replace(/^مصروف: ?/,'')}else k='cap';
  var acc=k==='ar'?'1201':k==='ap'?'2101':k==='exp'?'exp:'+id:'3101',sub=(k==='ar'||k==='ap')?id:'';
  if(c.amt>0){add(c.ts,'1101',c.amt,0,lb);add(c.ts,acc,0,c.amt,lb,sub)}else{add(c.ts,acc,-c.amt,0,lb,sub);add(c.ts,'1101',0,-c.amt,lb)}});
 var inv=0;J.forEach(function(e){if(e.acc==='1301')inv+=e.dr-e.cr});var diff=r2(stockValue()-inv);
 if(Math.abs(diff)>=0.01){var t=Date.now(),d='تسوية المخزون إلى قيمته الفعلية (أرصدة افتتاحية وتعديلات الجرد)';if(diff>0){add(t,'1301',diff,0,d);add(t,'3101',0,diff,d)}else{add(t,'3101',-diff,0,d);add(t,'1301',0,-diff,d)}}
 J.sort(function(a,b){return a.ts-b.ts});return J}
function accLabel(acc,sub){
 if(/^exp:/.test(acc))return '61xx · مصروف: '+acc.slice(4);
 var n=acctName(acc);if(sub){var p=acc==='1201'?byId(db.customers,sub):byId(db.suppliers,sub);n+=' / '+(p?p.name:'محذوف')}else if(acc==='1201')n+=' / عميل نقدي';return acc+' · '+n}
function accCode(acc,sub){if(/^exp:/.test(acc)){var i=expCats().indexOf(acc.slice(4));return '61'+('0'+(i+1)).slice(-2)}return acc+(sub?'-'+sub.slice(-4):'')}
function trial(J,from,to){var m={},order=[];J.forEach(function(e){if(e.ts<from||e.ts>=to)return;var k=e.acc+'|'+e.sub;if(!m[k]){m[k]={acc:e.acc,sub:e.sub,dr:0,cr:0};order.push(k)}m[k].dr+=e.dr;m[k].cr+=e.cr});
 var rows=order.map(function(k){return m[k]});rows.sort(function(a,b){return accCode(a.acc,a.sub)<accCode(b.acc,b.sub)?-1:1});
 var td=0,tc=0;rows.forEach(function(r){var n=r2(r.dr-r.cr);r.d=n>0?n:0;r.c=n<0?-n:0;td+=r.d;tc+=r.c});return {rows:rows,td:r2(td),tc:r2(tc)}}
function incomeSt(J,from,to){var s=0,rt=0,ds=0,cg=0,ex=0,exs={};J.forEach(function(e){if(e.ts<from||e.ts>=to)return;
 if(e.acc==='4101')s+=e.cr-e.dr;else if(e.acc==='4102')rt+=e.dr-e.cr;else if(e.acc==='4103')ds+=e.dr-e.cr;else if(e.acc==='5101')cg+=e.dr-e.cr;else if(/^exp:/.test(e.acc)){var a=e.dr-e.cr;ex+=a;exs[e.acc.slice(4)]=(exs[e.acc.slice(4)]||0)+a}});
 var net=s-rt-ds,gp=net-cg;return {sales:r2(s),rets:r2(rt),disc:r2(ds),net:r2(net),cogs:r2(cg),gp:r2(gp),exp:r2(ex),exps:exs,np:r2(gp-ex)}}
function checks(J){var ar=0,ap=0,cash=0,inv=0;J.forEach(function(e){if(e.acc==='1201')ar+=e.dr-e.cr;if(e.acc==='2101')ap+=e.cr-e.dr;if(e.acc==='1101')cash+=e.dr-e.cr;if(e.acc==='1301')inv+=e.dr-e.cr});
 var bc=0;db.customers.forEach(function(c){bc+=custBal(c.id)});db.sales.forEach(function(s){if(!s.customerId&&!s.void)bc+=eff(s)-s.paid});
 var bs=0;db.suppliers.forEach(function(c){bs+=supBal(c.id)});db.purchases.forEach(function(s){if(!s.supplierId)bs+=s.total-(s.ret||0)-s.paid});
 var cs=db.cash.reduce(function(x,c){return x+c.amt},0);
 return [['ذمم العملاء بالقيود = مجموع أرصدة العملاء',r2(ar),r2(bc)],['ذمم الموردين بالقيود = مجموع أرصدة الموردين',r2(ap),r2(bs)],['الصندوق بالقيود = حركة الخزنة',r2(cash),r2(cs)],['المخزون بالقيود = قيمة المخزون الفعلية',r2(inv),r2(stockValue())]]}
var acRange='month';
function acRangeBar(){return '<div class="seg"><button data-ar="today" class="'+(acRange==='today'?'on':'')+'">اليوم</button><button data-ar="week" class="'+(acRange==='week'?'on':'')+'">7 أيام</button><button data-ar="month" class="'+(acRange==='month'?'on':'')+'">الشهر</button><button data-ar="all" class="'+(acRange==='all'?'on':'')+'">الكل</button></div>'}
function acBounds(){var t0=startOfDay(),from=acRange==='today'?t0:acRange==='week'?t0-6*DAY:acRange==='month'?startOfMonth():0;return [from,t0+DAY]}
function acBind(v){$$('[data-ar]',v).forEach(function(b){b.onclick=function(){acRange=b.dataset.ar;render()}})}
function rowKV(k,v,cls){return '<div class="rpt-row'+(cls?' '+cls:'')+'"><span>'+k+'</span><b>'+v+'</b></div>'}
routes.acct=function(v){
 setTitle('المحاسبة','قيود تلقائية من كل فاتورة',true);var J=buildJournal(),b=acBounds(),is=incomeSt(J,b[0],b[1]),tb=trial(J,0,Date.now()+DAY),ck=checks(J);
 var ok=tb.td===tb.tc;
 v.innerHTML=acRangeBar()+'<div class="card"><div class="bold mb8">قائمة الدخل</div>'+rowKV('المبيعات',money(is.sales))+(is.rets?rowKV('مردودات المبيعات','-'+money(is.rets)):'')+(is.disc?rowKV('خصم مسموح به','-'+money(is.disc)):'')+rowKV('صافي المبيعات',money(is.net))+rowKV('تكلفة البضاعة المباعة','-'+money(is.cogs))+rowKV('مجمل الربح',money(is.gp),'bold')+
 Object.keys(is.exps).map(function(k){return rowKV('مصروف: '+esc(k),'-'+money(is.exps[k]))}).join('')+rowKV('صافي الربح',money(is.np),'bold grand')+'</div>'+
 '<div class="card"><div class="bold mb8">ميزان المراجعة (حتى اليوم)</div><div class="rpt-row bold"><span>الحساب</span><span style="display:flex;gap:18px"><span>مدين</span><span>دائن</span></span></div>'+tb.rows.map(function(r){return '<div class="rpt-row" data-lg="'+esc(r.acc+'|'+r.sub)+'" style="cursor:pointer"><span class="small">'+esc(accLabel(r.acc,r.sub))+'</span><span style="display:flex;gap:18px"><b>'+(r.d?r.d.toLocaleString('en-US'):'-')+'</b><b>'+(r.c?r.c.toLocaleString('en-US'):'-')+'</b></span></div>'}).join('')+
 '<div class="rpt-row bold grand"><span>الإجمالي</span><span style="display:flex;gap:18px"><span>'+tb.td.toLocaleString('en-US')+'</span><span>'+tb.tc.toLocaleString('en-US')+'</span></span></div><div class="center small mt8 '+(ok?'green':'red')+'">'+(ok?'الميزان متوازن ✔':'الميزان غير متوازن!')+'</div><div class="center muted small">اضغط على أي حساب لفتح دفتر الأستاذ</div></div>'+
 '<div class="card"><div class="bold mb8">مطابقة تلقائية</div>'+ck.map(function(c){var same=Math.abs(c[1]-c[2])<0.01;return '<div class="rpt-row"><span class="small">'+c[0]+'</span><b class="'+(same?'green':'red')+'">'+(same?'مطابق ✔':'فرق '+money(c[1]-c[2]))+'</b></div>'}).join('')+'</div>'+
 '<div class="btn-row mb8"><button class="btn btn-line" id="ac-coa">دليل الحسابات</button><button class="btn btn-line" id="ac-j">القيود اليومية</button></div><div class="btn-row mb8"><button class="btn btn-line" id="ac-r">تقارير المشتريات والمرتجعات</button><button class="btn btn-line" id="ac-b">أرصدة العملاء والموردين</button></div><button class="btn btn-p mb8" id="ac-pr">📄 حفظ PDF / طباعة</button><button class="btn btn-grey" id="ac-csv">📄 تصدير ميزان المراجعة CSV</button>';
 acBind(v);$$('[data-lg]',v).forEach(function(e){e.onclick=function(){go('ledger',e.dataset.lg,true)}});
 $('#ac-coa').onclick=function(){go('coa',null,true)};$('#ac-j').onclick=function(){go('journal',null,true)};$('#ac-r').onclick=function(){go('prep',null,true)};$('#ac-b').onclick=function(){go('bals',null,true)};$('#ac-pr').onclick=doPrint;
 $('#ac-csv').onclick=function(){var rows=[['الحساب','مدين','دائن']];tb.rows.forEach(function(r){rows.push([accLabel(r.acc,r.sub),r.d,r.c])});rows.push(['الإجمالي',tb.td,tb.tc]);saveCsv('trial-balance.csv',rows)}};
function saveCsv(name,rows){var csv='\ufeff'+rows.map(function(r){return r.map(function(x){return '"'+String(x).replace(/"/g,'""')+'"'}).join(',')}).join('\n');if(window.AndroidApp&&window.AndroidApp.saveFile)window.AndroidApp.saveFile(name,csv);else{var a=document.createElement('a');a.href='data:text/csv;charset=utf-8,'+encodeURIComponent(csv);a.download=name;a.click()}}
routes.coa=function(v){setTitle('دليل الحسابات','رئيسي وفرعي',true);var cats=expCats();
 var lvl=function(c){return c.length};var rows=COA.map(function(a){return {c:a.c,n:a.n,l:a.c.length>2?3:a.c.length,sub:a.sub}});
 var html=rows.map(function(a){var pad=(a.l-1)*14;var ex='';
  if(a.sub==='cust')ex=db.customers.map(function(c){return '<div class="rpt-row small" style="padding-right:'+(pad+28)+'px"><span>'+esc(c.name)+'</span><span class="muted">فرعي</span></div>'}).join('');
  if(a.sub==='sup')ex=db.suppliers.map(function(c){return '<div class="rpt-row small" style="padding-right:'+(pad+28)+'px"><span>'+esc(c.name)+'</span><span class="muted">فرعي</span></div>'}).join('');
  var r='<div class="rpt-row'+(a.l<3?' bold':'')+'" style="padding-right:'+pad+'px"><span>'+a.c+' · '+esc(a.n)+'</span><span class="muted">'+(a.l===1?'رئيسي':a.l===2?'مجموعة':'حساب')+'</span></div>'+ex;
  if(a.c==='61')r+=cats.map(function(k,i){return '<div class="rpt-row small" style="padding-right:'+(pad+28)+'px"><span>61'+('0'+(i+1)).slice(-2)+' · '+esc(k)+'</span><span class="muted">فرعي</span></div>'}).join('');return r}).join('');
 v.innerHTML='<div class="card">'+html+'</div><p class="muted small center">حسابات العملاء والموردين والمصروفات الفرعية بتتضاف لوحدها مع كل عميل ومورد ونوع مصروف جديد.</p>'};
routes.journal=function(v){setTitle('القيود اليومية','كلها اتعملت تلقائي',true);var J=buildJournal(),b=acBounds();J=J.filter(function(e){return e.ts>=b[0]&&e.ts<b[1]}).reverse().slice(0,150);
 v.innerHTML=acRangeBar()+(J.length?'<div class="card">'+J.map(function(e){return '<div class="rpt-row small"><span>'+fdate(e.ts)+' · '+esc(e.desc)+'<br><span class="muted">'+esc(accLabel(e.acc,e.sub))+'</span></span><b class="'+(e.dr?'':'red')+'">'+(e.dr?'مدين '+e.dr.toLocaleString('en-US'):'دائن '+e.cr.toLocaleString('en-US'))+'</b></div>'}).join('')+'</div>':'<div class="empty">مفيش قيود في الفترة دي</div>')+'<p class="muted small center">آخر 150 سطر قيد في الفترة.</p>';acBind(v)};
routes.ledger=function(v,key){var p=key.split('|'),acc=p[0],sub=p[1]||'';setTitle('دفتر الأستاذ',accLabel(acc,sub),true);var J=buildJournal().filter(function(e){return e.acc===acc&&e.sub===sub}),bal=0;
 var rows=J.map(function(e){bal+=e.dr-e.cr;return {e:e,b:bal}});
 v.innerHTML='<div class="card"><div class="rpt-row bold"><span>البيان</span><span style="display:flex;gap:14px"><span>مدين</span><span>دائن</span><span>الرصيد</span></span></div>'+rows.slice(-200).reverse().map(function(r){return '<div class="rpt-row small"><span>'+fdate(r.e.ts)+' · '+esc(r.e.desc)+'</span><span style="display:flex;gap:14px"><span>'+(r.e.dr||'')+'</span><span>'+(r.e.cr||'')+'</span><b>'+r2(r.b).toLocaleString('en-US')+'</b></span></div>'}).join('')+'</div><div class="center bold">الرصيد الحالي: '+money(Math.abs(bal))+(bal>0?' مدين':bal<0?' دائن':'')+'</div>'};
routes.prep=function(v){setTitle('المشتريات والمرتجعات','حسب الفترة',true);var b=acBounds(),inr=function(x){return x.ts>=b[0]&&x.ts<b[1]};
 var pu=db.purchases.filter(inr),pt=0,pp=0;pu.forEach(function(p){pt+=p.total;pp+=p.paid});var pr=db.preturns.filter(inr),prt=0;pr.forEach(function(r){prt+=r.val});
 var sr=db.returns.filter(function(r){var s=byId(db.sales,r.sid);return inr(r)&&s&&!s.void}),srt=0;sr.forEach(function(r){srt+=r.val});
 var pays=db.payments.filter(inr),pc=0,ps=0;pays.forEach(function(p){if(p.party==='customer')pc+=p.amount;else ps+=p.amount});
 v.innerHTML=acRangeBar()+'<div class="card"><div class="bold mb8">المشتريات</div>'+rowKV('عدد الفواتير',pu.length)+rowKV('إجمالي المشتريات',money(pt))+rowKV('المدفوع وقت الشراء',money(pp))+rowKV('مرتجعات المشتريات','-'+money(prt))+'</div>'+
 '<div class="card"><div class="bold mb8">مرتجعات المبيعات</div>'+rowKV('عدد المرتجعات',sr.length)+rowKV('قيمتها',money(srt))+'</div>'+
 '<div class="card"><div class="bold mb8">السداد والتحصيل</div>'+rowKV('تحصيل من العملاء',money(pc))+rowKV('سداد للموردين',money(ps))+'</div>'+
 (pu.length?'<div class="card"><div class="bold mb8">فواتير الشراء</div>'+pu.slice().reverse().map(function(p){var s=p.supplierId?byId(db.suppliers,p.supplierId):null;return '<div class="rpt-row small" data-pur="'+p.id+'" style="cursor:pointer"><span>#'+p.no+' · '+fdate(p.ts)+(s?' · '+esc(s.name):'')+'</span><b>'+money(p.total)+'</b></div>'}).join('')+'</div>':'')+'<button class="btn btn-p" id="pr-pr">📄 حفظ PDF / طباعة</button>';
 acBind(v);bindRows(v);$('#pr-pr').onclick=doPrint};
routes.bals=function(v){setTitle('أرصدة العملاء والموردين','حتى اليوم',true);var cs=db.customers.map(function(c){return {n:c.name,b:custBal(c.id),id:c.id}}).filter(function(x){return Math.abs(x.b)>=0.01}).sort(function(a,b){return b.b-a.b}),ss=db.suppliers.map(function(c){return {n:c.name,b:supBal(c.id),id:c.id}}).filter(function(x){return Math.abs(x.b)>=0.01}).sort(function(a,b){return b.b-a.b});
 var tc=0,ts=0;cs.forEach(function(x){tc+=x.b});ss.forEach(function(x){ts+=x.b});
 v.innerHTML='<div class="card"><div class="bold mb8">العملاء</div>'+(cs.length?cs.map(function(x){return rowKV(esc(x.n),money(Math.abs(x.b))+(x.b>0?' عليه':' رصيد له'),x.b>0?'':'')}).join(''):'<div class="muted center">كل الحسابات متساوية</div>')+rowKV('الصافي لينا',money(tc),'bold grand')+'</div><div class="card"><div class="bold mb8">الموردين</div>'+(ss.length?ss.map(function(x){return rowKV(esc(x.n),money(Math.abs(x.b))+(x.b>0?' علينا':' رصيد لينا'))}).join(''):'<div class="muted center">كل الحسابات متساوية</div>')+rowKV('الصافي علينا',money(ts),'bold grand')+'</div><button class="btn btn-p" id="bl-pr">📄 حفظ PDF / طباعة</button>';$('#bl-pr').onclick=doPrint};

/* ===== DOCUMENTS (invoice / return PDF) ===== */
function logoSvg(sz){return '<svg width="'+sz+'" height="'+sz+'" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="lg1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#047857"/><stop offset="1" stop-color="#064e3b"/></linearGradient></defs><rect width="100" height="100" rx="24" fill="url(#lg1)"/><path d="M14 58C26 36 44 30 60 38C48 38 36 44 28 58C24 60 18 61 14 58Z" fill="#f59e0b"/><path d="M42 66C54 46 72 38 88 44C76 46 64 52 56 66C52 68 46 69 42 66Z" fill="#ffffff"/><path d="M58 30C64 22 74 19 82 22C74 23 68 26 64 32C62 33 60 32 58 30Z" fill="#fcd34d"/></svg>'}
function docHead(title,no,ts,extra){var s=db.shop;
 return '<div class="doc-top"><div class="doc-shop">'+(s.logo==='birds'?'<div class="doc-logo">'+logoSvg(64)+'</div>':'')+'<div><div class="doc-name">'+esc(s.name)+'</div>'+(s.owner?'<div class="doc-sub">'+esc(s.owner)+'</div>':'')+'<div class="doc-sub">'+esc([s.address,s.phone].filter(Boolean).join(' · '))+'</div></div></div><div class="doc-meta"><div class="doc-title">'+title+'</div><div class="doc-no">رقم '+no+'</div><div class="doc-sub">'+fdate(ts)+'</div>'+(extra||'')+'</div></div>'}
function docFoot(){return '<div class="doc-foot"><div>شكراً لتعاملكم معنا</div><div class="muted">تم إنشاء هذا المستند تلقائياً بواسطة Hesabk Pro</div></div>'}
function invoiceHtml(s,c,title){var isS=title==='فاتورة بيع';var due=eff(s)-s.paid;
 return '<div class="inv-paper doc">'+docHead(title,'#'+s.no+(s.void?' (ملغاة)':''),s.ts,'')+
 (c?'<div class="doc-party"><span class="muted">'+(isS?'العميل':'المورد')+'</span> <b>'+esc(c.name)+'</b>'+(c.phone?' · '+esc(c.phone):'')+'</div>':'<div class="doc-party"><span class="muted">'+(isS?'عميل نقدي':'مورد نقدي')+'</span></div>')+
 '<table class="inv-table"><tr><th>#</th><th>الصنف</th><th>الكمية</th><th>السعر</th><th>الإجمالي</th></tr>'+s.items.map(function(i,n){return '<tr><td>'+(n+1)+'</td><td>'+esc(i.name)+'</td><td>'+i.qty+'</td><td>'+(i.list&&i.list>i.price?'<s class="muted">'+i.list+'</s> ':'')+i.price+'</td><td>'+(Math.round(i.qty*i.price*100)/100)+'</td></tr>'}).join('')+'</table>'+
 '<div class="inv-totals">'+(s.discount?'<div class="tr-row"><span>خصم</span><span>-'+money(s.discount)+'</span></div>':'')+(s.tax?'<div class="tr-row"><span>ضريبة</span><span>'+money(s.tax)+'</span></div>':'')+'<div class="tr-row grand"><span>الإجمالي</span><span>'+money(s.total)+'</span></div>'+(s.ret?'<div class="tr-row"><span>مرتجع</span><span>-'+money(s.ret)+'</span></div>':'')+'<div class="tr-row"><span>المدفوع</span><span>'+money(s.paid)+'</span></div>'+(due>0?'<div class="tr-row red bold"><span>المتبقي</span><span>'+money(due)+'</span></div>':'')+'</div>'+docFoot()+'</div>'}
function retDocHtml(r,isP){var c=isP?(r.sup?byId(db.suppliers,r.sup):null):(r.cid?byId(db.customers,r.cid):null);
 return '<div class="inv-paper doc">'+docHead(isP?'إشعار مرتجع مشتريات':'إشعار مرتجع مبيعات','#'+r.no+(isP?'':'-م'),r.ts,'<div class="doc-sub">على فاتورة #'+r.no+'</div>')+
 (c?'<div class="doc-party"><span class="muted">'+(isP?'المورد':'العميل')+'</span> <b>'+esc(c.name)+'</b></div>':'')+
 '<table class="inv-table"><tr><th>#</th><th>الصنف</th><th>الكمية</th><th>السعر</th><th>القيمة</th></tr>'+r.items.map(function(i,n){return '<tr><td>'+(n+1)+'</td><td>'+esc(i.name)+'</td><td>'+i.qty+'</td><td>'+i.price+'</td><td>'+r2(i.qty*i.price)+'</td></tr>'}).join('')+'</table>'+
 '<div class="inv-totals"><div class="tr-row grand"><span>قيمة المرتجع</span><span>'+money(r.val)+'</span></div>'+(!isP&&r.tax?'<div class="tr-row"><span>منها ضريبة</span><span>'+money(r.tax)+'</span></div>':'')+'<div class="tr-row"><span>التسوية</span><span>'+(r.refund?'ردّ نقدي '+money(r.refund):r.mode==='credit'?'رصيد للعميل':'خصم من الحساب')+'</span></div></div>'+docFoot()+'</div>'}
routes.retView=function(v,id){var r=byId(db.returns,id);if(!r){back();return}setTitle('إشعار مرتجع #'+r.no,'',true);
 v.innerHTML=retDocHtml(r,false)+'<div class="no-print"><button class="btn btn-p mb8" id="d-pr">📄 حفظ PDF / طباعة</button></div>';$('#d-pr').onclick=doPrint};
routes.pretView=function(v,id){var r=byId(db.preturns,id);if(!r){back();return}setTitle('إشعار مرتجع مشتريات #'+r.no,'',true);
 v.innerHTML=retDocHtml(r,true)+'<div class="no-print"><button class="btn btn-p mb8" id="d-pr">📄 حفظ PDF / طباعة</button></div>';$('#d-pr').onclick=doPrint};
function purReturnForm(s){var sup=s.supplierId?byId(db.suppliers,s.supplierId):null;
 openModal('مرتجع مشتريات #'+s.no,'<p class="muted mb8">اكتب كمية المرتجع لكل صنف</p>'+s.items.map(function(it,i){var left=it.qty-(it.rq||0);return '<div class="row mb8"><span class="grow small bold">'+esc(it.name)+'<br><span class="muted">اتشترى '+it.qty+' · متبقي للإرجاع '+left+'</span></span><input class="input" style="width:70px" type="number" inputmode="numeric" min="0" max="'+left+'" value="0" data-q="'+i+'" '+(left<=0?'disabled':'')+'></div>'}).join('')+'<button class="btn btn-p mt8" id="pr-ok">تأكيد المرتجع</button>',function(b){
  $('#pr-ok',b).onclick=function(){var val=0,n=0,lines=[];$$('[data-q]',b).forEach(function(x){var it=s.items[+x.dataset.q],left=it.qty-(it.rq||0),q=Math.min(left,Math.max(0,Math.floor(num(x.value))));if(q>0){n+=q;val+=q*it.price;lines.push([it,q])}});
   if(!n){toast('اكتب كمية');return}val=r2(val);
   lines.forEach(function(l){l[0].rq=(l[0].rq||0)+l[1];adjVar(l[0].pid,l[0].vid,-l[1])});s.ret=r2((s.ret||0)+val);
   var due=s.total-s.ret-s.paid,refund=0;if(due<0){refund=-due;s.paid-=refund;cashLog(refund,'استرداد من مورد #'+s.no,'ap:'+(s.supplierId||''))}
   var rec={id:uid(),ts:Date.now(),pid:s.id,no:s.no,sup:s.supplierId||'',val:val,refund:refund,items:lines.map(function(l){return {name:l[0].name,qty:l[1],price:l[0].price}})};db.preturns.push(rec);save();closeModal();
   notify('return','↩️ مرتجع مشتريات #'+s.no,n+' قطعة · '+money(val)+(refund?' · استرداد '+money(refund):''),'return');go('pretView',rec.id,true)}})}

window.__mahal={db:function(){return db},journal:buildJournal,trial:trial,income:incomeSt,checks:checks,custBal:custBal,supBal:supBal,stockValue:stockValue,cashLog:cashLog,save:save,go:go,render:render};
})();
