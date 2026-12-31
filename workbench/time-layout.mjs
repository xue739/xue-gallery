const unit=86400000
const ordinal=s=>Math.round(Date.parse(s+'T00:00:00Z')/unit)
const minute=s=>s?Number(s.slice(0,2))*60+Number(s.slice(3)):0
const indexOf=(date,time)=>ordinal(date)*1440+minute(time)
function parts(index){
 const d=new Date(Math.floor(index/1440)*unit),m=((index%1440)+1440)%1440
 return {date:d.toISOString().slice(0,10),time:String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')}
}
function values(start,end){const a=parts(start),b=parts(end);return {...a,endDate:b.date,endTime:b.time}}
function interval(t){const start=indexOf(t.date,t.time);return [start,t.endTime?indexOf(t.endDate||t.date,t.endTime):start+60]}
function allocate(items){
 items.sort((a,b)=>a.start-b.start||b.end-a.end)
 let group=[],last=-1,ends=[]
 const finish=()=>{for(const t of group)t.count=ends.length;group=[];ends=[]}
 for(const t of items){
  if(t.start>=last)finish()
  let lane=ends.findIndex(end=>end<=t.start);if(lane<0)lane=ends.length
  t.lane=lane;ends[lane]=t.end;group.push(t);last=Math.max(...ends)
 }
 finish();return items
}
function timeline({box,dates,rows,weekTrack,open,move,changeDay,draftColor}){
 const day=dates.length===1
 const cols=day?[{date:dates[0],track:'计划'},{date:dates[0],track:'实际'}]:dates.map(date=>({date,track:weekTrack}))
 const element=(tag,cls,text)=>{const e=document.createElement(tag);e.className=cls;if(text!==undefined)e.textContent=text;return e}
 const sc=element('div','chrono');sc.id='timeScroll'
 const frame=element('div','chrono-frame'),header=element('div','chrono-head'),none=element('div','chrono-all'),grid=element('div','chrono-grid')
 const columns=[]
 header.append(element('span','','时间'));none.append(element('span','','全天'))
 const marks=element('div','chrono-marks');for(let i=0;i<24;i++)marks.append(element('small','',String(i).padStart(2,'0')+':00'));grid.append(marks)
 let width=52
 for(const {date,track} of cols){
  const midnight=indexOf(date,''),col=element('div','chrono-day');col.dataset.date=date;col.dataset.track=track
  const label=element('button','',day?track+'完成':('周'+'日一二三四五六'[new Date(date+'T12:00').getDay()]+' '+date.slice(5)))
  label.onclick=()=>changeDay(date);header.append(label)
  const all=element('div','all-day');for(const t of rows.filter(t=>!t.time&&t.date===date&&(t.track||'计划')===track)){const b=element('button','',t.title);b.onclick=()=>open(t);all.append(b)}
  none.append(all)
  const pieces=[]
  for(const t of rows.filter(t=>t.time&&(t.track||'计划')===track)){
   const [a,b]=interval(t),start=Math.max(0,a-midnight),end=Math.min(1440,b-midnight)
   if(start<end)pieces.push({row:t,start,end,a,b})
  }
  let maxCount=1
  for(const item of allocate(pieces)){
   const {row:t,start,end,lane,count}=item;maxCount=Math.max(count,maxCount)
   const b=element('button','chrono-block');b.dataset.task=t.id;b.title=t.title+' · '+t.time+'–'+(t.endTime||'')
   b.style.cssText=`top:${start/14.4}%;height:${(end-start)/14.4}%;left:${lane*100/count}%;width:calc(${100/count}% - 2px);--block:${t.color}`
   b.append(element('strong','',t.title),element('small','',t.time+'–'+(t.endTime||'')+(track==='计划'?' · '+t.state:'')))
   for(const edge of ['start','end']){const handle=element('i','resize '+edge);handle.dataset.edge=edge;b.append(handle)}
   b.onclick=e=>{if(e.detail===0)open(t)}
   col.append(b)
  }
  const min=Math.max(day?180:90,maxCount*54);columns.push(`minmax(${min}px,1fr)`);width+=min
  grid.append(col)
 }
 frame.style.minWidth=width+'px';frame.style.setProperty('--cols','52px '+columns.join(' '))
 frame.append(header,none,grid);sc.append(frame);box.append(sc)
 let gesture=null
 function pos(e,fallback,round=Math.round){
  const x=Math.max(sc.getBoundingClientRect().left+54,Math.min(sc.getBoundingClientRect().right-2,e.clientX))
  const col=[...grid.children].slice(1).find(c=>{const r=c.getBoundingClientRect();return x>=r.left&&x<r.right})||fallback
  const r=col.getBoundingClientRect(),m=Math.max(0,Math.min(1440,round((e.clientY-r.top)/r.height*96)*15))
  return {col,at:indexOf(col.dataset.date,'')+m}
 }
 grid.onpointerdown=e=>{
  if(e.button!==0)return
  const col=e.target.closest('.chrono-day');if(!col)return
  const b=e.target.closest('.chrono-block'),row=b&&rows.find(t=>t.id===b.dataset.task)
  if(e.pointerType==='touch'&&!row&&!box.classList.contains('touch-draw'))return
  const at=pos(e,col).at
  gesture={id:e.pointerId,col,row,at,x:e.clientX,y:e.clientY,edge:e.target.dataset.edge,drag:false}
  grid.setPointerCapture(e.pointerId);e.preventDefault()
 }
 function bounds(e){
  const g=gesture,{at,col}=pos(e,g.col)
  if(!g.row)return {start:Math.min(at,g.at),end:at===g.at?at+15:Math.max(at,g.at),col}
  const [a,b]=interval(g.row),delta=at-g.at
  if(g.edge==='start')return {start:Math.min(b-1,a+delta),end:b,col}
  if(g.edge==='end')return {start:a,end:Math.max(a+1,b+delta),col}
  return {start:a+delta,end:b+delta,col}
 }
 const ghost=element('div','chrono-ghost')
 grid.onpointermove=e=>{
  if(!gesture||gesture.id!==e.pointerId)return
  if(Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)>4)gesture.drag=true
  if(!gesture.drag)return
  const rect=sc.getBoundingClientRect();if(e.clientY>rect.bottom-24)sc.scrollTop+=12;if(e.clientY<rect.top+34)sc.scrollTop-=12
  if(e.clientX>rect.right-22)sc.scrollLeft+=10;if(e.clientX<rect.left+55)sc.scrollLeft-=10
  const {start,end,col}=bounds(e),mid=indexOf(col.dataset.date,'')
  ghost.style.top=Math.max(0,(start-mid)/14.4)+'%';ghost.style.height=Math.max(1,(Math.min(mid+1440,end)-Math.max(mid,start))/14.4)+'%';ghost.textContent=parts(start).time+' – '+parts(end).time;col.append(ghost)
 }
 grid.onpointerup=e=>{
  if(!gesture||gesture.id!==e.pointerId)return
  const g=gesture,{start,end,col}=bounds(e);gesture=null;ghost.remove()
  if(g.row){if(g.drag)move(g.row,values(start,end));else open(g.row)}
  else open(null,{...values(start,g.drag?end:start+60),track:col.dataset.track})
 }
 grid.onpointercancel=()=>{gesture=null;ghost.remove()}
 grid.ondragover=e=>{if(e.dataTransfer.types.includes('application/x-studio-task')){e.preventDefault();e.stopPropagation()}}
 grid.ondrop=e=>{
  e.preventDefault();e.stopPropagation();const raw=e.dataTransfer.getData('application/x-studio-task')
  if(!raw)return
  const data=JSON.parse(raw),{col,at}=pos(e,grid.children[1],Math.floor)
  if(data.id){const t=rows.find(r=>r.id===data.id);if(t){const [a,b]=interval(t);move(t,values(at,at+b-a))}}
  else open(null,{scope:data.scope,color:draftColor(data.scope),track:col.dataset.track,...values(at,at+60)})
 }
 return sc
}
export {timeline,interval,values,indexOf}
