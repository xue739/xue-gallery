import {sections,navigationHTML,localDate,localMonth,sectionDefaults,learningStates,infoHints,financeTags} from './bench-schema.mjs'
const section=location.pathname.slice(22).split('/')[2], config=sections[section], base='/api/admin/desk/'+section
const $=id=>document.getElementById(id)
const params=new URLSearchParams(location.search)
const day=localDate()
let month=localMonth(), entries=[], editing=null
const tabs=config.tabs||[]
let tab=tabs.some(([id])=>id===params.get('tab'))?params.get('tab'):(tabs[0]?.[0]||'')
const META_TITLE='__learning_meta__'
const defaultCats=['心理学知识','AI小知识','财商提高','自媒体']
let learnCat=defaultCats[0]
let schoolCourse=''
function make(tag,text){const node=document.createElement(tag);if(text!==undefined)node.textContent=text;return node}
function option(value,text=value){return new Option(text,value)}
function button(text,action){const b=make('button',text);b.type='button';b.onclick=action;return b}
function anchor(text,url){const a=make('a',text);a.href=url;return a}
function money(cents){return (cents/100).toFixed(2)}
function cents(value){return Math.round(Number(value||0)*100)}
$('layout').insertAdjacentHTML('afterbegin',navigationHTML(section))
$('heading').textContent=config.name; document.title=config.name+' · 我的工作台'
$('subtitle').textContent=({learning:'学习记录',info:'资料收藏',health:'健康日志',finance:'收支账簿',accounts:'账号目录',world:'我的手记'})[section]
$('create').textContent='＋ 新增'+(tab||config.item)
const related=$('related')
if(section==='world')related.append(anchor('我的相册 ↗','/xue-gallery/workbench/photos'),anchor('回书房看宠物 ↗','/#room'))
if(section==='info')related.append(anchor('生图素材柜 ↗','/xue-gallery/workbench/library'))
if(section==='accounts')related.append(make('p','保存平台、用户名和登录地址。密码请保存在自己的密码管理器中。'))
if(section==='learning')related.append(make('p','学校看课程和未完成事项，自学按分类记录，读书单独放在读书页。'))
if(section==='health')related.append(make('p','按天记下睡眠、运动和身体状态，月底可以回看平均值。'))
if(section==='finance')related.append(make('p','按月记账。收入、支出和分类合计会一起算出来。'))
let filter,monthInput,tagList
function control(label,input){const wrap=make('label',label);wrap.append(input);$('filters').append(wrap)}
if(section==='learning'||section==='health'){
 filter=make('select');filter.setAttribute('aria-label',section==='learning'?'进度状态':'身体状态')
 filter.onchange=render
}
if(section==='finance'){
 filter=make('select');filter.setAttribute('aria-label','方向');filter.append(option('','全部'),option('支出'),option('收入'));filter.onchange=render
 control('方向',filter)
 monthInput=make('input');monthInput.type='month';monthInput.value=month
 monthInput.onchange=()=>{if(!monthInput.value)return;month=monthInput.value;render()}
 control('月份',monthInput)
}
if(section==='health'){
 monthInput=make('input');monthInput.type='month';monthInput.value=month
 monthInput.onchange=()=>{if(!monthInput.value)return;month=monthInput.value;render()}
 control('月份',monthInput)
}
$('search').oninput=render
function setTab(next){
 tab=next
 $('create').textContent='＋ 新增'+tab
 const url=new URL(location.href);url.searchParams.set('tab',tab);history.replaceState(null,'',url)
 render()
}
function locked(){
 entries=[];editing=null;if($('editor').open)$('editor').close()
 $('rows').replaceChildren();$('calendar').replaceChildren();$('summary').textContent='';$('stats').replaceChildren();$('stats').hidden=true
 $('learnBoard').replaceChildren();$('learnBoard').hidden=true;$('dailyQuote').hidden=true
 $('gate').hidden=false;$('content').hidden=true;$('logout').hidden=true
 $('quick').dataset.ready=''
}
async function api(url,method='GET',data){
 const opts={method,cache:'no-store'}
 if(data){opts.headers={'Content-Type':'application/json'};opts.body=JSON.stringify(data)}
 const response=await fetch(url,opts)
 if(response.ok)$('logout').hidden=response.headers.get('X-Studio-Access')==='local'
 if(response.status===401)locked()
 const value=await response.json()
 if(!response.ok)throw Error(value.error||'操作失败，请重试')
 return value
}
async function load(){
 try{
   entries=(await api(base)).map(row=>sectionDefaults(section,row))
   $('gate').hidden=true;$('content').hidden=false
   $('notice').textContent='';render()
   if(params.has('new')){params.delete('new');const qs=params.toString();history.replaceState(null,'',location.pathname+(qs?'?'+qs:''));openForm()}
 }catch(error){$('notice').textContent=$('gate').hidden?error.message:''}
}
$('login').onsubmit=async e=>{
 e.preventDefault()
 try{await api('/api/login','POST',{password:e.target.password.value});e.target.reset();await load()}catch(error){$('notice').textContent=error.message}
}
$('logout').onclick=async()=>{try{await api('/api/logout','POST',{});locked()}catch(error){$('notice').textContent=error.message}}
function fieldVisible(field){
 if(field.key==='kind'&&tabs.length)return false
 if(section!=='learning')return true
 if(field.key==='course')return tab==='学校事务'||tab==='自学'
 if(field.key==='due')return tab==='学校事务'
 if(field.key==='author')return tab==='读书'
 if(field.key==='progress')return tab!=='学校事务'
 return true
}
function stateValues(){
 if(section==='learning')return learningStates[tab]||learningStates['自学']
 const field=config.fields.find(f=>f.key==='state'||f.key==='mood')
 return field?.values||[]
}
function extraLabel(){
 if(section==='info')return infoHints[tab]||'补充'
 return '补充'
}
function openForm(row=null){
 editing=row;$('fields').replaceChildren();$('formError').textContent=''
 $('formTitle').textContent=(row?'编辑':'新增')+(tab||config.item)
 const data=sectionDefaults(section,row||{kind:tab||undefined,date:day,state:stateValues()[0],course:tab==='自学'?learnCat:tab==='学校事务'?schoolCourse:''})
 for(const field of config.fields){
   if(!fieldVisible(field))continue
   const values=field.key==='state'?stateValues():field.values
   const input=make(values?'select':field.type==='textarea'?'textarea':'input')
   if(values){
     if(!field.required)input.append(option('', '未填写'))
     input.append(...values.map(v=>option(v)))
   }else if(field.type!=='textarea')input.type=field.type
   for(const key of ['required','min','max','step'])if(field[key]!==undefined)input[key]=field[key]
   if(section==='learning'&&field.key==='progress'&&tab==='自学'){input.type='number';input.min=0;input.max=100;input.step=1;input.placeholder='0 到 100'}
   if(section==='learning'&&field.key==='course'&&tab==='自学')input.placeholder='例如 心理学知识'
   if(section==='learning'&&field.key==='course'&&tab==='学校事务')input.placeholder='例如 新闻实务'
   if(section==='learning'&&field.key==='progress'&&tab==='读书')input.placeholder='例如 120 页或第三章'
   if(section==='info'&&field.key==='extra')input.placeholder=extraLabel()
   if(section==='finance'&&field.key==='tag'){input.setAttribute('list','finance-tags');input.placeholder='餐饮、交通、学习…'}
   input.name=field.key
   input.value=data[field.key]??(field.type==='date'?day:values?.[0]||'')
   const label=make('label',field.key==='extra'?extraLabel():field.key==='course'&&tab==='自学'?'自学分类':field.key==='course'&&tab==='学校事务'?'课程':field.key==='progress'&&tab==='读书'?'读到哪里':field.key==='progress'&&tab==='自学'?'进度（%）':field.label)
   label.append(input);$('fields').append(label)
 }
 if(section==='finance'&&!tagList){
   tagList=make('datalist');tagList.id='finance-tags'
   for(const tag of financeTags)tagList.append(option(tag))
   document.body.append(tagList)
 }
 if(tabs.length){
   const hidden=make('input');hidden.type='hidden';hidden.name='kind';hidden.value=row?.kind||tab
   $('fields').append(hidden)
 }
 $('editor').showModal();$('fields').querySelector('input,select,textarea')?.focus()
}
$('create').onclick=()=>openForm()
$('close').onclick=()=>$('editor').close()
async function saveEntry(data,row){
 if(row)data.version=row.version
 await api(base+(row?'/'+row.id:''),row?'PATCH':'POST',data)
 if(section==='finance'||section==='health'){month=data.date.slice(0,7);if(monthInput)monthInput.value=month}
 if(data.kind&&tabs.length)tab=data.kind
 await load();$('notice').textContent='记录已保存'
}
$('entryForm').onsubmit=async e=>{
 e.preventDefault();const submit=e.submitter;if(submit)submit.disabled=true
 try{
   const data=Object.fromEntries(new FormData(e.target))
   if(section==='health'&&!data.title)data.title=(data.date||day)+' 健康记录'
   await saveEntry(data,editing)
   $('editor').close()
 }catch(error){($('editor').open?$('formError'):$('notice')).textContent=error.message}
 finally{if(submit)submit.disabled=false}
}
async function update(row,method,change={}){
 try{
   await api(base+'/'+row.id,method,{version:row.version,...change})
   await load()
 }catch(error){$('notice').textContent=error.message}
}
function fillQuick(){
 const form=$('quick');form.hidden=!(section==='health'||section==='finance')
 if(form.hidden||form.dataset.ready===section)return
 form.dataset.ready=section;form.replaceChildren()
 const add=(name,label,type='text',attrs={})=>{
   const input=make(type==='select'?'select':type==='textarea'?'textarea':'input')
   if(type!=='select'&&type!=='textarea')input.type=type
   input.name=name
   for(const [key,value] of Object.entries(attrs))input[key]=value
   const wrap=make('label',label);wrap.append(input);form.append(wrap);return input
 }
 if(section==='health'){
   add('date','日期','date',{required:true,value:day})
   add('sleep','睡眠（小时）','number',{min:0,max:24,step:0.1})
   add('exercise','运动（分钟）','number',{min:0,max:1440,step:1})
   const mood=add('mood','身体状态','select');mood.append(option('','未填写'),...['很好','平稳','一般','疲惫','不适'].map(v=>option(v)))
   add('note','身体感受','textarea')
 }else{
   add('date','日期','date',{required:true,value:day})
   const kind=add('kind','方向','select',{required:true});kind.append(option('支出'),option('收入'))
   add('title','收支项目','text',{required:true})
   add('amount','金额（元）','number',{required:true,min:0.01,step:0.01})
   const tag=add('tag','记账分类');tag.setAttribute('list','finance-tags');tag.placeholder='餐饮、交通、学习…'
   add('note','备注')
   if(!tagList){tagList=make('datalist');tagList.id='finance-tags';for(const item of financeTags)tagList.append(option(item));document.body.append(tagList)}
 }
 const submit=make('button','记下今天');submit.type='submit';form.append(submit)
}
$('quick').onsubmit=async e=>{
 e.preventDefault();const submit=e.submitter;if(submit)submit.disabled=true
 try{
   const data=Object.fromEntries(new FormData(e.target))
   if(section==='health')data.title=(data.date||day)+' 健康记录'
   await saveEntry(data)
   e.target.reset()
   if(e.target.date)e.target.date.value=day
 }catch(error){$('notice').textContent=error.message}
 finally{if(submit)submit.disabled=false}
}
function learningRows(){return entries.filter(row=>row.title!==META_TITLE)}
function metaRow(){return entries.find(row=>row.title===META_TITLE)}
function readMeta(){
 try{return JSON.parse(metaRow()?.note||'{}')}catch{return {}}
}
function categories(){
 const extra=learningRows().filter(row=>row.kind==='自学'&&row.course).map(row=>row.course)
 return [...new Set([...defaultCats,...(readMeta().categories||[]),...extra])]
}
function courses(){
 const extra=learningRows().filter(row=>row.kind==='学校事务'&&row.course).map(row=>row.course)
 return [...new Set([...(readMeta().courses||[]),...extra])]
}
async function saveMeta(patch){
 const next={categories:categories(),courses:courses(),quote:readMeta().quote||'',...patch}
 const row=metaRow()
 const data={title:META_TITLE,kind:'自学',date:day,state:'准备学习',note:JSON.stringify(next)}
 if(row)await api(base+'/'+row.id,'PATCH',{version:row.version,...data})
 else await api(base,'POST',data)
 await load()
}
function learnItem(row){
 const li=make('li')
 const done=row.kind==='学校事务'?row.state==='完成':row.kind==='读书'?row.state==='读完':row.state==='已学完'
 const check=make('input');check.type='checkbox';check.checked=done;check.setAttribute('aria-label','完成 '+row.title)
 check.onchange=()=>update(row,'PATCH',{state:check.checked?(row.kind==='学校事务'?'完成':row.kind==='读书'?'读完':'已学完'):(row.kind==='学校事务'?'待办':row.kind==='读书'?'在读':'学习中')})
 const body=make('div');body.append(make('strong',row.title),make('small',metaText(row)))
 const actions=make('div');actions.className='row-actions'
 if(row.kind==='学校事务'&&row.state==='进行中')actions.append(button('继续完成',()=>update(row,'PATCH',{state:'完成'})))
 actions.append(button('编辑',()=>openForm(row)),button('删除',()=>{if(confirm('删除「'+row.title+'」？'))update(row,'DELETE')}))
 body.append(actions);li.append(check,body);return li
}
function renderLearning(){
 const board=$('learnBoard');board.hidden=false;board.replaceChildren()
 $('rows').hidden=true;$('stats').hidden=true;$('summary').hidden=true
 const query=$('search').value.trim().toLowerCase()
 const rows=learningRows().filter(row=>!query||matches(row,query))
 if(tab==='自学'){
  const cats=make('div');cats.className='learn-cats'
  for(const name of categories()){
   const b=button(name,()=>{learnCat=name;render()});b.setAttribute('aria-pressed',String(learnCat===name));cats.append(b)
  }
  cats.append(button('＋',async()=>{
   const name=prompt('新的自学分类')?.trim();if(!name)return
   learnCat=name;await saveMeta({categories:[...new Set([...(readMeta().categories||[]),name])]})
  }))
  const cards=make('div');cards.className='learn-cards'
  for(const name of categories()){
   const card=make('article');card.className='learn-card'
   card.append(make('h3',name))
   const list=make('ul')
   const items=rows.filter(row=>row.kind==='自学'&&(row.course||defaultCats[0])===name)
   if(!items.length)card.append(make('p','还没有记录。'))
   else{for(const row of items)list.append(learnItem(row));card.append(list)}
   card.append(button('＋ 记下',()=>{learnCat=name;openForm()}))
   cards.append(card)
  }
  board.append(cats,cards)
 }else if(tab==='学校事务'){
  const wrap=make('div');wrap.className='school-board'
  const left=make('div');left.className='course-list'
  const names=courses()
  if(!names.length)left.append(make('p','还没有课程。'))
  for(const name of names){
   const row=make('article');row.className='course-row'
   const info=make('div');info.append(make('h3',name),make('small',rows.filter(item=>item.kind==='学校事务'&&item.course===name&&item.state!=='完成').length+' 项未完成'))
   row.append(info,button('查看',()=>{schoolCourse=name;render()}),button('＋ 作业',()=>{schoolCourse=name;openForm()}))
   left.append(row)
  }
  left.append(button('＋ 添加课程',async()=>{
   const name=prompt('课程名称')?.trim();if(!name)return
   schoolCourse=name;await saveMeta({courses:[...new Set([...(readMeta().courses||[]),name])]})
  }))
  if(schoolCourse){
   const detail=make('section');detail.className='course-items'
   const items=rows.filter(row=>row.kind==='学校事务'&&row.course===schoolCourse)
   detail.append(make('h3',schoolCourse+' 的事务'))
   if(!items.length)detail.append(make('p','这门课还没有事务。'))
   else{const list=make('ul');for(const row of items)list.append(learnItem(row));detail.append(list)}
   left.append(detail)
  }
  const todo=make('aside');todo.className='todo-pane'
  todo.append(make('h3','待办、未完成'))
  const pending=rows.filter(row=>row.kind==='学校事务'&&row.state!=='完成'&&(!schoolCourse||row.course===schoolCourse))
  const list=make('ul')
  if(!pending.length)todo.append(make('p','没有未完成的学校事务。'))
  else{for(const row of pending)list.append(learnItem(row));todo.append(list)}
  wrap.append(left,todo);board.append(wrap)
 }else{
  const cards=make('div');cards.className='book-cards'
  const books=rows.filter(row=>row.kind==='读书')
  if(!books.length)cards.append(make('p','还没有读书记录。'))
  for(const row of books){
   const card=make('article');card.className='book-card'
   card.append(make('h3',row.title),make('small',metaText(row)))
   if(row.note)card.append(make('p',row.note))
   const actions=make('div');actions.className='row-actions'
   actions.append(button('编辑',()=>openForm(row)),button('删除',()=>{if(confirm('删除「'+row.title+'」？'))update(row,'DELETE')}))
   card.append(actions);cards.append(card)
  }
  board.append(cards)
 }
 const quote=$('dailyQuote');quote.hidden=false
 if($('quoteText').dataset.ready!=='1'){
  $('quoteText').dataset.ready='1'
  $('quoteText').onchange=()=>saveMeta({quote:$('quoteText').value.trim()}).catch(error=>{$('notice').textContent=error.message})
 }
 if(document.activeElement!==$('quoteText'))$('quoteText').value=readMeta().quote||''
}
function renderTabs(){
 const box=$('tabs');box.replaceChildren();box.hidden=!tabs.length
 if(!tabs.length)return
 for(const [id,name] of tabs){
   const n=(section==='learning'?learningRows():entries).filter(row=>row.kind===id).length
   const b=button(name+' · '+n,()=>setTab(id));b.setAttribute('aria-pressed',String(tab===id));box.append(b)
 }
}
function stat(label,value){const card=make('div');card.append(make('span',label),make('strong',String(value)));return card}
function renderStats(visible){
 const box=$('stats');box.replaceChildren()
 if(section==='learning'){
   const school=entries.filter(r=>r.kind==='学校事务')
   const overdue=school.filter(r=>r.state!=='完成'&&r.due&&r.due<day).length
   box.append(stat('学校未完成',school.filter(r=>r.state!=='完成').length),stat('已过截止',overdue),stat('自学进行中',entries.filter(r=>r.kind==='自学'&&r.state==='学习中').length),stat('在读书',entries.filter(r=>r.kind==='读书'&&r.state==='在读').length))
 }else if(section==='info'){
   box.append(...tabs.map(([id,name])=>stat(name,entries.filter(r=>r.kind===id).length)))
 }else if(section==='health'){
   const rows=entries.filter(r=>r.date.startsWith(month))
   const sleeps=rows.map(r=>Number(r.sleep)).filter(n=>Number.isFinite(n)&&n>0)
   const exercise=rows.reduce((s,r)=>s+(Number(r.exercise)||0),0)
   box.append(stat('本月记录',rows.length),stat('平均睡眠',sleeps.length?(sleeps.reduce((a,b)=>a+b,0)/sleeps.length).toFixed(1)+' 小时':'—'),stat('运动合计',exercise+' 分钟'),stat('最近状态',rows[0]?.mood||'—'))
 }else if(section==='finance'){
   const income=visible.filter(r=>r.kind==='收入').reduce((s,r)=>s+cents(r.amount),0)
   const out=visible.filter(r=>r.kind==='支出').reduce((s,r)=>s+cents(r.amount),0)
   box.append(stat('收入','¥'+money(income)),stat('支出','¥'+money(out)),stat('结余','¥'+money(income-out)),stat('笔数',visible.length))
 }else if(section==='accounts'){
   box.append(stat('账号备忘',entries.length),stat('已填登录页',entries.filter(r=>r.url).length))
 }else if(section==='world'){
   box.append(...tabs.map(([id,name])=>stat(name,entries.filter(r=>r.kind===id).length)))
 }
 box.hidden=!box.childElementCount
}
function matches(row,query){
 return config.fields.some(f=>String(row[f.key]||'').toLowerCase().includes(query))
}
function progressBar(row){
 if(section!=='learning'||row.kind!=='自学'||row.progress==='')return null
 const n=Math.max(0,Math.min(100,Number(row.progress)||0))
 const bar=make('div');bar.className='meter';const fill=make('i');fill.style.width=n+'%';bar.append(fill);return bar
}
function metaText(row){
 if(section==='learning'){
   if(row.kind==='学校事务')return [row.course||'未填课程',row.state,row.due?'截止 '+row.due:'',row.date].filter(Boolean).join(' · ')
   if(row.kind==='读书')return [row.author||'作者未填',row.state,row.progress,row.date].filter(Boolean).join(' · ')
   return [row.state,row.progress!==''?row.progress+'%':'',row.date].filter(Boolean).join(' · ')
 }
 if(section==='info')return [row.date,row.tag,row.extra].filter(Boolean).join(' · ')
 if(section==='health')return [row.date,row.sleep?'睡眠 '+row.sleep+' 小时':'',row.exercise?'运动 '+row.exercise+' 分钟':'',row.mood].filter(Boolean).join(' · ')
 if(section==='finance')return [row.date,row.kind,row.tag,'¥'+Number(row.amount).toFixed(2)].filter(Boolean).join(' · ')
 if(section==='accounts')return row.handle
 if(section==='world')return [row.date,row.kind].filter(Boolean).join(' · ')
 return config.fields.filter(f=>!['title','note','url'].includes(f.key)&&row[f.key]).map(f=>row[f.key]).join(' · ')
}
function render(){
 renderTabs();fillQuick()
 if(section==='learning'){
  if(!categories().includes(learnCat))learnCat=categories()[0]
  renderLearning()
  return
 }
 $('learnBoard').hidden=true;$('dailyQuote').hidden=true;$('rows').hidden=false;$('summary').hidden=false
 if(filter&&section==='learning'){
   const current=filter.value
   filter.replaceChildren(option('','全部'),...stateValues().map(v=>option(v)))
   filter.value=stateValues().includes(current)?current:''
   if(!filter.parentElement)control('进度状态',filter)
 }
 if(filter&&section==='health'&&!filter.options.length){
   filter.append(option('','全部'),...['很好','平稳','一般','疲惫','不适'].map(v=>option(v)))
   if(!filter.parentElement)control('身体状态',filter)
 }
 const query=$('search').value.trim().toLowerCase()
 const visible=entries.filter(row=>(!tab||row.kind===tab)&&
  (section!=='finance'&&section!=='health'||row.date.startsWith(month))&&
  (!filter?.value||row[section==='health'?'mood':section==='finance'?'kind':'state']===filter.value)&&
  matches(row,query))
 visible.sort((a,b)=>section==='accounts'?(a.title||'').localeCompare(b.title||'','zh-CN'):(b.date||'').localeCompare(a.date||'')||(a.title||'').localeCompare(b.title||'','zh-CN'))
 renderStats(visible)
 let summary='共 '+visible.length+' 条'
 if(section==='finance'){
   const income=visible.filter(r=>r.kind==='收入').reduce((s,r)=>s+cents(r.amount),0)
   const out=visible.filter(r=>r.kind==='支出').reduce((s,r)=>s+cents(r.amount),0)
   summary+='　收入 ¥'+money(income)+'　支出 ¥'+money(out)+'　结余 ¥'+money(income-out)
   const groups={}
   for(const row of visible.filter(r=>r.kind==='支出'))groups[row.tag||'未分类']=(groups[row.tag||'未分类']||0)+cents(row.amount)
   const parts=Object.entries(groups).sort((a,b)=>b[1]-a[1]).map(([tag,sum])=>tag+' ¥'+money(sum))
   if(parts.length)summary+='　支出分类：'+parts.join('，')
 }
 $('summary').textContent=summary
 const list=$('rows');list.replaceChildren()
 if(!visible.length){list.append(make('p',query||filter?.value?'没有符合条件的记录。':tab?('「'+tab+'」还没有记录。'):'这一页还没有记录。'));return}
 for(const row of visible){
   const card=make('article')
   if(section==='learning'&&row.kind==='学校事务'&&row.state!=='完成'&&row.due&&row.due<day)card.classList.add('overdue')
   const head=make('div');head.className='row-head'
   if(section==='learning'){
     const done=row.kind==='学校事务'?row.state==='完成':row.kind==='读书'?row.state==='读完':row.state==='已学完'
     const check=make('input');check.type='checkbox';check.checked=done;check.setAttribute('aria-label','完成 '+row.title)
     check.onchange=()=>update(row,'PATCH',{state:check.checked?(row.kind==='学校事务'?'完成':row.kind==='读书'?'读完':'已学完'):(row.kind==='学校事务'?'待办':row.kind==='读书'?'在读':'学习中')})
     head.append(check)
   }
   head.append(make('h3',row.title));card.append(head)
   card.append(make('small',metaText(row)))
   const meter=progressBar(row);if(meter)card.append(meter)
   if(row.note)card.append(make('p',row.note))
   const actions=make('div');actions.className='row-actions'
   if(row.url){const a=anchor('打开链接 ↗',row.url);a.target='_blank';a.rel='noopener noreferrer';actions.append(a)}
   if(section==='accounts'&&row.handle)actions.append(button('复制账号',async()=>{try{await navigator.clipboard.writeText(row.handle);$('notice').textContent='已复制 '+row.handle}catch{$('notice').textContent='复制失败，请手动选择账号名'}}))
   if(section==='learning'&&row.kind==='自学')actions.append(button('进度 +10',()=>update(row,'PATCH',{progress:String(Math.min(100,(Number(row.progress)||0)+10)),state:Number(row.progress)>=90?'已学完':'学习中'})))
   actions.append(button('编辑',()=>openForm(row)),button('删除',()=>{if(confirm('删除「'+row.title+'」？'))update(row,'DELETE')}))
   card.append(actions);list.append(card)
 }
}
load()
addEventListener('pageshow',e=>{if(e.persisted)load()})
