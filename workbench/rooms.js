import {names,esc,popup,dialog} from './studio.js'
const $=selector=>document.querySelector(selector)
const $$=selector=>Array.from(document.querySelectorAll(selector))
const two=n=>String(n).padStart(2,'0')
const time=n=>two(Math.floor((n||0)/60))+':'+two(Math.floor((n||0)%60))
const icon=(path)=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>'
const icons={play:icon('M6 4L20 12L6 20Z'),pause:icon('M8 4V20M16 4V20'),full:icon('M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15'),zoom:icon('M20 20L15 15M17 10A7 7 0 1 1 3 10A7 7 0 1 1 17 10Z'),sound:icon('M3 9H7L12 5V19L7 15H3ZM16 8Q20 12 16 16M19 5Q26 12 19 19'),mute:icon('M3 9H7L12 5V19L7 15H3ZM16 9L22 15M22 9L16 15')}
const pic=(url,alt,attr='')=>url?`<img src="${esc(url)}" alt="${esc(alt)}" draggable="false" ${attr}>`:''
const art=name=>pic('/xue-gallery/workbench/art/'+name+'.webp','','class="scenery"')
const btn=(cmd,label,content=label,attr='')=>`<button data-do="${cmd}" title="${label}" aria-label="${label}" ${attr}>${content}</button>`
const anchor=(url,label,cls='')=>`<a class="${cls}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${label}</a>`
const scroll=(el,behavior='smooth')=>{
 const rail=el?.parentElement
 if(!rail)return
 rail.scrollTo({left:el.offsetLeft-(rail.clientWidth-el.offsetWidth)/2,behavior})
}
const wheel=el=>{if(el)el.addEventListener('wheel',e=>{
 if(Math.abs(e.deltaY)<=Math.abs(e.deltaX)||el.scrollWidth<=el.clientWidth+1)return
 if(e.deltaY<0?el.scrollLeft<=0:el.scrollLeft+el.clientWidth>=el.scrollWidth-1)return
 e.preventDefault(); el.scrollLeft+=e.deltaY
},{passive:false})}
let works,current,type,detail,preview,category='',page=0,shelf=0,images=[],lightIndex=0,lightList=[],isDeck=false,shot=0
const path=w=>'/'+type+'/'+w.slug+(preview?'?preview=1':'')
const listing=()=>works.filter(w=>!category||w.category===category)
const intro=(w,cap)=>detail?'':`<h2 style="--chars:${Math.max(1,w.title.length/cap)}">${detail?esc(w.title):`<a href="${path(w)}">${esc(w.title)}</a>`}</h2>`
const detailLink=(w,label)=>`<a class="details-link" href="${detail?'#notes':path(w)}">${label} ${detail?'↓':'→'}</a>`
const main=$('main')
function controls(){
 const options=[...new Set(works.map(w=>w.category).filter(Boolean))]
 if(detail){
  const i=works.indexOf(current),n=works.length
  return `<nav class="filters siblings">${n>1?`<a href="${path(works[(i-1+n)%n])}">← 上一件</a><a href="${path(works[(i+1)%n])}">下一件 →</a>`:''}<a href="#notes">作品手记 ↓</a></nav>`
 }
 const links=['',...options].map(c=>`<button data-cat="${esc(c)}" aria-pressed="${category===c}">${esc(c||(type==='apps'?'全部项目':'全部作品'))}</button>`).join('')
 return `<nav class="filters" aria-label="分类">${links}${type==='apps'&&listing().length>1?btn('projects','切换项目','切换项目 ⌄'):''}</nav>`
}
const frame=(w)=>`<div class="frame">${art('frame')}<div class="player">
 ${w.video?`<video playsinline preload="metadata" src="${esc(w.video)}" ${w.cover?'poster="'+esc(w.cover)+'"':''} aria-label="${esc(w.title)}"></video>
 ${btn('play','播放作品',icons.play,'class="start"')}
 <div class="transport">
 ${btn('play','播放',icons.play)}<output>${time(0)} / ${time(w.duration)}</output>
 <input type="range" class="seek" aria-label="播放进度" value="0" min="0" max="${w.duration||1}" step=".01">
 ${btn('mute','静音',icons.sound)}<input class="volume" aria-label="音量" type="range" value="1" min="0" max="1" step=".02">
 ${btn('full','全屏播放',icons.full)}
 </div>`:`<span>这部作品还没有上传成片</span>`}
 </div></div>`
function indexSection(title,count,content){
 return '<section class="index-section"><div class="index-title"><h3>'+title+'</h3><small>'+count+'</small></div>'+content+'</section>'
}
function cinema(w){
 const films=detail?w.gallery:listing()
 const strip=films.map((f,i)=>{
 const name=f.title||f.caption||'画面 '+two(i+1)
 return `<button class="cell ${f===w?'selected':''}" ${detail?'data-still="'+i+'"':'data-work="'+f.slug+'"'} aria-label="${esc(name)}">
 ${pic(f.cover||f.thumb||f.url,name,'loading="lazy"')}<span>${esc(name)}</span></button>`
 }).join('')
 const rows=[['背景',w.background],['工具',w.tools],['分工',w.role]].filter(x=>x[1])
 return `${frame(w)}<div class="beam">${art('light')}</div>
 <section class="film-info">${intro(w,6)}<p class="sub">${esc(w.category)} · ${time(w.duration)}</p>
 <div class="film-description"><p>${esc(w.summary||w.content)}</p>${rows.map(([k,v])=>`<p><b>${k}</b>　${esc(v)}</p>`).join('')}</div>
 <div class="actions">${w.video?btn('play','播放作品','播放作品','class="outline"'):''}${detailLink(w,detail?'创作手记':'作品详情')}</div></section>
 ${strip?indexSection(detail?'画面摘录':'影片目录',films.length+(detail?' 张':' 部'),`<div class="film-row">${btn('rail-l','向左浏览','‹','class="arrow"')}<div class="rail filmstrip">${strip}</div>${btn('rail-r','向右浏览','›','class="arrow"')}</div>`):''}`
}
function library(w){
 const group=listing(),n=w.pages.length,slots=group.slice(shelf,shelf+3)
 const names=['purple','navy','green']
 const books=names.map((color,i)=>{
 const f=slots[i]
 return f?`<button class="book ${color} ${f===w?'chosen':''}" data-work="${f.slug}" aria-label="${esc(f.title)}">${art(color)}<span>${esc(f.title)}</span></button>`:''
 }).join('')
 const thumbs=w.pages.map((p,i)=>`<button data-page="${i}" aria-label="第 ${i+1} 页">${pic(p.thumb||p.url,'第 '+(i+1)+' 页','loading="lazy"')}<span>${two(i+1)}</span></button>`).join('')
 return `<aside class="shelf"><div class="shelf-heading">${group.length>3?btn('shelf-l','上一排','‹'):''}作品目录${group.length>3?btn('shelf-r','下一排','›'):''}</div>${books}</aside>
 <section class="folio">${art('folio')}<div class="folio-info">${intro(w,5)}<span class="divider">✧</span><p>${esc(w.summary)}</p><small>共 ${n} 页</small>${detailLink(w,detail?'阅读手记':'作品详情')}</div>
 <div class="leaf">${n?`<button data-do="zoom" aria-label="放大当前页">${pic(w.pages[page].url,'第 '+(page+1)+' 页')}</button>`:'尚未上传文稿'}</div>
 ${n?`<div class="pagination">${btn('prev','上一页','←')}<output></output>${btn('next','下一页','→')}${btn('zoom','放大阅读',icons.zoom)}<progress aria-label="阅读进度" max="${n}" value="1"></progress>${btn('present','全屏演示',icons.full)}</div>
 ${btn('prev','向前翻页','‹','class="edge left"')}${btn('next','向后翻页','›','class="edge right"')}`:''}
 </section>${indexSection('文稿内页',n+' 页',`<div class="papers"><div class="rail thumbnails">${thumbs}</div>${n>4?btn('rail-r','更多页面','›','class="arrow"'):''}</div>`)}`
}
function desk(w){
 images=w.gallery.length?w.gallery:(w.cover?[{url:w.cover,caption:'项目展示'}]:[])
 const visual=w.cover||images[0]?.url
 const topics=[['summary','功能'],['background','背景'],['tools','技术'],['role','分工']].filter(([key])=>w[key])
 const tabs=topics.map(([key,name],i)=>`<button data-topic="${key}" aria-pressed="${i===0}">${name}</button>`).join('')
 return `<section class="board">${art('board')}<div class="board-info">${intro(w,7)}
 <span class="divider">✧</span><div class="category">${tabs||esc(w.category)}</div>
 <p class="app-copy">${esc(topics.length?w[topics[0][0]]:w.content)}</p>
 ${w.demo?anchor(w.demo,'体验工具 ↗','cta'):''}${detailLink(w,'开发手记')}</div></section>
 <section class="machine">${art('machine')}<div class="screen">
 ${visual?`<button class="monitor" data-do="monitor" title="放大查看">${pic(visual,w.title)}</button>`:''}
 ${w.video?`<video controls ${visual?'hidden':''} preload="none" playsinline src="${esc(w.video)}"></video>${visual?btn('demo','切换演示视频','演示视频 ▷','class="switch"'):''}`:''}
 </div></section>
 ${images.length?indexSection('项目图录',images.length+' 张',`<section class="scroll"><div class="rail steps">${images.map((p,i)=>`<button data-step="${i}" title="${esc(p.caption)}">${pic(p.thumb||p.url,p.caption,'loading="lazy"')}<span>${esc(p.caption||'图 '+two(i+1))}</span></button>`).join('')}</div>
 ${images.length>4?btn('rail-l','向左查看','‹','class="arrow"')+btn('rail-r','向右查看','›','class="arrow"') :''}</section>`):''}`
}
function notebook(w){
 const info=[['创作背景',w.background],['创作理念',w.concept],['作品介绍',w.content],['创作工具',w.tools],['个人分工',w.role],[type==='apps'?'开发流程':'制作流程',w.process],['提示词',w.prompts]]
 const title=({video:'放映手记',apps:'开发手记',slides:'画册手记'})[type]
 const visuals=type==='slides'?w.pages:w.gallery
 return `<article id="notes" class="journal ${type}"><div class="sheet">
 <div class="note-head"><span>${esc(w.category)} ${esc(w.date)}</span><button data-do="share">复制链接 ↗</button></div>
 <h2>${title}</h2>
 ${info.filter(r=>r[1]).map(([label,v])=>`<section><h3>${label}</h3><p>${esc(v)}</p></section>`).join('')}
 ${w.demo?anchor(w.demo,'体验工具 ↗','cta'):''} ${w.source?anchor(w.source,'查看源码 ↗','ink'):''}
 ${visuals.length?`<h3>${({video:'分镜与幕后',slides:'画册内页',apps:'项目图录'})[type]}</h3><div class="proofs">${visuals.map((f,i)=>`<button data-still="${i}">${pic(f.thumb||f.url,f.caption,'loading="lazy"')}<span>${esc(f.caption||'第 '+two(i+1)+' 页')}</span></button>`).join('')}</div>`:''}
 ${type==='slides'&&w.gallery.length?`<h3>设计素材</h3><div class="proofs">${w.gallery.map((f,i)=>`<button data-gallery="${i}">${pic(f.thumb||f.url,f.caption,'loading="lazy"')}${esc(f.caption)}</button>`).join('')}</div>`:''}
 <footer><a href="/${type}?work=${w.slug}">← 返回${names[type]}</a>${works.length>1?`<a href="${path(works[(works.indexOf(w)+1)%works.length])}">下一件作品 →</a>`:''}<a href="#main">回到顶部 ↑</a></footer></div></article>`
}
function render(){
 // Release the previous decoder and pending range requests before swapping reels.
 for(const old of $$('main video')){
  old.onpause=old.ontimeupdate=old.onloadedmetadata=old.onerror=null
  old.pause()
  old.removeAttribute('src')
  old.load()
 }
 const w=current
 document.title=(detail?w.title+' · ':'')+names[type]+' · 赵雪的创作室'
 document.body.classList.add('room-page')
 const activeLink=document.querySelector('.room-links a[href="/'+type+'"]');activeLink?.setAttribute('aria-current','page')
 const parent='/'+type+'?work='+w.slug
 const crumbs='<a href="/xue-gallery/workbench/">创作室</a><span aria-hidden="true">／</span>'+(detail?'<a href="'+parent+'">'+names[type]+'</a>':'<span>'+names[type]+'</span>')
 main.innerHTML='<div class="exhibit '+type+'"><div class="room-heading"><nav class="crumb" aria-label="当前位置">'+crumbs+'</nav><h1>'+esc(detail?w.title:names[type])+'</h1></div>'+controls()+'<div class="room-body">'+({video:cinema,slides:library,apps:desk})[type](w)+'</div></div>'+(detail?notebook(w):'')+(preview?'<a class="draft" href="/admin">预览中 · 返回管理</a>':'')
 $$('.rail,.filters').forEach(wheel)
 if(category)scroll($('.filters [aria-pressed=true]'),'instant')
 if(type==='video'){setVideo();scroll($('.cell.selected'),'instant')}
 if(type==='slides')updatePage(false)
 if(type==='apps'&&w.video&&!w.cover&&!w.gallery.length)$('.screen video').hidden=false
}

function choose(w){
 if(detail){if(current!==w)location.assign(path(w));return}
 const fromIndex=document.activeElement?.matches('[data-work]')
 current=w;page=0;shot=-1
 shelf=Math.floor(listing().indexOf(w)/3)*3
 const address=new URL(location.href)
 address.searchParams.set('work',w.slug)
 if(category)address.searchParams.set('category',category)
 else address.searchParams.delete('category')
 if(address.href!==location.href)history.pushState(null,'',address)
 render()
 if(fromIndex){
  const surface=main.querySelector('.frame,.folio,.machine')
  if(surface&&surface.getBoundingClientRect().bottom<120)surface.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'})
 }
}
const movie=()=>$('.player video')
function setVideo(){
 const video=movie()
 if(!video)return
 const player=$('.player'),seek=$('.seek')
 const sync=()=>{
  const playing=!video.paused
  player.classList.toggle('playing',playing)
  $('.exhibit').classList.toggle('rolling',playing)
  const toggle=$('.transport [data-do=play]')
  toggle.innerHTML=playing?icons.pause:icons.play
  toggle.ariaLabel=toggle.title=playing?'暂停':'播放'
  const btn=$('.actions button')
  btn.textContent=btn.ariaLabel=btn.title=playing?'暂停播放':'播放作品'
 }
 video.onplay=video.onpause=sync
 video.onloadedmetadata=video.ontimeupdate=()=>{
  const duration=video.duration||current.duration||1
  seek.max=duration;seek.value=video.currentTime
  $('.transport output').textContent=time(video.currentTime)+' / '+time(duration)
 }
 video.onclick=toggleVideo
 video.ondblclick=()=>fullscreen(player)
 video.onvolumechange=()=>{
  const v=video.muted?0:video.volume
  $('.volume').value=v
  const btn=$('[data-do=mute]')
  btn.innerHTML=v?icons.sound:icons.mute
  btn.title=btn.ariaLabel=v?'静音':'开启声音'
 }
 seek.oninput=()=>{video.currentTime=Number(seek.value)}
 $('.volume').oninput=e=>{video.muted=false;video.volume=+e.target.value}
 video.onerror=()=>{player.innerHTML='<p>视频加载失败，请稍后重试。</p>'}
 let timer
 player.onpointermove=()=>{player.classList.remove('idle');clearTimeout(timer);timer=setTimeout(()=>player.classList.add('idle'),2500)}
}
function toggleVideo(){
 const v=movie()
 if(v?.paused)v.play().catch(err=>{if(err.name!=='AbortError')popup('<p>暂时无法播放这段影片。</p>')})
 else v?.pause()
}
async function fullscreen(el){
 if(document.fullscreenElement)return document.exitFullscreen()
 try{await (el===dialog?document.documentElement:el).requestFullscreen()}catch{
  if(el.querySelector('video')?.webkitEnterFullscreen)el.querySelector('video').webkitEnterFullscreen()
  else el.classList.toggle('expanded')
 }
}
function updatePage(animate=true,prev=0){
 const n=current.pages.length
 if(!n)return
 const leaf=$('.leaf img')
 leaf.src=current.pages[page].url
 leaf.alt='第 '+(page+1)+' 页'
 if(animate&&!matchMedia('(prefers-reduced-motion:reduce)').matches){
 leaf.getAnimations().forEach(a=>a.cancel())
 leaf.animate([{transform:'perspective(1300px) rotateY('+(page>prev?-72:72)+'deg)',filter:'brightness(.58)',opacity:.4},{transform:'perspective(1300px) rotateY(0deg)',filter:'brightness(1)',opacity:1}],{duration:410,easing:'ease-out'})
 }
 for(const el of $$('[data-page]'))el.classList.toggle('selected',+el.dataset.page===page)
 $('.pagination output').textContent=two(page+1)+' / '+two(n)
 $('.pagination progress').value=page+1
 $$('[data-do=prev]').forEach(b=>b.disabled=page===0)
 $$('[data-do=next]').forEach(b=>b.disabled=page===n-1)
 scroll($('.thumbnails .selected'),animate?'smooth':'instant')
 for(const i of [page-1,page+1])if(current.pages[i])new Image().src=current.pages[i].url
}
function turn(i){
 if(!current.pages[i])return
 const old=page;page=i;updatePage(true,old)
}
function openViewer(list,index,deck=false,present=false){
 if(!list[index])return
 lightList=list;lightIndex=index;isDeck=deck
 popup(`<div class="light-stage"><button data-do="enlarge" title="切换缩放"><img alt=""></button></div>
 <div class="light-bar">${btn('back','上一张','←')}<span></span>${btn('forward','下一张','→')}${btn('enlarge','放大或还原',icons.zoom)}${btn('wide','切换全屏',icons.full)}</div>`,'viewer')
 refreshLight(0)
 if(present)fullscreen(dialog)
}
function refreshLight(delta){
 if(!lightList[lightIndex+delta])return
 lightIndex+=delta
 if(isDeck&&page!==lightIndex)turn(lightIndex)
 const slide=lightList[lightIndex]
 $('.light-stage').classList.remove('closeup')
 const img=$('.light-stage img')
 img.src=slide.url;img.alt=slide.caption||'第 '+(lightIndex+1)+' 张'
 $('.light-bar span').textContent=(slide.caption?slide.caption+'　':'')+two(lightIndex+1)+' / '+two(lightList.length)
 $('[data-do=back]').disabled=lightIndex===0
 $('[data-do=forward]').disabled=lightIndex===lightList.length-1
}
function step(i){
 const m=$('.monitor')
 if(!m)return
 const video=$('.screen video')
 if(video){video.pause();video.hidden=true;$('.switch').textContent='演示视频 ▷'}
 m.hidden=false;shot=i
 m.innerHTML=pic(i<0?current.cover:images[i].url,current.title)
 $$('[data-step]').forEach(b=>b.classList.toggle('selected',+b.dataset.step===i))
}
const actions={
 play:toggleVideo, mute:()=>{const v=movie();if(!v)return;if(!v.volume){v.volume=.75;v.muted=false}else v.muted=!v.muted},
 full:()=>fullscreen($('.player')),
 prev:()=>turn(page-1),next:()=>turn(page+1),
 zoom:()=>openViewer(current.pages,page,true),
 present:()=>openViewer(current.pages,page,true,true),
 back:()=>refreshLight(-1),forward:()=>refreshLight(1),
 wide:()=>fullscreen(dialog),
 enlarge:()=>$('.light-stage').classList.toggle('closeup'),
 monitor:()=>shot<0&&current.cover?openViewer([{url:current.cover,caption:current.title},...images],0):openViewer(images,Math.max(0,shot)),
 demo:()=>{const v=$('.screen video');if(v.hidden){$('.monitor').hidden=true;v.hidden=false;v.play();$('.switch').textContent='项目截图'}else step(current.cover?-1:0)},
 projects:()=>popup('<h2>选择项目</h2>'+listing().map(w=>`<p><button class="ink" data-work="${w.slug}">${esc(w.title)}</button></p>`).join('')),
 share:async()=>{const url=location.origin+path(current);try{await navigator.clipboard.writeText(url);$('[data-do=share]').textContent='已复制链接'}catch{popup('<p>'+esc(url)+'</p>')}},
}
for(const [key,d] of [['l',-1],['r',1]]){
 actions['rail-'+key]=()=>{
 const el=$('.rail')
 if(el.scrollWidth<=el.clientWidth+1)return
 const end=el.scrollLeft+el.clientWidth>=el.scrollWidth-2
 el.scrollTo({left:d>0&&end?0:d<0&&el.scrollLeft===0?el.scrollWidth:el.scrollLeft+d*el.clientWidth*.72,behavior:'smooth'})
 }
 actions['shelf-'+key]=()=>{
 const pages=Math.ceil(listing().length/3)
 const i=(shelf/3+d+pages)%pages
 const w=listing()[i*3]
 choose(w)
 }
}
function click(e){
 const b=e.target.closest('button')
 if(!b)return
 const d=b.dataset
 if(d.do)actions[d.do]?.()
 else if('work' in d){
 if(dialog.open)dialog.close()
 const w=works.find(w=>w.slug===d.work)
 if(w)choose(w)
 }else if('cat'in d){category=d.cat;choose(listing()[0])}
 else if('topic' in d){
  $$('[data-topic]').forEach(tab=>tab.setAttribute('aria-pressed',tab===b))
  $('.app-copy').textContent=current[d.topic]
  $('.app-copy').scrollTop=0
 }
 else if('page'in d)turn(+d.page)
 else if('still'in d)openViewer(type==='slides'?current.pages:current.gallery,+d.still,type==='slides')
 else if('gallery'in d)openViewer(current.gallery,+d.gallery)
 else if('step'in d)step(+d.step===shot&&current.cover?-1:+d.step)
}
function keyboard(e){
 if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||e.target.matches('input,textarea,select'))return
 const dir=['ArrowLeft','PageUp'].includes(e.key)?-1:['ArrowRight','PageDown'].includes(e.key)?1:0
 if(e.key==='Escape')$('.expanded')?.classList.remove('expanded')
 if(dialog.open){
 if(dialog.classList.contains('viewer')&&(dir||e.key===' ')){e.preventDefault();refreshLight(dir||1)}
 return
 }
 if(type==='slides'&&dir){e.preventDefault();turn(page+dir)}
 if(type==='video'&&movie()){
 if(e.key===' '&&!e.target.closest('button,a')){e.preventDefault();toggleVideo()}
 if(dir){e.preventDefault();movie().currentTime+=dir*5}
 }
}
export function room(t,slug,list,admin){
 type=t;works=list;preview=admin;detail=!!slug
 function readSelection(){
  const params=new URLSearchParams(location.search)
  const filter=params.get('category')
  category=filter&&list.some(work=>work.category===filter)?filter:''
  const candidates=listing()
  current=candidates.find(work=>work.slug===params.get('work'))||candidates[0]
  page=0
  shot=-1
  shelf=Math.max(0,Math.floor(candidates.indexOf(current)/3)*3)
 }
 if(detail)current=list.find(w=>w.slug===slug)
 else{
  readSelection()
  window.addEventListener('popstate',()=>{readSelection();if(current)render()})
 }
 if(!current){main.innerHTML='<section class="missing">'+(detail?'这件作品暂未公开。':'这个展室还没有公开作品。')+'<br><a href="/xue-gallery/workbench/">← 返回创作室</a></section>';return}
 if(detail)shelf=Math.floor(list.indexOf(current)/3)*3
 shot=-1
 document.addEventListener('click',click)
 document.addEventListener('keydown',keyboard)
 dialog.addEventListener('close',()=>{if(document.fullscreenElement===document.documentElement)document.exitFullscreen()})
 let start
 document.addEventListener('touchstart',e=>{start=e.target.closest('.leaf,.light-stage:not(.closeup)')?e.touches[0].clientX:null},{passive:true})
 document.addEventListener('touchend',e=>{
 if(start===null||start===undefined)return
 const dx=start-e.changedTouches[0].clientX
 if(Math.abs(dx)>48){const d=Math.sign(dx);if(dialog.open)refreshLight(d);else turn(page+d)}
 start=null
 },{passive:true})
 render()
}
