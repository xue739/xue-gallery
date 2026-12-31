import {navigationHTML,localDate,localMonth} from './bench-schema.mjs'
import {activatePets} from './pets.js'
import {room} from './rooms.js'
const $=s=>document.querySelector(s)
export const names={video:'智能影像',slides:'演示设计',apps:'应用开发'}
export const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
export const dialog=$('#dialog')
export function popup(text,css='letter'){
 dialog.className=css
 dialog.innerHTML='<button class="close" aria-label="关闭" autofocus>×</button>'+text
 dialog.querySelector('.close').onclick=()=>dialog.close()
 if(!dialog.open)dialog.showModal()
}
dialog.addEventListener('click',e=>{if(e.target===dialog && !dialog.matches(':hover'))dialog.close()})
dialog.onclose=()=>{dialog.replaceChildren();dialog.className=''}
const [type,slug]=[]
const preview=new URLSearchParams(location.search).get('preview')==='1'
const main=$('main')
let works=[],profile={}
const byType=t=>works.filter(w=>w.type===t)
const featured=t=>byType(t).find(w=>w.featured)||byType(t)[0]
const menu=$('#list')
const catalog=$('#catalog')
function setMenu(open){menu.hidden=!open;catalog.setAttribute('aria-expanded',open)}
catalog.onclick=()=>setMenu(menu.hidden)
document.addEventListener('click',e=>{if(!catalog.contains(e.target)&&!menu.contains(e.target))setMenu(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){setMenu(false);catalog.focus()}})
$('#about').onclick=()=>popup(`<img class="portrait-seal" alt="赵雪" src="/xue-gallery/workbench/art/flower.webp"><h2>你好，我是赵雪。</h2><p>${esc(profile.about||'我在这里收藏影像、演示设计和自己开发的小工具。')}</p><button class="ink" id="write">联系我 ↗</button>`,'letter bio')
$('#contact').onclick=()=>popup(`<img class="specimen" src="/xue-gallery/workbench/art/flower.webp" alt=""><h2>联系我</h2>${profile.email?`<p>来信请寄至</p><a class="ink" href="mailto:${esc(profile.email)}">${esc(profile.email)} ↗</a>`:''}<p><a class="ink" href="https://github.com/xue739" target="_blank" rel="noopener">访问我的代码主页 ↗</a></p>`)
dialog.addEventListener('click',e=>{if(e.target.id==='write')$('#contact').click()})
function homeCollection(){
 const section=document.querySelector('#selected-works')
 if(!section)return
 const selected=works.filter(work=>work.published && work.featured)
 section.hidden=!selected.length
 section.innerHTML='<div class="collection-heading"><h2>精选作品</h2><button class="ink" id="open-all">查看全部作品 →</button></div><ul>'+selected.map(work=>{
  const cover=work.pages?.[0]?.thumb || work.cover
  return '<li><a href="/xue-gallery/'+work.type+'/'+work.slug+'">'+(cover?'<img loading="lazy" alt="" src="'+esc(cover)+'">':'')+'<div><small>'+esc(names[work.type])+' · '+esc(work.category)+'</small><h3>'+esc(work.title)+'</h3><p>'+esc(work.summary)+'</p></div><span aria-hidden="true">↗</span></a></li>'
 }).join('')+'</ul>'
 section.querySelector('#open-all').onclick=openDirectory
}
async function updateOverview(){
 const board=$('#benchOverview')
 if(!board)return
 try{
  const keys=['tasks','learning','info','health','finance','accounts','world']
  const lists={}
  for(const key of keys){
   const response=await fetch('/api/admin/desk/'+key,{cache:'no-store'})
   if(!response.ok){board.hidden=true;return}
   lists[key]=await response.json()
  }
  const today=localDate(), month=localMonth()
  const weekday=new Date(today+'T12:00:00').getDay()||7
  const monday=new Date(today+'T12:00:00');monday.setDate(monday.getDate()-weekday+1)
  const sunday=new Date(monday);sunday.setDate(monday.getDate()+6)
  const weekStart=localDate(monday), weekEnd=localDate(sunday)
  const openTasks=lists.tasks.filter(t=>t.state!=='已完成')
  const todayOpen=openTasks.filter(t=>t.date===today||t.date<today)
  const weekOpen=openTasks.filter(t=>t.date>=weekStart&&t.date<=weekEnd)
  const school=lists.learning.filter(t=>t.kind==='学校事务'&&t.state!=='完成')
  const reading=lists.learning.filter(t=>t.kind==='读书'&&t.state==='在读')
  const monthMoney=lists.finance.filter(t=>t.date.startsWith(month))
  const income=monthMoney.filter(t=>t.kind==='收入').reduce((s,t)=>s+Math.round(Number(t.amount)*100),0)
  const expense=monthMoney.filter(t=>t.kind==='支出').reduce((s,t)=>s+Math.round(Number(t.amount)*100),0)
  const latestHealth=[...lists.health].sort((a,b)=>(b.date||'').localeCompare(a.date||''))[0]
  const money=cents=>(cents/100).toFixed(2)
  const item=(href,text)=>'<li><a href="'+href+'">'+esc(text)+'</a></li>'
  board.hidden=false
  board.innerHTML='<h2>今日近况</h2><div class="stat-row"><div><span>今日未完成</span><strong>'+todayOpen.length+'</strong></div><div><span>本周待办</span><strong>'+weekOpen.length+'</strong></div><div><span>学校未完成</span><strong>'+school.length+'</strong></div><div><span>本月结余</span><strong>¥'+money(income-expense)+'</strong></div></div><div class="board"><article><h3>待办</h3><ul>'+(todayOpen.slice(0,5).map(t=>item('/xue-gallery/workbench/desk/tasks',(t.date<today?'逾期 · ':'')+t.title)).join('')||'<li>今天没有未完成的安排。</li>')+'</ul></article><article><h3>学习</h3><ul>'+(school.slice(0,3).map(t=>item('/xue-gallery/workbench/desk/learning?tab=学校事务',t.title+(t.due?' · 截止 '+t.due:''))).join('')||'<li>没有未完成的学校事务。</li>')+(reading.slice(0,2).map(t=>item('/xue-gallery/workbench/desk/learning?tab=读书','在读 · '+t.title)).join(''))+'</ul></article><article><h3>生活记录</h3><ul>'+item('/xue-gallery/workbench/desk/health',latestHealth?('最近健康 '+latestHealth.date+(latestHealth.mood?' · '+latestHealth.mood:'')):'还没有健康记录')+item('/xue-gallery/workbench/desk/finance','本月收入 ¥'+money(income)+' · 支出 ¥'+money(expense))+item('/xue-gallery/workbench/desk/info','资料 '+lists.info.length+' 条')+item('/xue-gallery/workbench/desk/world','手记 '+lists.world.length+' 条')+item('/xue-gallery/workbench/desk/accounts','账号备忘 '+lists.accounts.length+' 个')+'</ul></article></div><div class="tools"><a class="ink" href="/xue-gallery/workbench/desk/learning?new=1">记一条学习</a><a class="ink" href="/xue-gallery/workbench/desk/finance">记一笔收支</a><a class="ink" href="/xue-gallery/workbench/desk/health">记今日健康</a><button class="ink" type="button" id="exportBench">导出工作台记录</button></div>'
  board.querySelector('#exportBench').onclick=async()=>{
   try{
    const response=await fetch('/api/admin/desk-backup',{cache:'no-store'})
    if(!response.ok)throw Error()
    const blob=new Blob([JSON.stringify(await response.json(),null,2)],{type:'application/json'})
    const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download='工作台备份-'+today+'.json';link.click();URL.revokeObjectURL(link.href)
   }catch{alert('导出失败，请确认工作台服务仍在运行。')}
  }
 }catch{board.hidden=true}
}
function homepage(){
 document.body.className='welcome bench-home'
 main.after(document.querySelector('body>header'))
 const now=new Date()
 const month=now.getMonth()+1, year=now.getFullYear()
 const date=new Intl.DateTimeFormat('zh-CN',{month:'long',day:'numeric',weekday:'long'}).format(now)
 const offset=new Date(year,month-1,1).getDay()
 const days=new Date(year,month,0).getDate()
 const calendar=Array.from({length:offset+days},(_,i)=>i<offset?'<i></i>':'<i'+(i-offset+1===now.getDate()?' class="today"':'')+'>'+(i-offset+1)+'</i>').join('')
 const door=(type,cls)=>`<a data-room="${type}" class="book-link ${cls}" href="/xue-gallery/${type}"><span class="tag">${names[type]} <b>↗</b></span></a>`
 main.innerHTML=`<div class="bench-shell">${navigationHTML('')}<div class="scene study" id="room">
 <div class="mobile-title" aria-hidden="true">我的工作台<small>${date}</small></div><div class="study-window"></div><div class="study-rug"></div>
 <div class="study-desk">
 <h1 class="visually-hidden">赵雪的工作台</h1><time class="study-date">${date}</time>
 <div class="study-book"><h2>今日待办</h2><div id="today-tasks"></div></div>
 <a href="/xue-gallery/workbench/desk/tasks?view=schedule" class="study-calendar" aria-label="${year}年${month}月"><strong>${month} 月</strong><div>${[...'日一二三四五六'].map(d=>'<i>'+d+'</i>').join('')}${calendar}</div></a>
 <div class="desk-actions"><a href="/xue-gallery/workbench/desk/tasks?new=1">＋ 新增任务</a><a href="/xue-gallery/workbench/desk/tasks?view=schedule">查看日程</a></div>
 </div>
 <a class="wall-photo" id="wallPhoto" href="/xue-gallery/workbench/photos"><span class="frame"><img id="wallCover" src="/xue-gallery/workbench/art/flower.webp" alt=""></span><span class="plaque">我的相册</span></a>
 <a class="asset-door" href="/xue-gallery/workbench/library"><span aria-hidden="true">❧</span>资产管理 <b>↗</b></a><button class="floor" id="floor" aria-label="点击地毯召唤狗狗"></button>
 ${[['gold','金毛','golden','汪！'],['shiba','白柴','shiba','汪呜～']].map(([id,name,file,voice])=>`<button class="pet ${id}" id="${id}" aria-label="摸摸${name}"><span class="shadow"></span><img alt="" src="/xue-gallery/workbench/assets/study/${file}-run.gif"><span class="speech">${voice}</span></button>`).join('')}
 </div></div><div class="study-tools"><a href="/xue-gallery/workbench/photos" class="mobile-album">我的相册 ↗</a><a href="/xue-gallery/workbench/library" class="mobile-album">资产管理 ↗</a><span>点击地毯召唤</span><button id="both" aria-pressed="true">两只狗狗</button><button id="onlyGold">金毛</button><button id="onlyShiba">白柴</button><button id="pause">暂停活动</button></div><section class="bench-overview" id="benchOverview" hidden></section><nav class="home-doors" aria-label="作品展厅">${door('video','projector')}${door('slides','album')}${door('apps','laptop')}</nav><section class="home-collection" id="selected-works" hidden></section>`
 const scene=$('.scene')
 const notebook=$('#today-tasks')
 function quickLinks(){
   notebook.innerHTML='<a href="/xue-gallery/workbench/desk/tasks?new=1">□　添加任务</a><a href="/xue-gallery/workbench/desk/tasks?view=schedule">□　安排日程</a><a href="/xue-gallery/workbench/desk/world">□　去小岛看看</a>'
 }
 async function updateTasks(){
   try{
     const response=await fetch('/api/admin/desk/tasks',{cache:'no-store'})
     if(!response.ok){quickLinks();return}
     const today=localDate()
     const todays=(await response.json()).filter(t=>t.date===today||(t.date<today&&t.state!=='已完成')).sort((a,b)=>(a.state==='已完成')-(b.state==='已完成')||a.date.localeCompare(b.date)||a.time.localeCompare(b.time))
     if(!todays.length){quickLinks();return}
     notebook.replaceChildren()
     for(const t of todays){
       const label=document.createElement('label'),box=document.createElement('input')
       box.type='checkbox';box.checked=t.state==='已完成'
       box.onchange=async()=>{
         box.disabled=true
         try{
           const result=await fetch('/api/admin/desk/tasks/'+t.id,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({state:box.checked?'已完成':'待完成',version:t.version})})
           if(!result.ok)throw Error()
         }catch{alert('未能更新任务，请重新打开任务管理。')}
         await updateTasks()
       }
       label.append(box,(t.date<today?'逾期 · ':'')+t.title);notebook.append(label)
     }
   }catch{quickLinks()}
 }
 quickLinks();updateTasks();updateOverview()
 addEventListener('pageshow',e=>{if(e.persisted){updateTasks();updateOverview()}})
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){updateTasks();updateOverview()}})
 activatePets()
 async function updateWall(){
   const photo=$('#wallCover')
   photo.src='/xue-gallery/workbench/art/flower.webp'
   try{
     const {wall}=await (await fetch('/api/wall',{cache:'no-store'})).json()
     if(wall) photo.src='/xue-gallery/workbench/assets/rooms/bloom.webp'
   }catch{}
 }
 updateWall()
 addEventListener('pageshow',event=>{if(event.persisted)updateWall()})
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)updateWall()})
 for(const el of main.querySelectorAll('[data-room]'))el.onclick=e=>{
  if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||matchMedia('(prefers-reduced-motion:reduce)').matches)return
  e.preventDefault()
  scene.style.transformOrigin= (el.offsetLeft+el.offsetWidth/2)+'px '+(el.offsetTop+el.offsetHeight/2)+'px'
  scene.classList.add('enter')
  setTimeout(()=>location.assign(el.href),360)
 }
 addEventListener('pageshow',()=>scene.classList.remove('enter'))
}
function openDirectory(){
 setMenu(false)
 popup(`<h2 id="directory-heading">作品总目</h2>
 <div class="directory-search"><input type="search" aria-label="查找作品" placeholder="查找作品名称、分类或关键词"><select aria-label="作品板块"><option value="">全部板块</option>${Object.entries(names).map(([key,name])=>`<option value="${key}">${name}</option>`).join('')}</select></div>
 <p class="directory-count" role="status"></p><ol class="directory-entries"></ol>`,'letter directory')
 dialog.setAttribute('aria-labelledby','directory-heading')
 const search=dialog.querySelector('input'), section=dialog.querySelector('select')
 const entries=dialog.querySelector('ol')
 function update(){
  const terms=search.value.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean)
  const matches=works.filter(work=>{
   const searchable=[work.title,work.category,names[work.type],work.summary].join(' ').toLocaleLowerCase()
   return work.published && (!section.value||work.type===section.value) && terms.every(term=>searchable.includes(term))
  })
  dialog.querySelector('.directory-count').textContent=matches.length?'共 '+matches.length+' 件作品':'没有找到作品，试试其他关键词或板块。'
  entries.innerHTML=matches.map(work=>`<li><a href="/xue-gallery/${work.type}/${work.slug}"><strong>${esc(work.title)}</strong><small>${esc(work.category||names[work.type])}</small><span aria-hidden="true">↗</span></a></li>`).join('')
  entries.scrollTop=0
 }
 search.oninput=section.onchange=update
 update()
 search.focus()
 dialog.addEventListener('close',()=>{dialog.removeAttribute('aria-labelledby');catalog.focus()},{once:true})
}
function addWorkPreview(door,work){
 const source=work.type==='slides'?(work.pages[0]?.thumb||work.cover):work.cover
 if(!source)return
 const show=()=>{
  if(door.querySelector('.object-preview'))return
  const picture=document.createElement('img')
  picture.className='object-preview'
  picture.alt=''
  picture.draggable=false
  picture.src=source
  picture.onload=()=>picture.classList.add('ready')
  door.querySelector('.tag').before(picture)
 }
 door.addEventListener('pointerenter',show,{once:true})
 door.addEventListener('focus',show,{once:true})
}

function index(){
 menu.innerHTML=Object.entries(names).map(([t,n])=>`<a href="/xue-gallery/${t}">${n} <span>→</span></a>`).join('')+
 (works.some(w=>w.featured)?'<hr><small>精选作品</small>'+works.filter(w=>w.featured).map(w=>`<a class="featured" href="/xue-gallery/${w.type}/${w.slug}">${esc(w.title)} ↗</a>`).join(''):'')
 const directoryButton=document.createElement('button')
 directoryButton.className='directory-open'
 directoryButton.textContent='查找全部作品　⌕'
 directoryButton.onclick=openDirectory
 menu.append(directoryButton)
 for(const el of main.querySelectorAll('[data-room]')){
  const w=featured(el.dataset.room)
  if(w){addWorkPreview(el,w);el.title=w.title;el.href='/xue-gallery/'+w.type+'?work='+w.slug}
 }
}
if(!type)homepage()
index()
async function init(){
 const response=await fetch(preview?'/api/admin/works':'/api/works',{cache:'no-store'})
 if(!response.ok){
 if(preview&&response.status===401){location.replace('/admin');return}
 throw Error('作品目录暂时无法读取。')
 }
 const data=await response.json()
 works=data.works;profile=data.profile
 homeCollection()
 index()
 if(type==='portfolio'){
   document.body.className='portfolio-page'
   let catalog=works
   try{
    const admin=await fetch('/api/admin/works',{cache:'no-store'})
    if(admin.ok)catalog=(await admin.json()).works
   }catch{}
   const {showPortfolio}=await import('./portfolio.js')
   showPortfolio(main,catalog,{names,esc,navigationHTML})
 }else if(type)room(type,slug,byType(type),preview)
}
init().catch(err=>{console.error(err);if(type)main.innerHTML='<div class="missing">作品目录暂时无法读取。<br><a href="/xue-gallery/workbench/">返回创作室</a></div>'})
