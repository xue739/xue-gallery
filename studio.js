import {room} from './rooms.js';import {showPortfolio} from './portfolio.js'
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

const base="/xue-gallery";const [type,slug]=location.pathname.slice(base.length).split('/').filter(Boolean);const main=$('main');let works=[],profile={};
const menu=$('#list')
const catalog=$('#catalog')
function setMenu(open){menu.hidden=!open;catalog.setAttribute('aria-expanded',open)}
catalog.onclick=()=>setMenu(menu.hidden)
document.addEventListener('click',e=>{if(!catalog.contains(e.target)&&!menu.contains(e.target))setMenu(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){setMenu(false);catalog.focus()}})
$('#about').onclick=()=>popup(`<h2>你好，我是赵雪。</h2><p>${esc(profile.about||'我在这里收藏影像、演示设计和自己开发的小工具。')}</p><button class="ink" id="write">联系我 ↗</button>`,'letter bio')
$('#contact').onclick=()=>popup(`<img class="specimen" src="/xue-gallery/art/flower.webp" alt=""><h2>联系我</h2>${profile.email?`<p>来信请寄至</p><a class="ink" href="mailto:${esc(profile.email)}">${esc(profile.email)} ↗</a>`:''}<p><a class="ink" href="https://github.com/xue739" target="_blank" rel="noopener">访问我的代码主页 ↗</a></p>`)
dialog.addEventListener('click',e=>{if(e.target.id==='write')$('#contact').click()})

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

async function start(){const response=await fetch(base+'/works.json');if(!response.ok)throw Error();({works,profile}=await response.json());menu.innerHTML=Object.entries(names).map(([key,name])=>'<a href="'+base+'/'+key+'/">'+name+'</a>').join('');const all=document.createElement('button');all.textContent='查找全部作品';all.className='directory-open';all.onclick=openDirectory;menu.append(all);if(!type||type==='portfolio'){document.body.className='portfolio-page';showPortfolio(main,works,{names,esc})}else room(type,slug,works.filter(w=>w.type===type),false)};start().catch(()=>{main.textContent='作品目录暂时无法读取，请刷新。'})