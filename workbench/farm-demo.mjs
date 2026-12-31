function check(ok,msg){if(!ok)throw Error(msg)}
import {crops,homestead,plans,recipes,commission,weather,plotsites,roofs,affordable,describe,coopCost} from './island-catalog.mjs'

export const COLS = 6
export const ROWS = 5
export {crops}

function emptyPlot() {
  return { tilled: false, crop: '', stage: 0, watered: false }
}
export function freshIsland() {
  return {
    ...homestead(),
    day: 1,
    coins: 64,
    seeds: { radish: 6, tomato: 3, corn: 2, pumpkin: 1 },
    bag: { radish: 0, tomato: 0, corn: 0, pumpkin: 0 },
    plots: Array.from({ length: COLS * ROWS }, emptyPlot)
  }
}
function clone(state) {
  return JSON.parse(JSON.stringify(state))
}
function plotAt(state, x, z) {
  check(Number.isInteger(x) && Number.isInteger(z) && x >= 0 && z >= 0 && x < COLS && z < ROWS, '这块地不在农场里')
  return state.plots[z * COLS + x]
}
function cropKey(value) {
  check(Object.hasOwn(crops, value), '没有这种作物')
  return value
}
function count(value) {
  const n = Number(value)
  check(Number.isInteger(n) && n > 0 && n <= 99, '数量无效')
  return n
}
export function applyIsland(state, input) {
  const next = {...homestead(),...clone(state)}
  const action = input?.action
  function pay(cost){
    check(affordable(next,cost),'尚需备齐 '+describe(cost))
    for(const [k,n] of Object.entries(cost)){
      if(Object.hasOwn(crops,k))next.bag[k]-=n
      else next[k]-=n
    }
  }
  if (action === 'till') {
    const plot = plotAt(next, input.x, input.z)
    check(!plot.crop, '这块地还种着作物')
    plot.tilled = true
  } else if (action === 'plant') {
    const plot = plotAt(next, input.x, input.z)
    const crop = cropKey(input.crop)
    check(plot.tilled && !plot.crop, '先开垦空地再播种')
    check(next.seeds[crop] > 0, '这种种子用完了')
    next.seeds[crop]--
    plot.crop = crop
    plot.stage = 1
    plot.watered = false
  } else if (action === 'water') {
    const plot = plotAt(next, input.x, input.z)
    check(plot.crop, '空地不用浇水')
    plot.watered = true
  } else if (action === 'waterAll') {
    for (const plot of next.plots) if (plot.crop) plot.watered = true
  } else if (action === 'harvest') {
    const plot = plotAt(next, input.x, input.z)
    check(plot.crop && plot.stage >= crops[plot.crop].days, '作物还没成熟')
    next.bag[plot.crop]++
    plot.crop = ''
    plot.stage = 0
    plot.watered = false
  } else if (action === 'harvestAll') {
    let n = 0
    for (const plot of next.plots) {
      if (plot.crop && plot.stage >= crops[plot.crop].days) {
        next.bag[plot.crop]++
        plot.crop = ''
        plot.stage = 0
        plot.watered = false
        n++
      }
    }
    check(n, '还没有可以收获的作物')
  } else if (action === 'buy') {
    const crop = cropKey(input.crop)
    const n = count(input.count ?? 1)
    const cost = crops[crop].seed * n
    check(next.coins >= cost, '金币不够买种子')
    next.coins -= cost
    next.seeds[crop] += n
  } else if (action === 'sell') {
    const crop = cropKey(input.crop)
    const n = input.count == null ? next.bag[crop] : count(input.count)
    check(n > 0 && next.bag[crop] >= n, '背包里没有这么多作物')
    next.bag[crop] -= n
    next.coins += crops[crop].sell * n
  } else if (action === 'sellAll') {
    let earned = 0
    for (const crop of Object.keys(crops)) {
      earned += next.bag[crop] * crops[crop].sell
      next.bag[crop] = 0
    }
    for(const [k,r] of Object.entries(recipes)){earned+=r.price*next.goods[k];next.goods[k]=0}
    earned+=next.eggs*34;next.eggs=0
    check(earned, '背包是空的')
    next.coins += earned
  } else if(action==='gather'){
    const k=input.resource
    check(k==='wood'||k==='stone','未知材料')
    check(!next.gathered[k],'这一处今天已采集，明天再来')
    next[k]+=k==='wood'?6:3
    next.gathered[k]=true
  } else if(action==='coop'){
    check(!next.coop,'鸡舍已经建好');pay(coopCost);next.coop=true
  } else if(action==='feed'){
    check(next.coop&&!next.fed,'需先建好鸡舍，且每天仅喂一次');pay({corn:1});next.fed=true
  } else if(action==='eggs'){
    check(next.nest>0,'鸡窝里还没有蛋');next.eggs+=next.nest;next.nest=0
  } else if(action==='build'){
    const plan=plans[next.home.level]
    check(plan,'小屋已经全部建好')
    if(!next.home.level){
      check(Object.hasOwn(plotsites,input.site)&&Object.hasOwn(roofs,input.roof),'请选择宅地和屋瓦')
      next.home.site=input.site;next.home.roof=input.roof
    }
    pay(plan.cost);next.home.level++
  } else if(action==='decorate'){
    check(next.home.level>0,'请先建造小屋')
    check(Object.hasOwn(roofs,input.roof)&&typeof input.name==='string'&&input.name.trim()&&input.name.trim().length<=20,'请输入 1 至 20 字屋名并选择屋瓦')
    next.home.name=input.name.trim();next.home.roof=input.roof
  } else if(action==='craft'){
    check(Object.hasOwn(recipes,input.recipe),'请选择配方')
    const recipe=recipes[input.recipe]
    check(next.home.level>=recipe.level,'请先扩建对应的工作间')
    pay(recipe.cost);next.goods[input.recipe]++
  } else if(action==='deliver'){
    check(next.lastDelivery!==next.day,'今天的订单已交货')
    const order=commission(next.day);pay(order.cost);next.coins+=order.reward;next.lastDelivery=next.day
  } else if (action === 'nextDay') {
    next.day++
    next.gathered={wood:false,stone:false}
    if(next.coop&&next.fed){next.nest+=2;next.fed=false}
    for (const plot of next.plots) {
      if (plot.crop && (plot.watered||weather(next.day)==='春雨') && plot.stage < crops[plot.crop].days) plot.stage++
      plot.watered = !!plot.crop&&weather(next.day)==='春雨'
    }
  } else check(false, '不支持这个操作')
  return next
}

