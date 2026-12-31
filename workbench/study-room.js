import {navigationHTML,localDate} from './bench-schema.mjs'
const $=id=>document.getElementById(id), room=location.pathname.slice(22).split('/')[2], learning=room==='learning'
const base='/api/admin/desk/'+room,root='/xue-gallery/workbench/desk/'+room
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const asset=s=>'/xue-gallery/workbench/assets/rooms/'+s+'.webp',urlFile=id=>'/api/admin/study-file/'+encodeURIComponent(id)
const title=learning?'学习管理':'信息管理', types=['资料文档','网页收藏','灵感笔记','待整理'],schoolTypes=['课程资料','学习记录','作业与报告','考试安排']
let rows=[],groups=[],files=[],p,view,group,id,editing,onSave,selected=new Set(),page=1,quoteOffset=0,progressJobs=0,formGeneration=0
let query='',tag='',sort='最近添加',show='列表',mode='',includeArchived=false
const el=$('content'), params=()=>new URLSearchParams(location.search)
function href(v='',more={}){const x=new URLSearchParams();if(v)x.set('view',v);for(const [k,val] of Object.entries(more))if(val)x.set(k,val);return root+(x.size?'?'+x:'')}
const link=(text,v,more={},cls='')=>`<a class="${cls}" href="${esc(href(v,more))}">${esc(text)}</a>`
const action=(name,text,key='',cls='')=>`<button type="button" class="${cls}" data-act="${name}" data-key="${esc(key)}">${esc(text)}</button>`
const byId=id=>rows.find(r=>r.id===id)
const groupBy=id=>groups.find(g=>g.id===id)
const fileBy=id=>files.find(f=>f.id===id)
const opts=(list,value)=>list.map(x=>{const [k,n]=Array.isArray(x)?x:[x,x];return `<option value="${esc(k)}" ${k===value?'selected':''}>${esc(n)}</option>`}).join('')
const today=localDate()
const kindOf=r=>r.entryType||(learning?(r.kind==='学校事务'?'学习记录':r.kind==='读书'?'阅读记录':'学习笔记'):(r.url?'网页收藏':r.kind==='灵感线索'?'灵感笔记':'待整理'))
const tags=r=>(r.tag||'').split(/[,，、;\s]+/).filter(Boolean)
const listFiles=r=>(r.attachments||'').split(',').filter(Boolean).map(fileBy).filter(Boolean)
const message=s=>{$('notice').textContent=s}
const go=(v,more)=>location.assign(href(v,more))
const empty=s=>`<p class="quiet">${esc(s)}</p>`
async function request(path,method='GET',body){
 const opt={method,cache:'no-store'};if(body){opt.headers={'Content-Type':'application/json'};opt.body=JSON.stringify(body)}
 const r=await fetch(path,opt),data=await r.json()
 if(r.status===401){rows=[];files=[];groups=[];el.replaceChildren();$('gate').hidden=false;$('logout').hidden=true;if($('editor').open)$('editor').close()}
 if(!r.ok)throw Error(data.error||'请求失败，请重试')
 $('logout').hidden=r.headers.get('X-Studio-Access')==='local';return data
}
async function load(){
 const [records,index]=await Promise.all([request(base),request('/api/admin/study-index')])
 rows=records;groups=index.groups;files=index.files;$('gate').hidden=true;render()
}
function mast(name,back=''){document.title=name+' · 工作台';$('heading').textContent=name;$('back').textContent=back?'← 返回'+back:'← 工作台';$('back').href=back?href(): '/xue-gallery/workbench/'}
function form(name,fields,save){
 formGeneration++;progressJobs=0;$('entryForm').querySelector('[type=submit]').disabled=false
 $('formTitle').textContent=name;$('fields').innerHTML=fields;$('formError').textContent='';onSave=save
 $('editor').showModal();$('fields').querySelector('input,textarea,select')?.focus()
}
const input=(label,key,val='',type='text',extra='')=>`<label>${esc(label)}<input name="${key}" type="${type}" value="${esc(val)}" ${extra}></label>`
const area=(label,key,val='')=>`<label>${esc(label)}<textarea name="${key}">${esc(val)}</textarea></label>`
const select=(label,key,list,val='')=>`<label>${esc(label)}<select name="${key}">${opts(list,val)}</select></label>`
function uploadField(label,key,val='',cover=false){
 return `<fieldset class="file-drop" data-key="${key}"><legend>${label}</legend><input type="hidden" name="${key}" value="${esc(val)}"><input type="file" aria-label="${label}" ${cover?'accept="image/jpeg,image/png,image/webp"':'multiple accept=".pdf,.ppt,.pptx,.doc,.docx,.txt,.png,.jpg,.jpeg,.webp"'}><small>拖入或选择文件 · 单个最多 48 MB</small><output></output><div class="attached"></div></fieldset>`
}
function attached(box){
 const inp=box.querySelector('[type=hidden]');box.querySelector('.attached').replaceChildren()
 for(const id of inp.value.split(',').filter(Boolean)){const f=fileBy(id);if(!f)continue
 const b=document.createElement('button');b.type='button';b.textContent=f.name+' ×';b.setAttribute('aria-label','移除 '+f.name);b.onclick=()=>{inp.value=inp.value.split(',').filter(k=>k!==id).join(',');attached(box)};box.querySelector('.attached').append(b)}
}
async function upload(box,list){
 const token=formGeneration,out=box.querySelector('output'),inp=box.querySelector('[type=hidden]')
 progressJobs++;$('entryForm').querySelector('[type=submit]').disabled=true
 try{for(const f of list){
  if(!f.size||f.size>48*1024*1024)throw Error('文件为空或超过 48 MB')
  if(box.dataset.key==='cover'&&!/\.(png|jpe?g|webp)$/i.test(f.name))throw Error('书封请选择图片')
  const result=await new Promise((resolve,reject)=>{const x=new XMLHttpRequest();x.open('POST','/api/admin/study-upload?name='+encodeURIComponent(f.name));x.responseType='json';x.upload.onprogress=e=>out.textContent='正在上传 '+f.name+' '+Math.round(e.loaded/f.size*100)+'%';x.onload=()=>x.status===201?resolve(x.response):reject(Error(x.response?.error||'上传失败'));x.onerror=()=>reject(Error('连接中断，请重新上传'));x.send(f)})
  if(token!==formGeneration)return
  files.push(result);inp.value=box.dataset.key==='cover'?result.id:[inp.value,result.id].filter(Boolean).join(',');attached(box)
 }out.textContent='附件已就绪，保存后关联到记录'}
 catch(e){out.textContent=e.message}
 finally{if(token===formGeneration){progressJobs--;$('entryForm').querySelector('[type=submit]').disabled=progressJobs>0}}
}
function bindUploads(){for(const box of $('fields').querySelectorAll('.file-drop')){
 attached(box);box.querySelector('[type=file]').onchange=e=>upload(box,[...e.target.files]);box.ondragover=e=>e.preventDefault();box.ondrop=e=>{e.preventDefault();upload(box,[...e.dataTransfer.files])}
}}
$('close').onclick=()=>$('editor').close()
$('editor').onclose=()=>{formGeneration++;onSave=null}
$('entryForm').onsubmit=async e=>{e.preventDefault();if(progressJobs)return;const b=e.target.querySelector('[type=submit]');b.disabled=true
 try{await onSave(Object.fromEntries(new FormData(e.target)));$('editor').close();await load();message('已保存')}
 catch(err){$('formError').textContent=err.message}finally{b.disabled=false}}
async function patch(r,data){return request(base+'/'+r.id,'PATCH',{...data,version:r.version})}
function groupsFor(area){return groups.filter(g=>g.area===area)}
function groupForm(areaKey,g=null){
 const names={course:'课程',topic:'自学专题',category:'资料分类',quote:'每日一句'}
 form((g?'编辑':'新增')+names[areaKey],input(names[areaKey],'name',g?.name,'text','required maxlength="250"'),d=>request('/api/admin/study-group','POST',{...g,...d,area:areaKey}))
}
function entryForm(r=null,defaults={}){
 const ctx={...defaults,...r},v=ctx.kind||(view==='school'?'学校事务':view==='books'?'读书':'自学')
 const book=learning&&v==='读书',school=v==='学校事务',areaKey=learning?(school?'course':'topic'):'category'
 const typesHere=learning?(book?['阅读记录']:school?schoolTypes:['学习笔记','知识卡片','文档资料','网页链接']):types
 const groupOptions=[['','未分类'],...groupsFor(areaKey).filter(g=>!g.archived||g.id===ctx.groupId).map(g=>[g.id,g.name])]
 const stateValues=school?['待办','进行中','完成']:book?['想读','在读','读完']:['准备学习','学习中','已学完']
 let html=input(book?'书名':'名称','title',ctx.title,'text','required maxlength="500"')+input(learning?'记录日期':'收藏时间','date',ctx.date||today,'date','required')
 if(!book)html+=select('类型','entryType',typesHere,ctx.entryType||(r?kindOf(r):mode)||typesHere[0])+select(learning?(school?'课程':'专题'):'资料分类','groupId',groupOptions,ctx.groupId??group)
 if(learning){html+=select('状态','state',stateValues,ctx.state||stateValues[0]);if(!book)html+=input(school?'考试或截止日期':'目标日期','due',ctx.due,'date')
 if(!school&&!book)html+=input('学习进度（%）','progress',ctx.progress,'number','min="0" max="100"')
 if(book)html+=input('作者','author',ctx.author)+input('总页数','pages',ctx.pages,'number','min="1" max="999999"')+input('已读页数','page',ctx.page,'number','min="0" max="999999"')+area('摘抄','excerpt',ctx.excerpt)+uploadField('书封','cover',ctx.cover,true)
 }
 html+=input('标签（空格或逗号分隔）','tag',ctx.tag)+input('原文或资料链接','url',ctx.url,'url')+area(book?'阅读感想':learning?'笔记正文':'资料内容','note',ctx.note)+uploadField('附件','attachments',ctx.attachments)
 form(r?'编辑记录':book?'添加书籍':learning?'添加学习记录':'新建收藏',html,async d=>{
  if(book&&d.pages&&Number(d.page)>Number(d.pages))throw Error('已读页数不能超过总页数')
  if(!learning&&d.entryType==='网页收藏'&&!d.url)throw Error('请填写原文链接')
  d.kind=learning?v:(ctx.kind||'其他小信息')
  if(!r&&learning&&school)d.course=groupBy(d.groupId)?.name||''
  if(r)await patch(r,d);else await request(base,'POST',d)
 });bindUploads()
}
function shelf(items){
 if(!learning){
  const shapes={documents:[255,220],web:[236,232],ideas:[275,225]}
  return '<div class="object-shelf info-objects">'+items.map(([v,label,img,more])=>{
   const itemsOfType=rows.filter(r=>r.archived!=='1'&&kindOf(r)===label)
   const [w,h]=shapes[img]
   return `<a class="shelf-object" aria-label="进入${label}，共 ${itemsOfType.length} 份" href="${esc(href(v,more))}"><span class="folder-art ${img}" style="--ratio:${w/h}"><img src="${asset(img)}" alt=""><span class="folder-index"><strong>${itemsOfType.length} 份收藏</strong><span>${esc(itemsOfType[0]?.title||'尚无收藏')}</span></span></span></a>`
  }).join('')+'</div>'
 }
 return `<div class="object-shelf">${items.map(([v,label,img,more])=>`<a class="shelf-object" href="${href(v,more)}"><span class="plaque">${label}</span><img src="${asset(img)}" alt=""><b>进入${label} ›</b></a>`).join('')}</div>`
}
function overview(){
 mast(title)
 if(learning){
 const quotes=groupsFor('quote'),idx=(Math.floor(Date.parse(today)/86400000)+quoteOffset)%Math.max(quotes.length,1),q=quotes[idx]
 return shelf([['school','学校','school'],['self','自学','self'],['books','读书','reading']])+`<section class="vellum daily"><h2>每日一句</h2><p>${esc(q?.name||'写下今天想记住的一句话。')}</p><div>${action('nextQuote','换一句')}${q?action('editGroup','编辑',q.id):''}${action('newGroup','＋ 添加','quote')}</div></section>`
 }
 const short=r=>link(r.title,'detail',{id:r.id})
 return `<div class="shelf-tools">${link('搜索资料','collection')}${action('newEntry','＋ 新建收藏')}</div>`+shelf([['collection','资料文档','documents',{type:'资料文档'}],['collection','网页收藏','web',{type:'网页收藏'}],['collection','灵感笔记','ideas',{type:'灵感笔记'}]])+`<section class="vellum inbox"><div><h2>待整理</h2>${rows.filter(r=>kindOf(r)==='待整理'&&r.archived!=='1').slice(0,3).map(short).join('')||empty('收件夹已清空')}</div><div><h2>最近添加</h2>${rows.slice(0,3).map(short).join('')||empty('尚未收藏资料')}</div>${link('查看全部 ›','collection')}</section>`
}
function gTools(g){return `<div class="micro">${action('editGroup','改名',g.id)}${action('up','上移',g.id)}${action('down','下移',g.id)}${action('archiveGroup',g.archived?'恢复':'归档',g.id)}${action('delGroup','删除',g.id)}</div>`}
function rowButtons(r){return action('editEntry','编辑',r.id)+action('delEntry','删除',r.id)}
function schoolSelf(){
 const school=view==='school',key=school?'course':'topic',all=groupsFor(key).filter(g=>includeArchived||!g.archived)
 mast(school?'学校':'自学',title)
 const list=all.map((g,i)=>`<section class="${school?'wood-drawer':'topic-book'}">${school?'':`<img src="${asset('topic'+i%4)}" alt="">`}<a class="group-title" href="${href('group',{g:g.id})}">${esc(g.name)}${g.archived?'（归档）':''}</a>${school?`<img class="handle" src="${asset('handle')}" alt="">`:''}${link(school?'课程资料　｜　学习记录 ›':'查看笔记 ›','group',{g:g.id},'go-group')}${gTools(g)}</section>`).join('')
 const unresolved=rows.filter(r=>r.kind==='学校事务'&&['作业与报告','考试安排'].includes(kindOf(r)))
 const board=(type,label)=>`<section class="vellum"><h2>${label}</h2>${unresolved.filter(r=>kindOf(r)===type&&(type==='考试安排'||r.state!=='完成')).sort((a,b)=>(a.due||a.date).localeCompare(b.due||b.date)).map(r=>`<div class="course-check">${action('check',r.state==='完成'?'☑':'□',r.id)}${action('editEntry',r.title,r.id)}<small>${esc(r.due)}</small>${action('delEntry','删除',r.id)}</div>`).join('')||empty('暂无安排')}${action('schoolEntry','＋ 添加',type)}</section>`
 return `<div class="shelf-tools">${action('newGroup',school?'＋ 添加课程':'＋ 新增专题',key)}${action('toggleArchive',includeArchived?'隐藏归档':'含归档目录')}${link('未分类记录','group',{g:school?'school-inbox':'self-inbox'})}</div><div class="${school?'school-layout':''}"><div class="${school?'drawers':'topic-shelf'}">${list||`<div class="vellum">${empty('从第一门课程开始。')}${action('newGroup','添加课程','course')}</div>`}</div>${school?`<aside class="boards">${board('作业与报告','待办 · 未完成')}${board('考试安排','期末考试')}</aside>`:''}</div>`
}
function matched(r){return (!query||[r.title,r.tag,r.note,r.memo,r.author,r.url,r.extra,r.excerpt,groupBy(r.groupId)?.name].join(' ').toLowerCase().includes(query.toLowerCase()))&&(!tag||tags(r).includes(tag))}
function searchBox(records){return `<input id="search" type="search" placeholder="搜索名称、标签或内容" value="${esc(query)}" aria-label="搜索记录"><select id="tags" aria-label="筛选标签">${opts([['','全部标签'],...new Set(records.flatMap(tags))],tag)}</select>`}
function preview(r){const f=listFiles(r).find(f=>f.mime.startsWith('image/'))||fileBy(r.cover);return f?urlFile(f.id):asset(learning?'reading':kindOf(r)==='网页收藏'?'web':kindOf(r)==='灵感笔记'?'ideas':'documents')}
function learnGroup(){
 const g=groupBy(group),book=view==='books',school=g?.area==='course'||group==='school-inbox'
 const list=rows.filter(r=>book?r.kind==='读书':r.kind===(school?'学校事务':'自学')&&(g?r.groupId===g.id:!groupBy(r.groupId)))
 mast(book?'读书':g?.name||'未分类记录',title)
 const tabs=book?['想读','在读','读完']:school?schoolTypes:['学习笔记','文档资料','网页链接','知识卡片']
 const visible=list.filter(r=>matched(r)&&(!mode||(book?r.state:kindOf(r))===mode))
 return `<section class="vellum"><div class="room-bar">${!book?link('← '+(school?'学校':'自学'),school?'school':'self'):''}${action('newEntry',book?'＋ 添加书籍':'＋ 添加记录')}${searchBox(list)}</div><div class="room-tabs">${['',...tabs].map(k=>action('mode',k||'全部',k,k===mode?'active':'')).join('')}</div><div class="register">${visible.map(r=>`<article><img src="${preview(r)}" alt=""><div>${link(r.title,'detail',{id:r.id})}<small>${esc([book?r.author:kindOf(r),r.state,book&&r.pages?(r.page||0)+' / '+r.pages+' 页':'',r.due,r.tag].filter(Boolean).join(' · '))}</small></div><div>${rowButtons(r)}</div></article>`).join('')||empty('尚无匹配记录，可在这里添加。')}</div></section>`
}
function collection(){
 mast('资料收藏',title)
 const cats=groupsFor('category'),list=rows.filter(r=>(includeArchived||r.archived!=='1')&&(!group||r.groupId===group)&&(!mode||(mode==='星标'?r.star==='1':kindOf(r)===mode))&&matched(r))
 list.sort((a,b)=>sort==='名称'?a.title.localeCompare(b.title,'zh-CN'):sort==='最早收藏'?a.date.localeCompare(b.date):b.date.localeCompare(a.date))
 const pages=Math.max(1,Math.ceil(list.length/12));page=Math.min(page,pages)
 return `<section class="case"><div class="room-bar">${['',...types,'星标'].map(k=>action('mode',k||'全部',k,k===mode?'active':'' )).join('')}${action('newEntry','＋ 添加资料')}</div><div class="binder"><aside class="vellum"><h2>资料分类</h2>${action('filterGroup','全部分类','',!group?'active':'')}${cats.map(g=>`<div>${action('filterGroup',g.name,g.id,group===g.id?'active':'')}${group===g.id?action('editGroup','改名',g.id):''}</div>`).join('')}${action('newGroup','＋ 新建分类','category')}</aside><section class="vellum"><div class="room-bar">${searchBox(rows)}${action('manageTags','管理标签')}<select id="sort" aria-label="排序">${opts(['最近添加','最早收藏','名称'],sort)}</select>${action('toggleView',show==='列表'?'图文视图':'列表视图')}${action('toggleArchive',includeArchived?'隐藏归档':'含归档')}</div><div class="bulk"><span>已选 ${selected.size} 项</span>${action('batch','批量归档')}${action('selectPage','选中本页')}</div><div class="register ${show==='列表'?'':'tiles'}">${list.slice((page-1)*12,page*12).map(r=>`<article><input type="checkbox" data-select="${r.id}" aria-label="选择 ${esc(r.title)}" ${selected.has(r.id)?'checked':''}><img src="${preview(r)}" alt=""><div>${link(r.title,'detail',{id:r.id})}<small>${esc([kindOf(r),groupBy(r.groupId)?.name||'未分类',r.date,r.tag,r.archived==='1'?'已归档':''].filter(Boolean).join(' · '))}</small></div>${action('star',r.star==='1'?'★':'☆',r.id)}</article>`).join('')||empty('没有匹配的收藏。')}</div><div class="pager">${page>1?action('prev','上一页'):''} ${page} / ${pages} ${page<pages?action('next','下一页'):''}</div></section></div></section>`
}
function detail(){
 const r=byId(id);mast(learning?'学习记录':'资料详情',learning?'学习管理':'资料收藏');if(!learning)$('back').href=href('collection')
 if(!r)return empty('这条记录已被移除。')
 const attachments=listFiles(r),f=attachments.find(x=>x.id===p.get('file'))||attachments[0]
 const note=learning?'note':'memo'
 const filePreview=f?(f.mime.startsWith('image/')?`<img class="doc-image" alt="${esc(f.name)}" src="${urlFile(f.id)}">`:f.mime==='application/pdf'?`<iframe title="PDF 原文" src="${urlFile(f.id)}"></iframe>`:f.mime.startsWith('text/plain')?`<iframe title="文本原件" src="${urlFile(f.id)}"></iframe>`:empty('此文档可下载并用本机办公软件打开。')):''
 return `<div class="detail-spread"><article class="vellum"><h2>${esc(r.title)}</h2><small>${esc(kindOf(r))} · ${esc(r.date)}</small><p class="lines">${esc((learning?r.excerpt:r.note)||'')}</p>${filePreview}${attachments.map(x=>`<div>${link(x.name,'detail',{id:r.id,file:x.id})} <a href="${urlFile(x.id)}?download" download>下载原件</a></div>`).join('')}${r.url?`<a class="plaque" href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">打开原文 ↗</a>`:''}${r.extra?`<p>${esc(r.extra)}</p>`:''}</article><section class="vellum"><h2>我的笔记</h2><textarea id="memo" aria-label="我的笔记">${esc(r[note]||'')}</textarea>${action('saveMemo','保存笔记',r.id)}</section><aside class="vellum"><h3>资料索引</h3><p>${esc(groupBy(r.groupId)?.name||r.course||'未分类')}</p><p>${esc(r.tag||'暂无标签')}</p>${rowButtons(r)}${!learning?action('star',r.star==='1'?'★ 已收藏':'☆ 加星标',r.id)+action('archive',r.archived==='1'?'恢复收藏':'归档',r.id):action('courseTask','加入任务管理',r.id)}</aside></div>`
}
function render(){
 p=params();view=p.get('view')||'';group=p.get('g')||'';id=p.get('id')||''
 const html=!view?overview():view==='detail'?detail():learning?(view==='school'||view==='self'?schoolSelf():learnGroup()):collection()
 el.innerHTML=html
}
el.addEventListener('input',e=>{if(e.target.id==='search'){query=e.target.value;page=1;render();const i=$('search');i.focus();i.setSelectionRange(i.value.length,i.value.length)}})
el.addEventListener('change',e=>{if(e.target.dataset.select){if(e.target.checked)selected.add(e.target.dataset.select);else selected.delete(e.target.dataset.select)}else if(e.target.id==='tags'){tag=e.target.value;page=1}else if(e.target.id==='sort'){sort=e.target.value;page=1}else return;render()})
el.addEventListener('click',async e=>{
 const b=e.target.closest('[data-act]');if(!b)return
 const a=b.dataset.act,k=b.dataset.key,r=byId(k),g=groupBy(k)
 try{
 if(a==='newEntry'||a==='schoolEntry'){
 const s=view==='school'||groupBy(group)?.area==='course'||group==='school-inbox'
 entryForm(null,{kind:learning?(view==='books'?'读书':s?'学校事务':'自学'):'其他小信息',groupId:groupBy(group)?.id||'',entryType:a==='schoolEntry'?k:mode||undefined})
 }else if(a==='editEntry')entryForm(r)
 else if(a==='delEntry'){if(confirm('删除「'+r.title+'」？')){await request(base+'/'+k,'DELETE',{version:r.version});if(view==='detail')go(learning?'group':'collection',learning?{g:r.groupId}:{});else await load()}}
 else if(a==='saveMemo'){await patch(r,{[learning?'note':'memo']:$('memo').value});await load();message('笔记已保存')}
 else if(a==='star'||a==='archive'||a==='check'){const d=a==='check'?{state:r.state==='完成'?'待办':'完成'}:a==='star'?{star:r.star==='1'?'':'1'}:{archived:r.archived==='1'?'':'1'};await patch(r,d);await load()}
 else if(a==='manageTags'){
  const all=[...new Set(rows.flatMap(tags))].sort((a,b)=>a.localeCompare(b,'zh-CN'))
  if(!all.length){message('编辑资料并添加第一个标签后，即可在这里统一管理。');return}
  form('管理资料标签',select('已有标签','tag',all,tag||all[0])+select('操作','action',[['rename','在全部资料中改名'],['remove','从全部资料中移除']])+input('新名称（改名时填写）','replacement'),async d=>{
   if(d.action==='remove'&&!confirm('从全部资料中移除「'+d.tag+'」标签？'))throw Error('已取消移除')
   d.replacement=d.replacement.trim()
   await request('/api/admin/info-tags','POST',d)
   if(tag===d.tag)tag=d.action==='rename'?d.replacement:''
  })
 }
 else if(a==='newGroup'||a==='editGroup')groupForm(g?.area||k,g)
 else if(['up','down','delGroup','archiveGroup'].includes(a)){if(a==='delGroup'&&!confirm('删除此目录？'))return;await request('/api/admin/study-group','POST',{...g,action:a==='delGroup'?'delete':a,archived:a==='archiveGroup'?!g.archived:g.archived});await load()}
 else if(a==='courseTask'){await request('/api/admin/course-task','POST',{id:k});message('已关联到任务日历')}
 else if(a==='batch'){if(!selected.size){message('请先选择资料');return}if(!confirm('归档所选的 '+selected.size+' 项资料？'))return;await request('/api/admin/info-archive','POST',{items:[...selected].map(id=>({id,version:byId(id).version}))});selected.clear();await load()}
 else if(a==='filterGroup'){const u=new URL(location.href);u.searchParams.set('g',k);history.replaceState(null,'',u);page=1;render()}
 else{if(a==='nextQuote')quoteOffset++;if(a==='mode'){mode=k;page=1}if(a==='toggleView')show=show==='列表'?'图文':'列表';if(a==='toggleArchive')includeArchived=!includeArchived;if(a==='prev')page--;if(a==='next')page++;if(a==='selectPage')el.querySelectorAll('[data-select]').forEach(x=>selected.add(x.dataset.select));render()}
 }catch(err){message(err.message)}
})
$('layout').insertAdjacentHTML('afterbegin',navigationHTML(room))
$('login').onsubmit=async e=>{e.preventDefault();try{await request('/api/login','POST',{password:e.target.password.value});e.target.reset();await load()}catch(e){message(e.message)}}
$('logout').onclick=async()=>{await request('/api/logout','POST',{});location.reload()}
mode=params().get('type')||''
load().catch(e=>{if($('gate').hidden)message(e.message)})
addEventListener('pageshow',e=>{if(e.persisted)load().catch(e=>message(e.message))})
