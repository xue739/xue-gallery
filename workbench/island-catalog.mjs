export const crops={
 radish:{name:'萝卜',days:2,seed:8,sell:18},tomato:{name:'番茄',days:3,seed:12,sell:28},
 corn:{name:'玉米',days:4,seed:16,sell:40},pumpkin:{name:'南瓜',days:5,seed:22,sell:58}
}
export const names={wood:'木料',stone:'石料',coins:'金币',pickle:'渍萝卜',sauce:'番茄酱',meal:'玉米粉',...Object.fromEntries(Object.entries(crops).map(([k,v])=>[k,v.name]))}
export const plotsites={orchard:{name:'花林坡',x:-5.7,z:2},cove:{name:'潮汐湾',x:6.4,z:3.65}}
export const roofs={plum:{name:'莓紫瓦',color:'#814f67'},sea:{name:'海松瓦',color:'#4b7674'},honey:{name:'琥珀瓦',color:'#b97449'}}
export const plans=[{name:'海湾木屋',cost:{wood:6,stone:3,coins:18}},{name:'花廊与厨房',cost:{wood:7,stone:4,coins:40}},{name:'阁楼与晾晒间',cost:{wood:10,stone:6,coins:65}}]
export const recipes={pickle:{level:2,cost:{radish:2},price:52},sauce:{level:2,cost:{tomato:2},price:78},meal:{level:3,cost:{corn:2},price:108}}
const commissions=[{name:'渡口的早市',cost:{radish:2},reward:50},{name:'灯塔守夜人的晚餐',cost:{tomato:2},reward:72},{name:'海岸修缮',cost:{wood:3,stone:2},reward:28},{name:'秋收野餐',cost:{corn:1,pumpkin:1},reward:125}]
export const commission=day=>commissions[(day-1)%commissions.length]
export const weather=day=>day%4===0?'春雨':'晴朗'
export const describe=items=>Object.entries(items).map(([k,n])=>names[k]+' × '+n).join(' · ')
export function homestead(){return {coop:false,fed:false,nest:0,eggs:0,wood:0,stone:0,gathered:{wood:false,stone:false},home:{level:0,site:'orchard',roof:'plum',name:'我的小屋'},goods:{pickle:0,sauce:0,meal:0},lastDelivery:0}}
export function stock(s,k){return k==='coins'||k==='wood'||k==='stone'?s[k]:Object.hasOwn(crops,k)?s.bag[k]:s.goods[k]}
export const affordable=(s,cost)=>Object.entries(cost).every(([k,n])=>stock(s,k)>=n)
export const coopCost={wood:5,stone:2,coins:16}

