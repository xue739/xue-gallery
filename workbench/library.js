const $ = id => document.getElementById(id)
const api = '/api/admin/assets'
const source = (asset,variant='thumb') => '/xue-gallery/workbench/assets/rooms/'+asset.id+'.webp'
const parent = path => path.split('/').slice(0,-1).join('/')
const leaf = path => path.split('/').at(-1)
const under = (folder,root) => !root || folder===root || folder.startsWith(root+'/')
let data={folders:[],files:[]}, folder='', results=[], limit=24, current=null
let notesByFolder=new Map(), textCache=new Map(), revision=0
function setCatalog(catalog){
  data=catalog
  notesByFolder=new Map()
  textCache=new Map()
  for(const file of data.files){
    if(!file.text)continue
    if(!notesByFolder.has(file.folder))notesByFolder.set(file.folder,[])
    notesByFolder.get(file.folder).push(file)
  }
}
function readNote(file){
  const cache=textCache
  if(!cache.has(file.id)){
    const job=fetch(source(file,'original'),{cache:'no-store'}).then(async response=>{
      if(response.status===401&&cache===textCache)gate()
      if(!response.ok)throw Error('提示词暂时无法读取')
      const bytes=new Uint8Array(await response.arrayBuffer())
      if(bytes[0]===255&&bytes[1]===254)return new TextDecoder('utf-16le').decode(bytes)
      if(bytes[0]===254&&bytes[1]===255)return new TextDecoder('utf-16be').decode(bytes)
      try{return new TextDecoder('utf-8',{fatal:true}).decode(bytes)}
      catch{return new TextDecoder('gb18030').decode(bytes)}
    }).catch(error=>{cache.delete(file.id);throw error})
    cache.set(file.id,job)
  }
  return cache.get(file.id)
}
function promptPanel(notes){
  const panel=el('section','prompt-leaf')
  for(const file of notes){
    const head=el('header','prompt-head'),body=el('pre','prompt-body','正在读取提示词…')
    const copy=button('复制全文',async()=>{
      try{await navigator.clipboard.writeText(body.textContent);copy.textContent='已复制'}
      catch{const range=document.createRange();range.selectNodeContents(body);const selection=getSelection();selection.removeAllRanges();selection.addRange(range);copy.textContent='原文已选中'}
    })
    copy.disabled=true
    head.append(el('h3',null,notes.length===1?'提示词':file.name),copy)
    panel.append(head,body)
    const fill=()=>readNote(file).then(text=>{
      body.textContent=text;copy.disabled=false
    }).catch(()=>{
      body.replaceChildren(button('读取失败，重新读取',fill))
    })
    fill()
  }
  return panel
}
function el(tag,cls,text) {
  const node=document.createElement(tag)
  if(cls)node.className=cls
  if(text!==undefined)node.textContent=text
  return node
}
function button(label,callback,cls) {
  const b=el('button',cls,label);b.type='button';b.onclick=callback;return b
}
function go(path){
  const url=new URL(location.href)
  if(path)url.searchParams.set('folder',path);else url.searchParams.delete('folder')
  history.pushState(null,'',url);readRoute()
}
function readRoute(){
  const requested=new URLSearchParams(location.search).get('folder')
  folder=data.folders.includes(requested)?requested:''
  limit=24;render()
}
window.addEventListener('popstate',readRoute)
function count(path){return data.files.filter(f=>under(f.folder,path)).length}
function thumb(f){const img=el('img');img.alt='';img.loading='lazy';img.decoding='async';img.src=source(f);return img}
function tree(){
  const root=$('tree')
  root.replaceChildren()
  function link(path,label){
    const b=button(label+' · '+count(path),()=>go(path));b.setAttribute('aria-current',String(folder===path));return b
  }
  function branch(path,container){
    const children=data.folders.filter(f=>parent(f)===path)
    if(!children.length){container.append(link(path,leaf(path)));return}
    const details=el('details');details.open=!!folder&&under(folder,path)
    details.append(el('summary',null,leaf(path)+' · '+count(path)),link(path,'全部'+leaf(path)))
    for(const child of children)branch(child,details)
    container.append(details)
  }
  root.append(link('','全部素材'))
  for(const path of data.folders.filter(f=>!parent(f)))branch(path,root)
}
function renderItems(){
  const term=$('find').value.trim().toLocaleLowerCase(), kind=$('kind').value
  results=data.files.filter(f=>under(f.folder,folder) && (f.name+' '+f.folder).toLocaleLowerCase().includes(term)
      && (kind==='all'||(kind==='paired'?!f.text&&notesByFolder.has(f.folder):(kind==='text')===f.text)))
  $('count').textContent=results.length+' 件'+(term?' · 搜索结果':'')
  const grid=$('items');grid.replaceChildren()
  for(const f of results.slice(0,limit)){
    const card=el('article','photo-card')
    const open=button('',()=>openAsset(f),'photo-open')
    open.setAttribute('aria-label','查看 '+f.name)
    open.append(f.text?el('span','text-tile','提示词手记'):thumb(f))
    const labels=el('div')
    labels.append(el('div','photo-title',f.name.replace(/\.[^.]+$/,'')),el('div','photo-cat',f.folder.split('/').join(' / ')))
    const caption=el('div','photo-info');caption.append(labels)
    const figure=el('div','asset-figure');figure.append(open,caption);card.append(figure)
    const notes=!f.text&&notesByFolder.get(f.folder)
    if(notes){card.classList.add('paired');card.append(promptPanel(notes))}
    grid.append(card)
  }
  if(!results.length)grid.append(el('p','empty-gallery','这个范围里还没有匹配的素材。'))
  $('more').hidden=results.length<=limit
}
function render(){
  tree()
  const crumbs=$('crumbs');crumbs.replaceChildren(button('素材柜',()=>go('')))
  let path=''
  for(const part of folder.split('/').filter(Boolean)){
    path+=(path?'/':'')+part
    const target=path
    crumbs.append(' › ',button(part,()=>go(target)))
  }
  $('heading').textContent=folder?leaf(folder):'全部素材'
  $('stats').textContent=data.files.filter(f=>!f.text).length+' 张图片 · '+data.files.filter(f=>f.text).length+' 份提示词'
  const shelf=$('folders');shelf.replaceChildren()
  for(const child of data.folders.filter(f=>parent(f)===folder)){
    const drawer=button('',()=>go(child),'drawer')
    const cover=data.files.find(f=>!f.text&&under(f.folder,child))
    if(cover)drawer.append(thumb(cover))
    const label=el('span',null,leaf(child));label.append(el('small',null,count(child)+' 件'));drawer.append(label);shelf.append(drawer)
  }
  renderItems()
}
function gate(){
  revision++
  if($('viewer').open)$('viewer').close()
  setCatalog({folders:[],files:[]});render()
  $('cabinet').hidden=true;$('gate').hidden=false
}
async function load(){
  const request=++revision
  try{
    const r=await fetch(api,{cache:'no-store'})
    if(request!==revision)return
    if(r.ok)$('logout').hidden=r.headers.get('X-Studio-Access')==='local'
    if(r.status===401){gate();return}
    if(!r.ok)throw Error('素材目录暂时无法读取，请再试一次。')
    const catalog=await r.json()
    if(request!==revision)return
    if($('viewer').open)$('viewer').close()
    setCatalog(catalog);$('gate').hidden=true;$('cabinet').hidden=false;readRoute()
  }catch(e){if(request!==revision)return;if($('cabinet').hidden){gate();$('loginMessage').textContent=e.message}else $('count').textContent=e.message}
}
async function openAsset(f){
  current=f
  $('location').textContent=f.folder.split('/').join(' / ');$('title').textContent=f.name
  $('download').href=source(f,'original')+'?download';$('download').download=f.name
  $('prev').disabled=results[0]===f;$('next').disabled=results.at(-1)===f
  $('original').hidden=f.text;$('note').hidden=!f.text
  const notes=!f.text&&notesByFolder.get(f.folder)
  $('imageNotes').hidden=!notes
  $('imageNotes').replaceChildren(...(notes?[promptPanel(notes)]:[]))
  $('imageNotes').parentElement.classList.toggle('paired',Boolean(notes))
  if(!$('viewer').open)$('viewer').showModal()
  if(!f.text){$('original').alt=f.name;$('original').src=source(f,'original');return}
  $('original').removeAttribute('src');$('note').textContent='正在打开手记…'
  try{
    const note=await readNote(f)
    if(current===f)$('note').textContent=note
  }catch{if(current===f)$('note').textContent='手记暂时无法读取。'}
}
function step(delta){const f=results[results.indexOf(current)+delta];if(f)openAsset(f)}
$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1)
$('viewer').onkeydown=e=>{if(e.key==='ArrowRight')step(1);if(e.key==='ArrowLeft')step(-1)}
$('viewer').onclose=()=>{current=null;$('original').removeAttribute('src');$('note').textContent='';$('imageNotes').replaceChildren()}
$('close').onclick=()=>$('viewer').close()
$('refresh').onclick=load
$('more').onclick=()=>{limit+=24;renderItems()}
$('find').oninput=$('kind').onchange=()=>{limit=24;renderItems()}
$('login').onsubmit=async e=>{
  e.preventDefault()
  try{
    const r=await fetch('/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password:$('password').value})})
    if(!r.ok)throw Error((await r.json()).error)
    $('password').value='';$('loginMessage').textContent='';await load()
  }catch(error){$('loginMessage').textContent=error.message}
}
$('logout').onclick=async()=>{const r=await fetch('/api/logout',{method:'POST'});if(r.ok)gate()}
addEventListener('pageshow',event=>{if(event.persisted)load()})
load()
