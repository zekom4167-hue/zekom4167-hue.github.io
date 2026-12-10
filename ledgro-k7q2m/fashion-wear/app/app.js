(function(){
'use strict';
var SHOPCFG=(window.__SHOPCFG||{}),NS=SHOPCFG.ns||'',WEAR=!!SHOPCFG.wear,NOOWN=!!SHOPCFG.noOwner;
var KEY='mahal_db_v1'+NS;
var $=function(s,r){return (r||document).querySelector(s)};
var $$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,6)}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function plain(s){return String(s==null?'':s).replace(/<svg[\s\S]*?<\/svg>/g,'').replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim()}
function num(v){v=parseFloat(String(v).replace(/[٠-٩]/g,function(d){return '٠١٢٣٤٥٦٧٨٩'.indexOf(d)}));return isNaN(v)?0:v}
function money(n){n=Math.round((n||0)*100)/100;return n.toLocaleString('en-US',{maximumFractionDigits:2})+' ج.م'}
/* ===== Code 128-B barcode ===== */
var C128="11011001100 11001101100 11001100110 10010011000 10010001100 10001001100 10011001000 10011000100 10001100100 11001001000 11001000100 11000100100 10110011100 10011011100 10011001110 10111001100 10011101100 10011100110 11001110010 11001011100 11001001110 11011100100 11001110100 11101101110 11101001100 11100101100 11100100110 11101100100 11100110100 11100110010 11011011000 11011000110 11000110110 10100011000 10001011000 10001000110 10110001000 10001101000 10001100010 11010001000 11000101000 11000100010 10110111000 10110001110 10001101110 10111011000 10111000110 10001110110 11101110110 11010001110 11000101110 11011101000 11011100010 11011101110 11101011000 11101000110 11100010110 11101101000 11101100010 11100011010 11101111010 11001000010 11110001010 10100110000 10100001100 10010110000 10010000110 10000101100 10000100110 10110010000 10110000100 10011010000 10011000010 10000110100 10000110010 11000010010 11001010000 11110111010 11000010100 10001111010 10100111100 10010111100 10010011110 10111100100 10011110100 10011110010 11110100100 11110010100 11110010010 11011011110 11011110110 11110110110 10101111000 10100011110 10001011110 10111101000 10111100010 11110101000 11110100010 10111011110 10111101110 11101011110 11110101110 11010000100 11010010000 11010011100".split(' ');
var C128STOP="11000111010";
var C128MAP=(function(){var s=' !"#$%&\'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~',m={};for(var i=0;i<s.length;i++)m[s.charAt(i)]=i;return m})();
function c128bits(txt){var t=String(txt||''),v=[104],ck=104;for(var i=0;i<t.length;i++){var c=C128MAP[t.charAt(i)];if(c==null)c=C128MAP['?'];v.push(c);ck+=c*(i+1)}v.push(ck%103);var b='';for(var j=0;j<v.length;j++)b+=C128[v[j]];return b+C128STOP+'11'}
function c128svg(txt,h,mod){h=h||38;mod=mod||1.25;var bits=c128bits(txt),W=Math.round(bits.length*mod),r='',i=0;
 while(i<bits.length){if(bits.charAt(i)==='1'){var j=i;while(j<bits.length&&bits.charAt(j)==='1')j++;r+='<rect x="'+(Math.round(i*mod*100)/100)+'" y="0" width="'+(Math.round((j-i)*mod*100)/100)+'" height="'+h+'"/>';i=j}else i++}
 return '<svg class="bc128" viewBox="0 0 '+W+' '+h+'" width="100%" height="'+h+'" preserveAspectRatio="none" shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg">'+r+'</svg>'}
function bcTaken(c){var t=String(c).toLowerCase(),hit=false;db.products.forEach(function(p){if(String(p.barcode||'').toLowerCase()===t)hit=true;(p.variants||[]).forEach(function(v){if(String(v.barcode||'').toLowerCase()===t)hit=true})});return hit}
function newBc(p){var base=(p.barcode||'').replace(/[^0-9A-Za-z]/g,'').toUpperCase()||('P'+String(p.id).slice(-4).toUpperCase());var n=1,c='';
 do{c=base+'-'+n;n++}while(bcTaken(c));return c}
/* ===== encrypted daily snapshots (on device) ===== */
function snapKey(){return 'autobak_v1'+NS}
function snaps(){try{var a=JSON.parse(localStorage.getItem(snapKey())||'[]');return Array.isArray(a)?a:[]}catch(e){return []}}
function autoSnap(){try{var raw=localStorage.getItem(EK);if(!raw)return;var l=snaps(),d=today();if(l.length&&l[l.length-1].d===d)return;
 l.push({ts:Date.now(),d:d,enc:raw});var max=JSON.stringify(l).length>1600000?1:3;while(l.length>max)l.shift();
 try{localStorage.setItem(snapKey(),JSON.stringify(l))}catch(e2){try{localStorage.setItem(snapKey(),JSON.stringify(l.slice(-1)))}catch(e3){}}}catch(e){}}
function restoreSnap(ts){var s=snaps().filter(function(x){return x.ts===ts})[0];if(!s){toast('النسخة دي مش موجودة');return}
 requirePw(function(){confirmBox('هترجع بيانات المحل لحالة '+fdate(ts)+'؟ أي تعديل بعد كده هيضيع.','رجّع النسخة',function(){try{localStorage.setItem(EK,s.enc);toast('رجعت النسخة');setTimeout(function(){location.reload()},700)}catch(e){toast('مش قادر أرجّع النسخة')}})})}
/* ===== saved size / color templates ===== */
function tplList(k){var a=(db&&db.settings&&db.settings[k])||[];return Array.isArray(a)?a:[]}
function tplAdd(k,arr){var l=tplList(k).slice();(arr||[]).forEach(function(x){x=String(x||'').trim();if(x&&l.indexOf(x)<0)l.push(x)});db.settings[k]=l.slice(-14)}

function today(){var d=new Date();return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2)}
function fdate(ts){var d=new Date(ts);return d.toLocaleDateString('ar-EG',{day:'numeric',month:'short'})+' '+d.toLocaleTimeString('ar-EG',{hour:'2-digit',minute:'2-digit'})}
function arDate(ts){var d=new Date(ts);var D=['الأحد','الإثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'],M=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
 return D[d.getDay()]+'، '+d.getDate()+' '+M[d.getMonth()]+' '+d.getFullYear()}
function dayKey(ts){var d=new Date(ts);return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2)}

var db;
var LOGO=SHOPCFG.logo||'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAMgAAADICAYAAACtWK6eAAAHXklEQVR4nO3dTZrTOhCFYXU/dwaLgo3A2mAjsCgYw6CviTuxFUuqX+l7p0Bjy3VUktuJXwpMfPjy6Y/kz/v9/eeL5M/DMQZZkHQIehEeOQxkpyhhuIrQ9GHQLsoWiGcIzDUM0onZAvEMgTnGoOysFoozhOWGgSgE4wxBWTgghKLNqmFZ7qQJxpjVgrLMyRIMWasEZfqTJBi6Zg/KtCdHMGzNGpTpTopg+JotKNOcDMGIZZagpD8JghFb9qC8eh/ACMIRX/ZrlDLd2Qd9VRm7SboOQjjyynjt0iQ64+DiXJZukqKDEI75ZLmm4QOSZSDRLsO1DdvmMgwe5ERdcoXsIIRjPVGvebiARB0o6It47UMFJOIAwVa0Ggix7os2KIghwr7EvYMQDpyJUBuuAYkwAIjNu0bcAuJ94sjDs1ZcAkI40MqrZswDQjjQy6N2TANCODDKuobMAkI4IMWylkwCQjggzaqm3H8PAkSmHhC6B7RY1JZqQAgHtGnXmFpACAesaNaaSkAIB6xp1RybdKBCPCB0D3jRqD3RgBAOeJOuQbGAEA5EIVmL7EGACpGA0D0QjVRNDgeEcCAqidpkiQVUDAWE7oHoRmu0OyCEA1mM1CpLLKCiKyB0D2TTW7N0EKCiOSB0D2TVU7t0EKCiKSB0D2TXWsN0EKDi8tfL0z10/Pr24+nf+fj1s8GRrOXqqxX+0z4QPLoSirO/T1hsXUoR3UNGazBqCMq4K12EPYgRyXBo/DwcexoQusc4rWImJGOu1DYdRJl2ERMSXdWA0D3GWBUvIen3rMbpIEqsi5aQ6CAgCryKlZDIOw0Iy6s+3kXq/f9nVKt1OghQcRgQukefKLN3lOPI5KzmedQkiKPfjFPo/giIoH2RXy3u2iMj258RFD8Pz6KwvJJ3VuAtz1P1hITntdrdP59FBzHQ01kQAwEx1jurf/z6mXA54DYvUPEuIOw/sLr7DLDESoRNtz2WWEAFAQEq/gWE/QfwZp8FOghQQUCACgICVBAQoOK1FDbowL0tE3QQoIKAABUEBKggIEAFDys6av18Bw8r2qODABWv3OIFjn348ukPHQSoICBABQEBKggIUEFAgAoCAlQQEKCCgAAVBMQJXyOaAwFx0BsOQmWPgBgbLXJCYouAGJIqbkJi54WHFfVpFTSPv+sjIMosZnuCooclliKrpRBLLj10EAVeBUsnkUdAhEWYzQmKHJZYgiKEo5Q4xzEDAiIkWlFGO56sXu/fC402v779EC1GyeURIRnz+/vPFzrIAOkC3MIhHRKC0o+AdJLuGvehkN5oE5I+BKSD1ZLqKDgjCEk7AtLAa79BSPy8lML7Qa6IsBHX2vPgGJv0iyKEY/u3dBNb/27x0kUeRZ6xo4R2VtuvP+ggJyKHQ/rncSv4HAE5oH0LV/JnSyIkjwjInWxLF/YlugjI/yI/MmL9/xGSm3fPYa26UY++32gx07l42T+fuHwHybLfaDkGSat3k2U7yAozbeYlo6flO8gK4SiFW8ESHj4LMnsXWXFWXWVCkHD/+ailOsiK4SiFW8EjlghI9lu4UghJu+kDwvLiPfYlbQ4/jz7LPoSucY6J49HR9zNMGRAu/nVMIjdHAZluiUU42rDkqjv9yp+MXYTZsN/qE8vZ119N00EIxxhuBR+rfmlchi6y+synYbXJpvbliak7COHQwb7kJm1AZnsKNxqeCn7z9Ht5Iy6zVlsCeJt5vJ99N3WqDsIjIz5W3rxf+mb3CF2EYPibbc935c0GKToI4YhhxVvBl98N4tFFZpuxZpJ90rr6XpywHYRwxLbKreCmt0tZdZHss9NKMk5kLW9VC9dBCEcus+9Lmt9PqNVFMs5EeC/D5Nb6Ts4QAYk2ayAO6aC0BqR5iaXxVlxme5yRnDx7ajfMHoSQ4Ih3XXQFhHerw4JkOHprNkwHKcV/tgDudQeELgJNEbpHKYMdhJBAQ5RwlBJsiQVEMxwQugiikqhNkQ5CSBCNVE2yxAIqxAJCF0EUkrUoXtQRPp6LdUlP1OJLLDoJvGjUHnsQoEIlIHQRWNOqObUOQkhgRbPWVJdYhATatGtMfQ9CSKDForbYpAMVJgGhi0CaVU2ZdRBCAimWtWS6xCIkGGVdQ+Z7EEKCXh6147JJJyRo5VUzbnexCAmu8qwV19u8hATPeNeI++9BvAcAcUWoDfcD2OOzJCglRjA27h1kL9LAwEe0GggVkFLiDRDsRLz24QJSSsyBgq6o1zzkQe2xL5lb1GBsQnaQvegDiH4Zrm34gJSSYyDRJss1TXGQeyy5cssSjE2KDrKXbYBxk/HapTvgPbpJDhmDsUnXQfYyD/wqsl+j1Ae/RzeJJXswNlOcxB5B8TVLMDZTncweQbE1WzA2U57UHkHRNWswNlOf3B5BkTV7MDZLnOQeQRmzSjA2S53sHkFps1owNkue9D3CcmzVUOwtPwB7BOUNwbhhIE6sFhZCcYxBuWi2wBCIaxikTtkCQyD6MGiCooSGMMhhII1Ih4cQ2PgLCzNljMEDWbwAAAAASUVORK5CYII=';
var SEED_ITEMS=['تيشيرت قطن','قميص كلاسيك','بنطلون جينز','بنطلون قماش','جاكيت','فستان','بلوزة','تيشيرت بولو','شورت','طقم رياضي'];
function seedCat(n){if(n.indexOf('رومي')>-1)return 'رومي';if(n.indexOf('أرانب')>-1)return 'أرانب';if(n.indexOf('حمام')>-1)return 'حمام';if(n.indexOf('فليه')>-1)return 'فليه';return 'دواجن'}
function fresh(){var d=freshBase();if(SHOPCFG.shop)for(var k in SHOPCFG.shop)d.shop[k]=SHOPCFG.shop[k];return d}
function seedProducts(){if(SHOPCFG.items)return SHOPCFG.items.map(function(nm,i){return {id:'sd'+(i+1),name:nm,brand:'',cat:SHOPCFG.cat||'عام',season:'',cost:0,price:0,wholesale:0,offer:0,stock:0,unit:SHOPCFG.unit||'قطعة',low:null,barcode:'',variants:[{id:'v0',size:'',color:'',stock:0}]}});return SEED_ITEMS.map(function(nm,i){return {id:'sd'+(i+1),name:nm,brand:'',cat:seedCat(nm),season:'',cost:0,price:0,wholesale:0,offer:0,stock:0,unit:'كيلو',low:null,barcode:'',variants:[{id:'v0',size:'',color:'',stock:0}]}})}
function freshBase(){return{shop:{name:'محل ملابس',phone:'',insta:'',wallet:'',instapay:'',mobiles:'',address:'',manage:'',manager:'',logo:'badge',owner:'',taxRate:0,lowDefault:3,currency:'ج.م'},
 products:seedProducts(),customers:[],suppliers:[],sales:[],purchases:[],payments:[],expenses:[],notifs:[],
 settings:{notifyOn:{sale:true,purchase:true,payment:true,expense:true,lowstock:true,debt:true,daily:true,product:true,party:true,settings:true,return:true},bigSale:5000,lastDaily:''},seq:{sale:0,purchase:0},cash:[],closes:[],returns:[],preturns:[],coaExtra:[],staff:[],counts:[],zones:[]}}
function norm(){var f=fresh();if(db.shop&&db.shop.wallet==null){db.shop.wallet=f.shop.wallet;db.shop.instapay=f.shop.instapay}
 if(db.shop&&db.shop.mobiles==null)db.shop.mobiles=f.shop.mobiles
 if(db.shop&&db.shop.insta==null){db.shop.insta=f.shop.insta;db.shop.phone=String(db.shop.phone||'').split(' · ').filter(function(x){return x.trim()&&x.trim()!==f.shop.insta}).join(' · ')}db.products.forEach(function(p){if(!p.variants||!p.variants.length)p.variants=[{id:'v0',size:'',color:'',stock:p.stock||0}];p.stock=p.variants.reduce(function(x,v){return x+v.stock},0)});for(var k in f){if(db[k]==null)db[k]=f[k]}for(var k2 in f.settings){if(db.settings[k2]==null)db.settings[k2]=f.settings[k2]}}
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
function encryptNow(){if(!cryptoKey)return Promise.resolve();var mw=meta.w,mr=meta.r;if(!mw){try{var pv=JSON.parse(localStorage.getItem(EK));if(pv&&pv.w)mw=pv.w;if(!mr&&pv&&pv.r)mr=pv.r}catch(e){}}var iv=crypto.getRandomValues(new Uint8Array(12));var data=new TextEncoder().encode(JSON.stringify(db));
 return crypto.subtle.encrypt({name:'AES-GCM',iv:iv},cryptoKey,data).then(function(ct){try{localStorage.setItem(EK,JSON.stringify({v:2,s:b64(saltB),i:b64(iv),d:b64(ct),w:mw,r:mr}));autoSnap()}catch(e){try{toast('<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l9 16H3z"/><path d="M12 9v5M12 17h.01"/></svg> مفيش مساحة للحفظ. خد نسخة احتياطية حالاً')}catch(e2){}}})}
function save(){if(!cryptoKey)return;clearTimeout(saveT);saveT=setTimeout(encryptNow,150);if(db&&db.settings&&db.settings.sync&&db.settings.sync.url){clearTimeout(saveST);saveST=setTimeout(function(){syncPush().catch(function(){})},2500)}}
window.addEventListener('pagehide',function(){clearTimeout(saveT);encryptNow()});
function decData(dk,raw){return crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(raw.i)},dk,unb64(raw.d))}
function unlock(pw){var raw=JSON.parse(localStorage.getItem(EK));saltB=unb64(raw.s);
 return deriveKey(pw,saltB).then(function(k){
  if(raw.v===2){return unwrapDK(raw.w,k).then(function(dk){return decData(dk,raw).then(function(pt){cryptoKey=dk;meta={w:raw.w,r:raw.r||null};db=JSON.parse(new TextDecoder().decode(pt));norm()})})}
  return decData(k,raw).then(function(pt){db=JSON.parse(new TextDecoder().decode(pt));norm();return genDK().then(function(dk){cryptoKey=dk;return wrapDK(dk,k)}).then(function(w){meta={w:w,r:null};return encryptNow()})})})}
function setup(pw){saltB=crypto.getRandomValues(new Uint8Array(16));return deriveKey(pw,saltB).then(function(k){return genDK().then(function(dk){cryptoKey=dk;db=fresh();return wrapDK(dk,k)})}).then(function(w){meta={w:w,r:null};return encryptNow()})}
var showProfit=true;
function checkPw(pw){var raw=JSON.parse(localStorage.getItem(EK));return deriveKey(pw,unb64(raw.s)).then(function(k){return raw.v===2?unwrapDK(raw.w,k):decData(k,raw)})}
function requirePw(cb){openModal('كلمة سر صاحب المحل','<p class="muted mb8">العملية دي محتاجة كلمة السر</p><input class="input mb8" id="rp-p" type="password" placeholder="كلمة السر"><div id="rp-e" class="red small mb8"></div><button class="btn btn-p" id="rp-ok">تأكيد</button>',function(b){var go_=function(){checkPw($('#rp-p',b).value).then(function(){closeModal();cb()}).catch(function(){$('#rp-e',b).textContent='كلمة السر غلط'})};$('#rp-ok',b).onclick=go_;$('#rp-p',b).onkeydown=function(e){if(e.key==='Enter')go_()};$('#rp-p',b).focus()})}
function requireAdmin(cb){if(!localStorage.getItem(AK)){toast('حدد كلمة سر مالك البرنامج الأول');adminLogin(null);return}
 openModal('كلمة سر مالك البرنامج','<p class="muted mb8">إضافة المستخدمين وتعديل صلاحياتهم من صلاحية مالك البرنامج بس.</p><input class="input mb8" id="ra-p" type="password" placeholder="كلمة سر مالك البرنامج"><div id="ra-e" class="red small mb8"></div><button class="btn btn-p" id="ra-ok">تأكيد</button>');
 $('#ra-ok').onclick=function(){var pw=$('#ra-p').value;if(!pw){$('#ra-e').textContent='اكتب كلمة السر';return}
  adminCheck(pw).then(function(){closeModal();cb()}).catch(function(){$('#ra-e').textContent='كلمة السر غلط'})}}
function confirmPw(msg,yes,cb){confirmBox(msg,yes,function(){requirePw(cb)})}
function pv(txt){return showProfit?txt:'<span data-hp="1" style="cursor:pointer"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V8a4 4 0 018 0v2"/></svg> ••••</span>'}
function bindHp(v){$$('[data-hp]',v).forEach(function(e){e.onclick=function(){requirePw(function(){showProfit=true;render()})}})}
function changePw(){requirePw(function(){openModal('تغيير كلمة السر','<input class="input mb8" id="np1" type="password" placeholder="كلمة السر الجديدة"><input class="input mb8" id="np2" type="password" placeholder="أعد الكلمة الجديدة"><div id="np-e" class="red small mb8"></div><button class="btn btn-p" id="np-ok">حفظ</button>',function(b){$('#np-ok',b).onclick=function(){var a=$('#np1',b).value;if(a.length<6){$('#np-e',b).textContent='6 حروف على الأقل';return}if(a!==$('#np2',b).value){$('#np-e',b).textContent='الكلمتين مش متطابقتين';return}
 saltB=crypto.getRandomValues(new Uint8Array(16));deriveKey(a,saltB).then(function(k){return wrapDK(cryptoKey,k)}).then(function(w){meta.w=w;return encryptNow()}).then(function(){closeModal();toast('اتغيرت كلمة السر');notify('settings','<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="4"/><path d="M11 11l8 8M16 16l2-2M14 14l2-2"/></svg> اتغيرت كلمة السر','','settings')})}})})}
function lockNow(){showProfit=false;clearTimeout(saveT);var p=encryptNow().then(function(){autoSnap()}).catch(function(){});db=fresh();cryptoKey=null;meta={w:null,r:null};stack=[];cart=null;pcart=null;return p.then(function(){showLock()})}
var PK='ledgro_prof'+NS,AK='ledgro_admin';
function profs(){var l=[];try{l=JSON.parse(localStorage.getItem(PK)||'[]')}catch(e){}if(localStorage.getItem('mahal_enc_v1'+NS)&&!l.some(function(x){return x.id==='main'})){l.unshift({id:'main',label:''});localStorage.setItem(PK,JSON.stringify(l))}return l}
function setProf(id){EK=(id==='main'?'mahal_enc_v1':'mahal_enc_p_'+id)+NS}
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
function shv(k,def){var sh=SHOPCFG.shop||{};return Object.prototype.hasOwnProperty.call(sh,k)?sh[k]:def}
function lockSub(){var sh=SHOPCFG.shop||{};var n=sh.name||'محل ملابس';
 var m=sh.manage===undefined?'':sh.manage;
 var g=sh.manager===undefined?'':sh.manager;
 return esc(n)+(m?' · '+esc(m):'')+(g?' · '+esc(g):'')}
function lockBox(inner){var o=document.getElementById('lock');if(!o){o=document.createElement('div');o.id='lock';document.body.appendChild(o)}
 o.style.cssText='position:fixed;inset:0;z-index:100;background:linear-gradient(160deg,#064e3b,#047857);display:flex;align-items:center;justify-content:center;padding:24px;overflow:auto';
 o.innerHTML='<div style="background:#fff;border-radius:20px;padding:24px;width:100%;max-width:380px;text-align:center"><img src="'+LOGO+'" alt="" style="width:82px;height:82px;display:block;margin:0 auto 4px"><div style="font-size:20px;font-weight:700;margin:6px 0">Hesabk Pro · حسابك برو</div><div style="font-size:12px;color:#6b7280;margin-bottom:6px">'+lockSub()+'</div>'+inner+'<div id="lk-e" class="red small mt8"></div>'+mmFoot()+'</div>';return o}
var ADMLINK='<button class="btn btn-grey mt8" id="lk-adm" style="font-size:13px">دخول مالك البرنامج</button>';
function showLock(selId){
 var pl=profs(),adm=!!localStorage.getItem(AK);
 if(!selId&&pl.length===1)selId=pl[0].id;
 var o;
 if(!selId&&pl.length>1){
  o=lockBox('<p class="muted" style="margin-bottom:10px">اختار حسابك</p>'+pl.map(function(p){return '<button class="btn btn-line mb8" data-pid="'+esc(p.id)+'">'+esc(p.label||'المحل')+'</button>'}).join('')+ADMLINK);
  $$('[data-pid]',o).forEach(function(b){b.onclick=function(){showLock(b.getAttribute('data-pid'))}});
 }else if(!selId){
  if(adm){o=lockBox('<p class="muted">مفيش حسابات على الجهاز ده لسه. مدير التطبيق بس هو اللي يضيف صاحب محل.</p>'+ADMLINK)}
  else{o=lockBox('<p class="muted" style="margin-bottom:14px">ابدأ محلك في دقيقة. بياناتك بتتشفر على موبايلك وماحدش يقدر يشوفها غيرك.</p><input class="input" id="lk-sn" placeholder="اسم المحل" value="'+esc(shv('name','محل ملابس'))+'" style="margin-bottom:10px"><input class="input" id="lk-on" placeholder="اسم صاحب المحل" value="'+esc(shv('owner',''))+'" style="margin-bottom:10px"><input class="input" id="lk-ph" dir="ltr" style="text-align:right" placeholder="تليفون المحل (اختياري)" inputmode="tel" value="'+esc(shv('phone',''))+'" style="margin-bottom:10px"><input class="input" id="lk-ig" dir="ltr" style="text-align:right" placeholder="إنستجرام (اختياري)" inputmode="tel" value="'+esc(shv('insta',''))+'" style="margin-bottom:10px"><input class="input" id="lk-ad" placeholder="عنوان المحل (اختياري)" value="'+esc(shv('address',''))+'" style="margin-bottom:10px"><input class="input" id="lk-p" type="password" placeholder="كلمة السر (6 حروف على الأقل)" style="margin-bottom:10px"><input class="input" id="lk-p2" type="password" placeholder="أعد كلمة السر" style="margin-bottom:10px"><p class="muted" style="margin-bottom:10px;color:#b45309"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l9 16H3z"/><path d="M12 9v5M12 17h.01"/></svg> لو نسيتها مفيش أي طريقة لاسترجاع البيانات.</p><button class="btn btn-p" id="lk-ok">إنشاء وبدء</button>'+ADMLINK);
   var go1=function(){var pw=$('#lk-p').value,e=$('#lk-e');var sn=$('#lk-sn').value.trim(),on=$('#lk-on').value.trim();if(!sn||!on){e.textContent='اكتب اسم المحل واسم صاحب المحل';return}if(pw.length<6){e.textContent='كلمة السر 6 حروف على الأقل';return}if(pw!==$('#lk-p2').value){e.textContent='الكلمتين مش متطابقتين';return}
    var l=profs();l.push({id:'main',label:''});localStorage.setItem(PK,JSON.stringify(l));setProf('main');setup(pw).then(function(){db.shop.name=sn;db.shop.owner=on;var ph=$('#lk-ph'),ad=$('#lk-ad');if(ph)db.shop.phone=ph.value.trim();if(ad)db.shop.address=ad.value.trim();var ig=$('#lk-ig');if(ig)db.shop.insta=ig.value.trim();return encryptNow()}).then(function(){o.remove();render();toast('أهلاً '+on+'. محلك جاهز');notify('settings','<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l6-14 8 8z"/><path d="M14 4l1 3M18 8l3-1M17 12l3 2"/></svg> أهلاً بيك في Hesabk Pro','محل '+sn+' جاهز. ابدأ بإضافة أول صنف','settings')})};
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
 var o=lockBox('<p class="muted" style="margin-bottom:10px">مالك البرنامج: Mohamed Maged</p><input class="input" id="ad-p" type="password" placeholder="كلمة سر المدير" style="margin-bottom:10px">'+(adm?'':'<input class="input" id="ad-p2" type="password" placeholder="أعد كلمة السر" style="margin-bottom:10px"><p class="muted" style="margin-bottom:10px;color:#b45309">أول كلمة سر تتحط هنا هي كلمة المدير. اعملها قبل ما تدي الموبايل لحد. مفيش استرجاع لو اتنست.</p>')+'<button class="btn btn-p" id="ad-ok">'+(adm?'دخول':'إنشاء')+'</button><button class="btn btn-grey mt8" id="ad-back" style="font-size:13px">رجوع</button>');
 $('#ad-back').onclick=function(){showLock(back)};
 $('#ad-ok').onclick=function(){var pw=$('#ad-p').value,e=$('#lk-e');
  if(adm){adminCheck(pw).then(function(){adminPanel()}).catch(function(){e.textContent='كلمة السر غلط'})}
  else{if(pw.length<8){e.textContent='كلمة سر المدير 8 حروف على الأقل';return}if(pw!==$('#ad-p2').value){e.textContent='الكلمتين مش متطابقتين';return}
   adminEnc(pw,crypto.getRandomValues(new Uint8Array(16))).then(function(r){localStorage.setItem(AK,JSON.stringify(r));adminPanel()})}}}
function adminPanel(){
 var pl=profs();
 var o=lockBox('<p class="bold" style="margin-bottom:4px">محمد ماجد، مالك ومطوّر</p><p class="muted small" style="margin-bottom:10px">إضافة المحلات والمستخدمين من هنا بس. عدد المحلات: '+pl.length+' من 10</p>'+(pl.length?pl.map(function(p){return '<div class="row mb8" style="justify-content:space-between"><span>'+esc(p.label||'المحل الأساسي')+'</span><span><button class="btn btn-grey" style="width:auto;padding:4px 10px;margin-left:6px" data-rs="'+esc(p.id)+'">تصفير كلمة السر</button><button class="btn btn-red" style="width:auto;padding:4px 12px" data-del="'+esc(p.id)+'">حذف</button></span></div>'}).join(''):'<p class="muted mb8">مفيش أصحاب محلات</p>')+'<hr style="margin:10px 0"><p class="bold small mb8">إضافة صاحب محل</p><input class="input mb8" id="ao-s" placeholder="اسم المحل"><input class="input mb8" id="ao-o" placeholder="اسم صاحب المحل"><input class="input mb8" id="ao-p" type="text" placeholder="كلمة سر مؤقتة (6+ حروف)"><button class="btn btn-p" id="ao-ok">إضافة</button><button class="btn btn-grey mt8" id="ao-x" style="font-size:13px">خروج</button>');
 $('#ao-x').onclick=function(){showLock()};
 $$('[data-rs]',o).forEach(function(b){b.onclick=function(){var e=$('#lk-e'),pw=$('#ao-p').value,own=$('#ao-o').value.trim()||'المالك';if(pw.length<6){e.textContent='اكتب كلمة سر جديدة 6+ في خانة كلمة السر المؤقتة أولاً';return}
  if(!b.dataset.c){b.dataset.c=1;b.textContent='هيمسح بيانات المحل! اضغط للتأكيد';return}
  var id=b.getAttribute('data-rs'),lb=(profs().filter(function(p){return p.id===id})[0]||{}).label||'المحل';adminResetShop(id,lb,pw,own,function(){adminPanel();toast('اتصفّرت كلمة سر '+lb+' وبياناته اتمسحت')})}});
 $$('[data-del]',o).forEach(function(b){b.onclick=function(){if(!b.dataset.c){b.dataset.c=1;b.textContent='تأكيد المسح؟';return}{var id=b.getAttribute('data-del');setProf(id);localStorage.removeItem(EK);localStorage.setItem(PK,JSON.stringify(profs().filter(function(p){return p.id!==id})));adminPanel()}}});
 $('#ao-ok').onclick=function(){var s=$('#ao-s').value.trim(),n=$('#ao-o').value.trim(),pw=$('#ao-p').value,e=$('#lk-e');
  if(!s||!n){e.textContent='اكتب اسم المحل والمالك';return}if(pl.length>=10){e.textContent='الحد الأقصى ١٠ محلات على البرنامج';return}if(pw.length<6){e.textContent='كلمة السر 6 حروف على الأقل';return}
  var id=uid();setProf(id);saltB=crypto.getRandomValues(new Uint8Array(16));
  deriveKey(pw,saltB).then(function(k){return genDK().then(function(dk){cryptoKey=dk;db=fresh();db.shop.name=s;db.shop.owner=n;db.shop.phone='';return wrapDK(dk,k)})}).then(function(w){meta={w:w,r:null};return encryptNow()}).then(function(){cryptoKey=null;meta={w:null,r:null};db=fresh();var l=profs();l.push({id:id,label:s});localStorage.setItem(PK,JSON.stringify(l));adminPanel();toast('اتضاف: '+s)})}}

var hiddenAt=0;document.addEventListener('visibilitychange',function(){if(document.hidden)hiddenAt=Date.now();else if(cryptoKey&&hiddenAt&&Date.now()-hiddenAt>60000)lockNow()});

/* ===== notifications (owner) ===== */
function notify(type,title,body,flag){
 title=plain(title);body=plain(body);var n={id:uid(),ts:Date.now(),type:type,title:title,body:body,read:false};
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
 if(role==='employee'&&!EMP_OK[curName]){curName='sale';curArg=null;curTab='sale';stack=[]}
 document.body.classList.toggle('emp-mode',role==='employee');
 var ex=$('#tb-exit');if(!ex){ex=document.createElement('button');ex.id='tb-exit';ex.className='icon-btn';ex.textContent='\ud83d\udd13';ex.title='\u062e\u0631\u0648\u062c \u0645\u0646 \u0648\u0636\u0639 \u0627\u0644\u0645\u0648\u0638\u0641';$('.tb-left').insertBefore(ex,$('.tb-left').firstChild)}
 ex.classList.toggle('hidden',role!=='employee');ex.onclick=exitEmp;
 var tabMap={home:'home',invoices:'invoices',products:'products',accounts:'accounts'};
 $$('#bottomnav .nav-btn').forEach(function(b){b.classList.toggle('active',b.dataset.nav===curTab&&b.dataset.nav!=='sale');
  b.classList.toggle('hidden',role==='employee'&&(b.dataset.nav==='home'||b.dataset.nav==='accounts'))});
 var R=routes[curName]||routes.home;v.innerHTML='';R(v,curArg);v.insertAdjacentHTML('beforeend',mmFoot());
 v.insertAdjacentHTML('beforeend','<footer id="apps-foot"><a href="https://zekom4167-hue.github.io/apps/">كل برامج محمد ماجد</a></footer>');
 $$('[data-go]',v).forEach(function(b){b.onclick=function(){go(b.dataset.go,null,true)}});
 v.scrollTop=0;updateBadge()}
var routes={};
function mmFoot(){if(NOOWN)return '';return '<div class="mm-foot"><span class="mm-badge">MM</span><span class="mm-name"><b>'+(SHOPCFG.foot||'eng/')+' MOHAMED MAGED</b> <span class="mm-sep">·</span> Owner</span></div>'}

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
 var h='<div class="searchbar"><span class="s-ic"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="6"/><path d="M16 16l4 4"/></svg></span><input class="input" id="hm-q" placeholder="ابحث عن صنف أو عميل أو فاتورة"></div><div id="hm-res"></div><div class="hero"><div class="hero-row"><img src="'+LOGO+'" alt="" class="hero-logo"><div><div class="h-name">'+esc(db.shop.owner?'أهلاً '+db.shop.owner:'أهلاً بك')+' <svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 13V5a1.5 1.5 0 013 0v6"/><path d="M11 11V4a1.5 1.5 0 013 0v7"/><path d="M14 11V6a1.5 1.5 0 013 0v8a7 7 0 01-7 7 7 7 0 01-7-7v-3a1.5 1.5 0 013 0"/></svg></div>'+((db.shop.manage||db.shop.manager)?'<div class="h-mng">'+esc(db.shop.manage||'')+(db.shop.manager?(db.shop.manage?' · ':'')+esc(db.shop.manager):'')+'</div>':'')+'<div class="h-date">'+arDate(Date.now())+'</div></div></div>'+
 '<div class="hero-grid"><div class="hero-cell"><div class="v">'+money(todayTotal)+'</div><div class="k">مبيعات اليوم ('+ts.length+')</div></div><div class="hero-cell"><div class="v">'+pv(money(todayProfit-todayExp))+'</div><div class="k">صافي ربح اليوم</div></div></div></div>';
 h+='<div class="qa-grid">'+
 qa('<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="20" r="1.5"/><circle cx="17" cy="20" r="1.5"/><path d="M3 4h2l3 10h10l2-7H7"/></svg>','#d1fae5','بيع','sale')+qa('<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v10"/><path d="M8 9l4 4 4-4"/><path d="M4 19h16"/></svg>','#dbeafe','شراء','purchase')+qa('<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="3"/></svg>','#fef3c7','مصروف','expense')+qa('<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20V10M10 20V4M16 20v-7M2 20h20"/></svg>','#ede9fe','تقارير','reports')+'</div>';
 h+='<div class="stat-grid">'+
 '<div class="stat"><span class="ic"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg></span><div class="k">مبيعات الشهر</div><div class="v">'+money(monthTotal)+'</div></div>'+
 '<div class="stat"><span class="ic"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9h12a4 4 0 010 8H6z"/><circle cx="12" cy="13" r="2"/><path d="M8 9c0-3 2-5 4-5s4 2 4 5"/></svg></span><div class="k">ربح الشهر</div><div class="v green">'+pv(money(monthProfit))+'</div></div>'+
 '<div class="stat"><span class="ic"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></svg>‍<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12l4-4 5 4 5-4 4 4"/><path d="M7 12v5l5 3 5-3v-5"/></svg>‍<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></svg></span><div class="k">ليك عند العملاء</div><div class="v gold">'+money(owedToUs)+'</div></div>'+
 '<div class="stat"><span class="ic"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 20V9l6 4V9l6 4V6l6 3v11z"/></svg></span><div class="k">عليك للموردين</div><div class="v red">'+money(weOwe)+'</div></div>'+
 '<div class="stat"><span class="ic"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/></svg></span><div class="k">قيمة المخزون ('+pieces()+' قطعة)</div><div class="v">'+money(stockValue())+'</div></div>'+
 '<div class="stat"><span class="ic"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l9 16H3z"/><path d="M12 9v5M12 17h.01"/></svg></span><div class="k">أصناف قاربت تخلص</div><div class="v '+(low.length?'red':'')+'">'+low.length+'</div></div></div>';
 if(!db.products.length){h+='<div class="card" style="background:#f0fdf4;border:1px dashed #047857"><div class="bold mb8">ابدأ محلك في ٣ خطوات</div><p class="muted small mb8">١) ضيف أصنافك. ٢) حدد سعر البيع والتكلفة. ٣) اعمل أول فاتورة — هتتحسب لوحدها.</p><button class="btn btn-p" data-go="products">ضيف أول صنف</button></div>'}
 var noPrice=db.products.filter(function(p){return !(p.price>0)});
 if(noPrice.length){h+='<div class="card" style="background:#fffbeb"><div class="bold mb8"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="6" width="20" height="12" rx="2"/><path d="M7 12h10"/></svg> '+noPrice.length+' صنف محتاج سعر</div><p class="muted small mb8">صاحب المحل هو اللي يحدد أسعار الأصناف. اضغط على الصنف واكتب سعره.</p><div class="row" style="flex-wrap:wrap;gap:6px">'+noPrice.slice(0,6).map(function(p){return '<button class="btn btn-line btn-sm" data-np="'+p.id+'">'+esc(p.name)+'</button>'}).join('')+'</div></div>'}
 if(low.length){h+='<div class="card"><div class="bold mb8"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l9 16H3z"/><path d="M12 9v5M12 17h.01"/></svg> محتاجة تتجدد</div>'+low.slice(0,5).map(function(p){return '<div class="rpt-row"><span>'+esc(p.name)+'</span><span class="red bold">'+p.stock+' '+esc(p.unit||'')+'</span></div>'}).join('')+'</div>'}
 h+='<div class="card owner-cta"><div class="row" style="align-items:center;gap:12px"><span class="oc-ic"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20V10M10 20V4M16 20v-7M2 20h20"/></svg></span><span class="grow"><span class="bold" style="display:block">لوحة صاحب المحل</span><span class="muted small">مبيعات وربح وتنبيهات ومحتاج انتباهك في شاشة واحدة</span></span><button class="btn btn-p btn-sm" id="hm-owner">افتح</button></div></div>';
 h+=chart7();
 var recent=db.sales.slice(-4).reverse();
 h+='<div class="page-title">آخر العمليات</div>';
 h+=recent.length?recent.map(saleRow).join(''):'<div class="empty"><span class="big"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/></svg></span>لسه مفيش مبيعات. دوس على زرار + بيع</div>';
 v.innerHTML=h;
 $$('.qa',v).forEach(function(b){b.onclick=function(){go(b.dataset.go,null,true)}});if($('#hm-owner',v))$('#hm-owner',v).onclick=function(){go('owner',null,true)};$$('[data-np]',v).forEach(function(b){b.onclick=function(){productForm(byId(db.products,b.dataset.np))}});bindHp(v);
 bindRows(v);
 var hq=$('#hm-q',v);if(hq){hq.oninput=function(){var q=hq.value.trim().toLowerCase(),res=$('#hm-res',v);if(!q){res.innerHTML='';return}
  var ps=db.products.filter(function(p){return p.name.toLowerCase().indexOf(q)>-1||(p.barcode||'').toLowerCase()===q}).slice(0,4);
  var cs=db.customers.filter(function(c){return c.name.toLowerCase().indexOf(q)>-1||(c.phone||'').indexOf(q)>-1}).slice(0,3);
  var ss2=db.sales.slice().reverse().filter(function(s){return String(s.no)===q||(s.items||[]).some(function(i){return (i.name||'').toLowerCase().indexOf(q)>-1})}).slice(0,3);
  var out='';
  ps.forEach(function(p){out+='<div class="list-item" data-sp="'+p.id+'"><div class="li-main"><div class="li-t">'+esc(p.name)+'</div><div class="li-s">صنف · '+money(p.price)+'</div></div></div>'});
  cs.forEach(function(c){out+='<div class="list-item" data-sc="'+c.id+'"><div class="li-main"><div class="li-t">'+esc(c.name)+'</div><div class="li-s">عميل · '+esc(c.phone||'من غير رقم')+'</div></div></div>'});
  ss2.forEach(function(s){out+='<div class="list-item" data-ss="'+s.id+'"><div class="li-main"><div class="li-t">فاتورة #'+s.no+'</div><div class="li-s">'+money(eff(s))+' · '+fdate(s.ts)+'</div></div></div>'});
  res.innerHTML=out?'<div class="card">'+out+'</div>':'<p class="muted center small">مفيش نتايج</p>';
  $$('[data-sp]',res).forEach(function(e){e.onclick=function(){go('productView',e.dataset.sp,true)}});
  $$('[data-sc]',res).forEach(function(e){e.onclick=function(){go('partyView',{kind:'customer',id:e.dataset.sc},true)}});
  $$('[data-ss]',res).forEach(function(e){e.onclick=function(){go('saleView',e.dataset.ss,true)}})
 }};
 if(!db.products.length){var c=document.createElement('div');c.className='card';c.innerHTML='<div class="bold mb8">ابدأ في 3 خطوات</div><p class="muted mb8">1) اضبط بيانات المحل من <svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/><circle cx="9" cy="7" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="9" cy="17" r="2"/></svg>  2) ضيف أصنافك  3) اعمل أول فاتورة بيع</p><button class="btn btn-p" id="st-add">ضيف أول صنف</button>';v.insertBefore(c,v.children[1]);$('#st-add',c).onclick=function(){productForm()}}
};
function qa(ic,bg,t,go){return '<button class="qa" data-go="'+go+'"><div class="ic" style="background:'+bg+'">'+ic+'</div><span class="t">'+t+'</span></button>'}
function bindRows(v){$$('[data-sale]',v).forEach(function(e){e.onclick=function(){go('saleView',e.dataset.sale,true)}});$$('[data-pur]',v).forEach(function(e){e.onclick=function(){go('purView',e.dataset.pur,true)}})}
function saleRow(s){var c=s.customerId?byId(db.customers,s.customerId):null;var due=eff(s)-s.paid;
 return '<div class="list-item" data-sale="'+s.id+'"><div class="li-ic" style="background:#d1fae5"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/></svg></div><div class="li-main"><div class="li-t">فاتورة #'+s.no+(s.void?' (ملغاة)':'')+'</div><div class="li-s">'+esc(c?c.name:'عميل نقدي')+' · '+fdate(s.ts)+'</div></div><div class="li-end"><div class="bold">'+money(eff(s))+'</div>'+(s.ret?'<span class="chip gold">مرتجع</span> ':'')+(due>0&&!s.void?'<span class="chip red">متبقي '+money(due)+'</span>':'<span class="chip">مدفوعة</span>')+'</div></div>'}

/* ===== PRODUCTS ===== */
routes.products=function(v,arg){
 setTitle('الأصناف','المخزون والأسعار',false);
 var q=(arg&&arg.q)||'';
 v.innerHTML='<div class="searchbar"><span class="s-ic"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="6"/><path d="M16 16l4 4"/></svg></span><input class="input" id="p-q" placeholder="ابحث بالاسم أو الباركود" value="'+esc(q)+'"></div><div class="btn-row mb12">'+(isEmp()?'':'<button class="btn btn-p" id="p-add"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg> صنف جديد</button>')+'<button class="btn btn-line" id="p-low"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l9 16H3z"/><path d="M12 9v5M12 17h.01"/></svg> الناقص</button></div><div id="p-list"></div>';
 function draw(){var qq=$('#p-q').value.trim().toLowerCase();
  var list=db.products.filter(function(p){return !qq||p.name.toLowerCase().indexOf(qq)>-1||(p.barcode||'').indexOf(qq)>-1});
  $('#p-list').innerHTML=list.length?list.map(function(p){var lo=p.stock<=(p.low!=null?p.low:db.shop.lowDefault);
   return '<div class="list-item" data-p="'+p.id+'"><div class="li-ic" style="background:'+(lo?'#fee2e2':'#ecfdf5')+'"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/></svg></div><div class="li-main"><div class="li-t">'+esc(p.name)+'</div><div class="li-s">شراء '+money(p.cost)+' · بيع '+money(p.price)+'</div></div><div class="li-end"><div class="bold '+(lo?'red':'')+'">'+p.stock+' '+esc(p.unit||'')+'</div></div></div>'}).join(''):'<div class="empty"><span class="big"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/></svg></span>مفيش أصناف'+(qq?' بالاسم ده':' لسه')+'</div>';
  $$('[data-p]',$('#p-list')).forEach(function(e){e.onclick=function(){go('productView',e.dataset.p,true)}})}
 $('#p-q').oninput=draw;$('#p-add').onclick=function(){productForm()};
 $('#p-low').onclick=function(){var l=lowStock();openModal('أصناف ناقصة',l.length?l.map(function(p){return '<div class="rpt-row"><span>'+esc(p.name)+'</span><b class="red">'+p.stock+'</b></div>'}).join(''):'<p class="center muted">كل الأصناف كويسة <svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 20V9l4-6 2 1v5h5a2 2 0 012 2l-1 6a2 2 0 01-2 2H7z"/></svg></p>')};
 draw()};
function productForm(p){if(isEmp()){toast('الأسعار والأصناف لصاحب المحل بس');return}var e=!!p;p=p||{name:'',barcode:'',unit:'قطعة',cost:'',price:'',stock:'',low:''};
 openModal(e?'تعديل صنف':'صنف جديد','<label class="f"><span>اسم الصنف</span><input class="input" id="f-n" value="'+esc(p.name)+'"></label>'+
 '<div class="f-row"><label class="f"><span>سعر الشراء</span><input class="input" id="f-c" type="number" inputmode="decimal" value="'+esc(p.cost)+'"></label><label class="f"><span>سعر البيع</span><input class="input" id="f-p" type="number" inputmode="decimal" value="'+esc(p.price)+'"></label></div>'+
 '<div class="f-row"><label class="f"><span>الكمية الحالية</span><input class="input" id="f-s" type="number" inputmode="decimal" value="'+esc(p.stock)+'"></label><label class="f"><span>الوحدة</span><input class="input" id="f-u" value="'+esc(p.unit||'')+'"></label></div>'+
 '<div class="f-row"><label class="f"><span>حد التنبيه</span><input class="input" id="f-l" type="number" inputmode="decimal" placeholder="'+db.shop.lowDefault+'" value="'+esc(p.low==null?'':p.low)+'"></label><label class="f"><span>باركود (اختياري)</span><input class="input" id="f-b" value="'+esc(p.barcode||'')+'"></label></div>'+
 '<button class="btn btn-p" id="f-ok">حفظ</button>',function(b){$('#f-ok',b).onclick=function(){
  var n=$('#f-n',b).value.trim();if(!n){toast('اكتب اسم الصنف');return}
  var price=num($('#f-p',b).value);if(price<=0){toast('اكتب سعر البيع');return}
  var o=e?p:{id:uid(),ts:Date.now()};o.name=n;o.cost=num($('#f-c',b).value);o.price=price;o.stock=num($('#f-s',b).value);o.unit=$('#f-u',b).value.trim()||'قطعة';
  var l=$('#f-l',b).value.trim();o.low=l===''?null:num(l);o.barcode=$('#f-b',b).value.trim();
  if(!e)db.products.push(o);save();closeModal();toast('اتحفظ');notify('product',(e?'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L20 8l-4-4L4 16z"/></svg> تعديل صنف: ':'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg> صنف جديد: ')+o.name,'بيع '+money(o.price)+' · كمية '+o.stock,'product');render()}})}
routes.productView=function(v,id){var p=byId(db.products,id);if(!p){back();return}
 setTitle(p.name,'تفاصيل الصنف',true);
 var sold=0,rev=0;db.sales.forEach(function(s){if(s.void)return;s.items.forEach(function(i){if(i.pid===id){sold+=i.qty;rev+=i.qty*i.price}})});
 v.innerHTML='<div class="card"><div class="rpt-row"><span>المخزون</span><b>'+p.stock+' '+esc(p.unit)+'</b></div><div class="rpt-row"><span>سعر الشراء</span><b>'+money(p.cost)+'</b></div><div class="rpt-row"><span>سعر البيع</span><b>'+money(p.price)+'</b></div><div class="rpt-row"><span>هامش الربح</span><b class="green">'+money(p.price-p.cost)+'</b></div><div class="rpt-row"><span>اتباع</span><b>'+sold+'</b></div><div class="rpt-row"><span>إجمالي المبيعات</span><b>'+money(rev)+'</b></div></div>'+
 '<div class="btn-row mb8"><button class="btn btn-p" id="pv-e">تعديل</button><button class="btn btn-line" id="pv-adj">جرد / تعديل كمية</button></div><button class="btn btn-red" id="pv-d">حذف الصنف</button>';
 $('#pv-e').onclick=function(){productForm(p)};
 $('#pv-adj').onclick=function(){openModal('تعديل الكمية','<label class="f"><span>الكمية الفعلية الآن</span><input class="input" id="a-q" type="number" inputmode="decimal" value="'+p.stock+'"></label><button class="btn btn-p" id="a-ok">حفظ</button>',function(b){$('#a-ok',b).onclick=function(){var old=p.stock;p.variants=[{id:'v0',size:'',color:'',stock:num($('#a-q',b).value)}];restock(p);save();closeModal();notify('stock','جرد: '+p.name,'اتغيرت الكمية من '+old+' إلى '+p.stock,'lowstock');checkLow(p);render()}})};
 $('#pv-d').onclick=function(){confirmPw('حذف '+p.name+'؟ الفواتير القديمة مش هتتأثر.','حذف',function(){db.products=db.products.filter(function(x){return x.id!==id});save();notify('product','<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg> اتحذف صنف',p.name,'product');toast('اتحذف');back()})}};
function checkLow(p){var lim=p.low!=null?p.low:db.shop.lowDefault;if(p.stock<=lim)notify('lowstock','<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l9 16H3z"/><path d="M12 9v5M12 17h.01"/></svg> '+p.name+' قارب على الخلاص','المتبقي '+p.stock+' '+(p.unit||''),'lowstock')}

/* ===== PARTIES (customers + suppliers) ===== */
var accTab='customer';
routes.accounts=function(v){
 setTitle('الحسابات','العملاء والموردين',false);
 v.innerHTML='<div class="seg"><button data-t="customer" class="'+(accTab==='customer'?'on':'')+'"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.2"/><path d="M3.5 20c0-3.2 2.5-5.2 5.5-5.2s5.5 2 5.5 5.2"/><circle cx="17.5" cy="9.5" r="2.3"/><path d="M16 14.6c2.6 0 4.5 1.7 4.5 4.4"/></svg> العملاء</button><button data-t="supplier" class="'+(accTab==='supplier'?'on':'')+'"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 20V9l6 4V9l6 4V6l6 3v11z"/></svg> الموردين</button></div><button class="btn btn-p mb12" id="ac-add"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg> '+(accTab==='customer'?'عميل جديد':'مورد جديد')+'</button><div id="ac-list"></div>';
 $$('.seg button',v).forEach(function(b){b.onclick=function(){accTab=b.dataset.t;render()}});
 $('#ac-add').onclick=function(){partyForm(accTab)};
 var arr=accTab==='customer'?db.customers:db.suppliers;
 $('#ac-list').innerHTML=arr.length?arr.map(function(c){var b=accTab==='customer'?custBal(c.id):supBal(c.id);
  return '<div class="list-item" data-id="'+c.id+'"><div class="li-ic" style="background:#eff6ff">'+(accTab==='customer'?'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></svg>':'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 20V9l6 4V9l6 4V6l6 3v11z"/></svg>')+'</div><div class="li-main"><div class="li-t">'+esc(c.name)+'</div><div class="li-s">'+esc(c.phone||'بدون رقم')+'</div></div><div class="li-end">'+(b>0?'<span class="chip red">'+(accTab==='customer'?'عليه ':'عليك ')+money(b)+'</span>':b<0?'<span class="chip gold">رصيد '+money(-b)+'</span>':'<span class="chip">متساوي</span>')+'</div></div>'}).join(''):'<div class="empty"><span class="big">'+(accTab==='customer'?'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.2"/><path d="M3.5 20c0-3.2 2.5-5.2 5.5-5.2s5.5 2 5.5 5.2"/><circle cx="17.5" cy="9.5" r="2.3"/><path d="M16 14.6c2.6 0 4.5 1.7 4.5 4.4"/></svg>':'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 20V9l6 4V9l6 4V6l6 3v11z"/></svg>')+'</span>لسه مفيش حد</div>';
 $$('[data-id]',v).forEach(function(e){e.onclick=function(){go('partyView',{kind:accTab,id:e.dataset.id},true)}})};
function partyForm(kind,c,cb){var e=!!c;c=c||{name:'',phone:'',note:'',limit:'',zone:''};
 openModal(e?'تعديل':(kind==='customer'?'عميل جديد':'مورد جديد'),'<label class="f"><span>الاسم</span><input class="input" id="pf-n" value="'+esc(c.name)+'"></label><label class="f"><span>رقم الموبايل</span><input class="input" id="pf-p" type="tel" value="'+esc(c.phone)+'"></label>'+(kind==='customer'&&db.zones.length?'<label class="f"><span>منطقة التوصيل (بتتحسب لوحدها)</span><select class="input" id="pf-z"><option value="">بدون</option>'+db.zones.map(function(z){return '<option value="'+z.id+'"'+(c.zone===z.id?' selected':'')+'>'+esc(z.name)+' · '+money(z.fee)+'</option>'}).join('')+'</select></label>':'')+(kind==='customer'?'<label class="f"><span>حد الدين (اختياري)</span><input class="input" id="pf-l" type="number" inputmode="decimal" value="'+esc(c.limit)+'"></label>':'')+(kind==='customer'?'<label class="f"><span>نوع العميل</span><select class="input" id="pf-ty"><option value="retail"'+(c.type==='wholesale'?'':' selected')+'>قطاعي</option><option value="wholesale"'+(c.type==='wholesale'?' selected':'')+'>جملة (تاجر)</option></select></label>':'')+'<label class="f"><span>ملاحظة</span><input class="input" id="pf-t" value="'+esc(c.note||'')+'"></label><button class="btn btn-p" id="pf-ok">حفظ</button>',function(b){$('#pf-ok',b).onclick=function(){var n=$('#pf-n',b).value.trim();if(!n){toast('اكتب الاسم');return}
  var o=e?c:{id:uid(),ts:Date.now()};o.name=n;o.phone=$('#pf-p',b).value.trim();o.note=$('#pf-t',b).value.trim();if(kind==='customer')o.type=$('#pf-ty',b).value;if(kind==='customer')o.limit=$('#pf-l',b).value===''?'':num($('#pf-l',b).value);if(kind==='customer'){var pz=$('#pf-z',b);o.zone=pz?pz.value:''}
  if(!e)(kind==='customer'?db.customers:db.suppliers).push(o);save();notify('party',(e?'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L20 8l-4-4L4 16z"/></svg> تعديل ':'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg> ')+(kind==='customer'?'عميل: ':'مورد: ')+o.name,o.phone||'','party');closeModal();toast('اتحفظ');if(cb)cb(o);else render()}})}
routes.partyView=function(v,a){var isC=a.kind==='customer';var c=byId(isC?db.customers:db.suppliers,a.id);if(!c){back();return}
 setTitle(c.name,isC?'حساب عميل':'حساب مورد',true);
 var bal=isC?custBal(c.id):supBal(c.id);
 var ev=[];
 if(isC)db.sales.forEach(function(s){if(s.customerId===c.id&&!s.void)ev.push({ts:s.ts,t:'فاتورة #'+s.no,amt:s.total,paid:s.paid,k:'sale',id:s.id})});
 else db.purchases.forEach(function(s){if(s.supplierId===c.id)ev.push({ts:s.ts,t:'شراء #'+s.no,amt:s.total,paid:s.paid,k:'pur',id:s.id})});
 db.payments.forEach(function(p){if(p.party===a.kind&&p.partyId===c.id)ev.push({ts:p.ts,t:'دفعة'+(p.note?' · '+p.note:''),pay:p.amount,k:'pay'})});
 ev.sort(function(x,y){return y.ts-x.ts});
 v.innerHTML='<div class="hero"><div class="h-name">'+esc(c.name)+'</div><div class="h-date">'+esc(c.phone||'')+'</div><div class="hero-grid"><div class="hero-cell"><div class="v">'+money(Math.abs(bal))+'</div><div class="k">'+(bal>0?(isC?'عليه':'عليك'):bal<0?'رصيد زيادة':'الحساب متساوي')+'</div></div></div></div>'+
 '<div class="btn-row mb12"><button class="btn btn-p" id="pv-pay">'+(isC?'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="3"/></svg> استلام دفعة':'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="6" width="20" height="12" rx="2"/><path d="M7 12h10"/></svg> سداد دفعة')+'</button>'+(c.phone?'<a class="btn btn-line" href="tel:'+esc(c.phone)+'" style="text-decoration:none"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4h4l2 5-3 2a12 12 0 006 6l2-3 5 2v4a2 2 0 01-2 2A17 17 0 013 6a2 2 0 012-2z"/></svg> اتصل</a>':'')+'</div>'+
 '<div class="btn-row mb8"><button class="btn btn-line" id="pv-st"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21V11"/><path d="M8 15l4-4 4 4"/><path d="M4 5h16"/></svg> كشف حساب</button>'+(isC&&c.phone&&bal>0?'<button class="btn btn-g" id="pv-wa"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/></svg> تذكير واتساب</button>':'')+'</div><div class="btn-row mb12"><button class="btn btn-grey" id="pv-e">تعديل</button><button class="btn btn-red" id="pv-d">حذف</button></div>'+
 '<div class="page-title">كشف الحساب</div>'+(ev.length?ev.map(function(e){return '<div class="list-item" '+(e.k==='sale'?'data-sale="'+e.id+'"':e.k==='pur'?'data-pur="'+e.id+'"':'')+'><div class="li-ic" style="background:'+(e.k==='pay'?'#fef3c7':'#d1fae5')+'">'+(e.k==='pay'?'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="3"/></svg>':'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/></svg>')+'</div><div class="li-main"><div class="li-t">'+esc(e.t)+'</div><div class="li-s">'+fdate(e.ts)+'</div></div><div class="li-end">'+(e.k==='pay'?'<b class="green">-'+money(e.pay)+'</b>':'<b>'+money(e.amt)+'</b><div class="small muted">مدفوع '+money(e.paid)+'</div>')+'</div></div>'}).join(''):'<div class="empty">مفيش حركات</div>');
 bindRows(v);
 $('#pv-pay').onclick=function(){openModal(isC?'استلام دفعة':'سداد دفعة','<label class="f"><span>المبلغ</span><input class="input" id="py-a" type="number" inputmode="decimal" value="'+(bal>0?bal:'')+'"></label><label class="f"><span>ملاحظة</span><input class="input" id="py-n"></label><button class="btn btn-p" id="py-ok">حفظ</button>',function(b){$('#py-ok',b).onclick=function(){var amt=num($('#py-a',b).value);if(amt<=0){toast('اكتب مبلغ');return}
  db.payments.push({id:uid(),ts:Date.now(),party:a.kind,partyId:c.id,amount:amt,note:$('#py-n',b).value.trim()});cashLog(isC?amt:-amt,(isC?'دفعة من ':'سداد لـ ')+c.name,(isC?'ar:':'ap:')+c.id);save();closeModal();
  notify('payment',(isC?'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="3"/></svg> دفعة من ':'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="6" width="20" height="12" rx="2"/><path d="M7 12h10"/></svg> سداد لـ ')+c.name,money(amt)+' · المتبقي '+money(Math.max(0,(isC?custBal(c.id):supBal(c.id)))),'payment');render()}})};
 $('#pv-e').onclick=function(){partyForm(a.kind,c)};
 $('#pv-st').onclick=function(){var L=[db.shop.name+' - كشف حساب: '+c.name,'التاريخ: '+fdate(Date.now()),''];ev.slice().sort(function(x,y){return x.ts-y.ts}).forEach(function(e){L.push(fdate(e.ts)+' | '+e.t+' | '+(e.pay!=null?(isC?'دفعة ':'سداد ')+money(e.pay):'إجمالي '+money(e.amt)+' / مدفوع '+money(e.paid)))});L.push('');L.push((bal>0?(isC?'المتبقي عليك: ':'المتبقي لك عندنا: '):bal<0?'رصيد زيادة: ':'الحساب متساوي ')+(bal?money(Math.abs(bal)):''));var txt=L.join('\n');if(window.AndroidApp&&window.AndroidApp.share)window.AndroidApp.share(txt);else if(navigator.share)navigator.share({text:txt});else{toast('المشاركة مش متاحة هنا')}};
 var wa=$('#pv-wa');if(wa)wa.onclick=function(){var ph=c.phone.replace(/\D/g,'');if(ph.indexOf('0')===0)ph='2'+ph;var m='أهلاً '+c.name+'، تذكير ودي بالمبلغ المتبقي '+money(bal)+' في '+db.shop.name+'. شكراً لتعاملك معانا.';openLink('https://wa.me/'+ph+'?text='+encodeURIComponent(m))};
 $('#pv-d').onclick=function(){confirmPw('حذف '+c.name+'؟ الفواتير هتفضل موجودة.','حذف',function(){if(isC)db.customers=db.customers.filter(function(x){return x.id!==c.id});else db.suppliers=db.suppliers.filter(function(x){return x.id!==c.id});save();back()})}};
function doPrint(){if(window.AndroidApp&&window.AndroidApp.print)window.AndroidApp.print();else window.print()}
function openLink(u){if(window.AndroidApp&&window.AndroidApp.open)window.AndroidApp.open(u);else window.open(u,'_blank')}

/* ===== SALE builder ===== */
var cart=null;
function newCart(){return{items:[],customerId:'',discount:0,discPct:0,mode:'retail',paid:null,note:'',delivery:0,zoneId:'',zoneName:'',pay:'كاش'}}
routes.sale=function(v){
 setTitle('فاتورة بيع جديدة','',true);if(!cart)cart=newCart();
 v.innerHTML='<label class="f"><span>العميل</span><div class="row"><select class="input grow" id="s-c"><option value="">عميل نقدي</option>'+db.customers.map(function(c){return '<option value="'+c.id+'"'+(cart.customerId===c.id?' selected':'')+'>'+esc(c.name)+'</option>'}).join('')+'</select><button class="btn btn-line btn-sm" id="s-nc"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button></div></label>'+
 '<div class="seg" id="s-mode"><button data-md="retail" class="'+(cart.mode==='retail'?'on':'')+'">قطاعي</button><button data-md="wholesale" class="'+(cart.mode==='wholesale'?'on':'')+'">جملة</button></div>'+
 '<div class="suggest"><div class="searchbar" style="margin-bottom:0"><span class="s-ic"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="6"/><path d="M16 16l4 4"/></svg></span><input class="input" id="s-q" placeholder="ابحث عن صنف أو اكتب الباركود" autocomplete="off"></div><div id="s-sg" class="suggest-list hidden"></div></div>'+
 '<div class="mt12" id="s-items"></div><div id="s-foot"></div>';
 function setMode(m){cart.mode=m;cart.items.forEach(function(i){var p=byId(db.products,i.pid);if(p)i.price=unitPrice(p,m)});$$('#s-mode button').forEach(function(b){b.classList.toggle('on',b.dataset.md===m)});drawItems();drawFoot()}
 $$('#s-mode button').forEach(function(b){b.onclick=function(){setMode(b.dataset.md)}});
 $('#s-c').onchange=function(){cart.customerId=this.value;var cc=byId(db.customers,this.value);
  if(cc&&cc.zone){var z=byId(db.zones,cc.zone);if(z){cart.zoneId=z.id;cart.zoneName=z.name;cart.delivery=z.fee;cart.paid=null}}
  if(cc&&cc.type==='wholesale')setMode('wholesale');else drawFoot()};
 $('#s-nc').onclick=function(){partyForm('customer',null,function(o){cart.customerId=o.id;render()})};
 var q=$('#s-q'),sg=$('#s-sg');
 q.oninput=function(){var t=q.value.trim().toLowerCase();if(!t){sg.classList.add('hidden');return}
  var hit=WEAR?bcLookup(t):null;if(hit){addToCart(hit.p.id,hit.v?hit.v.id:null);q.value='';sg.classList.add('hidden');return}
  var m=db.products.filter(function(p){return p.name.toLowerCase().indexOf(t)>-1||(p.barcode||'')===t||(WEAR&&(p.variants||[]).some(function(v){return (v.barcode||'').toLowerCase().indexOf(t)>-1}))}).slice(0,8);
  sg.innerHTML=m.length?m.map(function(p){return '<div class="suggest-item" data-p="'+p.id+'"><span>'+esc(p.name)+'</span><span class="muted">'+money(p.price)+' · متاح '+p.stock+'</span></div>'}).join(''):'<div class="suggest-item muted">مفيش نتيجة</div>';
  sg.classList.remove('hidden');$$('[data-p]',sg).forEach(function(e){e.onclick=function(){addToCart(e.dataset.p);q.value='';sg.classList.add('hidden')}})};
 drawItems();drawFoot()};
function unitPrice(p,mode){if(mode==='wholesale'&&p.wholesale>0)return p.wholesale;if(p.offer>0&&p.offer<p.price)return p.offer;return p.price}
function addToCart(pid){var p=byId(db.products,pid);if(!p)return;
 if(!(p.price>0)){toast('حدد سعر '+p.name+' الأول');productForm(p);return}var it=null;cart.items.forEach(function(i){if(i.pid===pid)it=i});
 if(it)it.qty+=1;else cart.items.push({pid:pid,name:p.name,qty:1,price:p.price,cost:p.cost,unit:p.unit});drawItems();drawFoot()}
function cartTotal(){var s=0;cart.items.forEach(function(i){s+=i.qty*i.price});var d=Math.min((cart.discount||0)+s*(cart.discPct||0)/100,s);d=Math.round(d*100)/100;var after=s-d;var tax=after*(db.shop.taxRate||0)/100;var del=Math.max(0,cart.delivery||0);return{sub:s,disc:d,tax:tax,del:del,total:after+tax+del}}
function drawItems(){var el=$('#s-items');if(!el)return;
 el.innerHTML=cart.items.length?cart.items.map(function(i,ix){return '<div class="inv-item"><div class="grow"><div class="bold small">'+esc(i.name)+'</div><div class="row mt8"><input class="input" style="width:90px;padding:6px 8px" type="number" inputmode="decimal" value="'+i.price+'" data-pr="'+ix+'"><span class="muted">× '+money(i.qty*i.price)+'</span></div></div><div class="qty-box"><button data-m="'+ix+'">−</button><input class="q" data-qn="'+ix+'" type="number" inputmode="numeric" min="1" value="'+i.qty+'"><button data-pl="'+ix+'"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button></div><button class="icon-btn" style="background:#fee2e2;color:#dc2626" data-x="'+ix+'"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>'}).join(''):'<div class="empty"><span class="big"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="20" r="1.5"/><circle cx="17" cy="20" r="1.5"/><path d="M3 4h2l3 10h10l2-7H7"/></svg></span>ضيف أصناف للفاتورة</div>';
 $$('[data-m]',el).forEach(function(b){b.onclick=function(){var i=cart.items[b.dataset.m];i.qty=Math.max(1,i.qty-1);drawItems();drawFoot()}});
 $$('[data-pl]',el).forEach(function(b){b.onclick=function(){cart.items[b.dataset.pl].qty+=1;drawItems();drawFoot()}});
 $$('[data-x]',el).forEach(function(b){b.onclick=function(){cart.items.splice(b.dataset.x,1);drawItems();drawFoot()}});
 $$('[data-qn]',el).forEach(function(b){b.onchange=function(){var i=cart.items[b.dataset.qn];i.qty=Math.max(1,Math.floor(num(b.value))||1);drawItems();drawFoot()}});
 $$('[data-pr]',el).forEach(function(b){b.onchange=function(){cart.items[b.dataset.pr].price=num(b.value);drawItems();drawFoot()}})}
function cartSig(){return JSON.stringify([cart.items.map(function(i){return [i.pid,i.vid,i.qty,i.price]}),cart.discount,cart.discPct,cart.customerId])}
function drawFoot(){var el=$('#s-foot');if(!el)return;var t=cartTotal();var sg=cartSig();if(cart.psig!==sg)cart.paid=null;
 var cc=cart.customerId?byId(db.customers,cart.customerId):null,bal=cc?custBal(cc.id):0,credit=bal<0?-bal:0,useCr=Math.min(credit,t.total);
 var paid=cart.paid==null?(cart.pay==='آجل (على الحساب)'?0:Math.max(0,t.total-useCr)):cart.paid;
 el.innerHTML=(isEmp()?'':'<div class="f-row"><label class="f"><span>خصم (ج.م)</span><input class="input" id="s-d" type="number" inputmode="decimal" value="'+(cart.discount||'')+'"></label><label class="f"><span>خصم %</span><input class="input" id="s-dp" type="number" inputmode="decimal" value="'+(cart.discPct||'')+'"></label></div>')+
 '<label class="f"><span>طريقة الدفع</span><select class="input" id="s-pm">'+['كاش','محفظة إلكترونية','إنستا باي','آجل (على الحساب)'].map(function(x){return '<option'+(cart.pay===x?' selected':'')+'>'+x+'</option>'}).join('')+'</select></label>'+
 '<div class="f-row"><label class="f"><span>التوصيل</span><select class="input" id="s-zn"><option value="">بدون توصيل</option>'+db.zones.map(function(z){return '<option value="'+z.id+'"'+(cart.zoneId===z.id?' selected':'')+'>'+esc(z.name)+' · '+money(z.fee)+'</option>'}).join('')+'</select></label><label class="f"><span>سعر التوصيل</span><input class="input" id="s-dl" type="number" inputmode="decimal" value="'+(cart.delivery||'')+'"></label></div>'+'<div class="f-row"><label class="f"><span>المدفوع</span><input class="input" id="s-p" type="number" inputmode="decimal" value="'+paid+'"></label></div>'+
 '<div class="card small">'+'<div class="rpt-row"><span>المجموع</span><b>'+money(t.sub)+'</b></div>'+(t.disc?'<div class="rpt-row"><span>الخصم</span><b class="red">-'+money(t.disc)+'</b></div><div class="rpt-row"><span>بعد الخصم</span><b>'+money(t.sub-t.disc)+'</b></div>':'')+(t.tax?'<div class="rpt-row"><span>ضريبة '+db.shop.taxRate+'%</span><b>'+money(t.tax)+'</b></div>':'')+(t.del?'<div class="rpt-row"><span>التوصيل'+(cart.zoneName?' · '+esc(cart.zoneName):'')+'</span><b>'+money(t.del)+'</b></div>':'')+'</div>'+(useCr?'<div class="card small gold bold">رصيد العميل '+money(credit)+' اتخصم منه '+money(useCr)+' تلقائي</div>':'')+(bal>0?'<div class="card small red bold">دين سابق على العميل '+money(bal)+' · بعد الفاتورة '+money(bal+Math.max(0,t.total-paid))+'</div>':'')+'<div class="total-bar"><div><div class="small">الإجمالي'+(t.tax?' (شامل ضريبة '+db.shop.taxRate+'%)':'')+'</div><div class="tv">'+money(t.total)+'</div></div><div class="small">المتبقي<br><b>'+money(Math.max(0,t.total-paid))+'</b></div></div>'+
 '<button class="btn btn-p" id="s-ok"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12l5 5L20 6"/></svg> حفظ الفاتورة</button><button class="btn btn-grey mt8" id="s-clr">مسح</button>';
 var spm=$('#s-pm');if(spm)spm.onchange=function(){cart.pay=this.value;cart.paid=null;drawFoot()};
 $('#s-zn').onchange=function(){var z=byId(db.zones,this.value);cart.zoneId=this.value;cart.zoneName=z?z.name:'';cart.delivery=z?z.fee:0;cart.paid=null;drawFoot()};
 $('#s-dl').onchange=function(){cart.delivery=Math.max(0,num(this.value));cart.paid=null;drawFoot()};
 var sd=$('#s-d');if(sd)sd.onchange=function(){cart.discount=num(this.value);cart.paid=null;drawFoot()};
 var sdp=$('#s-dp');if(sdp)sdp.onchange=function(){cart.discPct=Math.min(100,num(this.value));cart.paid=null;drawFoot()};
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
 var s={id:uid(),no:db.seq.sale,ts:Date.now(),customerId:cart.customerId||'',items:cart.items.map(function(x){return{pid:x.pid,vid:x.vid,name:x.name,qty:x.qty,price:x.price,list:x.list,cost:x.cost,unit:x.unit,size:x.size||'',color:x.color||''}}),discount:t.disc,tax:t.tax,delivery:t.del||0,zone:cart.zoneName||'',pay:cart.pay||'كاش',total:t.total,paid:paid,by:(role==='employee'?staffName:(db.shop.owner||''))};
 db.sales.push(s);cashLog(paid,'بيع #'+s.no,'ar:'+(s.customerId||''));var lows=[];
 s.items.forEach(function(it){var r=adjVar(it.pid,it.vid,-it.qty);if(r){lows.push(r.p);if(r.v.stock<=0){var lb=vLabel(r.v);notify('lowstock','<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M6 18L18 6"/></svg> '+(WEAR?'خلص مقاس: ':'خلص: ')+it.name+((WEAR&&lb&&it.name.indexOf(lb)<0)?' ('+lb+')':''),WEAR?'المقاس/اللون ده خلص من المخزون — اطلب منه':'المقاس/اللون ده خلص من المخزون','lowstock')}}});save();
 notify('sale','<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/></svg> بيع جديد #'+s.no+' — '+money(s.total),(c?c.name:'عميل نقدي')+' · '+s.items.length+' صنف'+(s.total-paid>0?' · متبقي '+money(s.total-paid):''),'sale');
 if(db.settings.bigSale&&s.total>=db.settings.bigSale)notify('sale','<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12l3 6-9 12L3 9z"/><path d="M3 9h18M9 3l-3 6 6 12 6-12-3-6"/></svg> فاتورة كبيرة',money(s.total)+' (#'+s.no+')','sale');
 if(s.total-paid>0)notify('debt','<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h4"/></svg> بيع آجل',(c?c.name:'')+' عليه '+money(s.total-paid),'debt');
 lows.forEach(checkLow);
 cart=null;stack=[];curTab='invoices';go('saleView',s.id,false)}
routes.saleView=function(v,id){var s=byId(db.sales,id);if(!s){back();return}
 setTitle('فاتورة رقم '+s.no,'',true);var c=s.customerId?byId(db.customers,s.customerId):null;
 v.innerHTML=invoiceHtml(s,c,'فاتورة بيع')+'<div class="no-print"><div class="btn-row mb8"><button class="btn btn-p" id="i-pr"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/><path d="M9 13h6M9 17h6"/></svg> حفظ PDF / طباعة</button><button class="btn btn-g" id="i-sh"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21V11"/><path d="M8 15l4-4 4 4"/><path d="M4 5h16"/></svg> مشاركة</button></div>'+
 (s.total-s.paid>0&&!s.void?'<button class="btn btn-line mb8" id="i-pay"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="3"/></svg> تحصيل المتبقي</button>':'')+
 (!s.void?'<button class="btn btn-red" id="i-void">إلغاء الفاتورة (يرجع المخزون)</button>':'')+'</div>';
 $('#i-pr').onclick=function(){doPrint()};
 $('#i-sh').onclick=function(){var txt=invoiceText(s,c);if(window.AndroidApp&&window.AndroidApp.share)window.AndroidApp.share(txt);else if(navigator.share)navigator.share({text:txt});else{toast('مش متاح')}};
 var ip=$('#i-pay');if(ip)ip.onclick=function(){var due=s.total-s.paid;openModal('تحصيل','<label class="f"><span>المبلغ</span><input class="input" id="q-a" type="number" inputmode="decimal" value="'+due+'"></label><button class="btn btn-p" id="q-ok">حفظ</button>',function(b){$('#q-ok',b).onclick=function(){var a=Math.min(num($('#q-a',b).value),due);if(a<=0)return;s.paid+=a;save();closeModal();notify('payment','<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="3"/></svg> تحصيل على فاتورة #'+s.no,money(a)+(c?' من '+c.name:''),'payment');render()}})};
 var iv=$('#i-void');if(iv)iv.onclick=function(){confirmPw('إلغاء فاتورة #'+s.no+'؟','إلغاء الفاتورة',function(){s.void=true;s.items.forEach(function(it){adjVar(it.pid,it.vid,it.qty-(it.rq||0))});save();notify('sale','<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M6 18L18 6"/></svg> اتلغت فاتورة #'+s.no,money(s.total),'sale');render()})}};
function invoiceText(s,c){var l=[db.shop.name,'فاتورة #'+s.no+' - '+fdate(s.ts)];if(c)l.push('العميل: '+c.name);l.push('');s.items.forEach(function(i){l.push(i.name+' × '+i.qty+' = '+(Math.round(i.qty*i.price*100)/100))});l.push('');if(s.discount)l.push('خصم: '+money(s.discount));l.push('الإجمالي: '+money(s.total));l.push('المدفوع: '+money(s.paid));if(s.total-s.paid>0)l.push('المتبقي: '+money(s.total-s.paid));return l.join('\n')}

/* ===== INVOICES list ===== */
var ivRange='all',ivDue=false,ivQ='';
var invTab='sales';
routes.invoices=function(v){
 setTitle('الفواتير','المبيعات والمشتريات',false);
 v.innerHTML='<div class="seg"><button data-t="sales" class="'+(invTab==='sales'?'on':'')+'"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/></svg> المبيعات</button><button data-t="purchases" class="'+(invTab==='purchases'?'on':'')+'"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v10"/><path d="M8 9l4 4 4-4"/><path d="M4 19h16"/></svg> المشتريات</button></div><div class="searchbar"><span class="s-ic"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="6"/><path d="M16 16l4 4"/></svg></span><input class="input" id="iv-q" placeholder="رقم الفاتورة أو اسم أو صنف" value="'+esc(ivQ)+'"></div><div class="chips" id="iv-f">'+
 ['all','today','week','month'].map(function(k){var t={all:'الكل',today:'اليوم',week:'7 أيام',month:'الشهر'}[k];return '<button class="chip-btn'+(ivRange===k?' on':'')+'" data-ir="'+k+'">'+t+'</button>'}).join('')+
 '<button class="chip-btn'+(ivDue?' on':'')+'" data-idue="1">عليها متبقي</button></div><div class="muted small mb8" id="iv-cnt"></div><div id="iv-l"></div>';
 $$('.seg button',v).forEach(function(b){b.onclick=function(){invTab=b.dataset.t;render()}});
 $$('[data-ir]',v).forEach(function(b){b.onclick=function(){ivRange=b.dataset.ir;render()}});
 $$('[data-idue]',v).forEach(function(b){b.onclick=function(){ivDue=!ivDue;render()}});
 function draw(){var qq=$('#iv-q').value.trim().toLowerCase();ivQ=qq;
  var from=ivRange==='today'?startOfDay():ivRange==='week'?startOfDay()-6*DAY:ivRange==='month'?startOfMonth():0;
  var arr=(invTab==='sales'?db.sales:db.purchases).slice().reverse().filter(function(s){if(s.ts<from)return false;
   if(ivDue){var dd=invTab==='sales'?eff(s)-s.paid:s.total-(s.ret||0)-s.paid;if(s.void||!(dd>0))return false}
   if(!qq)return true;var p=invTab==='sales'?byId(db.customers,s.customerId):byId(db.suppliers,s.supplierId);
   if(String(s.no)===qq)return true;if(p&&p.name.toLowerCase().indexOf(qq)>-1)return true;
   if(invTab==='sales')return (s.items||[]).some(function(i){return (i.name||'').toLowerCase().indexOf(qq)>-1});
   return false});
  var tot=arr.reduce(function(a,s){return a+(invTab==='sales'?eff(s):s.total-(s.ret||0))},0);
  var cnt=$('#iv-cnt');if(cnt)cnt.textContent=arr.length+' فاتورة · '+money(tot);
  $('#iv-l').innerHTML=arr.length?arr.map(invTab==='sales'?saleRow:purRow).join(''):'<div class="empty"><span class="big"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/></svg></span>مفيش فواتير</div>';bindRows($('#iv-l'))}
 $('#iv-q').oninput=draw;draw()};
function purRow(s){var c=s.supplierId?byId(db.suppliers,s.supplierId):null;var due=s.total-(s.ret||0)-s.paid;
 return '<div class="list-item" data-pur="'+s.id+'"><div class="li-ic" style="background:#dbeafe"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v10"/><path d="M8 9l4 4 4-4"/><path d="M4 19h16"/></svg></div><div class="li-main"><div class="li-t">شراء #'+s.no+'</div><div class="li-s">'+esc(c?c.name:'مورد نقدي')+' · '+fdate(s.ts)+'</div></div><div class="li-end"><div class="bold">'+money(s.total)+'</div>'+(due>0?'<span class="chip red">عليك '+money(due)+'</span>':'<span class="chip">مدفوعة</span>')+'</div></div>'}

/* ===== PURCHASE ===== */
var pcart=null;
function newPCart(){return{items:[],supplierId:'',paid:null}}
routes.purchase=function(v){
 setTitle('فاتورة شراء','تزود المخزون',true);if(!pcart)pcart=newPCart();
 v.innerHTML='<label class="f"><span>المورد</span><div class="row"><select class="input grow" id="u-c"><option value="">مورد نقدي</option>'+db.suppliers.map(function(c){return '<option value="'+c.id+'"'+(pcart.supplierId===c.id?' selected':'')+'>'+esc(c.name)+'</option>'}).join('')+'</select><button class="btn btn-line btn-sm" id="u-nc"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button></div></label>'+
 '<div class="suggest"><div class="searchbar" style="margin-bottom:0"><span class="s-ic"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="6"/><path d="M16 16l4 4"/></svg></span><input class="input" id="u-q" placeholder="ابحث عن صنف" autocomplete="off"></div><div id="u-sg" class="suggest-list hidden"></div></div><button class="btn btn-line mt8" id="u-new"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg> صنف جديد مش موجود</button>'+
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
 el.innerHTML=pcart.items.length?pcart.items.map(function(i,ix){return '<div class="inv-item"><div class="grow"><div class="bold small">'+esc(i.name)+'</div><div class="row mt8"><input class="input" style="width:90px;padding:6px 8px" type="number" inputmode="decimal" value="'+i.price+'" data-pr="'+ix+'"><span class="muted">سعر الشراء</span></div></div><div class="qty-box"><button data-m="'+ix+'">−</button><span class="q">'+i.qty+'</span><button data-pl="'+ix+'"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button></div><button class="icon-btn" style="background:#fee2e2;color:#dc2626" data-x="'+ix+'"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>'}).join(''):'<div class="empty"><span class="big"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v10"/><path d="M8 9l4 4 4-4"/><path d="M4 19h16"/></svg></span>ضيف أصناف اللي اشتريتها</div>';
 $$('[data-m]',el).forEach(function(b){b.onclick=function(){pcart.items[b.dataset.m].qty=Math.max(1,pcart.items[b.dataset.m].qty-1);drawP()}});
 $$('[data-pl]',el).forEach(function(b){b.onclick=function(){pcart.items[b.dataset.pl].qty+=1;drawP()}});
 $$('[data-x]',el).forEach(function(b){b.onclick=function(){pcart.items.splice(b.dataset.x,1);drawP()}});
 $$('[data-pr]',el).forEach(function(b){b.onchange=function(){pcart.items[b.dataset.pr].price=num(b.value);drawP()}});
 var psg=JSON.stringify(pcart.items.map(function(i){return [i.pid,i.vid,i.qty,i.price]}));if(pcart.psig!==psg)pcart.paid=null;var t=pTotal(),paid=pcart.paid==null?t:pcart.paid;
 $('#u-foot').innerHTML='<label class="f"><span>المدفوع للمورد</span><input class="input" id="u-p" type="number" inputmode="decimal" value="'+paid+'"></label><div class="total-bar"><div><div class="small">الإجمالي</div><div class="tv">'+money(t)+'</div></div><div class="small">متبقي<br><b>'+money(Math.max(0,t-paid))+'</b></div></div><button class="btn btn-p" id="u-ok"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12l5 5L20 6"/></svg> حفظ فاتورة الشراء</button>';
 $('#u-p').onchange=function(){pcart.paid=num(this.value);pcart.psig=JSON.stringify(pcart.items.map(function(i){return [i.pid,i.vid,i.qty,i.price]}));drawP()};
 $('#u-ok').onclick=function(){if(!pcart.items.length){toast('الفاتورة فاضية');return}var psg2=JSON.stringify(pcart.items.map(function(i){return [i.pid,i.vid,i.qty,i.price]}));if(pcart.psig!==psg2)pcart.paid=null;var t=pTotal(),paid=Math.min(pcart.paid==null?t:pcart.paid,t);
  if(paid<t&&!pcart.supplierId){toast('اختار مورد لو فيه متبقي');return}
  db.seq.purchase++;var s={id:uid(),no:db.seq.purchase,ts:Date.now(),supplierId:pcart.supplierId,items:pcart.items.map(function(x){return{pid:x.pid,vid:x.vid,name:x.name,qty:x.qty,price:x.price,unit:x.unit}}),total:t,paid:paid};
  db.purchases.push(s);cashLog(-paid,'شراء #'+s.no,'ap:'+(s.supplierId||''));s.items.forEach(function(it){var pp=byId(db.products,it.pid),old=pp?Math.max(0,pp.stock):0,oc=pp?pp.cost:0;var r=adjVar(it.pid,it.vid,it.qty);if(r)r.p.cost=old>0?Math.round((old*oc+it.qty*it.price)/(old+it.qty)*100)/100:it.price});save();
  var sup=s.supplierId?byId(db.suppliers,s.supplierId):null;
  notify('purchase','<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v10"/><path d="M8 9l4 4 4-4"/><path d="M4 19h16"/></svg> شراء جديد #'+s.no+' — '+money(t),(sup?sup.name:'مورد نقدي')+(t-paid>0?' · عليك '+money(t-paid):''),'purchase');
  pcart=null;stack=[];curTab='invoices';invTab='purchases';go('purView',s.id,false)}}
routes.purView=function(v,id){var s=byId(db.purchases,id);if(!s){back();return}
 setTitle('شراء رقم '+s.no,'',true);var c=s.supplierId?byId(db.suppliers,s.supplierId):null;
 v.innerHTML=invoiceHtml(s,c,'فاتورة شراء')+(db.preturns.filter(function(r){return r.pid===s.id}).map(function(r){return '<div class="card center gold bold" data-pret="'+r.id+'" style="cursor:pointer">إشعار مرتجع '+money(r.val)+' ›</div>'}).join(''))+'<div class="no-print"><button class="btn btn-p mb8" id="i-pr"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/><path d="M9 13h6M9 17h6"/></svg> حفظ PDF / طباعة</button>'+(s.total-(s.ret||0)-s.paid>0?'<button class="btn btn-line mb8" id="i-pay"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="6" width="20" height="12" rx="2"/><path d="M7 12h10"/></svg> سداد المتبقي</button>':'')+'<button class="btn btn-line mb8" id="i-rt"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14L4 9l5-5"/><path d="M4 9h9a7 7 0 010 14h-3"/></svg> مرتجع مشتريات</button></div>';
 $('#i-pr').onclick=function(){doPrint()};$('#i-rt').onclick=function(){purReturnForm(s)};$$('[data-pret]',v).forEach(function(e){e.onclick=function(){go('pretView',e.dataset.pret,true)}});
 var ip=$('#i-pay');if(ip)ip.onclick=function(){var due=s.total-(s.ret||0)-s.paid;openModal('سداد','<label class="f"><span>المبلغ</span><input class="input" id="q-a" type="number" inputmode="decimal" value="'+due+'"></label><button class="btn btn-p" id="q-ok">حفظ</button>',function(b){$('#q-ok',b).onclick=function(){var a=Math.min(num($('#q-a',b).value),due);if(a<=0)return;s.paid+=a;cashLog(-a,'سداد شراء #'+s.no,'ap:'+(s.supplierId||''));save();closeModal();notify('payment','<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="6" width="20" height="12" rx="2"/><path d="M7 12h10"/></svg> سداد على شراء #'+s.no,money(a),'payment');render()}})}};

/* ===== EXPENSE ===== */
routes.expense=function(v){
 setTitle('المصروفات','',true);
 var cats=['إيجار','كهرباء ومياه','مرتبات','نقل','صيانة','إنترنت وموبايل','أخرى'];
 var list=db.expenses.slice().reverse().slice(0,40);
 v.innerHTML='<div class="card"><label class="f"><span>النوع</span><select class="input" id="e-c">'+cats.map(function(c){return '<option>'+c+'</option>'}).join('')+'</select></label><div class="f-row"><label class="f"><span>المبلغ</span><input class="input" id="e-a" type="number" inputmode="decimal"></label><label class="f"><span>ملاحظة</span><input class="input" id="e-n"></label></div><button class="btn btn-p" id="e-ok">حفظ المصروف</button></div><div class="page-title">آخر المصروفات</div>'+
 (list.length?list.map(function(e,ix){return '<div class="list-item"><div class="li-ic" style="background:#fef3c7"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="3"/></svg></div><div class="li-main"><div class="li-t">'+esc(e.cat)+'</div><div class="li-s">'+esc(e.note||'')+' · '+fdate(e.ts)+'</div></div><div class="li-end"><b class="red">'+money(e.amount)+'</b></div></div>'}).join(''):'<div class="empty">لسه مفيش مصروفات</div>');
 $('#e-ok').onclick=function(){var a=num($('#e-a').value);if(a<=0){toast('اكتب المبلغ');return}
  var e={id:uid(),ts:Date.now(),cat:$('#e-c').value,amount:a,note:$('#e-n').value.trim()};db.expenses.push(e);cashLog(-a,'مصروف: '+e.cat,'exp:'+e.cat);save();
  notify('expense','<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="3"/></svg> مصروف: '+e.cat,money(a)+(e.note?' · '+e.note:''),'expense');render()}};

/* ===== REPORTS ===== */
var rptRange='today';
/* ===== barcode labels ===== */
routes.labels=function(v,id){var p=byId(db.products,id);if(!p){back();return}
 setTitle('ملصقات باركود',p.name,true);
 var vs=(p.variants&&p.variants.length)?p.variants:[{id:'v0',size:'',color:'',stock:0,barcode:p.barcode||''}];
 v.innerHTML='<div class="card no-print"><p class="muted small mb8">حدد عدد الملصقات لكل مقاس/لون. المقاس اللي مالوش باركود هيتولّد له باركود ويتحفظ في الصنف لوحده.</p>'+
  vs.map(function(x){return '<div class="row mb8"><span class="grow small bold">'+esc(vLabel(x)||'عادي')+'<div class="muted" style="font-size:11px;direction:ltr;text-align:right">'+esc(x.barcode||'من غير باركود')+'</div></span><input class="input" style="width:76px" type="number" inputmode="numeric" min="0" max="40" value="1" data-cp="'+x.id+'"></div>'}).join('')+
  '<div class="f-row"><label class="f"><span>السعر على الملصق</span><select class="input" id="lb-pr"><option value="1">سعر البيع</option><option value="0">من غير سعر</option></select></label><label class="f"><span>الحجم</span><select class="input" id="lb-sz"><option value="m">وسط (3 في الصف)</option><option value="s">صغير (4 في الصف)</option></select></label></div>'+
  '<button class="btn btn-p" id="lb-go">تجهيز وطباعة الملصقات</button></div><div id="lb-sheet" class="lbl-sheet"></div>';
 function build(){var pr=$('#lb-pr').value==='1',sz=$('#lb-sz').value,out='';
  $('#lb-sheet').className='lbl-sheet'+(sz==='s'?' sm':'');
  vs.forEach(function(x){var inp=document.querySelector('[data-cp="'+x.id+'"]');var n=Math.max(0,Math.min(40,Math.floor(num(inp?inp.value:0))));if(!n)return;
   if(!x.barcode){x.barcode=newBc(p);save()}
   for(var k=0;k<n;k++)out+='<div class="lbl"><div class="lbl-n">'+esc(p.name)+'</div><div class="lbl-v">'+esc(vLabel(x)||'')+'</div>'+c128svg(x.barcode,36,1.2)+'<div class="lbl-b">'+esc(x.barcode)+'</div>'+(pr?'<div class="lbl-p">'+money(p.price)+'</div>':'')+'</div>'});
  $('#lb-sheet').innerHTML=out||'<p class="muted center">حدد عدد الملصقات الأول</p>'}
 $('#lb-go').onclick=function(){build();setTimeout(function(){doPrint()},200)};
 build()};
/* ===== purchase order list from shortages ===== */
routes.orderlist=function(v){
 setTitle('قايمة الطلب','النواقص اللي محتاج تشتريها',true);
 var rows=[];db.products.forEach(function(p){var lim=p.low!=null?p.low:db.shop.lowDefault;
  (p.variants||[]).forEach(function(x){if(x.stock<=lim){var need=Math.max(1,Math.ceil(lim*2-x.stock));rows.push({p:p,v:x,need:need,cost:need*(p.cost||0)})}})});
 rows.sort(function(a,b){return (a.v.stock-b.v.stock)||(b.cost-a.cost)});
 var tot=rows.reduce(function(a,r){return a+r.cost},0);
 var sups=db.suppliers.filter(function(s){return s.phone});
 v.innerHTML='<div class="card"><div class="rpt-row"><span>مقاسات ناقصة</span><b>'+rows.length+'</b></div><div class="rpt-row"><span>تكلفة الطلب التقديرية</span><b>'+pv(money(tot))+'</b></div><p class="muted small mt8">الكمية المقترحة = ضعف حد التنبيه ناقص الموجود. عدّلها مع المورد على واتساب.</p></div>'+
  (rows.length?'<div class="card">'+rows.map(function(r){return '<div class="rpt-row"><span>'+esc(r.p.name)+(vLabel(r.v)?' <span class="muted">('+esc(vLabel(r.v))+')</span>':'')+'<div class="muted" style="font-size:11px">موجود '+r.v.stock+' · تكلفة '+money(r.cost)+'</div></span><b class="gold">اطلب '+r.need+'</b></div>'}).join('')+'</div>':'<div class="empty">مفيش نواقص. كل المقاسات تمام</div>')+
  '<div class="no-print">'+(sups.length?'<label class="f"><span>المورد</span><select class="input" id="ol-sup"><option value="">اختار مورد</option>'+sups.map(function(s){return '<option value="'+s.id+'">'+esc(s.name)+'</option>'}).join('')+'</select></label>':'<p class="muted small">ضيف مورد برقم موبايل من شاشة الحسابات وهتقدر تبعته على واتساب.</p>')+
  '<button class="btn btn-p mb8" id="ol-wa">ابعت القايمة على واتساب</button><button class="btn btn-line" id="ol-cp">نسخ القايمة</button></div>';
 function txt(){var l=['قايمة طلب - '+db.shop.name,arDate(Date.now()),''];rows.forEach(function(r,i){l.push((i+1)+') '+r.p.name+(vLabel(r.v)?' ('+vLabel(r.v)+')':'')+' × '+r.need)});l.push('');l.push('تكلفة تقديرية: '+money(tot));return l.join('\n')}
 $('#ol-cp').onclick=function(){copyText(txt())};
 $('#ol-wa').onclick=function(){var sel=$('#ol-sup'),s=sel&&sel.value?byId(db.suppliers,sel.value):null;
  if(s&&waPhone(s.phone))waOpen(s.phone,txt());else if(navigator.share)navigator.share({text:txt()}).catch(function(){copyText(txt())});else copyText(txt())}};
/* ===== dead stock ===== */
var dsDays=60;
routes.deadstock=function(v){
 setTitle('البضاعة الواقفة','اللي قاعد من غير ما يتباع',true);
 var last={};db.sales.forEach(function(s){if(s.void)return;s.items.forEach(function(i){var k1=i.pid+'|'+(i.vid||''),k2=i.pid+'|';if(!last[k1]||s.ts>last[k1])last[k1]=s.ts;if(!last[k2]||s.ts>last[k2])last[k2]=s.ts})});
 var rows=[];db.products.forEach(function(p){(p.variants||[]).forEach(function(x){if(x.stock<=0)return;var t=last[p.id+'|'+x.id]||last[p.id+'|']||0;var days=t?Math.floor((Date.now()-t)/DAY):null;
  if(days===null||days>=dsDays)rows.push({p:p,v:x,days:days,cap:x.stock*(p.cost||0)})})});
 rows.sort(function(a,b){return b.cap-a.cap});
 var cap=rows.reduce(function(a,r){return a+r.cap},0),pcs=rows.reduce(function(a,r){return a+r.v.stock},0);
 v.innerHTML='<div class="seg">'+[30,60,90].map(function(d){return '<button data-ds="'+d+'" class="'+(dsDays===d?'on':'')+'">'+d+' يوم</button>'}).join('')+'</div>'+
  '<div class="card"><div class="rpt-row"><span>مقاسات واقفة</span><b>'+rows.length+'</b></div><div class="rpt-row"><span>قطع مش بتتحرك</span><b>'+pcs+'</b></div><div class="rpt-row"><span>فلوس محبوسة (بالتكلفة)</span><b class="red">'+pv(money(cap))+'</b></div></div>'+
  (rows.length?'<div class="card">'+rows.slice(0,40).map(function(r){return '<div class="rpt-row"><span>'+esc(r.p.name)+(vLabel(r.v)?' <span class="muted">('+esc(vLabel(r.v))+')</span>':'')+'<div class="muted" style="font-size:11px">'+(r.days===null?'متباعش خالص':'آخر بيعة من '+r.days+' يوم')+' · '+r.v.stock+' قطعة</div></span><b>'+money(r.cap)+'</b></div>'}).join('')+'</div>':'<div class="empty">مفيش بضاعة واقفة في الفترة دي</div>')+
  '<p class="muted small">دي فلوسك القاعدة على الرف. اعمل عليها عرض أو رجّعها للمورد.</p>';
 $$('[data-ds]',v).forEach(function(b){b.onclick=function(){dsDays=num(b.dataset.ds);render()}})};
routes.reports=function(v){
 setTitle('التقارير','',true);
 var t0=startOfDay(),from,to=t0+DAY;if(rptRange==='today')from=t0;else if(rptRange==='week')from=t0-6*DAY;else if(rptRange==='month')from=startOfMonth();else from=0;
 var ss=periodSales(from,to);var rev=0,profit=0,disc=0,cnt=ss.length;var retTot=0;ss.forEach(function(s){rev+=eff(s);retTot+=s.ret||0;profit+=saleProfit(s);disc+=s.discount||0});
 var exp=db.expenses.filter(function(e){return e.ts>=from&&e.ts<to}).reduce(function(x,e){return x+e.amount},0);
 var pur=db.purchases.filter(function(e){return e.ts>=from&&e.ts<to}).reduce(function(x,e){return x+e.total},0);
 var prod={};ss.forEach(function(s){s.items.forEach(function(i){var o=prod[i.name]||(prod[i.name]={q:0,r:0});o.q+=i.qty;o.r+=i.qty*i.price})});
 var top=Object.keys(prod).map(function(k){return{n:k,q:prod[k].q,r:prod[k].r}}).sort(function(a,b){return b.r-a.r}).slice(0,6);
 var cats={};db.expenses.filter(function(e){return e.ts>=from&&e.ts<to}).forEach(function(e){cats[e.cat]=(cats[e.cat]||0)+e.amount});
 var wearCard='';
 if(WEAR){
  var sz={},cl={};ss.forEach(function(s){s.items.forEach(function(i){var p=byId(db.products,i.pid),v=null;if(p&&i.vid)v=getVar(p,i.vid);
   var S=i.size||(v&&v.size)||'',C=i.color||(v&&v.color)||'';var val=i.qty*i.price;
   if(S){var o=sz[S]||(sz[S]={q:0,r:0});o.q+=i.qty;o.r+=val}
   if(C){var o2=cl[C]||(cl[C]={q:0,r:0});o2.q+=i.qty;o2.r+=val}})});
  var srt=function(o){return Object.keys(o).map(function(k){return{n:k,q:o[k].q,r:o[k].r}}).sort(function(a,b){return b.q-a.q})};
  var S1=srt(sz),C1=srt(cl);
  var rs={};db.returns.filter(function(r){return r.ts>=from&&r.ts<to}).forEach(function(r){var k=r.reason||'غير محدد';rs[k]=(rs[k]||0)+1});
  wearCard='<div class="page-title">الأكثر مبيعًا بالمقاس</div><div class="card">'+(S1.length?S1.slice(0,8).map(function(x){return '<div class="rpt-row"><span>'+esc(x.n)+'</span><b>'+x.q+' قطعة</b></div>'}).join(''):'<div class="muted center">مفيش بيانات مقاسات</div>')+'</div>'+
   '<div class="page-title">الأكثر مبيعًا باللون</div><div class="card">'+(C1.length?C1.slice(0,8).map(function(x){return '<div class="rpt-row"><span>'+esc(x.n)+'</span><b>'+x.q+' قطعة</b></div>'}).join(''):'<div class="muted center">مفيش بيانات ألوان</div>')+'</div>'+
   '<div class="page-title">أسباب المرتجعات</div><div class="card">'+(Object.keys(rs).length?Object.keys(rs).map(function(k){return '<div class="rpt-row"><span>'+esc(k)+'</span><b>'+rs[k]+'</b></div>'}).join(''):'<div class="muted center">مفيش مرتجعات</div>')+'</div>';
 }
 var extra='';var byCat={},bySeason={};
 ss.forEach(function(s){s.items.forEach(function(i){var pp=byId(db.products,i.pid);var cc=(pp&&pp.cat)||'غير محدد',se=(pp&&pp.season)||'من غير موسم';var rv2=i.qty*i.price,pr2=(i.price-i.cost)*i.qty;
  var a1=byCat[cc]||(byCat[cc]={q:0,p:0});a1.q+=i.qty;a1.p+=pr2;var a2=bySeason[se]||(bySeason[se]={q:0,p:0});a2.q+=i.qty;a2.p+=pr2})});
 var kv=function(o,ttl){var ks=Object.keys(o).sort(function(x,y){return o[y].p-o[x].p});return '<div class="page-title">'+ttl+'</div><div class="card">'+(ks.length?ks.map(function(k){return '<div class="rpt-row"><span>'+esc(k)+' <span class="muted">('+o[k].q+')</span></span><b class="'+(o[k].p>=0?'green':'red')+'">'+pv(money(o[k].p))+'</b></div>'}).join(''):'<div class="muted center">مفيش بيانات</div>')+'</div>'};
 extra+=kv(byCat,'ربح كل قسم')+kv(bySeason,'ربح كل موسم / كولكشن');
 var s30={};db.sales.forEach(function(s){if(s.void||s.ts<Date.now()-30*DAY)return;s.items.forEach(function(i){var k=i.pid+'|'+(i.vid||'');s30[k]=(s30[k]||0)+i.qty})});
 var soon=[];db.products.forEach(function(p){(p.variants||[]).forEach(function(x){var q30=s30[p.id+'|'+x.id]||0;if(q30>0&&x.stock>0){var dd2=x.stock/(q30/30);if(dd2<=21)soon.push({p:p,v:x,d:dd2,q:q30})}})});
 soon.sort(function(a,b){return a.d-b.d});
 extra+='<div class="page-title">هيخلص قريب (حسب سرعة البيع)</div><div class="card">'+(soon.length?soon.slice(0,8).map(function(r){return '<div class="rpt-row"><span>'+esc(r.p.name)+(vLabel(r.v)?' <span class="muted">('+esc(vLabel(r.v))+')</span>':'')+'<div class="muted" style="font-size:11px">اتباع '+r.q+' في آخر 30 يوم · متبقي '+r.v.stock+'</div></span><b class="'+(r.d<=7?'red':'gold')+'">'+Math.max(1,Math.round(r.d))+' يوم</b></div>'}).join(''):'<div class="muted center">مفيش حاجة على وشك تخلص</div>')+'</div>';
 extra+='<div class="btn-row mb8"><button class="btn btn-line" id="r-ds">البضاعة الواقفة</button><button class="btn btn-line" id="r-ol">قايمة الطلب</button></div>';

 v.innerHTML='<div class="seg"><button data-r="today" class="'+(rptRange==='today'?'on':'')+'">اليوم</button><button data-r="week" class="'+(rptRange==='week'?'on':'')+'">7 أيام</button><button data-r="month" class="'+(rptRange==='month'?'on':'')+'">الشهر</button><button data-r="all" class="'+(rptRange==='all'?'on':'')+'">الكل</button></div>'+
 '<div class="card"><div class="rpt-row"><span>عدد الفواتير</span><b>'+cnt+'</b></div><div class="rpt-row"><span>إجمالي المبيعات</span><b>'+money(rev)+'</b></div><div class="rpt-row"><span>مرتجعات</span><b>'+money(retTot)+'</b></div><div class="rpt-row"><span>إجمالي الخصومات</span><b>'+money(disc)+'</b></div><div class="rpt-row"><span>مجمل الربح</span><b class="green">'+pv(money(profit))+'</b></div><div class="rpt-row"><span>المصروفات</span><b class="red">'+money(exp)+'</b></div><div class="rpt-row"><span><b>صافي الربح</b></span><b class="'+(profit-exp>=0?'green':'red')+'">'+pv(money(profit-exp))+'</b></div><div class="rpt-row"><span>مشتريات الفترة</span><b>'+money(pur)+'</b></div></div>'+
 '<div class="page-title">الأكثر مبيعاً</div><div class="card">'+(top.length?top.map(function(t){return '<div class="rpt-row"><span>'+esc(t.n)+' <span class="muted">('+t.q+')</span></span><b>'+money(t.r)+'</b></div>'}).join(''):'<div class="muted center">مفيش بيانات</div>')+'</div>'+wearCard+extra+
 (Object.keys(cats).length?'<div class="page-title">المصروفات حسب النوع</div><div class="card">'+Object.keys(cats).map(function(k){return '<div class="rpt-row"><span>'+esc(k)+'</span><b>'+money(cats[k])+'</b></div>'}).join('')+'</div>':'')+
 '<button class="btn btn-p mb8" id="r-ac"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4h6v16H4zM10 4h6v16h-6zM17 5l4 1-3 14-4-1"/></svg> المحاسبة: ميزان المراجعة والقيود</button><button class="btn btn-line mb8" id="r-st"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 7h8M8 12h2M12 12h2M16 12h.01M8 16h2M12 16h2M16 16h.01"/></svg> الجرد الأسبوعي</button><button class="btn btn-line mb8" id="r-cl"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V8a4 4 0 018 0v2"/></svg> إقفال اليوم والكاش</button><button class="btn btn-line" id="r-csv"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/><path d="M9 13h6M9 17h6"/></svg> تصدير المبيعات Excel (CSV)</button>';
 $$('.seg button',v).forEach(function(b){b.onclick=function(){rptRange=b.dataset.r;render()}});bindHp(v);
 $('#r-cl').onclick=function(){go('close',null,true)};$('#r-ac').onclick=function(){go('acct',null,true)};$('#r-st').onclick=function(){go('stocktake',null,true)};var rds=$('#r-ds');if(rds)rds.onclick=function(){go('deadstock',null,true)};var rol=$('#r-ol');if(rol)rol.onclick=function(){go('orderlist',null,true)};
 $('#r-csv').onclick=function(){var rows=[['رقم','التاريخ','العميل','الإجمالي','المدفوع','المتبقي']];ss.forEach(function(s){var c=s.customerId?byId(db.customers,s.customerId):null;rows.push([s.no,dayKey(s.ts),c?c.name:'نقدي',eff(s),s.paid,eff(s)-s.paid])});
  var csv='\ufeff'+rows.map(function(r){return r.map(function(x){return '"'+String(x).replace(/"/g,'""')+'"'}).join(',')}).join('\n');
  if(window.AndroidApp&&window.AndroidApp.saveFile)window.AndroidApp.saveFile('sales.csv',csv);else{var a=document.createElement('a');a.href='data:text/csv;charset=utf-8,'+encodeURIComponent(csv);a.download='sales.csv';a.click()}}};

/* ===== NOTIFICATIONS ===== */
routes.notifs=function(v){
 setTitle('الإشعارات','كل حاجة بتحصل في المحل',true);
 db.notifs.forEach(function(n){n.read=true});save();updateBadge();
 var col={sale:'#10b981',purchase:'#3b82f6',payment:'#f59e0b',expense:'#ef4444',lowstock:'#ef4444',debt:'#f59e0b',stock:'#6b7280',daily:'#8b5cf6'};
 v.innerHTML=db.notifs.length?db.notifs.map(function(n){return '<div class="notif-item"><div class="dot" style="background:'+(col[n.type]||'#999')+'"></div><div class="grow"><div class="bold small">'+esc(plain(n.title))+'</div><div class="muted">'+esc(plain(n.body))+'</div><div class="muted" style="font-size:11px;margin-top:3px">'+fdate(n.ts)+'</div></div></div>'}).join(''):'<div class="empty"><span class="big"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 15V10a6 6 0 10-12 0v5l-2 3h16z"/><path d="M10 21a2 2 0 004 0"/></svg></span>لسه مفيش إشعارات</div>'};

/* ===== MORE / SETTINGS ===== */
routes.more=function(v){
 setTitle('الإعدادات','بيانات المحل والنسخ الاحتياطي',true);var s=db.shop,n=db.settings.notifyOn;
 var sw=function(k,t){return '<div class="sw-row"><span>'+t+'</span><label class="sw"><input type="checkbox" data-n="'+k+'" '+(n[k]!==false?'checked':'')+'><span class="sl"></span></label></div>'};
 v.innerHTML='<div class="card"><div class="bold mb12">بيانات المحل</div><label class="f"><span>اسم المحل</span><input class="input" id="m-n" value="'+esc(s.name)+'"></label><label class="f"><span>سطر تحت اسم المحل (بيظهر على الفاتورة)</span><input class="input" id="m-mng" value="'+esc(s.manage||'')+'"></label><label class="f"><span>مدير المحل (تحت سطر الإدارة)</span><input class="input" id="m-mgr" value="'+esc(s.manager||'')+'"></label><label class="f"><span>اسم صاحب المحل</span><input class="input" id="m-o" value="'+esc(s.owner)+'"></label><div class="f-row"><label class="f"><span>التليفون</span><input class="input" id="m-p" type="tel" value="'+esc(s.phone)+'"></label><label class="f"><span>ضريبة % (0 = بدون)</span><input class="input" id="m-t" type="number" inputmode="decimal" value="'+s.taxRate+'"></label></div><label class="f"><span>شعار الفاتورة</span><select class="input" id="m-lg"><option value="badge" '+(s.logo!=='none'?'selected':'')+'>شعار المحل</option><option value="none" '+(s.logo==='none'?'selected':'')+'>بدون شعار</option></select></label><label class="f"><span>موبايل صاحب المحل (للشكاوى)</span><input class="input" id="m-mb" dir="ltr" style="text-align:right" value="'+esc(s.mobiles||'')+'"></label><label class="f"><span>محفظة إلكترونية</span><input class="input" id="m-wl" dir="ltr" style="text-align:right" value="'+esc(s.wallet||'')+'"></label><label class="f"><span>إنستا باي</span><input class="input" id="m-ip" dir="ltr" style="text-align:right" value="'+esc(s.instapay||'')+'"></label><label class="f"><span>إنستجرام</span><input class="input" id="m-ig" dir="ltr" style="text-align:right" value="'+esc(s.insta||'')+'"></label><label class="f"><span>العنوان</span><input class="input" id="m-a" value="'+esc(s.address)+'"></label><div class="f-row"><label class="f"><span>حد تنبيه المخزون</span><input class="input" id="m-l" type="number" value="'+s.lowDefault+'"></label><label class="f"><span>تنبيه الفاتورة الكبيرة</span><input class="input" id="m-b" type="number" value="'+db.settings.bigSale+'"></label></div><button class="btn btn-p" id="m-ok">حفظ</button></div>'+
 '<div class="card"><div class="bold mb8">المزامنة (متابعة من البيت)</div>'+syncCard()+'</div>'+
 '<div class="card"><div class="bold mb8">الأدوار والصلاحيات</div><div class="rpt-row"><span>مالك ومطوّر البرنامج</span><b>محمد ماجد</b></div><div class="rpt-row"><span>صاحب المحل</span><b>'+esc(s.owner||'')+'</b></div>'+(s.manager?'<div class="rpt-row"><span>مدير المحل</span><b>'+esc(s.manager)+'</b></div>':'')+'<p class="muted small mt8">إضافة أي مستخدم أو تعديل صلاحياته من صلاحية مالك البرنامج بس. صاحب المحل والمدير ميعرفوش يضيفوا حد.</p></div>'+
 '<div class="card"><div class="bold mb8">إشعارات صاحب المحل</div>'+sw('sale','كل عملية بيع')+sw('purchase','كل عملية شراء')+sw('payment','الدفعات والتحصيل')+sw('expense','المصروفات')+sw('lowstock','نقص المخزون')+sw('debt','البيع الآجل')+sw('product','الأصناف (إضافة/تعديل/حذف)')+sw('party','العملاء والموردين')+sw('settings','تعديل الإعدادات')+sw('return','المرتجعات والاستبدال')+sw('daily','ملخص اليوم')+'</div>'+
 '<div class="card"><div class="bold mb8">نسخ احتياطية</div><p class="muted small mb8">بياناتك محفوظة على الجهاز مشفّرة. البرنامج بياخد نسخة لوحده كل يوم (آخر 3 نسخ) وتقدر ترجّع أي واحدة بكلمة السر.</p>'+
 (function(){var l=snaps();return l.length?'<div class="mb8">'+l.slice().reverse().map(function(s){return '<div class="rpt-row"><span>'+fdate(s.ts)+'</span><button class="btn btn-line btn-sm" data-snap="'+s.ts+'">رجّع</button></div>'}).join('')+'</div>':'<p class="muted small mb8">لسه مفيش نسخة تلقائية. هتتعمل لوحدها مع أول حفظ للبيانات.</p>'})()+
 '<div class="btn-row"><button class="btn btn-line" id="m-ex">تصدير ملف</button><button class="btn btn-line" id="m-im">استيراد ملف</button></div></div>'+
 '<div class="card"><div class="bold mb8">قفل تلقائي</div><label class="f"><span>يقفل التطبيق لوحده بعد</span><select class="input" id="m-al">'+[[0,'مش شغال'],[1,'دقيقة'],[3,'3 دقايق'],[5,'5 دقايق'],[10,'10 دقايق']].map(function(o){return '<option value="'+o[0]+'"'+((db.settings.autoLock!=null?db.settings.autoLock:5)===o[0]?' selected':'')+'>'+o[1]+'</option>'}).join('')+'</select></label><p class="muted small">بيمنع أي حد يفتح حسابات المحل لو سبت الموبايل مفتوح.</p></div>'+
 '<div class="card"><div class="bold mb8">مناطق التوصيل وأسعارها</div><p class="muted small mb8">اكتب المنطقة وسعر التوصيل بتاعها. السعر بيتضاف لوحده على الفاتورة وبيبان سطر «التوصيل» في الـPDF.</p>'+
 (db.zones.length?db.zones.map(function(z){return '<div class="row mb8"><input class="input grow" data-zn="'+z.id+'" value="'+esc(z.name)+'"><input class="input" style="width:92px" type="number" inputmode="decimal" data-zf="'+z.id+'" value="'+z.fee+'"><button class="icon-btn" style="background:#fee2e2;color:#dc2626;width:34px;height:34px;flex:none" data-zd="'+z.id+'"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>'}).join(''):'<div class="muted center small">مفيش مناطق لسه</div>')+
 '<button class="btn btn-line mt8" id="z-add"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg> منطقة جديدة</button></div>'+
 '<div class="card"><div class="bold mb8">الموظفين والصلاحيات</div><p class="muted mb8">المدير يشوف كل حاجة ويعدّل. الموظف يسجل بس ومش شايف أرباح ولا تقارير ولا حسابات.</p><button class="btn btn-line mb8" id="m-ct"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4h4l2 5-3 2a12 12 0 006 6l2-3 5 2v4a2 2 0 01-2 2A17 17 0 013 6a2 2 0 012-2z"/></svg> الشكاوى والتواصل</button><button class="btn btn-line mb8" id="m-stf"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.2"/><path d="M3.5 20c0-3.2 2.5-5.2 5.5-5.2s5.5 2 5.5 5.2"/><circle cx="17.5" cy="9.5" r="2.3"/><path d="M16 14.6c2.6 0 4.5 1.7 4.5 4.4"/></svg> إدارة الموظفين</button><button class="btn btn-line mb8" id="m-emp"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></svg> دخول بوضع الموظف</button></div>'+
 '<div class="card"><button class="btn btn-line mb8" id="m-own">لوحة صاحب المحل</button><button class="btn btn-line mb8" id="m-pw"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="4"/><path d="M11 11l8 8M16 16l2-2M14 14l2-2"/></svg> تغيير كلمة السر</button><button class="btn btn-line mb8" id="m-rk"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M6 18L18 6"/></svg> مفتاح الاسترجاع (إنشاء مفتاح جديد)</button><button class="btn btn-grey mb8" id="m-lk"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V8a4 4 0 018 0v2"/></svg> قفل التطبيق الآن</button><button class="btn btn-red" id="m-rs">مسح كل البيانات</button></div><div class="center muted">حسابات المحل · الإصدار 6.3</div>';
 if($('#sy-on')){$('#sy-on').onclick=function(){var c=syncState();c.url=$('#sy-u').value.trim();c.key=$('#sy-k').value.trim();c.shop=$('#sy-s').value.trim();c.code=$('#sy-c').value.trim();save();syncOn()};
  $('#sy-off').onclick=syncOff}
 $('#m-ok').onclick=function(){s.name=$('#m-n').value.trim()||'محلي';s.owner=$('#m-o').value.trim();s.phone=$('#m-p').value.trim();s.address=$('#m-a').value.trim();s.manage=$('#m-mng').value.trim();s.manager=$('#m-mgr').value.trim();s.insta=$('#m-ig').value.trim();s.wallet=$('#m-wl').value.trim();s.mobiles=$('#m-mb').value.trim();s.instapay=$('#m-ip').value.trim();s.logo=$('#m-lg').value;s.taxRate=num($('#m-t').value);s.lowDefault=num($('#m-l').value);db.settings.bigSale=num($('#m-b').value);save();notify('settings','<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/><circle cx="9" cy="7" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="9" cy="17" r="2"/></svg> اتعدلت بيانات المحل',s.name,'settings');toast('اتحفظ')};
 $$('[data-n]',v).forEach(function(c){c.onchange=function(){db.settings.notifyOn[c.dataset.n]=c.checked;save()}});
 $('#m-ex').onclick=function(){requirePw(doExport)};
 function doExport(){db.settings.lastBackup=Date.now();save();var j=JSON.stringify(db);if(window.AndroidApp&&window.AndroidApp.saveFile)window.AndroidApp.saveFile('mahal-backup-'+today()+'.json',j);else{var a=document.createElement('a');a.href='data:application/json;charset=utf-8,'+encodeURIComponent(j);a.download='mahal-backup.json';a.click()}};
 $('#m-ct').onclick=function(){go('contact',null,true)};$('#m-stf').onclick=function(){go('staff',null,true)};$('#m-emp').onclick=empPick;
 $('#z-add').onclick=function(){db.zones.push({id:uid(),name:'منطقة',fee:0});save();render()};
 $$('[data-zn]',v).forEach(function(e){e.onchange=function(){var z=byId(db.zones,e.dataset.zn);if(z){z.name=e.value.trim();save()}}});
 $$('[data-zf]',v).forEach(function(e){e.onchange=function(){var z=byId(db.zones,e.dataset.zf);if(z){z.fee=num(e.value);save()}}});
 $$('[data-zd]',v).forEach(function(e){e.onclick=function(){db.zones=db.zones.filter(function(z){return z.id!==e.dataset.zd});save();render()}});
 $('#m-own').onclick=function(){go('owner',null,true)};$('#m-pw').onclick=changePw;$('#m-rk').onclick=function(){requirePw(function(){makeRecovery(showKeyModal)})};
 $('#m-im').onclick=function(){$('#import-file').click()};
 $('#import-file').onchange=function(){var f=this.files[0];if(!f)return;var r=new FileReader();r.onload=function(){try{var d=JSON.parse(r.result);if(!d.shop||!d.products)throw 0;db=d;norm();save();toast('تم الاستيراد');goTab('home')}catch(e){toast('الملف غير صالح')}};r.readAsText(f)};
 $('#m-lk').onclick=lockNow;
 $('#m-al').onchange=function(){db.settings.autoLock=num(this.value);save();toast('اتحفظ')};
 $$('[data-snap]',v).forEach(function(b){b.onclick=function(){restoreSnap(num(b.dataset.snap))}});
 $('#m-rs').onclick=function(){confirmPw('هتمسح كل الأصناف والفواتير والحسابات. متأكد؟','امسح كل حاجة',function(){var id_=EK==='mahal_enc_v1'?'main':EK.replace('mahal_enc_p_','');localStorage.removeItem(EK);localStorage.setItem(PK,JSON.stringify(profs().filter(function(p){return p.id!==id_})));cryptoKey=null;db=fresh();showLock()})}};

/* ===== OWNER DASHBOARD ===== */
function ownerStats(){
 var t0=startOfDay(),t1=t0+DAY,m0=startOfMonth(),now=Date.now();
 var prevM0=(function(){var d=new Date(m0);d.setMonth(d.getMonth()-1);return d.getTime()})();
 var prevTo=prevM0+(now-m0);
 var ts=periodSales(t0,t1),ms=periodSales(m0,now+1),ps=periodSales(prevM0,prevTo);
 var agg=function(list){var rev=0,pr=0;list.forEach(function(s){rev+=eff(s);pr+=saleProfit(s)});return{rev:rev,pr:pr,cnt:list.length,avg:list.length?rev/list.length:0}};
 var A=agg(ts),M=agg(ms),P=agg(ps);
 var expT=db.expenses.filter(function(e){return e.ts>=t0&&e.ts<t1}).reduce(function(x,e){return x+e.amount},0);
 var expM=db.expenses.filter(function(e){return e.ts>=m0}).reduce(function(x,e){return x+e.amount},0);
 var owed=0;db.customers.forEach(function(c){var b=custBal(c.id);if(b>0)owed+=b});
 var weOwe=0;db.suppliers.forEach(function(c){var b=supBal(c.id);if(b>0)weOwe+=b});
 var due=0,dueN=0;db.sales.forEach(function(s){if(s.void)return;var d=eff(s)-s.paid;if(d>0.009){due+=d;dueN++}});
 var noPrice=db.products.filter(function(p){return !(p.price>0)}).length;
 var lows=db.products.filter(function(p){var l=p.low==null?(db.shop.lowDefault||5):p.low;return p.stock<=l});
 var pm={};ms.forEach(function(s){s.items.forEach(function(i){var o=pm[i.name]||(pm[i.name]={q:0,r:0});o.q+=i.qty;o.r+=i.qty*i.price})});
 var top=Object.keys(pm).map(function(k){return{n:k,q:pm[k].q,r:pm[k].r}}).sort(function(a,b){return b.r-a.r}).slice(0,4);
 var pc={};ms.forEach(function(s){if(!s.customerId)return;var c=byId(db.customers,s.customerId);if(!c)return;var o=pc[c.id]||(pc[c.id]={n:c.name,r:0,c:0});o.r+=eff(s);o.c++});
 var topC=Object.keys(pc).map(function(k){return pc[k]}).sort(function(a,b){return b.r-a.r}).slice(0,3);
 var delta=P.rev>0?Math.round((M.rev-P.rev)/P.rev*100):null;
 var mv=db.cash.filter(function(c){return c.ts>=t0&&c.ts<t1}),cin=0,cout=0;mv.forEach(function(c){if(c.amt>0)cin+=c.amt;else cout-=c.amt});
 var lastCl=db.closes.length?db.closes[db.closes.length-1]:null,cashOpen=lastCl?lastCl.counted:0;
 var debtors=[];db.customers.forEach(function(c){var b=custBal(c.id);if(b>0.009)debtors.push({id:c.id,name:c.name,phone:c.phone||'',bal:b})});
 debtors.sort(function(a,b){return b.bal-a.bal});
 return {cashIn:cin,cashOut:cout,cashOpen:cashOpen,cashExp:cashOpen+cin-cout,debtors:debtors,A:A,M:M,P:P,ms:ms,expT:expT,expM:expM,owed:owed,weOwe:weOwe,due:due,dueN:dueN,noPrice:noPrice,lows:lows,top:top,topC:topC,delta:delta};
}
function deltaChip(d){if(d==null)return '';var up=d>=0;return '<span class="delta '+(up?'up':'down')+'">'+(up?'+':'−')+Math.abs(d)+'%</span>'}
function ownerReportText(){
 var st=ownerStats(),L=[];
 L.push('تقرير محلك — '+(db.shop.name||''));
 L.push(arDate(Date.now()));
 L.push('');
 L.push('مبيعات اليوم: '+money(st.A.rev)+' ('+st.A.cnt+' فاتورة)');
 L.push('صافي ربح اليوم: '+money(st.A.pr-st.expT));
 L.push('مبيعات الشهر: '+money(st.M.rev));
 L.push('صافي ربح الشهر: '+money(st.M.pr-st.expM));
 L.push('متوسط الفاتورة: '+money(st.M.avg));
 L.push('');
 L.push('ليك عند العملاء: '+money(st.owed));
 L.push('عليك للموردين: '+money(st.weOwe));
 if(st.dueN)L.push('فواتير فيها متبقي: '+st.dueN+' ('+money(st.due)+')');
 if(st.noPrice)L.push('أصناف محتاجة سعر: '+st.noPrice);
 if(st.lows.length)L.push('أصناف قاربت تخلص: '+st.lows.length);
 return L.join('\n');
}
function copyText(t){
 var ok=function(){toast('اتنسخ التقرير')};
 var fb=function(){var a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();try{document.execCommand('copy');ok()}catch(e){toast('مقدرتش أنسخ')}document.body.removeChild(a)};
 if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).then(ok,fb)}else fb();
}
routes.owner=function(v){
 setTitle('لوحة صاحب المحل','كل أرقام المحل في شاشة واحدة',true);
 var st=ownerStats();
 var ICO={
  cart:'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="20" r="1.5"/><circle cx="17" cy="20" r="1.5"/><path d="M3 4h2l3 10h10l2-7H7"/></svg>',
  chart:'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20V10M10 20V4M16 20v-7M2 20h20"/></svg>',
  cal:'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
  avg:'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h4"/></svg>',
  tag:'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="6" width="20" height="12" rx="2"/><path d="M7 12h10"/></svg>',
  warn:'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l9 16H3z"/><path d="M12 9v5M12 17h.01"/></svg>',
  doc:'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/></svg>',
  user:'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></svg>',
  truck:'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 20V9l6 4V9l6 4V6l6 3v11z"/></svg>',
  share:'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12v7a1 1 0 001 1h14a1 1 0 001-1v-7"/><path d="M12 3v12M8 7l4-4 4 4"/></svg>'
 };
 var tile=function(ic,bg,k,val,sub){return '<div class="kpi"><div class="kpi-ic" style="background:'+bg+'">'+ic+'</div><div class="kpi-k">'+k+'</div><div class="kpi-v">'+val+'</div>'+(sub?'<div class="kpi-s">'+sub+'</div>':'')+'</div>'};
 var h='';
 h+='<div class="kpi-grid">'+
  tile(ICO.cart,'#d1fae5','مبيعات اليوم',money(st.A.rev),st.A.cnt+' فاتورة')+
  tile(ICO.chart,'#ede9fe','صافي ربح اليوم',pv(money(st.A.pr-st.expT)),st.expT?'بعد مصاريف '+money(st.expT):'مفيش مصاريف النهاردة')+
  tile(ICO.cal,'#dbeafe','مبيعات الشهر',money(st.M.rev),deltaChip(st.delta)+(st.delta==null?'':' عن الشهر اللي فات'))+
  tile(ICO.avg,'#fef3c7','متوسط الفاتورة',money(st.M.avg),st.M.cnt+' فاتورة الشهر ده')+
 '</div>';
 h+='<div class="card"><div class="bold mb8">الشهر ده</div>'+
  '<div class="rpt-row"><span>إجمالي المبيعات</span><b>'+money(st.M.rev)+'</b></div>'+
  '<div class="rpt-row"><span>مجمل الربح</span><b class="green">'+pv(money(st.M.pr))+'</b></div>'+
  '<div class="rpt-row"><span>المصروفات</span><b class="red">'+money(st.expM)+'</b></div>'+
  '<div class="rpt-row"><span><b>صافي الربح</b></span><b class="'+(st.M.pr-st.expM>=0?'green':'red')+'">'+pv(money(st.M.pr-st.expM))+'</b></div></div>';
 var att=[];
 if(st.noPrice)att.push({bg:'#fffbeb',ic:ICO.tag,t:st.noPrice+' صنف من غير سعر',s:'حدد سعرهم عشان يبيعوا',go:'products'});
 if(st.lows.length)att.push({bg:'#fee2e2',ic:ICO.warn,t:st.lows.length+' صنف قارب يخلص',s:'أولهم: '+st.lows.slice(0,2).map(function(p){return p.name}).join(' و '),go:'products'});
 if(st.dueN)att.push({bg:'#fef3c7',ic:ICO.doc,t:st.dueN+' فاتورة فيها متبقي',s:money(st.due)+' لسه ما اتحصّلوش',go:'invoices'});
 if(st.owed>0)att.push({bg:'#dbeafe',ic:ICO.user,t:'ليك عند العملاء',s:money(st.owed),go:'accounts'});
 if(st.weOwe>0)att.push({bg:'#f3f4f6',ic:ICO.truck,t:'عليك للموردين',s:money(st.weOwe),go:'accounts'});
 h+='<div class="card"><div class="bold mb8">محتاج انتباهك</div>'+(att.length?att.map(function(a){
   return '<button class="att" data-go="'+a.go+'"><span class="att-ic" style="background:'+a.bg+'">'+a.ic+'</span><span class="grow"><span class="att-t">'+a.t+'</span><span class="att-s">'+a.s+'</span></span><span class="att-ar"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 6l-6 6 6 6"/></svg></span></button>'
  }).join(''):'<div class="muted center" style="padding:12px">كل حاجة تمام — مفيش تنبيهات</div>')+'</div>';
 h+='<div class="card"><div class="bold mb8">الأكثر مبيعًا الشهر ده</div>'+(st.top.length?st.top.map(function(t){return '<div class="rpt-row"><span>'+esc(t.n)+' <span class="muted">('+t.q+')</span></span><b>'+money(t.r)+'</b></div>'}).join(''):'<div class="muted center" style="padding:10px">لسه مفيش مبيعات الشهر ده</div>')+'</div>';
 if(WEAR){
  var msz={},mcl={};st.ms.forEach(function(s){s.items.forEach(function(i){var p=byId(db.products,i.pid),v=(p&&i.vid)?getVar(p,i.vid):null;var S=i.size||(v&&v.size)||'',C=i.color||(v&&v.color)||'';
   if(S)msz[S]=(msz[S]||0)+i.qty;if(C)mcl[C]=(mcl[C]||0)+i.qty})});
  var sk=function(o){return Object.keys(o).map(function(k){return{n:k,q:o[k]}}).sort(function(a,b){return b.q-a.q}).slice(0,6)};
  var A1=sk(msz),A2=sk(mcl);
  if(A1.length||A2.length)h+='<div class="card"><div class="bold mb8">المقاسات والألوان الأكثر مبيعًا</div>'+
   (A1.length?'<div class="muted small mb4">المقاسات</div>'+A1.map(function(x){return '<div class="rpt-row"><span>'+esc(x.n)+'</span><b>'+x.q+' قطعة</b></div>'}).join(''):'')+
   (A2.length?'<div class="muted small mt8 mb4">الألوان</div>'+A2.map(function(x){return '<div class="rpt-row"><span>'+esc(x.n)+'</span><b>'+x.q+' قطعة</b></div>'}).join(''):'')+'</div>';
 }
 if(st.topC.length)h+='<div class="card"><div class="bold mb8">أكبر العملاء الشهر ده</div>'+st.topC.map(function(c){return '<div class="rpt-row"><span>'+esc(c.n)+' <span class="muted">('+c.c+' فاتورة)</span></span><b>'+money(c.r)+'</b></div>'}).join('')+'</div>';
 if(WEAR){
  h+='<div class="card"><div class="bold mb8">ملخص الكاش النهاردة</div>'+
   '<div class="rpt-row"><span>رصيد أول اليوم</span><b>'+money(st.cashOpen)+'</b></div>'+
   '<div class="rpt-row"><span>داخل (بيع وتحصيل)</span><b class="green">'+money(st.cashIn)+'</b></div>'+
   '<div class="rpt-row"><span>خارج (مصاريف ومشتريات ومرتجع)</span><b class="red">'+money(st.cashOut)+'</b></div>'+
   '<div class="rpt-row"><span><b>المفروض في الدرج</b></span><b>'+money(st.cashExp)+'</b></div>'+
   '<button class="btn btn-line mt8" id="ow-close">اقفل اليوم وعدّ الكاش</button></div>';
  if(st.debtors.length){
   h+='<div class="card"><div class="bold mb8">عليهم فلوس (آجل)</div>'+
    st.debtors.slice(0,6).map(function(c){return '<div class="row att-like" style="padding:8px 0;border-bottom:1px solid var(--line)"><span class="grow"><span class="att-t">'+esc(c.name)+'</span><span class="att-s">'+money(c.bal)+'</span></span>'+(c.phone?'<button class="btn btn-line btn-sm" data-wa="'+c.id+'">تذكير</button>':'<span class="muted small">مفيش رقم</span>')+'</div>'}).join('')+
    '<div class="muted small mt8">التذكير بيفتح واتساب برسالة جاهزة على رقم العميل.</div></div>';
  }
 }
 h+='<div class="card"><div class="bold mb8">تقرير النهاردة</div><p class="muted small mb8">ملخص جاهز تبعته لنفسك أو لأي حد.</p><div class="btn-row"><button class="btn btn-p" id="ow-rep">'+ICO.share+' اعرض التقرير</button><button class="btn btn-line" id="ow-all">التقارير الكاملة</button></div></div>';
 v.innerHTML=h;
 $$('.att',v).forEach(function(b){b.onclick=function(){go(b.dataset.go,null,true)}});
 $('#ow-all',v).onclick=function(){go('reports',null,true)};
 if($('#ow-close',v))$('#ow-close',v).onclick=function(){go('close',null,true)};
 $$('[data-wa]',v).forEach(function(b){b.onclick=function(){var c=byId(db.customers,b.dataset.wa);if(!c)return;var bal=custBal(c.id);
  waOpen(c.phone,'أهلاً '+c.name+'، فاضل عندك '+money(bal)+' لحساب '+(db.shop.name||'المحل')+'. شكراً ليك.')}});
 $('#ow-rep',v).onclick=function(){
  var txt=ownerReportText();
  openModal('تقرير النهاردة','<div class="rep-box">'+esc(txt).replace(/\n/g,'<br>')+'</div><div class="btn-row mt12"><button class="btn btn-p" id="rep-cp">انسخ التقرير</button>'+(navigator.share?'<button class="btn btn-line" id="rep-sh">ابعته</button>':'')+'</div>',function(b){$('#rep-cp',b).onclick=function(){copyText(txt)};if($('#rep-sh',b))$('#rep-sh',b).onclick=function(){try{navigator.share({title:'تقرير '+(db.shop.name||''),text:txt})}catch(e){copyText(txt)}}});
 };
};

/* ===== daily summary ===== */
function backupNag(){var lb=db.settings.lastBackup||0,fn=db.settings.firstUse;if(!fn){db.settings.firstUse=Date.now();save();return}if(Date.now()-Math.max(lb,fn)>7*864e5&&Date.now()-(db.settings.lastNag||0)>864e5){db.settings.lastNag=Date.now();notify('settings','<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4h12l4 4v12H4z"/><path d="M8 4v6h8V4M8 20v-6h8v6"/></svg> خد نسخة احتياطية','عدى أسبوع من آخر نسخة. من الإعدادات اختار تصدير نسخة احتياطية.','settings')}}
function dailySummary(){backupNag();var td=today();if(db.settings.lastDaily===td)return;var h=new Date().getHours();if(h<21)return;
 var t0=startOfDay(),ss=periodSales(t0,t0+DAY);if(!ss.length&&!db.expenses.length)return;
 var rev=ss.reduce(function(x,s){return x+s.total},0),pr=ss.reduce(function(x,s){return x+saleProfit(s)},0);
 var ex=db.expenses.filter(function(e){return e.ts>=t0}).reduce(function(x,e){return x+e.amount},0);
 db.settings.lastDaily=td;save();notify('daily','<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20V10M10 20V4M16 20v-7M2 20h20"/></svg> ملخص اليوم','مبيعات '+money(rev)+' · صافي ربح '+money(pr-ex)+' · '+ss.length+' فاتورة','daily')}

/* ===== boot ===== */
/* ===== CLOTHING: variants (size/color), brand, season, returns & exchanges ===== */
var SEASONS=['كل المواسم','صيفي','شتوي','خريف/ربيع'];
function pickVariant(p,allowNew,cb){
 if(p.variants.length===1&&!vLabel(p.variants[0])&&!allowNew){cb(p.variants[0]);return}
 openModal(p.name,'<p class="muted mb8">اختار المقاس / اللون</p><div id="pk">'+p.variants.map(function(v){return '<div class="list-item" data-v="'+v.id+'"><div class="li-main"><div class="li-t">'+esc(vLabel(v)||'عادي')+'</div></div><div class="li-end"><span class="chip '+(v.stock<=0?'red':'')+'">'+v.stock+' متاح</span></div></div>'}).join('')+'</div>'+(allowNew?'<div class="card"><div class="bold small mb8"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg> مقاس / لون جديد</div><div class="f-row"><label class="f"><span>المقاس</span><input class="input" id="nv-s"></label><label class="f"><span>اللون</span><input class="input" id="nv-c"></label></div><button class="btn btn-line" id="nv-ok">إضافة واختيار</button></div>':''),function(b){
  $$('[data-v]',b).forEach(function(e){e.onclick=function(){var v=getVar(p,e.dataset.v);closeModal();cb(v)}});
  var nb=$('#nv-ok',b);if(nb)nb.onclick=function(){var sz=$('#nv-s',b).value.trim(),cl=$('#nv-c',b).value.trim();if(!sz&&!cl){toast('اكتب مقاس أو لون');return}
   var ex=null;p.variants.forEach(function(v){if(v.size===sz&&v.color===cl)ex=v});if(!ex){ex={id:uid(),size:sz,color:cl,stock:0};p.variants=p.variants.filter(function(v){return !(v.id==='v0'&&v.stock===0&&!v.size&&!v.color)});p.variants.push(ex);save()}closeModal();cb(ex)}})}
function unitPrice(p,mode){if(mode==='wholesale'&&p.wholesale>0)return p.wholesale;if(p.offer>0&&p.offer<p.price)return p.offer;return p.price}
function bcLookup(t){t=String(t||'').trim().toLowerCase();if(!t)return null;var hit=null;
 db.products.forEach(function(p){if(String(p.barcode||'').toLowerCase()===t)hit={p:p,v:null};(p.variants||[]).forEach(function(v){if(String(v.barcode||'').toLowerCase()===t)hit={p:p,v:v}})});
 return hit}
function addToCart(pid,forceVid){var p=byId(db.products,pid);if(!p)return;
 if(!(p.price>0)){toast('حدد سعر '+p.name+' الأول');productForm(p);return}
 var add=function(v){var nm=p.name+(vLabel(v)?' ('+vLabel(v)+')':'');var it=null;cart.items.forEach(function(i){if(i.pid===pid&&i.vid===v.id)it=i});
  if(it)it.qty+=1;else cart.items.push({pid:pid,vid:v.id,name:nm,qty:1,price:unitPrice(p,cart.mode),list:p.price,cost:p.cost,unit:p.unit,size:(v&&v.size)||'',color:(v&&v.color)||''});drawItems();drawFoot()};
 if(forceVid){add(getVar(p,forceVid));return}
 pickVariant(p,false,add)}
function splitList(t){return String(t||'').split(/[,،\/\s]+/).map(function(x){return x.trim()}).filter(Boolean)}
function productForm(p){var e=!!p;p=p||{name:'',brand:'',cat:'',season:SEASONS[0],barcode:'',unit:'قطعة',cost:'',price:'',low:'',variants:[]};
 var vs=p.variants.map(function(v){return{id:v.id,size:v.size,color:v.color,stock:v.stock,barcode:v.barcode||''}});
 openModal(e?'تعديل صنف':'صنف جديد','<label class="f"><span>'+(WEAR?'اسم الصنف (مثال: تيشيرت قطن)':'اسم الصنف (مثال: دجاج بلدي)')+'</span><input class="input" id="f-n" value="'+esc(p.name)+'"></label>'+
 '<div class="f-row"><label class="f"><span>الماركة</span><input class="input" id="f-br" value="'+esc(p.brand||'')+'"></label><label class="f"><span>القسم</span><input class="input" id="f-ct" placeholder="'+(WEAR?'تيشيرتات / قمصان / بنطلونات / جواكت / أحذية':'دواجن / رومي / أرانب / حمام / فليه / توريدات')+'" value="'+esc(p.cat||'')+'"></label></div>'+
 '<label class="f"><span>'+(WEAR?'الموسم / الكولكشن':'الموسم')+'</span><select class="input" id="f-se">'+SEASONS.map(function(x){return '<option'+(x===p.season?' selected':'')+'>'+x+'</option>'}).join('')+'</select></label>'+
 '<div class="f-row"><label class="f"><span>سعر الشراء (التكلفة)</span><input class="input" id="f-c" type="number" inputmode="decimal" value="'+esc(p.cost)+'"></label><label class="f"><span>سعر القطاعي</span><input class="input" id="f-p" type="number" inputmode="decimal" value="'+esc(p.price)+'"></label></div>'+
 '<div class="f-row"><label class="f"><span>سعر الجملة</span><input class="input" id="f-w" type="number" inputmode="decimal" value="'+esc(p.wholesale||'')+'"></label><label class="f"><span>سعر بعد الخصم (عرض)</span><input class="input" id="f-o" type="number" inputmode="decimal" value="'+esc(p.offer||'')+'"></label></div>'+
 '<div class="card" style="background:#f9fafb"><div class="bold small mb8">المقاسات والألوان</div>'+((tplList('szTpl').length||tplList('clTpl').length)?'<div class="mb8">'+(tplList('szTpl').length?'<div class="muted" style="font-size:11px">مقاساتك المحفوظة</div><div class="chips">'+tplList('szTpl').map(function(x){return '<button class="chip-btn" data-ts="'+esc(x)+'">'+esc(x)+'</button>'}).join('')+'</div>':'')+(tplList('clTpl').length?'<div class="muted" style="font-size:11px">ألوانك المحفوظة</div><div class="chips">'+tplList('clTpl').map(function(x){return '<button class="chip-btn" data-tc="'+esc(x)+'">'+esc(x)+'</button>'}).join('')+'</div>':'')+'</div>':'')+'<div class="f-row"><label class="f"><span>المقاسات (بفاصلة)</span><input class="input" id="f-sz" placeholder="S,M,L,XL أو 38,40,42"></label><label class="f"><span>الألوان (بفاصلة)</span><input class="input" id="f-cl" placeholder="أسود,أبيض"></label></div><button class="btn btn-line btn-sm" id="f-gen"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg> توليد الأنواع</button><div id="f-vs" class="mt12"></div></div>'+
 '<div class="f-row"><label class="f"><span>حد التنبيه (إجمالي)</span><input class="input" id="f-l" type="number" inputmode="decimal" placeholder="'+db.shop.lowDefault+'" value="'+esc(p.low==null?'':p.low)+'"></label><label class="f"><span>باركود</span><input class="input" id="f-b" value="'+esc(p.barcode||'')+'"></label></div><button class="btn btn-p" id="f-ok">حفظ</button>',function(b){
  function drawV(){var el=$('#f-vs',b);el.innerHTML=vs.length?vs.map(function(v,i){return '<div class="'+(WEAR?'mb10':'row mb8')+'">'+(WEAR?'<div class="row"><span class="grow bold small">'+esc(vLabel(v)||'عادي')+'</span><button class="icon-btn" style="background:#fee2e2;color:#dc2626;width:32px;height:32px" data-d="'+i+'"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div><div class="row mt4"><input class="input" style="width:88px;padding:6px 8px" type="number" inputmode="decimal" data-q="'+i+'" value="'+v.stock+'" placeholder="الكمية"><input class="input grow" style="padding:6px 8px" data-bc="'+i+'" value="'+esc(v.barcode||'')+'" placeholder="باركود المقاس ده"></div>':'<span class="grow bold small">'+esc(vLabel(v)||'عادي')+'</span><input class="input" style="width:80px;padding:6px 8px" type="number" inputmode="decimal" data-q="'+i+'" value="'+v.stock+'"><button class="icon-btn" style="background:#fee2e2;color:#dc2626;width:32px;height:32px" data-d="'+i+'"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>')+'</div>'}).join(''):'<p class="muted">لو الصنف من غير مقاسات سيبها فاضية واكتب الكمية تحت</p><label class="f"><span>الكمية</span><input class="input" id="f-q0" type="number" inputmode="decimal" value="0"></label>';
   $$('[data-q]',el).forEach(function(x){x.onchange=function(){vs[x.dataset.q].stock=num(x.value)}});$$('[data-bc]',el).forEach(function(x){x.onchange=function(){vs[x.dataset.bc].barcode=x.value.trim()}});$$('[data-d]',el).forEach(function(x){x.onclick=function(){vs.splice(x.dataset.d,1);drawV()}})}
  $$('[data-ts]',b).forEach(function(x){x.onclick=function(){var e2=$('#f-sz',b);e2.value=splitList(e2.value).concat([x.dataset.ts]).join(',')}});
  $$('[data-tc]',b).forEach(function(x){x.onclick=function(){var e2=$('#f-cl',b);e2.value=splitList(e2.value).concat([x.dataset.tc]).join(',')}});
  $('#f-gen',b).onclick=function(){var sz=splitList($('#f-sz',b).value),cl=splitList($('#f-cl',b).value);if(!sz.length&&!cl.length){toast('اكتب مقاسات أو ألوان');return}
   tplAdd('szTpl',sz);tplAdd('clTpl',cl);save();
   if(!sz.length)sz=[''];if(!cl.length)cl=[''];sz.forEach(function(a){cl.forEach(function(c){var ex=vs.some(function(v){return v.size===a&&v.color===c});if(!ex)vs.push({id:uid()+Math.random().toString(36).slice(2,4),size:a,color:c,stock:0})})});$('#f-sz',b).value='';$('#f-cl',b).value='';drawV()};
  drawV();
  $('#f-ok',b).onclick=function(){var n=$('#f-n',b).value.trim();if(!n){toast('اكتب اسم الصنف');return}var price=num($('#f-p',b).value);if(price<=0){toast('اكتب سعر البيع');return}
   if(!vs.length){var q0=$('#f-q0',b);vs=[{id:'v0',size:'',color:'',stock:q0?num(q0.value):0}]}
   var o=e?p:{id:uid(),ts:Date.now()};o.name=n;o.brand=$('#f-br',b).value.trim();o.cat=$('#f-ct',b).value.trim();o.season=$('#f-se',b).value;o.cost=num($('#f-c',b).value);o.price=price;o.wholesale=num($('#f-w',b).value);o.offer=num($('#f-o',b).value);o.unit='قطعة';
   var l=$('#f-l',b).value.trim();o.low=l===''?null:num(l);o.barcode=$('#f-b',b).value.trim();
   var seen={},dup=[];vs.forEach(function(v){var c=String(v.barcode||'').trim().toLowerCase();if(!c)return;if(seen[c])dup.push(v.barcode);else seen[c]=1});
   if(dup.length){toast('نفس الباركود متكرر في أكتر من مقاس: '+dup.join('، '));return}
   var clash=[],myBar=String(o.barcode||'').trim().toLowerCase();
   db.products.forEach(function(q){if(q.id===p.id)return;
    if(myBar&&String(q.barcode||'').trim().toLowerCase()===myBar)clash.push(q.name);
    (q.variants||[]).forEach(function(v){var c=String(v.barcode||'').trim().toLowerCase();if(!c)return;
     if((myBar&&c===myBar)||seen[c])clash.push(q.name+(vLabel(v)?' ('+vLabel(v)+')':''))})});
   if(clash.length){var uq=clash.filter(function(x,i2,a2){return a2.indexOf(x)===i2});
    if(!window.confirm('الباركود ده مستخدم قبل كده في: '+uq.join('، ')+'\nلو كملت، الماسح مش هيبقى واضح هيبيع أنهي واحد. تكمل؟'))return}
   o.variants=vs;restock(o);
   if(!e)db.products.push(o);save();closeModal();toast('اتحفظ');notify('product',(e?'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L20 8l-4-4L4 16z"/></svg> تعديل صنف: ':'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg> صنف جديد: ')+o.name,'بيع '+money(o.price)+' · '+o.variants.length+' نوع · '+o.stock+' قطعة','product');render()}})}
routes.products=function(v,arg){
 setTitle('الأصناف','المخزون والمقاسات',false);
 v.innerHTML='<div class="searchbar"><span class="s-ic"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="6"/><path d="M16 16l4 4"/></svg></span><input class="input" id="p-q" placeholder="ابحث بالاسم أو الماركة أو القسم أو الباركود"></div><div class="btn-row mb12"><button class="btn btn-p" id="p-add"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg> صنف جديد</button><button class="btn btn-line" id="p-low"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l9 16H3z"/><path d="M12 9v5M12 17h.01"/></svg> الناقص</button><button class="btn btn-line" id="p-st"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 7h8M8 12h2M12 12h2M16 12h.01M8 16h2M12 16h2M16 16h.01"/></svg> جرد</button><button class="btn btn-line" id="p-ol">قايمة الطلب</button></div><div id="p-list"></div>';
 function draw(){var qq=$('#p-q').value.trim().toLowerCase();
  var list=db.products.filter(function(p){return !qq||(p.name+' '+(p.brand||'')+' '+(p.cat||'')+' '+(p.season||'')).toLowerCase().indexOf(qq)>-1||(p.barcode||'')===qq||p.variants.some(function(x){return vLabel(x).toLowerCase().indexOf(qq)>-1})});
  $('#p-list').innerHTML=list.length?list.map(function(p){var lo=p.stock<=(p.low!=null?p.low:db.shop.lowDefault);
   return '<div class="list-item" data-p="'+p.id+'"><div class="li-ic" style="background:'+(lo?'#fee2e2':'#ecfdf5')+'"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/></svg></div><div class="li-main"><div class="li-t">'+esc(p.name)+'</div><div class="li-s">'+esc([p.brand,p.cat,p.season!==SEASONS[0]?p.season:''].filter(Boolean).join(' · '))+((function(){var z=p.variants.filter(function(v){return v.stock<=0}).length;return (p.variants.length>1?' · '+p.variants.length+' نوع':'')+(z?' <span class="chip red">'+z+' مقاس خلص</span>':'')})())+'<br>'+(p.price>0?'بيع '+money(p.price):'<span class="gold bold">حدد السعر</span>')+'</div></div><div class="li-end"><div class="bold '+(lo?'red':'')+'">'+p.stock+' '+esc(p.unit||'')+'</div></div></div>'}).join(''):'<div class="empty"><span class="big"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/></svg></span>مفيش أصناف'+(qq?' بالاسم ده':' لسه')+'</div>';
  $$('[data-p]',$('#p-list')).forEach(function(e){e.onclick=function(){go('productView',e.dataset.p,true)}})}
 $('#p-q').oninput=draw;$('#p-add').onclick=function(){productForm()};var stb=$('#p-st');if(stb)stb.onclick=function(){go('stocktake',null,true)};var olb=$('#p-ol');if(olb)olb.onclick=function(){go('orderlist',null,true)};
 $('#p-low').onclick=function(){var l=[];db.products.forEach(function(p){p.variants.forEach(function(x){if(x.stock<=0||x.stock<=2&&p.variants.length>1)l.push({n:p.name+(vLabel(x)?' ('+vLabel(x)+')':''),s:x.stock})})});openModal('خلص أو قارب',l.length?l.map(function(x){return '<div class="rpt-row"><span>'+esc(x.n)+'</span><b class="red">'+x.s+'</b></div>'}).join(''):'<p class="center muted">كل الأنواع متوفرة <svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 20V9l4-6 2 1v5h5a2 2 0 012 2l-1 6a2 2 0 01-2 2H7z"/></svg></p>')};
 draw()};
routes.productView=function(v,id){var p=byId(db.products,id);if(!p){back();return}
 setTitle(p.name,'تفاصيل الصنف',true);
 var sold=0,rev=0;db.sales.forEach(function(s){if(s.void)return;s.items.forEach(function(i){if(i.pid===id){sold+=i.qty-(i.rq||0);rev+=(i.qty-(i.rq||0))*i.price}})});
 v.innerHTML='<div class="card"><div class="rpt-row"><span>إجمالي المخزون</span><b>'+p.stock+' قطعة</b></div>'+(p.brand?'<div class="rpt-row"><span>الماركة</span><b>'+esc(p.brand)+'</b></div>':'')+(p.cat?'<div class="rpt-row"><span>القسم</span><b>'+esc(p.cat)+'</b></div>':'')+'<div class="rpt-row"><span>الموسم</span><b>'+esc(p.season||'')+'</b></div><div class="rpt-row"><span>سعر الشراء</span><b>'+pv(money(p.cost))+'</b></div><div class="rpt-row"><span>سعر القطاعي</span><b>'+money(p.price)+'</b></div>'+(p.wholesale?'<div class="rpt-row"><span>سعر الجملة</span><b>'+money(p.wholesale)+'</b></div>':'')+(p.offer?'<div class="rpt-row"><span>سعر بعد الخصم</span><b class="gold">'+money(p.offer)+'</b></div>':'')+'<div class="rpt-row"><span>هامش الربح (قطاعي)</span><b class="green">'+pv(money(p.price-p.cost))+'</b></div><div class="rpt-row"><span>اتباع (بعد المرتجع)</span><b>'+sold+'</b></div><div class="rpt-row"><span>إجمالي المبيعات</span><b>'+money(rev)+'</b></div></div>'+
 '<div class="page-title">المقاسات والألوان</div><div class="card">'+p.variants.map(function(x){return '<div class="rpt-row"><span>'+esc(vLabel(x)||'عادي')+'</span><span><b class="'+(x.stock<=0?'red':'')+'">'+x.stock+'</b> <button class="btn btn-grey btn-sm" data-adj="'+x.id+'">جرد</button></span></div>'}).join('')+'</div>'+
 (isEmp()?'':'<div class="btn-row mb8"><button class="btn btn-p" id="pv-e">تعديل</button><button class="btn btn-line" id="pv-lb">ملصقات باركود</button></div><button class="btn btn-red" id="pv-d">حذف الصنف</button>');
 $('#pv-e').onclick=function(){productForm(p)};var plb=$('#pv-lb');if(plb)plb.onclick=function(){go('labels',p.id,true)};bindHp(v);
 $$('[data-adj]',v).forEach(function(bt){bt.onclick=function(){var x=getVar(p,bt.dataset.adj);openModal('جرد '+(vLabel(x)||p.name),'<label class="f"><span>الكمية الفعلية</span><input class="input" id="a-q" type="number" inputmode="decimal" value="'+x.stock+'"></label><button class="btn btn-p" id="a-ok">حفظ</button>',function(b){$('#a-ok',b).onclick=function(){var old=x.stock;x.stock=num($('#a-q',b).value);restock(p);save();closeModal();notify('stock','جرد: '+p.name+(vLabel(x)?' ('+vLabel(x)+')':''),'اتغيرت الكمية من '+old+' إلى '+x.stock,'lowstock');checkLow(p);render()}})}});
 $('#pv-d').onclick=function(){confirmPw('حذف '+p.name+'؟ الفواتير القديمة مش هتتأثر.','حذف',function(){db.products=db.products.filter(function(x){return x.id!==id});save();notify('product','<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg> اتحذف صنف',p.name,'product');toast('اتحذف');back()})}};
/* returns / exchanges */
function returnForm(s){
 var c=s.customerId?byId(db.customers,s.customerId):null;
 openModal('مرتجع / استبدال #'+s.no,'<p class="muted mb8">اكتب كمية المرتجع لكل صنف</p>'+(WEAR?'<label class="f mb8"><span>سبب الإرجاع</span><select class="input" id="rt-r"><option>مقاس غلط</option><option>لون غلط</option><option>عيب صناعة</option><option>تغيير رأي</option></select></label>':'')+s.items.map(function(it,i){var left=it.qty-(it.rq||0);return '<div class="row mb8"><span class="grow small bold">'+esc(it.name)+'<br><span class="muted">اتباع '+it.qty+' · متبقي للإرجاع '+left+'</span></span><input class="input" style="width:70px" type="number" inputmode="numeric" min="0" max="'+left+'" value="0" data-r="'+i+'" '+(left<=0?'disabled':'')+'></div>'}).join('')+
 '<label class="f mt8"><span>طريقة التسوية</span><select class="input" id="rt-m"><option value="cash">رد فلوس للعميل</option>'+(c?'<option value="credit">رصيد للعميل (استبدال)</option>':'')+'</select></label><button class="btn btn-p" id="rt-ok">تأكيد المرتجع</button>',function(b){
  $('#rt-ok',b).onclick=function(){var val=0,rp=0,n=0,lines=[];
   $$('[data-r]',b).forEach(function(x){var i=+x.dataset.r,it=s.items[i],left=it.qty-(it.rq||0),q=Math.min(left,Math.max(0,Math.floor(num(x.value))));if(q>0){n+=q;val+=q*it.price;rp+=q*(it.price-it.cost);lines.push([it,q])}});var totI=s.items.reduce(function(a,i){return a+i.qty*i.price},0);if(totI>0&&s.discount)rp-=s.discount*(val/totI);
   if(!n){toast('اكتب كمية');return}
   var tot=s.items.reduce(function(a,i){return a+i.qty*i.price},0);var ratio=tot>0?(s.total/Math.max(tot,0.0001)):1; // keep discount/tax proportion
   var rv=Math.round(val*ratio*100)/100;
   lines.forEach(function(l){l[0].rq=(l[0].rq||0)+l[1];adjVar(l[0].pid,l[0].vid,l[1])});
   s.ret=(s.ret||0)+rv;s.retProfit=(s.retProfit||0)+rp;var rcost=0,rrev=0;lines.forEach(function(l){rcost+=l[1]*l[0].cost});var rtax=s.total>0?rv*(s.tax||0)/s.total:0;var rec={id:uid(),ts:Date.now(),sid:s.id,no:s.no,cid:s.customerId||'',val:rv,tax:rtax,cost:rcost,items:lines.map(function(l){return {name:l[0].name,qty:l[1],price:l[0].price}})};db.returns.push(rec);
   var mode=$('#rt-m',b).value,due=eff(s)-s.paid,refund=0;
   if(mode==='cash'&&due<0){refund=-due;s.paid-=refund;s.refunded=(s.refunded||0)+refund;cashLog(-refund,'مرتجع #'+s.no,'ar:'+(s.customerId||''))}rec.refund=refund;rec.mode=mode;if($('#rt-r',b))rec.reason=$('#rt-r',b).value;
   save();closeModal();notify('return','<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14L4 9l5-5"/><path d="M4 9h9a7 7 0 010 14h-3"/></svg> مرتجع على فاتورة #'+s.no,n+' قطعة · '+money(rv)+(refund?' · اتردّ '+money(refund):mode==='credit'?' · رصيد للعميل':''),'return');
   if(mode==='credit')toast('اتسجل رصيد للعميل. اعمل فاتورة بيع جديدة للبديل وهيتخصم تلقائي');go('retView',rec.id,true)}})}
routes.saleView=function(v,id){var s=byId(db.sales,id);if(!s){back();return}
 setTitle('فاتورة رقم '+s.no,'',true);var c=s.customerId?byId(db.customers,s.customerId):null;var due=eff(s)-s.paid;
 v.innerHTML=invoiceHtml(s,c,'فاتورة بيع')+(s.ret?'<div class="card center gold bold">مرتجعات '+money(s.ret)+(s.refunded?' · اتردّ '+money(s.refunded):'')+'</div>':'')+db.returns.filter(function(r){return r.sid===s.id}).map(function(r){return '<div class="card center bold" data-ret="'+r.id+'" style="cursor:pointer">إشعار مرتجع '+money(r.val)+(r.reason?' · '+esc(r.reason):'')+' ‹ PDF</div>'}).join('')+'<div class="no-print"><div class="btn-row mb8"><button class="btn btn-p" id="i-pr"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/><path d="M9 13h6M9 17h6"/></svg> حفظ PDF / طباعة</button><button class="btn btn-g" id="i-sh"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21V11"/><path d="M8 15l4-4 4 4"/><path d="M4 5h16"/></svg> مشاركة</button></div>'+
 (due>0&&!s.void&&!isEmp()?'<button class="btn btn-line mb8" id="i-pay"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="3"/></svg> تحصيل المتبقي</button>':'')+
 (WEAR?'<button class="btn btn-line mb8" id="i-wa"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 01-13.5 7.8L3 21l1.3-4.4A9 9 0 1121 12z"/></svg> ابعت الفاتورة على واتساب</button>':'')+
 (!s.void&&!isEmp()?'<button class="btn btn-line mb8" id="i-rt"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14L4 9l5-5"/><path d="M4 9h9a7 7 0 010 14h-3"/></svg> مرتجع / استبدال</button><button class="btn btn-red" id="i-void">إلغاء الفاتورة (يرجع المخزون)</button>':'')+'</div>';
 $('#i-pr').onclick=doPrint;
 $('#i-sh').onclick=function(){var txt=invoiceText(s,c);if(window.AndroidApp&&window.AndroidApp.share)window.AndroidApp.share(txt);else if(navigator.share)navigator.share({text:txt});else toast('مش متاح')};
 var ip=$('#i-pay');if(ip)ip.onclick=function(){openModal('تحصيل','<label class="f"><span>المبلغ</span><input class="input" id="q-a" type="number" inputmode="decimal" value="'+due+'"></label><button class="btn btn-p" id="q-ok">حفظ</button>',function(b){$('#q-ok',b).onclick=function(){var a=Math.min(num($('#q-a',b).value),due);if(a<=0)return;s.paid+=a;cashLog(a,'تحصيل #'+s.no,'ar:'+(s.customerId||''));save();closeModal();notify('payment','<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="3"/></svg> تحصيل على فاتورة #'+s.no,money(a)+(c?' من '+c.name:''),'payment');render()}})};
 $$('[data-ret]',v).forEach(function(e){e.onclick=function(){go('retView',e.dataset.ret,true)}});var rt=$('#i-rt');if(rt)rt.onclick=function(){returnForm(s)};var iwa=$('#i-wa');if(iwa)iwa.onclick=function(){var cc=s.customerId?byId(db.customers,s.customerId):null;var txt=invoiceText(s);if(cc&&waPhone(cc.phone)){waOpen(cc.phone,txt)}else if(navigator.share){navigator.share({title:'فاتورة #'+s.no,text:txt}).catch(function(){copyText(txt)})}else copyText(txt)};
 var iv=$('#i-void');if(iv)iv.onclick=function(){confirmPw('إلغاء فاتورة #'+s.no+'؟','إلغاء الفاتورة',function(){s.void=true;s.items.forEach(function(it){adjVar(it.pid,it.vid,it.qty-(it.rq||0))});if(s.paid>0)cashLog(-s.paid,'إلغاء #'+s.no,'ar:'+(s.customerId||''));save();notify('sale','<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M6 18L18 6"/></svg> اتلغت فاتورة #'+s.no,money(s.total),'sale');render()})}};


/* ===== v1.4 chart + v1.5 daily close ===== */
function chart7(){var t0=startOfDay(),days=[],mx=1;
 for(var i=6;i>=0;i--){var a=t0-i*DAY,tot=periodSales(a,a+DAY).reduce(function(x,s){return x+eff(s)},0);days.push({a:a,t:tot});if(tot>mx)mx=tot}
 return '<div class="card"><div class="bold mb8">مبيعات آخر 7 أيام</div><div style="display:flex;align-items:flex-end;gap:6px;height:110px">'+days.map(function(d){var h=Math.max(3,Math.round(d.t/mx*90));return '<div style="flex:1;text-align:center"><div class="muted" style="font-size:9px">'+(d.t?Math.round(d.t):'')+'</div><div style="height:'+h+'px;background:linear-gradient(#10b981,#047857);border-radius:6px 6px 2px 2px;margin:2px 0"></div><div class="muted" style="font-size:10px">'+['الأحد','الإثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'][new Date(d.a).getDay()]+'</div></div>'}).join('')+'</div></div>'}
routes.close=function(v){
 setTitle('إقفال اليوم','الكاش والجرد',true);
 var t0=startOfDay(),mv=db.cash.filter(function(c){return c.ts>=t0&&c.ts<t0+DAY});
 var inn=0,out=0;mv.forEach(function(c){if(c.amt>0)inn+=c.amt;else out-=c.amt});
 var last=db.closes.length?db.closes[db.closes.length-1]:null;var open=last?last.counted:0;
 var expected=open+inn-out;
 var ss=periodSales(t0,t0+DAY),rev=ss.reduce(function(x,s){return x+eff(s)},0),pr=ss.reduce(function(x,s){return x+saleProfit(s)},0);
 v.innerHTML='<div class="card"><div class="rpt-row"><span>رصيد أول اليوم (آخر إقفال)</span><b>'+money(open)+'</b></div><div class="rpt-row"><span>داخل</span><b class="green">'+money(inn)+'</b></div><div class="rpt-row"><span>خارج</span><b class="red">'+money(out)+'</b></div><div class="rpt-row"><span><b>المفروض في الدرج</b></span><b>'+money(expected)+'</b></div><div class="rpt-row"><span>فواتير اليوم</span><b>'+ss.length+' · '+money(rev)+'</b></div></div>'+
 '<div class="card"><label class="f"><span>الكاش الفعلي في الدرج</span><input class="input" id="cl-c" type="number" inputmode="decimal" value="'+expected+'"></label><div id="cl-d" class="muted mb8"></div><button class="btn btn-p" id="cl-ok"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12l5 5L20 6"/></svg> إقفال اليوم</button></div>'+
 '<div class="page-title">حركات اليوم</div>'+(mv.length?mv.slice().reverse().map(function(c){return '<div class="rpt-row"><span>'+esc(c.label)+' <span class="muted">'+new Date(c.ts).toLocaleTimeString('ar-EG',{hour:'2-digit',minute:'2-digit'})+'</span></span><b class="'+(c.amt>0?'green':'red')+'">'+(c.amt>0?'+':'')+money(c.amt)+'</b></div>'}).join(''):'<div class="empty">مفيش حركات كاش النهارده</div>')+
 (db.closes.length?'<div class="page-title">آخر الإقفالات</div>'+db.closes.slice(-5).reverse().map(function(c){return '<div class="rpt-row"><span>'+fdate(c.ts)+'</span><b class="'+(c.diff===0?'green':'red')+'">'+(c.diff===0?'مظبوط':(c.diff>0?'زيادة ':'عجز ')+money(Math.abs(c.diff)))+'</b></div>'}).join(''):'');
 function upd(){var d=num($('#cl-c').value)-expected;$('#cl-d').textContent=d===0?'مظبوط <svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/></svg>':(d>0?'زيادة ':'عجز ')+money(Math.abs(d));$('#cl-d').className=d===0?'green small mb8':'red small mb8'}
 $('#cl-c').oninput=upd;upd();
 $('#cl-ok').onclick=function(){var cn=num($('#cl-c').value),d=cn-expected;db.closes.push({ts:Date.now(),expected:expected,counted:cn,diff:d,sales:rev,profit:pr});save();notify('daily','<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V8a4 4 0 018 0v2"/></svg> اتقفل اليوم','مبيعات '+money(rev)+' · الكاش '+money(cn)+(d?(d>0?' · زيادة ':' · عجز ')+money(Math.abs(d)):' · مظبوط'),'daily');toast('اتقفل اليوم');render()}};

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
 '<div class="rpt-row bold grand"><span>الإجمالي</span><span style="display:flex;gap:18px"><span>'+tb.td.toLocaleString('en-US')+'</span><span>'+tb.tc.toLocaleString('en-US')+'</span></span></div><div class="center small mt8 '+(ok?'green':'red')+'">'+(ok?'الميزان متوازن <svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12l5 5L20 6"/></svg>':'الميزان غير متوازن!')+'</div><div class="center muted small">اضغط على أي حساب لفتح دفتر الأستاذ</div></div>'+
 '<div class="card"><div class="bold mb8">مطابقة تلقائية</div>'+ck.map(function(c){var same=Math.abs(c[1]-c[2])<0.01;return '<div class="rpt-row"><span class="small">'+c[0]+'</span><b class="'+(same?'green':'red')+'">'+(same?'مطابق <svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12l5 5L20 6"/></svg>':'فرق '+money(c[1]-c[2]))+'</b></div>'}).join('')+'</div>'+
 '<div class="btn-row mb8"><button class="btn btn-line" id="ac-coa">دليل الحسابات</button><button class="btn btn-line" id="ac-j">القيود اليومية</button></div><div class="btn-row mb8"><button class="btn btn-line" id="ac-r">تقارير المشتريات والمرتجعات</button><button class="btn btn-line" id="ac-b">أرصدة العملاء والموردين</button></div><button class="btn btn-p mb8" id="ac-pr"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/><path d="M9 13h6M9 17h6"/></svg> حفظ PDF / طباعة</button><button class="btn btn-grey" id="ac-csv"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/><path d="M9 13h6M9 17h6"/></svg> تصدير ميزان المراجعة CSV</button>';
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
 (pu.length?'<div class="card"><div class="bold mb8">فواتير الشراء</div>'+pu.slice().reverse().map(function(p){var s=p.supplierId?byId(db.suppliers,p.supplierId):null;return '<div class="rpt-row small" data-pur="'+p.id+'" style="cursor:pointer"><span>#'+p.no+' · '+fdate(p.ts)+(s?' · '+esc(s.name):'')+'</span><b>'+money(p.total)+'</b></div>'}).join('')+'</div>':'')+'<button class="btn btn-p" id="pr-pr"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/><path d="M9 13h6M9 17h6"/></svg> حفظ PDF / طباعة</button>';
 acBind(v);bindRows(v);$('#pr-pr').onclick=doPrint};
routes.bals=function(v){setTitle('أرصدة العملاء والموردين','حتى اليوم',true);var cs=db.customers.map(function(c){return {n:c.name,b:custBal(c.id),id:c.id}}).filter(function(x){return Math.abs(x.b)>=0.01}).sort(function(a,b){return b.b-a.b}),ss=db.suppliers.map(function(c){return {n:c.name,b:supBal(c.id),id:c.id}}).filter(function(x){return Math.abs(x.b)>=0.01}).sort(function(a,b){return b.b-a.b});
 var tc=0,ts=0;cs.forEach(function(x){tc+=x.b});ss.forEach(function(x){ts+=x.b});
 v.innerHTML='<div class="card"><div class="bold mb8">العملاء</div>'+(cs.length?cs.map(function(x){return rowKV(esc(x.n),money(Math.abs(x.b))+(x.b>0?' عليه':' رصيد له'),x.b>0?'':'')}).join(''):'<div class="muted center">كل الحسابات متساوية</div>')+rowKV('الصافي لينا',money(tc),'bold grand')+'</div><div class="card"><div class="bold mb8">الموردين</div>'+(ss.length?ss.map(function(x){return rowKV(esc(x.n),money(Math.abs(x.b))+(x.b>0?' علينا':' رصيد لينا'))}).join(''):'<div class="muted center">كل الحسابات متساوية</div>')+rowKV('الصافي علينا',money(ts),'bold grand')+'</div><button class="btn btn-p" id="bl-pr"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/><path d="M9 13h6M9 17h6"/></svg> حفظ PDF / طباعة</button>';$('#bl-pr').onclick=doPrint};

/* ===== DOCUMENTS (invoice / return PDF) ===== */
function logoSvg(sz){return '<svg width="'+sz+'" height="'+sz+'" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="lg1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#047857"/><stop offset="1" stop-color="#064e3b"/></linearGradient></defs><rect width="100" height="100" rx="24" fill="url(#lg1)"/><path d="M14 58C26 36 44 30 60 38C48 38 36 44 28 58C24 60 18 61 14 58Z" fill="#f59e0b"/><path d="M42 66C54 46 72 38 88 44C76 46 64 52 56 66C52 68 46 69 42 66Z" fill="#ffffff"/><path d="M58 30C64 22 74 19 82 22C74 23 68 26 64 32C62 33 60 32 58 30Z" fill="#fcd34d"/></svg>'}
function docHead(title,no,ts,extra){var s=db.shop;
 return '<div class="doc-top"><div class="doc-shop">'+(s.logo&&s.logo!=='none'?'<div class="doc-logo"><img src="'+LOGO+'" alt=""></div>':'')+'<div><div class="doc-name">'+esc(s.name)+'</div>'+(s.manage?'<div class="doc-mng">'+esc(s.manage)+'</div>':'')+(s.manager?'<div class="doc-mgr">'+esc(s.manager)+'</div>':'')+'<div class="doc-sub">'+(s.address?'<div class="doc-sub">'+esc(s.address)+'</div>':'')+(s.phone?'<div class="doc-sub" dir="ltr" style="text-align:right">'+esc(s.phone)+'</div>':'')+(s.insta?'<div class="doc-sub" dir="ltr" style="text-align:right">Insta: '+esc(s.insta)+'</div>':'')+'</div></div></div><div class="doc-meta"><div class="doc-title">'+title+'</div><div class="doc-no">رقم '+no+'</div><div class="doc-sub">'+fdate(ts)+'</div>'+(extra||'')+'</div></div>'}
function payLine(){var s=db.shop,a=[];if(s.wallet)a.push('محفظة إلكترونية '+s.wallet);if(s.instapay)a.push('إنستا باي '+s.instapay);
 return a.length?'<div class="doc-pay">التحصيل: كاش'+(a.length?' · '+a.map(esc).join(' · '):'')+'</div>':''}
function docFoot(){var m=String(db.shop.mobiles||'').split('·').map(function(x){return x.trim()}).filter(Boolean);
 return '<div class="doc-foot">'+(m.length?'<div class="doc-complain">لأي شكوى أو استفسار: '+m.map(esc).join(' · ')+'</div>':'')+'<div>شكراً لتعاملكم معنا</div><div class="muted">تم إنشاء هذا المستند تلقائياً بواسطة Hesabk Pro</div></div>'}
function invoiceHtml(s,c,title){var isS=title==='فاتورة بيع';var due=eff(s)-s.paid;
 return '<div class="inv-paper doc">'+docHead(title,'#'+s.no+(s.void?' (ملغاة)':''),s.ts,'')+
 (c?'<div class="doc-party"><span class="muted">'+(isS?'العميل':'المورد')+'</span> <b>'+esc(c.name)+'</b>'+(c.phone?' · '+esc(c.phone):'')+'</div>':'<div class="doc-party"><span class="muted">'+(isS?'عميل نقدي':'مورد نقدي')+'</span></div>')+
 '<table class="inv-table"><tr><th>#</th><th>الصنف</th><th>الكمية</th><th>السعر</th><th>الإجمالي</th></tr>'+s.items.map(function(i,n){return '<tr><td>'+(n+1)+'</td><td>'+esc(i.name)+'</td><td>'+i.qty+'</td><td>'+(i.list&&i.list>i.price?'<s class="muted">'+i.list+'</s> ':'')+i.price+'</td><td>'+(Math.round(i.qty*i.price*100)/100)+'</td></tr>'}).join('')+'</table>'+
 '<div class="inv-totals">'+(s.discount?'<div class="tr-row"><span>خصم</span><span>-'+money(s.discount)+'</span></div>':'')+(s.tax?'<div class="tr-row"><span>ضريبة</span><span>'+money(s.tax)+'</span></div>':'')+(s.delivery?'<div class="tr-row"><span>التوصيل'+(s.zone?' · '+esc(s.zone):'')+'</span><span>'+money(s.delivery)+'</span></div>':'')+'<div class="tr-row grand"><span>الإجمالي</span><span>'+money(s.total)+'</span></div>'+(s.pay?'<div class="tr-row"><span>طريقة الدفع</span><span>'+esc(s.pay)+'</span></div>':'')+payLine()+(s.ret?'<div class="tr-row"><span>مرتجع</span><span>-'+money(s.ret)+'</span></div>':'')+'<div class="tr-row"><span>المدفوع</span><span>'+money(s.paid)+'</span></div>'+(due>0?'<div class="tr-row red bold"><span>المتبقي</span><span>'+money(due)+'</span></div>':'')+'</div>'+docFoot()+'</div>'}
function retDocHtml(r,isP){var c=isP?(r.sup?byId(db.suppliers,r.sup):null):(r.cid?byId(db.customers,r.cid):null);
 return '<div class="inv-paper doc">'+docHead(isP?'إشعار مرتجع مشتريات':'إشعار مرتجع مبيعات','#'+r.no+(isP?'':'-م'),r.ts,'<div class="doc-sub">على فاتورة #'+r.no+'</div>')+
 (c?'<div class="doc-party"><span class="muted">'+(isP?'المورد':'العميل')+'</span> <b>'+esc(c.name)+'</b></div>':'')+
 '<table class="inv-table"><tr><th>#</th><th>الصنف</th><th>الكمية</th><th>السعر</th><th>القيمة</th></tr>'+r.items.map(function(i,n){return '<tr><td>'+(n+1)+'</td><td>'+esc(i.name)+'</td><td>'+i.qty+'</td><td>'+i.price+'</td><td>'+r2(i.qty*i.price)+'</td></tr>'}).join('')+'</table>'+
 '<div class="inv-totals"><div class="tr-row grand"><span>قيمة المرتجع</span><span>'+money(r.val)+'</span></div>'+(!isP&&r.tax?'<div class="tr-row"><span>منها ضريبة</span><span>'+money(r.tax)+'</span></div>':'')+'<div class="tr-row"><span>التسوية</span><span>'+(r.refund?'ردّ نقدي '+money(r.refund):r.mode==='credit'?'رصيد للعميل':'خصم من الحساب')+'</span></div></div>'+docFoot()+'</div>'}
routes.retView=function(v,id){var r=byId(db.returns,id);if(!r){back();return}setTitle('إشعار مرتجع رقم '+r.no,'',true);
 v.innerHTML=retDocHtml(r,false)+'<div class="no-print"><button class="btn btn-p mb8" id="d-pr"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/><path d="M9 13h6M9 17h6"/></svg> حفظ PDF / طباعة</button></div>';$('#d-pr').onclick=doPrint};
routes.pretView=function(v,id){var r=byId(db.preturns,id);if(!r){back();return}setTitle('إشعار مرتجع مشتريات رقم '+r.no,'',true);
 v.innerHTML=retDocHtml(r,true)+'<div class="no-print"><button class="btn btn-p mb8" id="d-pr"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/><path d="M9 13h6M9 17h6"/></svg> حفظ PDF / طباعة</button></div>';$('#d-pr').onclick=doPrint};
function purReturnForm(s){var sup=s.supplierId?byId(db.suppliers,s.supplierId):null;
 openModal('مرتجع مشتريات #'+s.no,'<p class="muted mb8">اكتب كمية المرتجع لكل صنف</p>'+s.items.map(function(it,i){var left=it.qty-(it.rq||0);return '<div class="row mb8"><span class="grow small bold">'+esc(it.name)+'<br><span class="muted">اتشترى '+it.qty+' · متبقي للإرجاع '+left+'</span></span><input class="input" style="width:70px" type="number" inputmode="numeric" min="0" max="'+left+'" value="0" data-q="'+i+'" '+(left<=0?'disabled':'')+'></div>'}).join('')+'<button class="btn btn-p mt8" id="pr-ok">تأكيد المرتجع</button>',function(b){
  $('#pr-ok',b).onclick=function(){var val=0,n=0,lines=[];$$('[data-q]',b).forEach(function(x){var it=s.items[+x.dataset.q],left=it.qty-(it.rq||0),q=Math.min(left,Math.max(0,Math.floor(num(x.value))));if(q>0){n+=q;val+=q*it.price;lines.push([it,q])}});
   if(!n){toast('اكتب كمية');return}val=r2(val);
   lines.forEach(function(l){l[0].rq=(l[0].rq||0)+l[1];adjVar(l[0].pid,l[0].vid,-l[1])});s.ret=r2((s.ret||0)+val);
   var due=s.total-s.ret-s.paid,refund=0;if(due<0){refund=-due;s.paid-=refund;cashLog(refund,'استرداد من مورد #'+s.no,'ap:'+(s.supplierId||''))}
   var rec={id:uid(),ts:Date.now(),pid:s.id,no:s.no,sup:s.supplierId||'',val:val,refund:refund,items:lines.map(function(l){return {name:l[0].name,qty:l[1],price:l[0].price}})};db.preturns.push(rec);save();closeModal();
   notify('return','<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14L4 9l5-5"/><path d="M4 9h9a7 7 0 010 14h-3"/></svg> مرتجع مشتريات #'+s.no,n+' قطعة · '+money(val)+(refund?' · استرداد '+money(refund):''),'return');go('pretView',rec.id,true)}})}

/* ===== v4.1 STAFF ROLES + WEEKLY STOCKTAKE ===== */
var role='manager',staffName='';
var EMP_OK={sale:1,invoices:1,products:1,productView:1,saleView:1,purchase:1,purView:1,notifs:1,expense:1};
function isEmp(){return role==='employee'}
function enterEmp(name){role='employee';staffName=name||'';stack=[];curTab='sale';curName='sale';curArg=null;render();toast('وضع الموظف: '+(name||'موظف'))}
function exitEmp(){requirePw(function(){role='manager';staffName='';goTab('home');toast('رجعت لوضع المدير')})}
function empPick(){if(!db.staff.length){toast('ضيف موظف من إدارة الموظفين الأول');go('staff',null,true);return}
 openModal('دخول بوضع الموظف','<p class="muted mb8">اختار الموظف اللي هيسجل دلوقتي. هيفتح له شاشة البيع بس، من غير أرباح ولا تقارير.</p>'+db.staff.map(function(x){return '<div class="list-item" data-st="'+x.id+'"><div class="li-ic" style="background:#e0e7ff"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></svg></div><div class="li-main"><div class="li-t">'+esc(x.name)+'</div><div class="li-s">'+(x.role==='manager'?'مدير':'موظف')+'</div></div><div class="li-end">›</div></div>'}).join(''),function(b){
  $$('[data-st]',b).forEach(function(e){e.onclick=function(){var st=byId(db.staff,e.dataset.st);closeModal();enterEmp(st?st.name:'')}})})}
routes.staff=function(v){setTitle('الموظفين والصلاحيات','مدير / موظف',true);
 v.innerHTML='<div class="card"><div class="bold mb8">الموظفين</div>'+(db.staff.length?db.staff.map(function(x){return '<div class="rpt-row"><span><b>'+esc(x.name)+'</b> <span class="muted">'+(x.role==='manager'?'مدير — يشوف كل حاجة':'موظف — تسجيل بس')+'</span></span><button class="btn btn-grey btn-sm" data-del="'+x.id+'">حذف</button></div>'}).join(''):'<div class="muted center">مفيش موظفين مسجلين</div>')+'</div>'+
 '<div class="card"><div class="bold mb8">موظف جديد</div><label class="f"><span>الاسم</span><input class="input" id="sf-n" placeholder="مثال: أشرف"></label><label class="f"><span>الصلاحية</span><select class="input" id="sf-r"><option value="employee">موظف — يسجل بس</option><option value="manager">مدير — يشوف كل حاجة</option></select></label><button class="btn btn-p" id="sf-ok">إضافة</button></div>'+
 '<div class="card"><div class="bold mb8">وضع الموظف</div><p class="muted mb8">البرنامج بيتقفل بكلمة سر المحل. المدير يفتح، وبعدين يدخل بوضع الموظف ويدّي الموبايل. الموظف يسجل بيع وشراء، ومش شايف أرباح ولا تقارير ولا حسابات، ومش يقدر يلغي فاتورة.</p><button class="btn btn-line mb8" id="sf-go"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></svg> دخول بوضع الموظف</button><button class="btn btn-grey" id="sf-out"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V8a4 4 0 017.5-2"/></svg> رجوع لوضع المدير (كلمة سر المحل)</button></div>';
 $('#sf-ok').onclick=function(){var nm=$('#sf-n').value.trim();if(!nm){toast('اكتب الاسم');return}
  requireAdmin(function(){db.staff.push({id:uid(),name:nm,role:$('#sf-r').value,ts:Date.now()});save();notify('settings','<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.2"/><path d="M3.5 20c0-3.2 2.5-5.2 5.5-5.2s5.5 2 5.5 5.2"/><circle cx="17.5" cy="9.5" r="2.3"/><path d="M16 14.6c2.6 0 4.5 1.7 4.5 4.4"/></svg> موظف جديد',nm,'settings');toast('اتضاف');render()})};
 $$('[data-del]',v).forEach(function(b){b.onclick=function(){requireAdmin(function(){db.staff=db.staff.filter(function(x){return x.id!==b.dataset.del});save();render()})}});
 $('#sf-go').onclick=empPick;$('#sf-out').onclick=exitEmp};

routes.stocktake=function(v){setTitle('الجرد الأسبوعي','الفعلي مقابل الدفتري',true);
 var rows=[];db.products.forEach(function(p){p.variants.forEach(function(x){rows.push({p:p,x:x})})});
 var hist=db.counts.slice().reverse().slice(0,6);
 v.innerHTML='<div class="card"><div class="bold mb8">عدّ المخزن واكتب الكمية الفعلية</div>'+
 (rows.length?rows.map(function(r,i){return '<div class="row mb8"><span class="grow small"><b>'+esc(r.p.name)+'</b>'+(vLabel(r.x)?' · '+esc(vLabel(r.x)):'')+'<br><span class="muted">دفتري: '+r.x.stock+' '+esc(r.p.unit||'')+' · تكلفة '+money(r.p.cost)+'</span></span><input class="input" style="width:86px" type="number" inputmode="decimal" data-c="'+i+'" value="'+r.x.stock+'"><span class="small bold" data-d="'+i+'" style="width:66px;text-align:center;color:#9ca3af">—</span></div>'}).join(''):'<div class="muted center">ضيف أصناف الأول</div>')+'</div>'+
 (rows.length?'<div class="card"><div class="rpt-row"><span>أصناف فيها فرق</span><b id="st-n">0</b></div><div class="rpt-row"><span>فرق الكمية</span><b id="st-q">0</b></div><div class="rpt-row"><span>قيمة الفرق</span><b id="st-v">0</b></div><button class="btn btn-p mt8" id="st-ok"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12l5 5L20 6"/></svg> اعتماد الجرد وتعديل المخزون</button></div>':'')+
 (hist.length?'<div class="page-title">آخر عمليات الجرد</div>'+hist.map(function(c){return '<div class="card"><div class="rpt-row"><span>'+fdate(c.ts)+(c.by?' · '+esc(c.by):'')+'</span><b class="'+(Math.abs(c.diffVal)<0.01?'green':'red')+'">'+(Math.abs(c.diffVal)<0.01?'مطابق':(c.diffVal>0?'زيادة ':'عجز ')+money(Math.abs(c.diffVal)))+'</b></div><div class="muted small">'+c.items.length+' صنف اتغير · فرق كمية '+c.diffQty+'</div></div>'}).join(''):'');
 if(!rows.length)return;
 function calc(){var n=0,q=0,val=0;$$('[data-c]',v).forEach(function(inp,i){var r=rows[i],cv=inp.value.trim();var dEl=document.querySelector('[data-d="'+i+'"]');
   if(cv===''){dEl.textContent='—';dEl.style.color='#9ca3af';return}
   var c=num(cv),d=Math.round((c-r.x.stock)*1000)/1000;
   dEl.textContent=d?(d>0?'+'+d:String(d)):'مطابق';dEl.style.color=d?(d>0?'#047857':'#dc2626'):'#9ca3af';
   if(d){n++;q+=d;val+=d*(r.p.cost||0)}});
  var e1=$('#st-n');if(e1){e1.textContent=n;$('#st-q').textContent=Math.round(q*1000)/1000;$('#st-v').textContent=money(Math.round(val*100)/100)}}
 $$('[data-c]',v).forEach(function(inp){inp.oninput=calc});calc();
 $('#st-ok').onclick=function(){var items=[],dq=0,dv=0;$$('[data-c]',v).forEach(function(inp,i){var r=rows[i],cv=inp.value.trim();if(cv==='')return;var c=num(cv),d=Math.round((c-r.x.stock)*1000)/1000;if(!d)return;
   items.push({pid:r.p.id,vid:r.x.id,name:r.p.name+(vLabel(r.x)?' ('+vLabel(r.x)+')':''),book:r.x.stock,counted:c,diff:d,val:Math.round(d*(r.p.cost||0)*100)/100});dq+=d;dv+=d*(r.p.cost||0)});
  if(!items.length){toast('مفيش فروق — كل حاجة مطابقة');return}
  confirmPw('هيتم تعديل المخزون على الكمية اللي عدّيتها ('+items.length+' صنف). متأكد؟','اعتماد الجرد',function(){
   items.forEach(function(it){adjVar(it.pid,it.vid,it.diff)});
   var rec={id:uid(),ts:Date.now(),by:(role==='employee'?staffName:(db.shop.owner||'')),items:items,diffQty:Math.round(dq*1000)/1000,diffVal:Math.round(dv*100)/100};
   db.counts.push(rec);save();notify('product','<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 7h8M8 12h2M12 12h2M16 12h.01M8 16h2M12 16h2M16 16h.01"/></svg> جرد جديد',items.length+' صنف · '+(dv>0?'زيادة ':'عجز ')+money(Math.abs(Math.round(dv*100)/100)),'product');
   toast('اتعتمد الجرد');render()})}};


routes.contact=function(v){setTitle('الشكاوى والتواصل','أرقام المحل وصاحب المحل',true);var s=db.shop;
 var tels=String(s.phone||'').split('·').map(function(x){return x.trim()}).filter(Boolean);
 var mobs=String(s.mobiles||'').split('·').map(function(x){return x.trim()}).filter(Boolean);
 var cp=function(num){return '<button class="btn btn-grey btn-sm" data-cp="'+esc(num)+'">نسخ</button>'};
 var row=function(lbl,num,wa){return '<div class="rpt-row"><span>'+esc(lbl)+'<br><b dir="ltr" style="display:inline-block">'+esc(num)+'</b></span><span style="display:flex;gap:6px">'+cp(num)+'<a class="btn btn-grey btn-sm" href="tel:'+esc(num)+'">اتصال</a>'+(wa?'<a class="btn btn-grey btn-sm" href="https://wa.me/2'+esc(num.replace(/^0+/,''))+'" target="_blank" rel="noopener">واتساب</a>':'')+'</span></div>'};
 $$('[data-cp]',v).forEach(function(b){b.onclick=function(){var t=b.dataset.cp;if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).then(function(){toast('اتنسخ')}).catch(function(){toast(t)})}else{var a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();try{document.execCommand('copy');toast('اتنسخ')}catch(e){toast(t)}a.remove()}}});
 v.innerHTML='<div class="card"><div class="bold mb8"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4h4l2 5-3 2a12 12 0 006 6l2-3 5 2v4a2 2 0 01-2 2A17 17 0 013 6a2 2 0 012-2z"/></svg> للشكوى أو الاستفسار</div><p class="muted small mb8">لو حصلت أي مشكلة في الطلب أو الحساب، كلم صاحب المحل على الأرقام دي على طول.</p>'+(mobs.length?mobs.map(function(m){return row('موبايل صاحب المحل',m,true)}).join(''):'<div class="muted center small">مفيش أرقام مسجلة</div>')+'</div>'+
 '<div class="card"><div class="bold mb8"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4h4l2 5-3 2a12 12 0 006 6l2-3 5 2v4a2 2 0 01-2 2A17 17 0 013 6a2 2 0 012-2z"/></svg> أرقام المحل</div>'+(tels.length?tels.map(function(t){return row('تليفون المحل',t,false)}).join(''):'<div class="muted center small">مفيش أرقام مسجلة</div>')+'</div>'+
 '<div class="card"><div class="bold mb8">العنوان</div><div class="small">'+esc(s.address||'')+'</div></div>'+
 '<div class="card"><div class="bold mb8"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/></svg> التحصيل</div><div class="rpt-row"><span>كاش</span><b>في المحل</b></div>'+(s.wallet?'<div class="rpt-row"><span>محفظة إلكترونية</span><b dir="ltr">'+esc(s.wallet)+'</b>'+cp(s.wallet)+'</div>':'')+(s.instapay?'<div class="rpt-row"><span>إنستا باي</span><b dir="ltr">'+esc(s.instapay)+'</b>'+cp(s.instapay)+'</div>':'')+'</div>';
};

/* ===== sync (end-to-end encrypted snapshot) ===== */
var syncTimer=null;
function syncState(){db.settings=db.settings||{};db.settings.sync=db.settings.sync||{url:'',key:'',shop:'',code:'',rev:0,last:0};return db.settings.sync}
function syncPayload(){var c=JSON.parse(JSON.stringify(db));if(c.settings)delete c.settings.sync;return c}
function syncKeyOf(cfg){var enc=new TextEncoder();return crypto.subtle.importKey('raw',enc.encode(cfg.code),'PBKDF2',false,['deriveKey']).then(function(m){return crypto.subtle.deriveKey({name:'PBKDF2',salt:enc.encode('hesabk|'+cfg.shop),iterations:150000,hash:'SHA-256'},m,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])})}
function syncHdr(cfg){return {'Content-Type':'application/json',apikey:cfg.key,Authorization:'Bearer '+cfg.key}}
function syncBase(cfg){return cfg.url.replace(/\/$/,'')+'/rest/v1/snapshots'}
function syncPush(){var c=syncState();if(!c.url||!c.code||!c.shop)return Promise.resolve(false);
 return syncKeyOf(c).then(function(k){var iv=crypto.getRandomValues(new Uint8Array(12));return crypto.subtle.encrypt({name:'AES-GCM',iv:iv},k,new TextEncoder().encode(JSON.stringify(syncPayload()))).then(function(ct){
  var rev=Date.now();c.rev=rev;
  return fetch(syncBase(c),{method:'POST',headers:Object.assign(syncHdr(c),{Prefer:'resolution=merge-duplicates,return=minimal'}),body:JSON.stringify([{shop:c.shop,rev:rev,cipher:b64(ct),iv:b64(iv)}])}).then(function(r){if(r.ok)c.last=Date.now();return r.ok})})})}
function syncPull(){var c=syncState();if(!c.url||!c.code||!c.shop)return Promise.resolve(false);
 return fetch(syncBase(c)+'?shop=eq.'+encodeURIComponent(c.shop)+'&select=rev,cipher,iv',{headers:syncHdr(c)}).then(function(r){return r.json()}).then(function(rows){
  var row=rows&&rows[0];if(!row||!row.rev||row.rev<=c.rev)return false;
  return syncKeyOf(c).then(function(k){return crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(row.iv)},k,unb64(row.cipher))}).then(function(pt){var local=c;db=JSON.parse(new TextDecoder().decode(pt));db.settings=db.settings||{};db.settings.sync=local;local.rev=row.rev;local.last=Date.now();norm();encryptNow();render();return true})})}
function syncTick(){if(!cryptoKey)return;syncPull().catch(function(){})}
function syncOn(){var c=syncState();if(!c.url||!c.code||!c.shop){toast('كمّل رابط المشروع والمفتاح والكود');return}
 syncPush().then(function(){return syncPull()}).then(function(){toast('المزامنة شغالة');render()}).catch(function(){toast('المزامنة مش متصلة')});
 if(!syncTimer)syncTimer=setInterval(syncTick,30000)}
function syncOff(){if(syncTimer){clearInterval(syncTimer);syncTimer=null}var c=syncState();c.url='';c.key='';c.shop='';c.code='';c.rev=0;save();toast('اتوقفت');render()}
function syncCard(){var c=syncState();
 return '<label class="f"><span>رابط مشروع Supabase</span><input class="input" id="sy-u" dir="ltr" placeholder="https://xxxx.supabase.co" value="'+esc(c.url||'')+'"></label>'+
 '<label class="f"><span>المفتاح العام anon</span><input class="input" id="sy-k" dir="ltr" value="'+esc(c.key||'')+'"></label>'+
 '<div class="f-row"><label class="f"><span>كود المحل</span><input class="input" id="sy-s" dir="ltr" placeholder="tiyur" value="'+esc(c.shop||'')+'"></label><label class="f"><span>كود التشفير (نفسه على الجهازين)</span><input class="input" id="sy-c" dir="ltr" value="'+esc(c.code||'')+'"></label></div>'+
 '<div class="row" style="gap:8px"><button class="btn btn-p" id="sy-on">تشغيل</button><button class="btn btn-grey" id="sy-off">إيقاف</button></div>'+
 '<p class="muted small mt8">'+(c.last?'آخر مزامنة: '+fdate(c.last):'لسه ما اشتغلتش')+' — البيانات بتتشفّر على الموبايل قبل ما تطلع، والسيرفر بيشوف تشفير بس.</p>'}
/* ===== idle auto-lock ===== */
var lastAct=Date.now();
['click','keydown','touchstart','input','scroll'].forEach(function(ev){document.addEventListener(ev,function(){lastAct=Date.now()},true)});
setInterval(function(){if(!cryptoKey)return;var m=(db&&db.settings&&db.settings.autoLock!=null)?db.settings.autoLock:5;if(!m)return;
 if(Date.now()-lastAct>m*60000){lastAct=Date.now();encryptNow().then(function(){autoSnap()}).catch(function(){}).then(function(){lockNow();try{toast('اتقفل تلقائي لحماية البيانات')}catch(e){}})}},15000);
window.__mahal={syncPush:syncPush,syncPull:syncPull,syncOn:syncOn,syncOff:syncOff,db:function(){return db},journal:buildJournal,trial:trial,income:incomeSt,checks:checks,custBal:custBal,supBal:supBal,stockValue:stockValue,cashLog:cashLog,save:save,go:go,render:render,enterEmp:enterEmp,exitEmp:exitEmp,role:function(){return role}};
})();
