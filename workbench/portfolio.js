export function showPortfolio(main, catalog, {names,esc,navigationHTML}){
 const escape=esc
 const href=w=>'/xue-gallery/'+encodeURIComponent(w.type)+'/'+encodeURIComponent(w.slug)+(w.published?'':'?preview=1')
 const cover=w=>w.cover||w.pages?.[0]?.thumb||w.gallery?.[0]?.url||''
 const small=w=>w.pages?.[0]?.thumb||cover(w)
 const counts=Object.fromEntries(Object.keys(names).map(k=>[k,catalog.filter(w=>w.type===k).length]))
 const published=catalog.filter(w=>w.published),selected=published.filter(w=>w.featured)
 const highlights=selected.length?selected:published.slice(0,1)
 const querySelector=s=>main.querySelector(s)
 function image(url,lazy=true){
  return url?'<img alt="" '+(lazy?'loading="lazy" ':'')+'decoding="async" src="'+escape(url)+'">':'<span class="pf-placeholder" aria-hidden="true"></span>'
 }
 function metadata(w){
  const duration=Math.floor(Number(w.duration)||0)
  const extent=w.type==='video'&&duration?Math.floor(duration/60)+' 分 '+duration%60+' 秒':w.type==='slides'&&w.pages?.length?w.pages.length+' 页':''
  return [w.category,extent,w.published?'':'草稿'].filter(Boolean).map(escape).join(' · ')
 }
 main.innerHTML=`<div class="bench-shell">${navigationHTML('portfolio')}<div class="pf-room">
  <div class="pf-mast"><div><h1>个人作品积累</h1><p>已发布 ${published.length}<i></i>草稿 ${catalog.length-published.length}<i></i>首页精选 ${selected.length}</p></div><a class="pf-edit" href="/admin">编辑作品 ↗</a></div>
  <section class="pf-exhibit" aria-label="作品选读" hidden><a class="pf-frame" id="featuredImage"></a><div class="pf-exhibit-copy"><div id="featuredDetails"></div><div id="featuredPick" aria-label="选择展示作品"></div></div></section>
  <section class="pf-archive" aria-label="作品目录"><div class="pf-tools"><div class="pf-tabs" role="group" aria-label="作品板块">
  ${[['','全部作品'],...Object.entries(names)].map(([key,name])=>'<button type="button" data-shelf="'+key+'" aria-pressed="'+(!key)+'">'+name+' <small>'+(key?counts[key]:catalog.length)+'</small></button>').join('')}</div>
  <div class="pf-filter"><input type="search" id="portfolioSearch" placeholder="搜索作品" aria-label="查找作品名称或分类"><select id="portfolioState" aria-label="发布状态"><option value="">全部状态</option><option value="published">已发布</option><option value="draft">草稿</option></select></div></div>
  <p id="portfolioCount" role="status"></p><div id="portfolio-list"></div></section></div></div>`
 const rail=querySelector('.bench-rail'),railNav=rail.querySelector('nav')
 railNav.id='pfNavigation'
 const toggle=document.createElement('button')
 toggle.className='pf-nav-toggle';toggle.type='button';toggle.textContent='工作台导航 ▾';toggle.setAttribute('aria-controls',railNav.id);toggle.setAttribute('aria-expanded','false')
 toggle.onclick=()=>{toggle.setAttribute('aria-expanded',String(rail.classList.toggle('pf-nav-open')))}
 rail.insertBefore(toggle,railNav)
 const exhibit=querySelector('.pf-exhibit'),pick=querySelector('#featuredPick')
 function choose(index){
  const w=highlights[index];if(!w)return
  const frame=querySelector('#featuredImage');frame.href=href(w);frame.setAttribute('aria-label','查看'+w.title);frame.innerHTML=image(cover(w),false)
  querySelector('#featuredDetails').innerHTML='<p class="pf-eyebrow">'+(selected.length?'精选作品':'作品选读')+'<span></span>'+escape(names[w.type])+'</p><h2><a href="'+href(w)+'">'+escape(w.title)+'</a></h2>'+
   (w.summary?'<p class="pf-intro">'+escape(w.summary)+'</p>':'')+'<a class="pf-enter" href="'+href(w)+'">查看作品 <span aria-hidden="true">↗</span></a>'
  Array.from(pick.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)))
 }
 if(highlights.length>1)highlights.forEach((w,i)=>{
  const b=document.createElement('button');b.type='button';b.title=w.title;b.setAttribute('aria-label','展示'+w.title)
  b.innerHTML=image(small(w));b.onclick=()=>choose(i);pick.append(b)
 })
 choose(0)
 function entry(w){
  const text='<div class="pf-caption"><small>'+metadata(w)+'</small><h3>'+escape(w.title)+'</h3></div>'
  if(w.type==='video')return '<li><a href="'+href(w)+'"><div class="pf-still">'+image(small(w))+'</div>'+text+'</a></li>'
  if(w.type==='slides'){
   const inside=w.pages?.[1]?.thumb
   return '<li><a href="'+href(w)+'"><div class="pf-folio">'+(inside?'<span class="pf-underleaf">'+image(inside)+'</span>':'')+'<span class="pf-page">'+image(small(w))+'</span></div>'+text+'</a></li>'
  }
  return '<li><a class="pf-project" href="'+href(w)+'"><div class="pf-screen">'+image(cover(w))+'</div><div>'+text+(w.summary?'<p>'+escape(w.summary)+'</p>':'')+'<span class="pf-project-link">开发手记 →</span></div></a></li>'
 }
 let filter='',observer
 function draw(){
  observer?.disconnect()
  const term=querySelector('#portfolioSearch').value.trim().toLocaleLowerCase(),state=querySelector('#portfolioState').value
  const matched=catalog.filter(w=>(!filter||filter===w.type)&&(!state||(state==='published'?w.published:!w.published))&&
   (!term||[w.title,w.category,w.summary,names[w.type]].join(' ').toLocaleLowerCase().includes(term)))
  const narrowed=Boolean(term||filter||state)
  exhibit.hidden=!highlights.length||narrowed
  querySelector('#portfolioCount').textContent=matched.length?(narrowed?'找到 '+matched.length+' 件作品':'共 '+matched.length+' 件作品'):'没有符合条件的作品。'
  const list=querySelector('#portfolio-list')
  list.innerHTML=Object.entries(names).map(([key,label])=>{
   const items=matched.filter(w=>w.type===key);if(!items.length)return ''
   return '<section class="pf-section pf-'+key+'"><div class="pf-section-head"><h2>'+label+'</h2><span class="pf-rule"></span><a href="/xue-gallery/'+key+'">进入展室 ↗</a></div><ul aria-label="'+label+'作品">'+items.map(entry).join('')+'</ul></section>'
  }).join('')
  const strip=list.querySelector('.pf-video ul')
  if(strip){
   const controls=document.createElement('div');controls.className='pf-turn'
   const move=(direction,label)=>{
    const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',label);b.textContent=direction<0?'←':'→'
    b.onclick=()=>strip.scrollBy({left:direction*(strip.firstElementChild.getBoundingClientRect().width+18)*Math.max(1,Math.floor(strip.clientWidth/(strip.firstElementChild.getBoundingClientRect().width+18))),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
    controls.append(b);return b
   }
   const prev=move(-1,'向前浏览影像'),next=move(1,'向后浏览影像')
   strip.previousElementSibling.append(controls)
   function sync(){const max=strip.scrollWidth-strip.clientWidth;controls.hidden=max<=1;prev.disabled=strip.scrollLeft<=1;next.disabled=strip.scrollLeft>=max-1}
   strip.onscroll=sync;observer=new ResizeObserver(sync);observer.observe(strip);sync()
  }
 }
 for(const b of main.querySelectorAll('[data-shelf]'))b.onclick=()=>{
  filter=b.dataset.shelf
  for(const tab of main.querySelectorAll('[data-shelf]'))tab.setAttribute('aria-pressed',String(tab===b))
  draw()
 }
 querySelector('#portfolioSearch').oninput=querySelector('#portfolioState').onchange=draw
 draw()
}
