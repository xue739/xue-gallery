(()=>{
 const original=window.fetch.bind(window),base='/xue-gallery/workbench',prefix='展示工作台-v1:'
 const date=new Date().toLocaleDateString('sv-SE')
 const rows={
 tasks:[{title:'整理春日影像',time:'09:00',endTime:'10:30',state:'完成一半',kind:'日程',scope:'日安排',color:'#937c91',track:'plan'},{title:'画一张花园草图',time:'14:00',endTime:'15:00',state:'未完成',kind:'日程',scope:'日安排',color:'#858248',track:'plan'}],
 learning:[{title:'自然光下的构图',course:'影像构图',kind:'自学',state:'学习中',progress:'45',note:'用前景枝叶勾勒画框。'},{title:'春季植物观察',kind:'读书',state:'在读',note:'记录不同叶形的剪影。'}],
 info:[{title:'黄昏花园的配色',kind:'灵感线索',entryType:'灵感笔记',tag:'花园',note:'用灰紫色花影衬托暖金色窗光。'}],
 health:[{title:'午后散步',sleep:'8',exercise:'30',mood:'轻松'}],finance:[{title:'植物速写本',kind:'支出',amount:28,tag:'学习'}],
 accounts:[{title:'示例创作账号',handle:'studio-demo',note:'展示用虚构账号'}],world:[{title:'海湾的第一天',kind:'生活片段',note:'从木码头出发，沿海岸走到灯塔。'}]}
 for(const [k,list] of Object.entries(rows))rows[k]=list.map((x,i)=>({id:k+i,date,note:'',version:1,...x}))
 const albums=[['bloom','花枝习作','fine'],['still-life','桌上静物','daily'],['painting','风景习作','travel'],['vase','花瓶收藏','hobby']].map(([id,name,cat])=>({id,name,cat,file:id+'.webp',added:1}))
 const reply=(x,status=200)=>new Response(JSON.stringify(x),{status,headers:{'Content-Type':'application/json','X-Studio-Access':'local'}})
 function get(k,fallback){try{return JSON.parse(sessionStorage.getItem(prefix+k))??fallback}catch{return fallback}}
 function save(k,v){sessionStorage.setItem(prefix+k,JSON.stringify(v));return v}
 window.fetch=async(input,options={})=>{
 const path=new URL(typeof input==='string'?input:input.url,location.href).pathname
 if(!path.startsWith('/api/'))return original(input,options)
 const method=options.method||'GET',d=typeof options.body==='string'?JSON.parse(options.body):{}
 try{
 if(path.endsWith('/works'))return original('/xue-gallery/works.json')
 if(path==='/api/wall')return reply({wall:'bloom'})
 if(path.endsWith('/desk-backup'))return reply(Object.fromEntries(Object.keys(rows).map(k=>[k,get(k,rows[k])])))
 const desk=path.match(/^\/api\/admin\/desk\/(\w+)(?:\/([^/]+))?$/)
 if(desk){const [,k,id]=desk,list=get(k,rows[k]||[]);if(method==='GET')return reply(list)
 if(method==='DELETE'){save(k,list.filter(x=>x.id!==id));return reply({ok:true})}
 const row={...list.find(x=>x.id===id),...d,id:id||crypto.randomUUID(),version:(d.version||0)+1};save(k,[...list.filter(x=>x.id!==row.id),row]);return reply(row)}
 if(path.endsWith('/island')){const {freshIsland,applyIsland}=await import(base+'/farm-demo.mjs');const island=get('island',{...freshIsland(),version:1});return reply(method==='GET'?island:save('island',{...applyIsland(island,d),version:island.version+1}))}
 if(path.endsWith('/study-index'))return reply({groups:get('groups',[]),files:[]})
 if(path.endsWith('/study-group')){const items=get('groups',[]).filter(g=>g.id!==d.id);if(d.action!=='delete')items.push({...d,id:d.id||crypto.randomUUID()});save('groups',items);return reply(items.at(-1)||{})}
 if(path.includes('/task-history/'))return reply([])
 if(path.endsWith('/photos')&&method==='GET')return reply({photos:albums,covers:Object.fromEntries(albums.map(p=>[p.cat,p.id])),wall:'bloom'})
 if(path.endsWith('/assets'))return reply({folders:['植物','静物'],files:albums.map((p,i)=>({...p,name:p.name+'.webp',folder:i?'静物':'植物',text:false,size:10000,ext:'webp'}))})
 return reply({error:'此操作仅在私人工作台中提供。'},403)
 }catch(e){return reply({error:e.message},400)}
 }
 document.addEventListener('DOMContentLoaded',()=>{
 for(const f of document.querySelectorAll('input[type=file]')){f.disabled=true;f.title='展示版不接收文件'}
 const tip=document.createElement('small');tip.textContent='公开展示 · 示例数据';tip.style.cssText='position:fixed;bottom:5px;right:8px;z-index:12;pointer-events:none;background:#312b20e8;color:#f0ddbe;padding:2px 7px;border-radius:3px;font:12px/1.5 serif';document.body.append(tip)
 })
})()
