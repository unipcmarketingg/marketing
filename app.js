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
 const pages=['Ads',...(me.role==='analyst'?[]:['New ad','New campaign']),'Reports','Connections','Activity',...(admin?['Team']:[]),'Password']
 $('tabs').innerHTML=pages.map(x=>btn(x,'tab',x).replace('<button',x===p?'<button class="active"':'<button')).join('')+btn('Refresh','tab',p)+btn('Sign out','logout')
 $('message').textContent=$('output').textContent=''
 const conns=Object.fromEntries(state.connections.map(c=>[c.id,c.name+' · '+names[c.platform]+' · '+c.account]))
 const v=$('view')
 if(p==='Ads')v.innerHTML='<h2>Shared ads</h2><p>Last requested status only. Check delivery in the provider account. Planned amounts do not change live budgets.</p>'+(state.drafts.map(({id,body:d,author,created})=>{
 const status=d.state||'Draft'
 if(d.kind==='campaign_plan')return '<article><small>Meta Ads / Campaign plan</small><h3>'+esc(d.name)+' · Campaign draft</h3><p>'+esc(d.branches.length)+' branches · Planned daily PHP '+esc(d.budget)+' · '+esc(d.performance_goal)+'</p><details><summary>Campaign details</summary><pre>'+esc(JSON.stringify(d,null,2))+'</pre></details></article>'
 return '<article><small>'+esc(names[d.platform])+' / '+esc(d.brand)+'</small><h3>'+esc(d.name)+' · '+esc(status)+'</h3>'+esc(conns[d.connection]||'Planning')+' · Planned PHP '+esc(d.budget)+' · '+esc(d.objective)+'<p>'+esc(author)+' · '+esc(created)+'</p><details><summary>Ad details</summary><pre>'+esc(JSON.stringify(d,null,2))+'</pre></details><div class="row">'+(admin&&d.platform!=='chatgpt'&&status!=='Check provider'?btn(status==='Draft'?'Review & create paused':status==='Paused'?'Review activation':'Review pause',status==='Draft'?'create':status==='Paused'?'enable':'pause',id):'')+'</div></article>'
 }).join('')||'<article>No ads yet. An admin can add an account under Connections. Operators can then prepare ads for review.</article>')
 if(p==='Connections'){
 v.innerHTML='<h2>Connected accounts</h2><p>Saved credentials require a successful test. Use advertiser credentials with access only to the intended account.</p>'+state.connections.map(c=>'<article>'+esc(conns[c.id])+' '+btn('Test access','test',c.id)+(admin?(c.platform==='meta'&&c.account==='363813868000665'?' '+btn('Check Facebook Pages','meta-pages',c.id):'')+' '+btn('Replace credentials','rotate',c.id):'')+'</article>').join('')+(admin?form('connections','Add advertiser account',select('platform','Platform',{meta:names.meta,tiktok:names.tiktok,google:names.google})+field('name','Label, e.g. UniPC Main')+field('account','Ad account / advertiser / customer ID')+'<div id="credentials"></div>','Save encrypted credentials'):'')
 if(admin)$('splatform').onchange=()=>{let p=$('splatform').value;$('credentials').innerHTML=(p==='tiktok'?'':field('version','Supported API version including v'))+field('access_token','Access token'+(p==='google'?' (optional with refresh credentials)':''),'password','',p!=='google')+(p==='google'?field('developer_token','Developer token','password')+['client_id','client_secret','refresh_token','login_customer_id'].map(k=>field(k,k.replaceAll('_',' '),'password','',false)).join(''):'')}
 }
 if(p==='New campaign')campaignBuilder(conns)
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
function campaignBuilder(conns){
 const v=$('view'),countries=state.connections.filter(c=>c.platform==='meta'&&c.account==='363813868000665');
 const clock=(prefix,date)=>'<div class="grid">'+field(prefix+'date',prefix==='start'?'Start date':'End date','date',date.slice(0,10),false)+select(prefix+'hour','Hour',Object.fromEntries(Array.from({length:12},(_,i)=>[i+1,i+1])))+field(prefix+'minute','Minute (00–59)','number',date.slice(14,16),false)+select(prefix+'period','AM / PM',{AM:'AM',PM:'PM'})+'</div>';
 const today=new Date(Date.now()+28800000).toISOString().slice(0,16),tomorrow=new Date(Date.now()+115200000).toISOString().slice(0,16);
 v.innerHTML='<form id="campaign-plan"><h2>New campaign</h2><p>Build one shared campaign with separate branch ad sets. Draft only — no Meta campaign or budget is created in this release.</p>'+select('connection','Advertiser',Object.fromEntries(countries.map(c=>[c.id,conns[c.id]])))+grid(field('name','Campaign name')+'<label>Objective<select name="objective"><option>Engagement</option></select></label>')+'<p><strong>Messaging apps · Messenger</strong> · Maximize number of conversations</p><h3>Schedule (Philippine Time)</h3>'+clock('start',today)+'<label><input type="checkbox" id="plan-end" style="width:auto;display:inline"> Set end date and time (optional)</label><div id="plan-end-fields" hidden>'+clock('end',tomorrow)+'</div><h3>Facebook Pages</h3><div class="row"><button type="button" id="plan-load">Load assigned Pages</button><button type="button" id="plan-all" disabled>Select all local branches</button><button type="button" id="plan-none" disabled>Deselect all</button></div><p id="plan-pages-status"></p><div id="plan-pages" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:8px"></div><h3>Branch ad sets</h3><p>Store addresses are preset. Confirm each local store pin once; your last saved pin is reused. UniPC Main uses nationwide Philippines coverage, separately. Radius must not overlap another selected branch. Amounts are planned daily ad set budgets, not live budgets.</p><div id="plan-branches"></div><p id="plan-summary"></p><h3>Ad creative</h3>'+select('creative_mode','Creative distribution',{branch_media:'Create unpublished ads per branch (original media)',main_post:'Use existing Main Page post (Main Page identity)',existing_ad:'Existing creative ID (subject to Page identity)'})+field('source','HTTPS original media or post URL / existing creative ID')+field('caption','Primary text (optional)','text','',false)+'<p>For branch media, provide authorized original media, not a different Page’s post identity. Creative retrieval/upload will need Meta validation before publication.</p><h3>Conversations · WC</h3><article><strong>Greeting</strong><p>Hi Uni! Please let us know how we can help you.</p><strong>Questions and responses</strong><p>1. Where are you located?</p><small>Personalized questions: Off</small></article><button id="plan-save" type="submit">Save campaign draft</button></form>';
 const f=$('campaign-plan'),conn=f.elements.connection,groups=$('plan-branches'),summary=$('plan-summary'),selected=new Map();let pages=[],generation=0;
 if(countries.length===1)conn.value=countries[0].id;
 for(const [prefix,date] of [['start',today],['end',tomorrow]]){const h=Number(date.slice(11,13));f.elements[prefix+'hour'].value=h%12||12;f.elements[prefix+'period'].value=h<12?'AM':'PM';f.elements[prefix+'minute'].min=0;f.elements[prefix+'minute'].max=59;f.elements[prefix+'minute'].step=1}
 f.elements.creative_mode.value='branch_media';$('plan-end').onchange=()=>$('plan-end-fields').hidden=!$('plan-end').checked;
 const centers={'111545247111411':['UniPC Main',14.63,121.03],'108109961657841':['Guiguinto, Bulacan',14.83,120.88],'191771657355670':['Dasmariñas, Cavite',14.30,120.96],'100762776170181':['Cebu City',10.31,123.90],'155254141012837':['Santa Rosa, Laguna',14.31,121.11],'169787119552486':['Naga City',13.62,123.19],'440568795817099':['North Caloocan',14.74,121.04],'184453824757896':['Cabanatuan, Nueva Ecija',15.49,120.97],'101250692291973':['Angeles City, Pampanga',15.15,120.59],'677217965464364':['Kamuning, Quezon City',14.63,121.04]};
 const nationwideId='111545247111411',addresses={'111545247111411':'Philippines','677217965464364':'1A Forab Bldg. Kamuning Road, Quezon City','108109961657841':'Bulacan Gold Commercial Complex KM 33 Mac Arthur Hiway, Brgy Tuktukan Guiguinto, Bulacan','101250692291973':'752 Velvet Building McArthur Hi-Way Balibago, Angeles Pampanga','191771657355670':'Veluz Building, KM 28 Emilio Aguinaldo Hwy, Salitran 2, Dasmariñas, Cavite','169787119552486':'Teresita Lee Building, Ninoy and Cory Aquino Ave., M. Triangulo, Naga, Camarines Sur','100762776170181':'CPILS T. Padilla, M.J. Cuenco, Cebu City, Philippines','184453824757896':'Gonzales Bldg., 377 Diversion Road Maharlika Highway, Cabanatuan City Nueva Ecija','155254141012837':'Carvajal Commercial Bldg. 2, National Hi-way, Balibago, Sta. Rosa, Laguna','440568795817099':'46 Cañero Subdivision, Caloocan, 1400 Metro Manila'};
 function getDefault(id){for(const record of state.drafts||[]){if(record.body.kind!=='campaign_plan'||record.body.connection!==conn.value)continue;for(const branch of record.body.branches||[])if(branch.page_id===id&&branch.store_pin_confirmed===true&&Number.isFinite(branch.lat)&&Number.isFinite(branch.lon))return branch}return null}
 const val=x=>x===''?null:Number(x),rad=x=>x*Math.PI/180;
 function distances(a,b){let h=Math.sin(rad(b.lat-a.lat)/2)**2+Math.cos(rad(a.lat))*Math.cos(rad(b.lat))*Math.sin(rad(b.lon-a.lon)/2)**2;return 6371*2*Math.asin(Math.sqrt(Math.min(1,h)))}
 function update(){const rows=[...selected.values()],bad=[];for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++){const a=rows[i],b=rows[j];if([a.lat,a.lon,b.lat,b.lon,a.radius_km,b.radius_km].every(Number.isFinite)&&distances(a,b)<a.radius_km+b.radius_km)bad.push(a.page_name+' / '+b.page_name)}
 summary.textContent=rows.length+' branches · Planned daily total: ₱'+rows.reduce((n,x)=>n+(x.daily_php||0),0).toLocaleString('en-PH')+(bad.length?' · OVERLAP: '+bad.join('; '):' · '+(rows.every(x=>x.page_id===nationwideId||Number.isFinite(x.lat)&&Number.isFinite(x.lon))?'No geometric radius overlap detected.':'Confirm all map pins.'));summary.style.color=bad.length?'#aa361f':'';return bad}
 const locationCache=new Map();let lastLocationSearch=0;
 function map(box,row){let z=11,center=centers[row.page_id]||['Philippines',12.8,122],lat=row.lat??center[1],lon=row.lon??center[2];
 box.innerHTML='<label>Search location<input data-location-query placeholder="City, street or store name" autocomplete="off" value="'+esc(row.location)+'"></label><button type="button" data-location-search>Search</button><small> Search powered by OpenStreetMap. Use public store locations only.</small><div data-location-results role="status" style="margin:10px 0"></div><div class="row"><button type="button" data-zoom="-1">−</button><button type="button" data-zoom="1">+</button><small>Click map to set store pin · map tiles © <a target="_blank" rel="noopener" href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a></small></div><div style="height:300px;position:relative;overflow:hidden;background:#dce8e7;cursor:crosshair" data-map></div>';
 const surface=box.querySelector('[data-map]'),project=(a,o)=>{let n=256*2**z;return [(o+180)/360*n,(1-Math.asinh(Math.tan(rad(Math.max(-85,Math.min(85,a)))))/Math.PI)/2*n]};
 function paint(){const w=surface.clientWidth,h=surface.clientHeight,[x,y]=project(lat,lon),l=x-w/2,t=y-h/2,n=2**z;surface.replaceChildren();for(let i=Math.floor(l/256);i<=Math.floor((l+w)/256);i++)for(let j=Math.floor(t/256);j<=Math.floor((t+h)/256);j++){if(j<0||j>=n)continue;const img=document.createElement('img');img.alt='';img.src='https://tile.openstreetmap.org/'+z+'/'+((i%n+n)%n)+'/'+j+'.png';img.style.cssText='position:absolute;width:256px;height:256px;left:'+(i*256-l)+'px;top:'+(j*256-t)+'px;pointer-events:none';surface.append(img)}if(Number.isFinite(row.lat)&&Number.isFinite(row.lon)){const [px,py]=project(row.lat,row.lon),r=Math.min(3000,Math.max(0,row.radius_km)*1000/(156543.03392*Math.cos(rad(row.lat))/2**z));const circle=document.createElement('div');circle.style.cssText='position:absolute;border:2px solid #116660;background:#11666035;border-radius:50%;pointer-events:none;width:'+2*r+'px;height:'+2*r+'px;left:'+(px-l-r)+'px;top:'+(py-t-r)+'px';surface.append(circle);const dot=document.createElement('div');dot.style.cssText='position:absolute;background:#116660;border:2px solid white;border-radius:100%;width:14px;height:14px;left:'+(px-l-7)+'px;top:'+(py-t-7)+'px;pointer-events:none';surface.append(dot)}}
 box.querySelectorAll('[data-zoom]').forEach(b=>b.onclick=()=>{z=Math.max(5,Math.min(18,z+Number(b.dataset.zoom)));paint()});
 const searchInput=box.querySelector('[data-location-query]'),searchButton=box.querySelector('[data-location-search]'),searchResults=box.querySelector('[data-location-results]');
 function setPin(a,o,label){
  row.lat=Math.round(a*1e6)/1e6;row.lon=Math.round(o*1e6)/1e6;lat=row.lat;lon=row.lon;
  const card=box.closest('article');
  row.store_pin_confirmed=true;
  card.querySelector('[data-pin-status]').textContent='Store location selected';card.querySelector('[data-open]').textContent='Change store location';paint();update()
 }
 searchButton.onclick=async()=>{
  const q=searchInput.value.trim();searchResults.replaceChildren();if(q.length<3){searchResults.textContent='Enter a city, store name or street address.';return}
  searchButton.disabled=true;searchResults.textContent='Searching…';
  try{
   const key=q.toLowerCase();let items=locationCache.get(key);
   if(!items){
    if(Date.now()-lastLocationSearch<1200)throw Error('Please wait a moment before searching again.');
    lastLocationSearch=Date.now();
    const endpoint='https://nominatim.openstreetmap.org/search?'+new URLSearchParams({q:q.slice(0,180),format:'jsonv2',countrycodes:'ph',limit:'5','accept-language':'en'});
    const response=await fetch(endpoint,{credentials:'omit',headers:{Accept:'application/json'},signal:AbortSignal.timeout(12000)});
    if(!response.ok)throw Error('Location search is temporarily unavailable. You can still choose the pin on the map.');
    const data=await response.json();
    items=Array.isArray(data)?data.map(x=>({label:String(x.display_name||'').slice(0,300),lat:Number(x.lat),lon:Number(x.lon)})).filter(x=>x.label&&Number.isFinite(x.lat)&&Math.abs(x.lat)<=85&&Number.isFinite(x.lon)&&Math.abs(x.lon)<=180):[];
    if(locationCache.size>=40)locationCache.clear();locationCache.set(key,items)
   }
   if(!box.isConnected)return;searchResults.replaceChildren();
   if(!items.length){searchResults.textContent='No matches. Try a barangay, street or city, then refine the pin on the map.';return}
   for(const place of items){
    const option=document.createElement('button');option.type='button';option.textContent=place.label;option.style.cssText='display:block;width:100%;text-align:left;margin:4px 0;background:white;color:#163354';
    option.onclick=()=>{z=13;setPin(place.lat,place.lon,place.label);searchResults.textContent='Location selected. Check the map and click closer to the store if needed.'};searchResults.append(option)
   }
  }catch(e){if(box.isConnected)searchResults.textContent=e.message?.includes('wait a moment')?e.message:'Search unavailable. Try again or set the pin directly on the map.'}finally{searchButton.disabled=false}
 };
 searchInput.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();if(!searchButton.disabled)searchButton.click()}};
 surface.onclick=e=>{const r=surface.getBoundingClientRect(),[x,y]=project(lat,lon),n=256*2**z,px=x+e.clientX-r.left-r.width/2,py=y+e.clientY-r.top-r.height/2;setPin(Math.atan(Math.sinh(Math.PI*(1-2*py/n)))*180/Math.PI,px/n*360-180)};
 paint();if(!row.store_pin_confirmed)searchButton.click();box.refreshMap=()=>{if(Number.isFinite(row.lat)&&Math.abs(row.lat)<=85&&Number.isFinite(row.lon)&&Math.abs(row.lon)<=180){lat=row.lat;lon=row.lon}paint()};
 }
 function render(){groups.replaceChildren();for(const row of selected.values()){
 const card=document.createElement('article');card.innerHTML='<h3>'+esc(row.page_name)+'</h3><div class="grid">'+[['adset_name','Ad set name','text'],['ad_name','Ad name','text'],['daily_php','Daily budget (PHP)','number'],['location','Location / store name','text'],['radius_km','Radius (km)','number'],['creative','Branch creative URL (optional)','text']].filter(([key])=>row.page_id!==nationwideId||!['location','radius_km'].includes(key)).map(([key,label,type])=>'<label>'+label+'<input data-key="'+key+'" type="'+type+'" value="'+esc(row[key]??'')+'" '+(type==='number'?'step="any"':'')+' '+(key==='creative'?'':'required')+'></label>').join('')+'</div>'+(row.page_id===nationwideId?'<p><strong>Target location: Philippines (Nationwide)</strong></p>':'<div class="row"><button type="button" data-open>'+ (Number.isFinite(row.lat)&&Number.isFinite(row.lon)?'Change store location':'Find store on map')+'</button><small data-pin-status role="status">'+(Number.isFinite(row.lat)&&Number.isFinite(row.lon)?'Store location selected':'No store location selected yet')+'</small></div><div data-pin hidden></div>');groups.append(card);
 const pin=card.querySelector('[data-pin]');if(pin)card.querySelector('[data-open]').onclick=()=>{pin.hidden=!pin.hidden;if(!pin.hidden&&!pin.refreshMap)map(pin,row);else if(!pin.hidden)pin.refreshMap()};card.querySelectorAll('[data-key]').forEach(i=>i.oninput=()=>{row[i.dataset.key]=i.type==='number'?val(i.value):i.value;update();if(pin&&!pin.hidden&&['lat','lon','radius_km'].includes(i.dataset.key))pin.refreshMap?.()})
 }update()}
 function choose(p,on){if(on&&!selected.has(p.id)){
 const national=p.id===nationwideId;if((national&&selected.size)||(!national&&selected.has(nationwideId))){alert('UniPC Main covers all Philippines. Deselect the other coverage first.');return false}
 const prev=getDefault(p.id),loc=addresses[p.id]||centers[p.id]?.[0]||p.name,n=f.elements.name.value.trim();
 selected.set(p.id,{page_id:p.id,page_name:p.name,location:loc,lat:national?null:prev?.lat??null,lon:national?null:prev?.lon??null,radius_km:national?null:prev?.radius_km??15,store_pin_confirmed:!!prev&&!national,daily_php:200,adset_name:p.name+(n?' - '+n:''),ad_name:p.name+(n?' - '+n:''),creative:''})
 }else if(!on)selected.delete(p.id);return true}
 function pageList(){$('plan-pages').innerHTML=pages.map(p=>'<label style="margin:0;padding:10px;border:1px solid #d8e0e9;border-radius:7px"><input type="checkbox" style="display:inline;width:auto;margin:0 8px 0 0" data-page="'+esc(p.id)+'" '+(selected.has(p.id)?'checked':'')+'>'+esc(p.name)+'</label>').join('');$('plan-pages').querySelectorAll('[data-page]').forEach(c=>c.onchange=()=>{choose(pages.find(p=>p.id===c.dataset.page),c.checked);pageList();render()});$('plan-all').disabled=$('plan-none').disabled=!pages.length}
 conn.onchange=()=>{generation++;selected.clear();pages=[];pageList();render();$('plan-load').disabled=!conn.value;$('plan-pages-status').textContent=''};
 $('plan-load').onclick=async()=>{const g=++generation,id=conn.value;if(!id)return;$('plan-load').disabled=true;try{const r=await api('meta-pages',{connection:id});if(g!==generation||!f.isConnected)return;if(!r.ok||!r.system_user_verified||!r.pages?.length)throw Error(r.message||'No assigned Pages');pages=r.pages;selected.clear();pageList();render();$('plan-pages-status').textContent=pages.length+' verified assigned Pages loaded'}catch(e){if(g===generation&&f.isConnected)$('plan-pages-status').textContent=e.message}finally{if(g===generation&&f.isConnected)$('plan-load').disabled=false}};
 $('plan-all').onclick=()=>{if(selected.has(nationwideId)){alert('Deselect UniPC Main first.');return}pages.filter(p=>p.id!==nationwideId).forEach(p=>choose(p,true));pageList();render()};$('plan-none').onclick=()=>{selected.clear();pageList();render()};
 function timestamp(k){let h=Number(f.elements[k+'hour'].value),m=Number(f.elements[k+'minute'].value),d=f.elements[k+'date'].value,p=f.elements[k+'period'].value;if(!d||!h||!p||!Number.isInteger(m)||m<0||m>59||f.elements[k+'minute'].value==='')throw Error('Check '+k+' date and time');return d+'T'+String(h%12+(p==='PM'?12:0)).padStart(2,'0')+':'+String(m).padStart(2,'0')}
 f.onsubmit=async e=>{e.preventDefault();e.stopPropagation();const btn=$('plan-save');btn.disabled=true;try{if(!selected.size)throw Error('Select Facebook Pages');if([...selected.values()].some(x=>x.page_id!==nationwideId&&(!Number.isFinite(x.lat)||!Number.isFinite(x.lon))))throw Error('Choose the store location on the map for each selected branch.');if(update().length)throw Error('Adjust overlapping branch radii first');const data=Object.fromEntries(new FormData(f));await api('campaign-plan',{connection:data.connection,name:data.name,objective:data.objective,start:timestamp('start'),end:$('plan-end').checked?timestamp('end'):null,creative_mode:data.creative_mode,source:data.source,caption:data.caption,branches:[...selected.values()]});await load('Ads');$('message').textContent='Campaign draft saved. No Meta campaign created.'}catch(e){error(e)}finally{btn.disabled=false}};
 $('plan-load').disabled=!conn.value;
}

login()
