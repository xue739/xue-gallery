const $ = id => document.getElementById(id)
const cats = [{id:'daily',name:'日常照片'}, {id:'fine',name:'精细照片'}, {id:'travel',name:'旅行照片'}, {id:'hobby',name:'爱好照片'}]
const catName = id => cats.find(cat=>cat.id===id)?.name || '全部照片'
const base = '/api/admin/photos'
const photoUrl = (id,size) => '/xue-gallery/workbench/assets/rooms/'+encodeURIComponent(id)+'.webp'
let state = {photos:[],covers:{},wall:null}
let filter='all', query='', sort='new', current=null, batchMode=false, uploading=false
const selected=new Set()
const getAll=()=>state.photos
const getPhoto=id=>state.photos.find(p=>p.id===id)
const status=text=>{ $('albumStatus').textContent=text }
function make(tag,cls,text) {
  const node=document.createElement(tag)
  if(cls) node.className=cls
  if(text!==undefined) node.textContent=text
  return node
}
function photoImage(p,cls) {
  const image=make('img',cls)
  image.loading='lazy'; image.decoding='async'; image.alt=p.name; image.src=photoUrl(p.id,'thumb')
  return image
}
function currentList() {
  return state.photos.filter(p=>(filter==='all'||p.cat===filter)&&p.name.toLowerCase().includes(query))
    .sort((a,b)=>sort==='name'?a.name.localeCompare(b.name,'zh-CN'):sort==='old'?a.added-b.added:b.added-a.added)
}
function selectFilter(id) {
  filter=id; selected.clear()
  if(id!=='all') $('uploadCategory').value=id
  render()
}
function showLogin() {
  if($('photoModal').open) $('photoModal').close()
  $('modalPhoto').removeAttribute('src')
  state={photos:[],covers:{},wall:null}; selected.clear(); current=null
  render()
  $('album').hidden=true; $('loginView').hidden=false
}
async function request(url, options={}) {
  const response=await fetch(url,{cache:'no-store',...options})
  if(response.ok)$('signOut').hidden=response.headers.get('X-Studio-Access')==='local'
  const data=await response.json()
  if(response.status===401) showLogin()
  if(!response.ok) throw Error(data.error||'请求失败，请重试')
  return data
}
async function load() {
  state=await request(base)
  $('album').hidden=false; $('loginView').hidden=true; render()
}
async function change(action,ids,fields={}) {
  state=await request(base,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,ids,...fields})})
  render()
}
function report(error) {
  const message=error.message||'操作失败，请重试'
  if(!$('loginView').hidden) $('loginStatus').textContent=message
  else if($('photoModal').open) $('photoMeta').textContent=message
  else status(message)
}
function handle(id,fn) { $(id).onclick=()=>Promise.resolve().then(fn).catch(report) }
function selectionBox(p) {
  const label=make('label','select-photo')
  const input=make('input'); input.type='checkbox'; input.checked=selected.has(p.id)
  input.setAttribute('aria-label','选择 '+p.name)
  input.onchange=()=>{if(input.checked) selected.add(p.id);else selected.delete(p.id);updateBatch()}
  label.append(input,'选择');return label
}
function updateBatch() {
  $('batch').setAttribute('aria-pressed',String(batchMode))
  $('batch').textContent=batchMode?'退出批量分类':'批量分类'
  $('batchTools').hidden=!batchMode
  $('selectionCount').textContent='已选 '+selected.size+' 张'
  $('moveSelected').disabled=!selected.size
}
function openPicker(){ $('filePicker').click() }
async function uploadFiles(files) {
  if(uploading)return
  const cat=$('uploadCategory').value
  uploading=true; $('uploadButton').disabled=true
  let added=0, failures=[]
  try {
    for(const [index,file] of files.entries()){
      status('正在添加第 '+(index+1)+' / '+files.length+' 张照片…')
      try{await request(base+'?'+new URLSearchParams({cat,file:file.name}),{method:'POST',body:file}); added++}
      catch(error){failures.push(file.name+'（'+error.message+'）');if(!$('loginView').hidden)break}
    }
    if(added){filter=cat; query=''; $('searchPhotos').value='';selected.clear();await load()}
    status('已添加 '+added+' 张照片'+(failures.length?'。未添加 '+failures.join('、'):''))
  }catch(error){report(error)}finally{uploading=false;$('uploadButton').disabled=false}
}
function render(){
 const all=getAll(),list=currentList();$("albumSummary").textContent=all.length+" 张照片 · 4 个分类相册";$("galleryTitle").textContent=filter==="all"?"全部照片":catName(filter);$("galleryCount").textContent=list.length+" 张照片"+(query?" · 搜索结果":"");
 const nav=$("railNav");nav.replaceChildren();for(const c of [{id:"all",name:"全部照片"},...cats]){const b=make("button");b.type="button";b.setAttribute("aria-current",String(c.id===filter));b.append(make("span",null,c.name),make("small",null,String(c.id==="all"?all.length:all.filter(p=>p.cat===c.id).length)));b.onclick=()=>selectFilter(c.id);nav.append(b)}
 const shelf=$("albumShelf");shelf.replaceChildren();for(const c of cats){const a=all.filter(p=>p.cat===c.id);const b=make("button","album-cover");b.type="button";b.setAttribute("aria-pressed",String(filter===c.id));const p=a.find(p=>p.id===state.covers[c.id])||a[0];if(p)b.append(photoImage(p,"cover-img"));else{const empty=make("div","cover-empty"),span=make("span");span.append(make("b",null,"＋"),make("small",null,"待添加照片"));empty.append(span);b.append(empty)}const cap=make("div","cover-caption");cap.append(make("span",null,c.name),make("small",null,a.length+" 张"));b.append(cap);b.onclick=()=>selectFilter(c.id);shelf.append(b)}
 const grid=$("photoGrid");grid.replaceChildren();if(!list.length){const blank=make("div","empty-gallery");blank.append(make("p",null,query?"没有找到匹配的照片。":"这个相册还没有照片。"));const b=make("button","album-action",query?"清除搜索":"上传照片");b.onclick=()=>{if(query){$("searchPhotos").value="";query="";render()}else openPicker()};blank.append(b);grid.append(blank)}
 for(const p of list){const card=make("article","photo-card"),btn=make("button","photo-open");btn.type="button";btn.setAttribute("aria-label","查看 "+p.name);btn.append(photoImage(p));btn.onclick=()=>openPhoto(p.id);const info=make("div","photo-info"),labels=make("div");labels.append(make("div","photo-title",p.name),make("div","photo-cat",catName(p.cat)));info.append(labels);if(p.id===state.wall)info.append(make("span","wall-mark","墙面照片"));if(batchMode)card.append(selectionBox(p));card.append(btn,info);grid.append(card)}
 $("showAll").hidden=filter==="all"&&!query;updateBatch();
}
const area=$("albumMain");let depth=0;area.addEventListener("dragenter",e=>{if(e.dataTransfer.types.includes("Files")){e.preventDefault();depth++;area.classList.add("drop-active")}});area.addEventListener("dragover",e=>{if(e.dataTransfer.types.includes("Files"))e.preventDefault()});area.addEventListener("dragleave",()=>{if(--depth<=0){depth=0;area.classList.remove("drop-active")}});area.addEventListener("drop",e=>{if(!e.dataTransfer.files.length)return;e.preventDefault();depth=0;area.classList.remove("drop-active");uploadFiles([...e.dataTransfer.files])});
function openPhoto(id){const p=getPhoto(id);if(!p)return;current=id;const im=$("modalPhoto");im.src=photoUrl(p.id,"original");im.alt=p.name;$("editName").value=p.name;$("editCategory").value=p.cat;$("photoMeta").textContent=catName(p.cat);if(p.w&&p.h)$("photoMeta").textContent+=" · "+p.w+" × "+p.h;else im.onload=()=>{if(current===p.id)$("photoMeta").textContent=catName(p.cat)+" · "+im.naturalWidth+" × "+im.naturalHeight};$("setWall").textContent=p.id===state.wall?"已设为墙面照片":"设为主页墙面照片";$("setWall").disabled=p.id===state.wall;$("setCover").disabled=state.covers[p.cat]===id;$("setCover").textContent=$("setCover").disabled?"已设为分类封面":"设为分类封面";const a=currentList(),i=a.findIndex(k=>k.id===id);$("previousPhoto").disabled=i<=0;$("nextPhoto").disabled=i<0||i===a.length-1;if(!$("photoModal").open)$("photoModal").showModal()}
$("closeModal").onclick=()=>$("photoModal").close();
function navPhoto(step){const a=currentList(),i=a.findIndex(x=>x.id===current);if(i>=0&&a[i+step])openPhoto(a[i+step].id)}
$("previousPhoto").onclick=()=>navPhoto(-1);$("nextPhoto").onclick=()=>navPhoto(1);
window.addEventListener("keydown",e=>{if(!$("photoModal").open||["INPUT","SELECT","TEXTAREA"].includes(e.target.tagName))return;if(e.key==="ArrowLeft")navPhoto(-1);if(e.key==="ArrowRight")navPhoto(1)});
$('batchCat').innerHTML=$('uploadCategory').innerHTML
$('batch').onclick=()=>{batchMode=!batchMode;selected.clear();render()}
$('selectAll').onclick=()=>{for(const photo of currentList())selected.add(photo.id);render()}
handle('moveSelected',async()=>{
  await change('move',[...selected],{cat:$('batchCat').value})
  selected.clear();render();status('所选照片已移入'+catName($('batchCat').value))
})
$('searchPhotos').oninput=e=>{query=e.target.value.trim().toLowerCase();selected.clear();render()}
$('sortPhotos').onchange=e=>{sort=e.target.value;render()}
$('showAll').onclick=()=>{query='';$('searchPhotos').value='';selectFilter('all')}
$('uploadButton').onclick=openPicker
$('filePicker').onchange=async e=>{await uploadFiles([...e.target.files]);e.target.value=''}
handle('saveEdit',async()=>{
  await change('edit',[current],{name:$('editName').value.trim(),cat:$('editCategory').value})
  $('photoModal').close();status('照片信息已保存')
})
for(const [id,action] of [['setWall','wall'],['setCover','cover']])handle(id,async()=>{
  await change(action,[current]);openPhoto(current)
})
$('downloadPhoto').onclick=()=>{const a=make('a');a.href=photoUrl(current,'original')+'?download';a.download=getPhoto(current).file;a.click()}
handle('deletePhoto',async()=>{
  const p=getPhoto(current)
  if(!confirm('确定从私人相册移除「'+p.name+'」吗？设备上的源文件会保留。')) return
  await change('delete',[p.id]);selected.delete(p.id);$('photoModal').close();render();status('照片已移除')
})
$('photoModal').addEventListener('close',()=>{$('modalPhoto').removeAttribute('src');current=null})
$('photoLogin').onsubmit=async e=>{
  e.preventDefault()
  try{
    await request('/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password:$('password').value})})
    $('password').value='';$('loginStatus').textContent='';await load()
  }catch(error){report(error)}
}
handle('signOut',async()=>{await request('/api/logout',{method:'POST'});showLogin();$('loginStatus').textContent='已退出登录'})
window.addEventListener('pageshow',e=>{if(e.persisted)load().catch(report)})
load().catch(error=>{showLogin();if(!error.message.includes('先登录'))report(error)})
