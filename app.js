const $=id=>document.getElementById(id),esc=v=>String(v??'').replace(/[&<>"']/g,x=>'&#'+x.charCodeAt(0)+';'),names={meta:'Meta Ads',tiktok:'TikTok Ads',google:'Google Ads',chatgpt:'ChatGPT Ads · planning only'}
let token='',me,state,page='Ads',pending
const field=(key,title,type='text',value='',required=true)=>'<label>'+title+'<input autocomplete="off" name="'+key+'" type="'+type+'" value="'+esc(value)+'" '+(required?'required':'')+'></label>'
const area=(k,l)=>'<label>'+l+'<textarea required name="'+k+'"></textarea></label>'
const select=(k,l,opts)=>'<label>'+l+'<select name="'+k+'" id="s'+k+'" required><option value="">Select…</option>'+Object.entries(opts).map(([v,t])=>'<option value="'+esc(v)+'">'+esc(t)+'</option>').join('')+'</select></label>'
const btn=(title,act,id='')=>'<button data-act="'+act+'" data-id="'+esc(id)+'">'+esc(title)+'</button>'
const form=(id,title,fields,submit)=>'<form id="'+id+'"><h2>'+title+'</h2>'+fields+'<button>'+submit+'</button></form>'
const grid=s=>'<div class="grid">'+s+'</div>'
const table=(heads,rows)=>'<div class="table"><table><tr>'+heads.map(h=>'<th>'+h+'</th>').join('')+'</tr>'+rows.map(r=>'<tr>'+r.map(x=>'<td>'+esc(x??'—')+'</td>').join('')+'</tr>').join('')+'</table></div>'
function error(e){$('message').textContent=e.message;window.scrollTo(0,0)}
async function api(route,data){
 const headers=token?{Authorization:'Bearer '+token}:{}
 const r=await fetch(window.API_ORIGIN+'/api/'+route,{headers:{...headers,'Content-Type':'application/json'},method:data?'POST':'GET',body:data?JSON.stringify(data):undefined,redirect:'error'})
 const o=await r.json();if(!r.ok){if(r.status===401){token='';login()}throw Error(o.error)}if(route==='login')token=o.token;return o
}
function login(){me=null;state=null;$('who').textContent=$('tabs').textContent=$('output').textContent='';$('view').innerHTML=form('login','Team sign in',field('email','Email','email')+field('password','Password','password'),'Sign in')}
async function load(p=page){
 me=await api('me');state=await api('state');page=p
 $('who').textContent=me.email+' · '+me.role
 const admin=me.role==='admin'
 const pages=['Ads',...(me.role==='analyst'?[]:['New ad']),'Reports','Connections','Activity',...(admin?['Team']:[]),'Password']
 $('tabs').innerHTML=pages.map(x=>btn(x,'tab',x).replace('<button',x===p?'<button class="active"':'<button')).join('')+btn('Refresh','tab',p)+btn('Sign out','logout')
 $('message').textContent=$('output').textContent=''
 const conns=Object.fromEntries(state.connections.map(c=>[c.id,c.name+' · '+names[c.platform]+' · '+c.account]))
 const v=$('view')
 if(p==='Ads')v.innerHTML='<h2>Shared ads</h2><p>Last requested status only. Check delivery in the provider account. Planned amounts do not change live budgets.</p>'+(state.drafts.map(({id,body:d,author,created})=>{
 const status=d.state||'Draft'
 return '<article><small>'+esc(names[d.platform])+' / '+esc(d.brand)+'</small><h3>'+esc(d.name)+' · '+esc(status)+'</h3>'+esc(conns[d.connection]||'Planning')+' · Planned PHP '+esc(d.budget)+' · '+esc(d.objective)+'<p>'+esc(author)+' · '+esc(created)+'</p><details><summary>Ad details</summary><pre>'+esc(JSON.stringify(d,null,2))+'</pre></details><div class="row">'+(admin&&d.platform!=='chatgpt'&&status!=='Check provider'?btn(status==='Draft'?'Review & create paused':status==='Paused'?'Review activation':'Review pause',status==='Draft'?'create':status==='Paused'?'enable':'pause',id):'')+'</div></article>'
 }).join('')||'<article>No ads yet. An admin can add an account under Connections. Operators can then prepare ads for review.</article>')
 if(p==='Connections'){
 v.innerHTML='<h2>Connected accounts</h2><p>Saved credentials require a successful test. Use advertiser credentials with access only to the intended account.</p>'+state.connections.map(c=>'<article>'+esc(conns[c.id])+' '+btn('Test access','test',c.id)+(admin?(c.platform==='meta'&&c.account==='363813868000665'?' '+btn('Check Facebook Pages','meta-pages',c.id):'')+' '+btn('Replace credentials','rotate',c.id):'')+'</article>').join('')+(admin?form('connections','Add advertiser account',select('platform','Platform',{meta:names.meta,tiktok:names.tiktok,google:names.google})+field('name','Label, e.g. UniPC Main')+field('account','Ad account / advertiser / customer ID')+'<div id="credentials"></div>','Save encrypted credentials'):'')
 if(admin)$('splatform').onchange=()=>{let p=$('splatform').value;$('credentials').innerHTML=(p==='tiktok'?'':field('version','Supported API version including v'))+field('access_token','Access token'+(p==='google'?' (optional with refresh credentials)':''),'password','',p!=='google')+(p==='google'?field('developer_token','Developer token','password')+['client_id','client_secret','refresh_token','login_customer_id'].map(k=>field(k,k.replaceAll('_',' '),'password','',false)).join(''):'')}
 }
 if(p==='New ad'){
 v.innerHTML=form('drafts','New ad',grid(select('platform','Platform',names)+field('brand','Brand','text','UniPC')+field('name','Ad name')+field('objective','Planning objective')+field('budget','Planned PHP amount · reference only','number'))+'<div id="asset"></div>','Save draft')
 $('splatform').onchange=()=>{let p=$('splatform').value;$('asset').innerHTML=p==='chatgpt'?area('copy','Ad brief · no direct submission'):'<p>Uses existing targeting and budget. Verify parent settings before activation.</p>'+select('connection','Advertiser',Object.fromEntries(state.connections.filter(c=>c.platform===p).map(c=>[c.id,conns[c.id]])))+(p==='meta'?'<div id="meta-picker"></div>':'')+field('group',p==='meta'?'Existing ad set ID':'Existing ad group ID')+(p==='meta'?field('creative','Existing Meta creative ID'):field('url','HTTPS landing page','url')+(p==='google'?area('headlines','Three Search headlines · one per line, max 30 each')+area('descriptions','Two descriptions · one per line, max 90 each'):field('identity','Linked TikTok TT_USER identity ID')+field('creative','Video ID')+field('cover','Cover image ID')+area('copy','Ad text · Learn more')));if(p==='meta')metaPicker()}
 }
 if(p==='Reports'){
 const day=n=>new Date(Date.now()+28800000-n*86400000).toISOString().slice(0,10)
 v.innerHTML=form('report','Campaign performance',grid(select('connection','Account',conns)+field('start','Start','date',day(7))+field('end','End','date',day(1))),'Fetch report')+'<p>Latest 20 snapshots · first page only. Spend is in the account currency. Meta actions are shown separately.</p>'+state.reports.map(({body:r})=>'<article><h3>'+esc(r.connection)+' · '+esc(r.start)+' to '+esc(r.end)+'</h3>'+table(['Campaign','Spend','Impressions','Clicks','Conversions / actions'],r.rows.map(x=>[x.name,x.spend,x.impressions,x.clicks,x.actions?JSON.stringify(x.actions):x.conversion]))+'</article>').join('')
 }
 if(p==='Activity')v.innerHTML=table(['UTC','Team member','Action','Details'],state.logs.map(r=>[r.created,r.actor,r.event,r.detail]))
 if(p==='Team')v.innerHTML=form('users','Add team member',field('email','Email','email')+field('password','Initial password · 12+ characters','password')+select('role','Access',{analyst:'Analyst · reports and viewing',operator:'Operator · also draft ads',admin:'Admin · all controls including spend'}),'Create account')+state.users.map(u=>'<article>'+esc(u.email)+' · '+esc(u.role)+' '+(me.email!==u.email?btn('Revoke access','remove',u.email):'')+'</article>').join('')
 if(p==='Password')v.innerHTML=form('password','Change password',field('current','Current password','password')+field('password','New password · 12+ characters','password'),'Save and sign out')
}
function metaPicker(){
 const box=$('meta-picker'),connection=$('sconnection'),f=$('drafts');let rows=[],after=null,generation=0,pageGeneration=0
 box.innerHTML='<h3>Choose an existing Meta ad</h3><p>Load an existing ad to fill both IDs. Meta still validates reuse before creation.</p><div id="meta-page-box" hidden><button type="button" id="meta-page-load">Load Facebook Pages</button><label>Facebook Page<select id="meta-page" disabled><option value="">All pages</option></select></label><p id="meta-page-status" role="status"></p><p>Choose a page to filter existing ads by the creative’s verified Page ID. This does not change an existing ad’s identity.</p></div><button type="button" id="meta-load">Load existing ads</button> <button type="button" id="meta-more" hidden>Load more</button><label>Find an ad among loaded results<input id="meta-filter" placeholder="Search ad, campaign, ad set or branch" disabled></label><label>Existing ad<select id="meta-options" disabled><option value="">Load ads first…</option></select></label><p id="meta-status" role="status"></p>'
 const load=$('meta-load'),more=$('meta-more'),filter=$('meta-filter'),options=$('meta-options'),status=$('meta-status'),pageBox=$('meta-page-box'),pageLoad=$('meta-page-load'),pageSelect=$('meta-page'),pageStatus=$('meta-page-status')
 function clearSelection(){f.elements.group.value=f.elements.creative.value=''}
 function render(){const q=filter.value.trim().toLowerCase(),pageId=pageSelect.value,visible=rows.filter(x=>(!pageId||x.creative.page_id===pageId)&&[x.name,x.adset.name,x.adset.campaign,x.creative.cta,x.adset.destination].join(' ').toLowerCase().includes(q));visible.sort((a,b)=>Number(b.creative.cta==='MESSAGE_PAGE'&&b.adset.destination==='MESSENGER')-Number(a.creative.cta==='MESSAGE_PAGE'&&a.adset.destination==='MESSENGER'));const selected=options.value;options.innerHTML='<option value="">Select an ad…</option>'+visible.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.name+' · '+x.status+' · '+(x.adset.destination||'')+' · '+(x.creative.cta||x.creative.type||'No CTA returned'))+'</option>').join('');if(visible.some(x=>x.id===selected))options.value=selected;else if(selected)clearSelection();options.disabled=!visible.length;const unknown=pageId?rows.filter(x=>!x.creative.page_id).length:0;status.textContent=visible.length+' matching of '+rows.length+' loaded ads'+(after?' · more available':'')+(unknown?' · '+unknown+' with unknown Page identity excluded':'')}
 function resetAds(){generation++;rows=[];after=null;filter.value='';filter.disabled=true;options.disabled=true;options.innerHTML='<option value="">Load ads first…</option>';more.hidden=true;more.disabled=false;load.disabled=!connection.value;status.textContent='';clearSelection()}
 function reset(){pageGeneration++;pageSelect.innerHTML='<option value="">All pages</option>';pageSelect.disabled=true;pageLoad.disabled=false;pageStatus.textContent='';pageBox.hidden=!state.connections.some(c=>c.id===connection.value&&c.platform==='meta'&&c.account==='363813868000665');resetAds()}
 connection.onchange=reset;reset();filter.oninput=render
 pageLoad.onclick=async()=>{const id=connection.value,gen=++pageGeneration;pageLoad.disabled=true;pageSelect.disabled=true;pageStatus.textContent='Loading assigned Facebook Pages…';try{const r=await api('meta-pages',{connection:id});if(gen!==pageGeneration||!box.isConnected)return;if(!r.ok||!r.pages?.length)throw Error(r.message||'No assigned pages returned. Check credentials.');const selected=pageSelect.value;pageSelect.innerHTML='<option value="">All pages</option>'+r.pages.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.name)+'</option>').join('');if(r.pages.some(p=>p.id===selected))pageSelect.value=selected;else if(selected)resetAds();pageSelect.disabled=false;pageStatus.textContent=r.pages.length+' assigned Facebook Pages loaded'+(r.more?' · more available':'')}catch(e){if(gen===pageGeneration&&box.isConnected){pageSelect.innerHTML='<option value="">All pages</option>';resetAds();pageStatus.textContent=e.message}}finally{if(gen===pageGeneration&&box.isConnected)pageLoad.disabled=false}}
 pageSelect.onchange=()=>{resetAds();status.textContent='Click Load existing ads to find ads for the selected page.'}
 options.onchange=()=>{const x=rows.find(r=>r.id===options.value&&(!pageSelect.value||r.creative.page_id===pageSelect.value));if(!x){clearSelection();return}f.elements.group.value=x.adset.id;f.elements.creative.value=x.creative.id;status.textContent='Selected: '+x.name+' · '+(x.adset.campaign||x.adset.name)+' · '+(x.adset.goal||'')+' · '+(x.creative.cta||x.creative.type||'No CTA returned')}
 async function fetchRows(next){const id=connection.value,gen=++generation;if(!id)return;load.disabled=more.disabled=true;if(!next){rows=[];after=null;options.innerHTML='<option value="">Loading…</option>';options.disabled=true;clearSelection()}status.textContent='Loading existing Meta ads…';try{const r=await api('meta-assets',{connection:id,page_identity:!!pageSelect.value,...(next&&after?{after}:{})});if(gen!==generation||!box.isConnected)return;rows=next?[...new Map([...rows,...r.rows].map(x=>[x.id,x])).values()]:r.rows;after=r.after;filter.disabled=!rows.length;more.hidden=!after;render()}catch(e){if(gen===generation&&box.isConnected)status.textContent=e.message}finally{if(gen===generation&&box.isConnected){load.disabled=false;more.disabled=false}}}
 load.onclick=()=>fetchRows(false);more.onclick=()=>fetchRows(true)
}
function result(r){$('output').textContent=JSON.stringify(r,null,2);$('output').scrollIntoView()}
document.onsubmit=async e=>{
 e.preventDefault();const f=e.target,b=Object.fromEntries(new FormData(f)),send=f.querySelector('button:not([type=button])');send.disabled=true
 try{
 let route=f.id,req=b;if(f.dataset.rotate)for(let k of ['name','account','platform'])b[k]=f.elements[k].value
 if(route==='connections'){const {name,platform,...config}=b;req={name,platform,config,id:f.dataset.rotate}}
 const r=await api(route,req)
 if(route==='password'){token='';login();return}
 await load(['drafts','login'].includes(route)?'Ads':page)
 if(route==='report'&&!r.ok)result(r);else $('message').textContent=route==='login'?'':route==='connections'?'Saved. Test access before using this account.':'Saved successfully.'
 }catch(e){error(e)}finally{send.disabled=false}
}
document.onclick=async e=>{
 const el=e.target,act=el.dataset.act,id=el.dataset.id
 if(!act)return
 el.disabled=true
 try{
 if(act==='tab')await load(id)
 if(act==='logout'){await api('logout',{});location.reload()}
 if(act==='test')result(await api('test',{connection:id}))
 if(act==='meta-pages')result(await api('meta-pages',{connection:id}))
 if(act==='rotate'){let f=$('connections'),c=state.connections.find(c=>c.id===id);f.dataset.rotate=id;f.elements.platform.value=c.platform;$('splatform').onchange();f.elements.name.value=c.name;f.elements.account.value=c.account;for(let k of ['name','account','platform'])f.elements[k].disabled=true;f.querySelector('h2').textContent='Replace credentials for '+c.name;f.scrollIntoView()}
 if(act==='remove'&&confirm('Revoke '+id+' and sign them out?')){await api('remove',{email:id});await load()}
 if(['create','enable','pause'].includes(act)){
 const r=await api('action',{id,action:act});pending={id,action:act,approval:r.digest};$('warning').textContent=act==='enable'?'Enabling may spend the parent budget immediately. Verify targeting, schedule and budget before approving.':'This sends a real '+act+' request to the selected advertiser.';$('review').textContent=JSON.stringify(r.preview,null,2);document.querySelector('dialog').showModal()
 }
 }catch(e){error(e)}finally{el.disabled=false}
}
$('cancel').onclick=()=>document.querySelector('dialog').close()
$('approve').onclick=async()=>{document.querySelector('dialog').close();try{const r=await api('action',pending);await load();result(r)}catch(e){await load();error(e)}}
login()
