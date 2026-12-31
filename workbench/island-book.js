import {crops,names,plotsites,roofs,plans,recipes,commission,weather,affordable,describe,coopCost} from './island-catalog.mjs'
const $=id=>document.getElementById(id)
function button(label,fn,disabled=false,primary=false){
 const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;b.disabled=disabled;if(primary)b.className='primary';return b
}
function line(text){const p=document.createElement('p');p.textContent=text;return p}
function options(caption,values,value,change){
 const label=document.createElement('label'),s=document.createElement('select');label.textContent=caption;s.setAttribute('aria-label',caption)
 for(const [k,item] of Object.entries(values))s.add(new Option(item.name,k,false,k===value))
 s.onchange=()=>change(s.value);label.append(s);return label
}
export function islandBook({act,preview,selectSeed,usePlot,currentTool,focusCamera}){
 let current,site='orchard',roof='plum',selected='radish',tab='build',draftName=''
 const toolNames={till:'开垦',plant:'播种',water:'浇水',harvest:'收获'}
 function openTab(t){
  tab=t
  for(const b of document.querySelectorAll('[data-tab]')){b.setAttribute('aria-pressed',String(b.dataset.tab===t));$(b.dataset.tab+'Page').hidden=b.dataset.tab!==t}
 }
 for(const b of document.querySelectorAll('[data-tab]'))b.onclick=()=>openTab(b.dataset.tab)
 openTab(tab)
 function refreshList(){
  if(!current)return
  $('fieldTool').textContent='当前农具 · '+toolNames[currentTool()]+(currentTool()==='plant'?'（'+crops[selected].name+'）':'')
  $('plotList').replaceChildren(...current.plots.map((p,i)=>{
   const x=i%6,z=Math.floor(i/6),label=p.crop?(p.stage>=crops[p.crop].days?'可收获':p.watered?'已浇':'待浇'):(p.tilled?'已开垦':'草地')
   const b=button((z+1)+'行 '+(x+1)+'列',()=>usePlot(x,z));const detail=document.createElement('small')
   detail.textContent=(p.crop?crops[p.crop].name+' · ':'')+label;b.append(detail);return b
  }))
 }
 $('fieldList').onclick=()=>{refreshList();$('fieldNotice').textContent='';$('fieldsDialog').showModal()}
 $('closeFields').onclick=()=>$('fieldsDialog').close()
 function render(s){
  const old=current;current=s
  const h=s.home
  if(!old||old.home.level!==h.level||old.home.name!==h.name||old.home.roof!==h.roof){
   if(h.level){site=h.site;roof=h.roof;draftName=h.name}
  }
  preview(site,roof)
  $('dayLabel').textContent='第 '+s.day+' 天 · '+weather(s.day)
  $('coinLabel').textContent='金币 '+s.coins
  const ready=s.plots.filter(p=>p.crop&&p.stage>=crops[p.crop].days).length
  $('readyLabel').textContent='可收获 '+ready
  $('homeTitle').textContent=h.level?h.name:'选址建屋'
  $('homeProgress').textContent=h.level?plotsites[h.site].name+' · '+plans[h.level-1].name:'沿岸有两处宅地。挑一处，再去林场和石坡备料。'
  const form=$('homeForm');form.replaceChildren()
  if(!h.level)form.append(options('选择宅地',plotsites,site,v=>{site=v;preview(site,roof);focusCamera('house')}))
  if(h.level){
   const label=document.createElement('label'),input=document.createElement('input');label.textContent='屋名';input.maxLength=20;input.value=draftName;input.oninput=()=>draftName=input.value;label.append(input);form.append(label)
  }
  form.append(options('屋瓦颜色',roofs,roof,v=>{roof=v;preview(site,roof)}))
  if(h.level)form.append(button('保存屋名与屋瓦',()=>act({action:'decorate',name:draftName,roof})))
  const plan=plans[h.level]
  if(plan){form.append(line((h.level?'扩建':'建造')+' · '+plan.name),line(describe(plan.cost)),button(h.level?'扩建'+plan.name:'在这里建造',()=>act({action:'build',site,roof}),!affordable(s,plan.cost),true))}
  $('materialStock').textContent='木料 '+s.wood+'　/　石料 '+s.stone
  $('gatherButtons').replaceChildren(...['wood','stone'].map((k,i)=>button(s.gathered[k]?'今日已'+(i?'采石':'伐木'):(i?'采石 +3':'伐木 +6'),()=>act({action:'gather',resource:k}),s.gathered[k])))
  $('seedPick').replaceChildren(...Object.entries(crops).map(([k,c])=>{
   const b=button(c.name+' × '+s.seeds[k],()=>{selected=k;selectSeed(k);render(s)});b.dataset.seed=k;b.setAttribute('aria-pressed',String(k===selected));return b
  }))
  $('shopList').replaceChildren(...Object.entries(crops).map(([k,c])=>button(c.name+'籽 · '+c.seed+' 金',()=>act({action:'buy',crop:k,count:1}),s.coins<c.seed)))
  $('waterAll').disabled=!s.plots.some(p=>p.crop&&!p.watered);$('harvestAll').disabled=!ready
  const order=commission(s.day),delivered=s.lastDelivery===s.day
  $('orderTitle').textContent='今日委托 · '+order.name
  $('orderBody').replaceChildren(line(describe(order.cost)+'，报酬 '+order.reward+' 金'),button(delivered?'今日已交货':'交付委托',()=>act({action:'deliver'}),delivered||!affordable(s,order.cost),true))
  $('recipeList').replaceChildren(...Object.entries(recipes).map(([k,r])=>{
   const block=document.createElement('div');block.className='stock-line'
   const unlocked=h.level>=r.level
   block.append(line(names[k]+' · '+r.price+' 金'),button(unlocked?describe(r.cost)+' 加工':plans[r.level-1].name+'解锁',()=>act({action:'craft',recipe:k}),!unlocked||!affordable(s,r.cost)));return block
  }))
  const items=Object.entries({...s.bag,...s.goods}).filter(([,n])=>n>0)
  $('bagList').replaceChildren(...items.map(([k,n])=>{const li=document.createElement('li');li.textContent=names[k]+' × '+n+' · 单价 '+(recipes[k]?.price??crops[k].sell)+' 金';return li}))
  if(s.eggs){const li=document.createElement('li');li.textContent='鲜鸡蛋 × '+s.eggs+' · 单价 34 金';$('bagList').append(li)}
  $('coopList').replaceChildren(...(s.coop?[line('鸡窝里有 '+s.nest+' 枚蛋。喂 1 份玉米，次日可收 2 枚。'),button(s.fed?'今天已经喂过':'喂玉米',()=>act({action:'feed'}),s.fed||s.bag.corn<1),button('收鸡蛋',()=>act({action:'eggs'}),!s.nest)]:[line(describe(coopCost)),button('修建鸡舍',()=>act({action:'coop'}),!affordable(s,coopCost))]))
  if(!items.length&&!s.eggs)$('bagList').append(line('背包里还没有收成。'))
  $('sellAll').disabled=!items.length&&!s.eggs
  refreshList()
 }
 return {render,openTab,refreshList,get site(){return site}}
}

