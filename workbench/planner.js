import {timeline,interval,indexOf,values} from './time-layout.mjs'
import {navigationHTML,localDate} from './bench-schema.mjs'
const $=id=>document.getElementById(id)
const form=$('entryForm'), fields=form.elements, base='/api/admin/desk/tasks'
const scopes=['日安排','周安排','月安排'], states=['未完成','完成一半','已完成']
const views={day:'日',week:'周',month:'月',year:'年'}
const defaultColors=['#87718a','#778051','#aa7954']
const now=new Date(),today=localDate(now),firstYear=now.getFullYear()
const params=new URLSearchParams(location.search)
function parse(s){return new Date(s+'T12:00:00')}
const requested=params.get('date')
let selected=/^\d{4}-\d{2}-\d{2}$/.test(requested)&&localDate(parse(requested))===requested?requested:today
let view=Object.hasOwn(views,params.get('view'))?params.get('view'):'day'
if(params.get('view')==='schedule')view='day'
let weekTrack='计划',tasks=[],editing=null,defaultKind='待办',busy=false
const colors=scopes.map((_,i)=>{try{return localStorage.getItem('planner-color-'+i)||defaultColors[i]}catch{return defaultColors[i]}})
const node=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e}
function btn(text,action,cls){const b=node('button',text,cls);b.type='button';b.onclick=action;return b}
const datePlus=(s,n)=>{const d=parse(s);d.setDate(d.getDate()+n);return localDate(d)}
const monday=s=>datePlus(s,-((parse(s).getDay()+6)%7))
const ym=(y,m,d=1)=>localDate(new Date(y,m,d,12))
const minutes=s=>Number(s.slice(0,2))*60+Number(s.slice(3))
const clock=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')
const sorted=list=>list.slice().sort((a,b)=>a.date.localeCompare(b.date)||a.time.localeCompare(b.time)||a.title.localeCompare(b.title,'zh-CN'))
function range(){
 const d=parse(selected),y=d.getFullYear(),m=d.getMonth()
 if(view==='day')return [selected,selected]
 if(view==='week'){const s=monday(selected);return [s,datePlus(s,6)]}
 if(view==='month')return [ym(y,m),ym(y,m+1,0)]
 return [ym(firstYear,0),ym(firstYear+2,11,31)]
}
function changeView(next,date=selected){
 view=next;selected=date
 const url=new URL(location.href);url.searchParams.set('view',view);url.searchParams.set('date',selected);url.searchParams.delete('new')
 history.replaceState(null,'',url);render(true)
}
function page(delta){
 const d=parse(selected)
 if(view==='month'){const end=new Date(d.getFullYear(),d.getMonth()+delta+1,0).getDate();changeView(view,ym(d.getFullYear(),d.getMonth()+delta,Math.min(d.getDate(),end)))}
 else changeView(view,datePlus(selected,delta*(view==='week'?7:1)))
}
$('layout').insertAdjacentHTML('afterbegin',navigationHTML('tasks'))
for(const [key,label] of Object.entries(views)){
 const b=btn(label,()=>changeView(key));b.dataset.view=key;$('views').append(b)
}
$('prev').onclick=()=>page(-1);$('next').onclick=()=>page(1);$('today').onclick=()=>changeView(view==='year'?'day':view,today)
function lock(){
 tasks=[];editing=null;if($('editor').open)$('editor').close()
 $('content').hidden=true;$('gate').hidden=false;$('logout').hidden=true;$('todoTotal').textContent=''
 for(const id of ['calendar','plans','actuals','pending','palette'])$(id).replaceChildren()
}
async function api(method='GET',id='',body){
 const opts={method,cache:'no-store'}
 if(body){opts.headers={'Content-Type':'application/json'};opts.body=JSON.stringify(body)}
 const r=await fetch(base+(id?'/'+id:method==='GET'?'?tracks=all':''),opts);const data=await r.json()
 if(r.status===401)lock()
 if(!r.ok)throw Error(data.error||'任务暂时无法保存')
 $('logout').hidden=r.headers.get('X-Studio-Access')==='local'
 return data
}
async function load(){
 tasks=await api();$('content').hidden=false;$('gate').hidden=true;render()
}
async function write(method,row,data){
 const result=await api(method,row?.id,row?{...data,version:row.version}:data)
 if(method==='POST')tasks.unshift(result)
 else if(method==='DELETE')tasks=tasks.filter(t=>t.id!==row.id)
 else tasks=tasks.map(t=>t.id===row.id?result:t)
 render()
}
function notice(text){$('notice').textContent=text}
async function modify(row,data){
 try{await write('PATCH',row,data);notice('任务已更新')}
 catch(e){notice(e.message);await load().catch(()=>{})}
}
function openForm(row=null,defaults={},focusActual=false){
 editing=row;form.reset();$('formError').textContent='';$('formTitle').textContent=row?'编辑任务':'新建任务'
 const scope=defaults.scope||'日安排'
 if(focusActual){defaults={title:row.title,date:row.date,time:row.time,endTime:row.endTime,endDate:row.endDate||row.date,color:row.color,scope:row.scope,track:'实际',parent:row.id};row=null;editing=null}
 const data=row||{date:selected,scope,color:colors[scopes.indexOf(scope)],state:'待确认',track:'计划',...defaults}
 defaultKind=row?.kind||'日程'
 for(const field of fields)if(field.name)field.value=data[field.name]||''
 fields.track.value=data.track||'计划';fields.track.disabled=!!row
 fields.endDate.value=data.endDate||''
 $('taskOptions').hidden=!row; $('formTitle').textContent=row?'编辑记录':focusActual?'记录实际完成':'新建记录'
 $('editor').showModal();(focusActual?fields.note:fields.title).focus()
}
$('create').onclick=()=>openForm();$('close').onclick=()=>$('editor').close()
form.onsubmit=async e=>{
 e.preventDefault();if(busy)return
 const data=Object.fromEntries(new FormData(form));data.kind=defaultKind;data.track=fields.track.value
 if(data.endTime&&(!data.time||(data.endDate||data.date)+'T'+data.endTime<=data.date+'T'+data.time)){$('formError').textContent='结束时间需晚于开始时间。';return}
 busy=true;const submit=form.querySelector('[type=submit]');submit.disabled=true
 try{await write(editing?'PATCH':'POST',editing,data);$('editor').close();notice('任务已保存')}
 catch(error){$('formError').textContent=error.message}
 finally{busy=false;submit.disabled=false}
}
$('login').onsubmit=async e=>{
 e.preventDefault();try{
 const r=await fetch('/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password:e.target.password.value})})
 if(!r.ok)throw Error((await r.json()).error)
 e.target.reset();await start()
 }catch(error){notice(error.message)}
}
$('logout').onclick=async()=>{const r=await fetch('/api/logout',{method:'POST'});if(r.ok)lock()}
function block(text,color,payload,action){
 const b=btn(text,action,'task-block');b.style.setProperty('--block',color);b.draggable=true
 if(payload.id)b.dataset.task=payload.id
 else b.dataset.scope=payload.scope
 b.ondragstart=e=>{e.dataTransfer.setData('application/x-studio-task',JSON.stringify(payload));e.dataTransfer.effectAllowed=payload.id?'move':'copy';document.body.classList.add('dragging')}
 b.ondragend=clearDrag;return b
}
function palette(){
 const box=$('palette');box.replaceChildren()
 scopes.forEach((scope,i)=>{
  const menu=node('details'),summary=node('summary',scope+' ▾')
  summary.style.setProperty('--block',colors[i]);menu.append(summary)
  const tray=node('div',undefined,'tray'),label=node('label','色块颜色 '),color=node('input')
  color.type='color';color.value=colors[i];color.setAttribute('aria-label',scope+'颜色')
  const draft=block('⠿　'+scope+'色块',colors[i],{scope},()=>{menu.open=false;openForm(null,{scope})})
  color.oninput=()=>{colors[i]=color.value;try{localStorage.setItem('planner-color-'+i,color.value)}catch{};summary.style.setProperty('--block',color.value);draft.style.setProperty('--block',color.value)}
  label.append(color);tray.append(label,draft)
  const lower=i===0?selected:i===1?monday(selected):selected.slice(0,7)+'-01',upper=i===0?selected:i===1?datePlus(lower,6):ym(parse(selected).getFullYear(),parse(selected).getMonth()+1,0)
  for(const t of sorted(tasks.filter(t=>t.track!=='实际'&&t.scope===scope&&t.date>=lower&&t.date<=upper)))tray.append(taskBlock(t))
  menu.append(tray);box.append(menu)
  menu.ontoggle=()=>{if(menu.open)for(const other of box.children)if(other!==menu)other.open=false}
 })
}
function taskBlock(t){
 const label=t.title+(t.time?' · '+t.time+(t.endTime?'–'+t.endTime:''):'')
 const b=block(label,t.color,{id:t.id},()=>openForm(t));b.title=label+' · '+t.scope;return b
}
function closeMenus(){for(const m of $('palette').children)m.open=false}
document.addEventListener('click',e=>{if(!$('palette').contains(e.target))closeMenus()})
function dropAt(target,payload,clientY){
 closeMenus();clearDrag()
 const date=target.dataset.date
 if(!date)return
 const row=payload.id&&tasks.find(r=>r.id===payload.id)
 if(payload.id&&!row)return
 const grid=target.classList.contains('chrono-day'),rect=target.getBoundingClientRect()
 const offset=grid?Math.max(0,Math.min(1425,Math.floor((clientY-rect.top)/rect.height*96)*15)):0
 if(row){
  const [from,to]=interval(row),start=indexOf(date,grid?'':row.time)+offset
  const change=grid||row.time?values(start,start+to-from):{date,endDate:row.endDate?datePlus(row.endDate,(start-from)/1440):''}
  modify(row,change)
 }else if(scopes.includes(payload.scope)){
  const start=indexOf(date,'')+offset
  openForm(null,{scope:payload.scope,track:target.dataset.track||'计划',...(grid?values(start,start+60):{date})})
 }
}
function clearDrag(){document.body.classList.remove('dragging');document.querySelectorAll('.drop-over').forEach(el=>el.classList.remove('drop-over'))}
function mark(target){document.querySelectorAll('.drop-over').forEach(el=>el.classList.remove('drop-over'));target?.classList.add('drop-over')}
const cal=$('calendar')
cal.ondragover=e=>{if(!e.dataTransfer.types.includes('application/x-studio-task'))return;const cell=e.target.closest('[data-date]');if(cell){e.preventDefault();mark(cell)}}
cal.ondrop=e=>{const cell=e.target.closest('[data-date]'),raw=e.dataTransfer.getData('application/x-studio-task');if(!cell||!raw)return;e.preventDefault();try{dropAt(cell,JSON.parse(raw),e.clientY)}catch{clearDrag()}}
let touch=null,suppressClick=false
document.addEventListener('pointerdown',e=>{
 const b=e.target.closest('.task-block');if(!b||e.pointerType==='mouse')return
 touch={x:e.clientX,y:e.clientY,id:e.pointerId,el:b,active:false,payload:b.dataset.task?{id:b.dataset.task}:{scope:b.dataset.scope}}
 b.setPointerCapture(e.pointerId)
})
document.addEventListener('pointermove',e=>{
 if(!touch||touch.id!==e.pointerId)return
 if(!touch.active&&Math.hypot(e.clientX-touch.x,e.clientY-touch.y)<8)return
 touch.active=true;closeMenus();document.body.classList.add('dragging')
 const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('#calendar [data-date]');mark(target)
 const scroll=$('timeScroll')
 if(scroll){const r=scroll.getBoundingClientRect();if(e.clientY>r.top&&e.clientY<r.bottom){if(e.clientY<r.top+35)scroll.scrollTop-=24;if(e.clientY>r.bottom-35)scroll.scrollTop+=24;if(e.clientX<r.left+25)scroll.scrollLeft-=20;if(e.clientX>r.right-25)scroll.scrollLeft+=20}}
 if(e.clientY>innerHeight-55)window.scrollBy(0,20);if(e.clientY<55)window.scrollBy(0,-20)
})
document.addEventListener('pointerup',e=>{
 if(!touch||touch.id!==e.pointerId)return
 if(touch.active){suppressClick=true;setTimeout(()=>suppressClick=false,300);const cell=document.elementFromPoint(e.clientX,e.clientY)?.closest('#calendar [data-date]');if(cell)dropAt(cell,touch.payload,e.clientY)}
 touch=null;clearDrag()
})
document.addEventListener('pointercancel',()=>{touch=null;clearDrag()})
document.addEventListener('click',e=>{if(suppressClick){e.preventDefault();e.stopPropagation()}},true)
function cell(date,hour){
 const c=node('div',undefined,'slot');c.dataset.date=date;if(hour!==undefined)c.dataset.hour=hour
 const add=btn('＋',()=>openForm(null,{date,time:hour||'',endTime:hour?clock(Math.min(1439,minutes(hour)+60)):''}),'slot-add')
 add.setAttribute('aria-label',date+' '+(hour||'全天')+' 新建任务');c.append(add)
 c.onclick=e=>{if(e.target===c)add.click()}
 return c
}
function timeGrid(dates){timeline({box:cal,dates,rows:tasks,weekTrack,open:openForm,move:modify,changeDay:d=>changeView('day',d),draftColor:scope=>colors[scopes.indexOf(scope)]})}
function monthGrid(d){
 const first=ym(d.getFullYear(),d.getMonth()),start=monday(first),last=ym(d.getFullYear(),d.getMonth()+1,0)
 const grid=node('div',undefined,'month-grid')
 for(const w of '一二三四五六日')grid.append(node('span','周'+w,'weekday'))
 for(let date=start;date<=datePlus(monday(last),6);date=datePlus(date,1)){
  const target=date,c=cell(date)
  c.classList.toggle('outside',date.slice(0,7)!==first.slice(0,7));c.classList.toggle('is-today',date===today)
  const num=btn(String(parse(date).getDate()),()=>changeView('day',target),'day-number')
  num.setAttribute('aria-label','查看 '+date);c.prepend(num)
  const dayRows=sorted(tasks.filter(t=>t.date<=target&&(t.endDate||t.date)>=target));for(const t of dayRows.slice(0,3))c.append(taskBlock(t));if(dayRows.length>3)c.append(btn('更多 '+(dayRows.length-3)+' 项',()=>changeView('day',target)))
  grid.append(c)
 }
 cal.append(grid)
}
function yearGrid(){
 const grid=node('div',undefined,'year-grid')
 for(let y=firstYear;y<=firstYear+2;y++){
  const card=node('section'),months=node('div');card.append(node('h3',['今年','明年','后年'][y-firstYear]+' · '+y+' 年'),months)
  for(let m=0;m<12;m++){
   const date=ym(y,m),n=tasks.filter(t=>t.date.startsWith(date.slice(0,7))).length
   const b=btn(m+1+'月',()=>changeView('month',date));b.append(node('small',n?n+' 项':'—'));months.append(b)
  }
  card.append(node('h4','年度安排'));for(const t of tasks.filter(t=>t.scope==='年度安排'&&t.date.startsWith(String(y))))card.append(taskBlock(t));card.append(btn('＋ 添加年度计划',()=>openForm(null,{date:ym(y,0),scope:'年度安排',color:colors[0]})))
  grid.append(card)
 }
 cal.append(grid)
}
function renderCalendar(jump){
 const old=$('timeScroll'),top=old?.scrollTop,left=old?.scrollLeft
 const [start,end]=range(),d=parse(selected)
 $('period').textContent=view==='year'?firstYear+' — '+(firstYear+2)+' 年':view==='month'?d.getFullYear()+' 年 '+(d.getMonth()+1)+' 月':view==='week'?start+' 至 '+end:selected+'　星期'+'日一二三四五六'[d.getDay()]
 $('prev').hidden=$('next').hidden=view==='year'
 for(const b of $('views').children)b.setAttribute('aria-pressed',String(view===b.dataset.view))
 $('pickDate').value=selected;$('weekTrack').hidden=view!=='week';$('spread').classList.toggle('year-mode',view==='year');cal.replaceChildren()
 if(view==='year')yearGrid()
 else if(view==='month')monthGrid(d)
 else{
  timeGrid(view==='day'?[selected]:Array.from({length:7},(_,i)=>datePlus(start,i)))
  const scroll=$('timeScroll');scroll.scrollTop=jump||top===undefined?8*64:top;scroll.scrollLeft=jump?0:left||0
 }
}
function record(t,actual){
 const card=node('article');card.style.setProperty('--block',t.color)
 card.append(node('small',t.date+' · '+t.scope+(t.time?' · '+t.time+(t.endTime?'–'+t.endTime:''):'')))
 card.append(node('h4',t.title));const content=t.note
 if(content)card.append(node('p',content))
 if(!actual){
  const choices=node('div',undefined,'states');choices.setAttribute('role','group');choices.setAttribute('aria-label',t.title+' 完成情况')
  for(const state of states){const b=btn((state===t.state?'✓ ':'')+state,()=>modify(t,{state}));b.setAttribute('aria-pressed',String(state===t.state));choices.append(b)}
  card.append(choices)
 }else card.append(node('small',t.state))
 const actions=node('div',undefined,'actions')
 actions.append(btn(actual?'编辑实绩':'编辑',()=>openForm(t)))
 if(!actual){actions.append(btn('记实际',()=>openForm(t,{},true)),btn('删除',async()=>{if(confirm('删除「'+t.title+'」？'))try{await write('DELETE',t,{});notice('任务已删除')}catch(e){notice(e.message)}}))}
 card.append(actions);return card
}
function inTodo(t){return t.track!=='实际'&&['未完成','完成一半'].includes(t.state)}
function records(){
 const [start,end]=range(),q=$('search').value.trim().toLowerCase()
 const matching=sorted(tasks.filter(t=>[t.title,t.note,t.actualNote].join(' ').toLowerCase().includes(q)))
 const plan=matching.filter(t=>t.track!=='实际'&&(t.endDate||t.date)>=start&&t.date<=end)
 const actual=matching.filter(t=>t.track==='实际'&&(t.endDate||t.date)>=start&&t.date<=end)
 $('summary').textContent=start+(end===start?'':' 至 '+end)+'　计划 '+plan.length+' 项 · 实绩 '+actual.length+' 项'
 for(const [id,list] of [['plans',plan],['actuals',actual]]){
  const box=$(id);box.replaceChildren(...list.map(t=>record(t,id==='actuals')))
  if(!list.length)box.append(node('p',id==='plans'?'这一时段还没有计划。':'这一时段还没有实际完成记录。','empty'))
 }
 const pending=matching.filter(inTodo);$('todoTotal').textContent=tasks.filter(inTodo).length
 const box=$('pending');box.replaceChildren()
 for(const t of pending){const line=node('div',undefined,'todo-line');line.append(taskBlock(t),node('small',t.date+' · '+t.state),btn('补做',()=>openForm(null,{...t,id:undefined,date:today,endDate:today,parent:t.id,state:'待确认'})),btn('标记完成',()=>modify(t,{state:'已完成'})));box.append(line)}
 if(!pending.length)box.append(node('p',q?'没有匹配的待办。':'待办已清空。','empty'))
}
$('pickDate').onchange=e=>{if(e.target.value)changeView(view,e.target.value)}
$('touchDraw').onclick=e=>{
 const active=cal.classList.toggle('touch-draw')
 e.currentTarget.setAttribute('aria-pressed',String(active))
 e.currentTarget.textContent=active?'结束划选':'划选时段'
}
$('weekTrack').onchange=e=>{weekTrack=e.target.value;render()}
$('copyTask').onclick=()=>{const t=editing;$('editor').close();openForm(null,{...t,id:undefined,title:t.title+'（副本）'})}
$('removeTask').onclick=async()=>{if(editing&&confirm('删除这条记录？')){try{await write('DELETE',editing,{});$('editor').close()}catch(e){$('formError').textContent=e.message}}}
$('logTask').onclick=async()=>{try{const r=await fetch('/api/admin/task-history/'+editing.id);if(!r.ok)throw Error('历史暂时无法读取');const log=await r.json();$('formError').textContent=log.length?log.map(t=>t.date+' '+(t.time||'全天')+' '+t.title+' · '+t.state).join('\n'):'暂无更改历史'}catch(e){$('formError').textContent=e.message}}
function render(jump=false){palette();renderCalendar(jump);records()}
$('search').oninput=records
async function start(){
 await load()
 if(params.has('new')){params.delete('new');const u=new URL(location.href);u.searchParams.delete('new');history.replaceState(null,'',u);openForm()}
}
start().catch(e=>{if($('gate').hidden)notice(e.message)})
addEventListener('pageshow',e=>{if(e.persisted)load().catch(error=>notice(error.message))})
