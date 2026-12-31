const field=(key,label,type='text',options={})=>({key,label,type,...options})
const day=field('date','日期','date',{required:true})
const note=field('note','笔记','textarea')
const title=label=>field('title',label,'text',{required:true})
const choice=(key,label,values)=>field(key,label,'select',{values,required:true})
const pick=(key,label,values)=>field(key,label,'select',{values})
const link=label=>field('url',label,'url')
export const sections={
 tasks:{name:'任务管理',item:'任务',fields:[title('任务名称'),day,choice('kind','类型',['待办','日程']),field('time','开始时间','time'),field('endTime','结束时间','time'),choice('scope','安排周期',['日安排','周安排','月安排','年度安排']),field('color','色块颜色'),choice('state','状态',['待确认','未完成','完成一半','已完成']),note,field('actualDate','实际记录日期','date'),field('actualNote','实际完成内容','textarea')]},
 learning:{name:'学习管理',item:'学习记录',tabs:[['学校事务','学校'],['自学','自学'],['读书','读书']],fields:[title('学习主题'),choice('kind','分类',['学校事务','自学','读书']),day,field('course','课程或部门'),field('author','作者'),field('due','截止日期','date'),field('progress','进度'),choice('state','进度状态',['待办','进行中','完成','准备学习','学习中','已学完','想读','在读','读完']),link('学习资料链接'),field('note','学习笔记','textarea')]},
 info:{name:'信息管理',item:'资料',tabs:[['灵感线索','灵感线索'],['互联网小知识','互联网小知识'],['学习资料','学习资料'],['其他小信息','其他小信息']],fields:[title('资料名称'),choice('kind','分类',['灵感线索','互联网小知识','学习资料','其他小信息']),field('tag','分类或标签'),field('extra','补充'),link('来源链接'),day,field('note','内容','textarea')]},
 health:{name:'健康',item:'健康记录',fields:[title('记录名称'),day,field('sleep','睡眠时长（小时）','number',{min:0,max:24,step:0.1}),field('exercise','运动时长（分钟）','number',{min:0,max:1440,step:1}),pick('mood','身体状态',['很好','平稳','一般','疲惫','不适']),field('note','身体感受','textarea')]},
 finance:{name:'理财',item:'收支',fields:[title('收支项目'),day,choice('kind','方向',['支出','收入']),field('amount','金额（元）','number',{required:true,min:0.01,max:999999999,step:0.01}),field('tag','记账分类'),field('note','备注','textarea')]},
 accounts:{name:'账号管理',item:'账号',fields:[title('平台名称'),field('handle','用户名或登录邮箱','text',{required:true}),link('登录网址'),field('note','备注（请勿填写密码或验证码）','textarea')]},
 world:{name:'小小世界',item:'手记',tabs:[['生活片段','生活片段'],['灵感','灵感'],['宠物日记','宠物日记']],fields:[title('手记标题'),day,choice('kind','收录到',['生活片段','灵感','宠物日记']),field('note','手记正文','textarea')]}
}
sections.tasks.fields.push(pick('track','归属',['计划','实际']),field('parent','关联记录'),field('endDate','结束日期','date'),field('category','类别'))
const attachment=field('attachments','附件编号','textarea')
sections.learning.fields.push(field('groupId','课程或专题编号'),field('entryType','记录类型'),field('tag','标签'),attachment,field('pages','总页数','number',{min:1,max:999999,step:1}),field('page','已读页数','number',{min:0,max:999999,step:1}),field('cover','书封编号'),field('excerpt','摘抄','textarea'))
sections.info.fields.push(field('groupId','分类编号'),field('entryType','资料类型'),field('star','收藏'),field('archived','归档'),field('memo','我的笔记','textarea'),attachment)
export const financeTags=['餐饮','交通','学习','居住','人情','工资','其他']
export const learningStates={
 '学校事务':['待办','进行中','完成'],
 '自学':['准备学习','学习中','已学完'],
 '读书':['想读','在读','读完']
}
export const infoHints={
 '灵感线索':'可能用在哪，例如公众号、口播、专题',
 '互联网小知识':'这条知识解决了什么问题',
 '学习资料':'存放位置，例如文件夹、网盘或课程名',
 '其他小信息':'补充说明，可空'
}
export const navigation=[
 ['','总览','⌂','/xue-gallery/workbench/'],['tasks','任务管理','☑'],['learning','学习管理','▤'],['info','信息管理','✉'],
 ['health','健康','♡'],['finance','理财','◎'],['accounts','账号管理','⚙'],
 ['portfolio','个人作品积累','✾','/xue-gallery/workbench/portfolio/'],['world','小小世界','✧']
]
export function localDate(date=new Date()){
 return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-')
}
export function localMonth(date=new Date()){
 return localDate(date).slice(0,7)
}
export function navigationHTML(active){
 return '<aside class="bench-rail"><a class="bench-brand" href="/xue-gallery/workbench/">工作台</a><nav aria-label="工作台板块">'+navigation.map(([key,name,icon,url])=>'<a href="'+(url||'/xue-gallery/workbench/desk/'+key)+'"'+(key===active?' aria-current="page"':'')+'><span aria-hidden="true">'+icon+'</span>'+name+'</a>').join('')+'</nav></aside>'
}
export function sectionDefaults(section,input={}){
 if(section==='tasks')return {...input,scope:input.scope??'日安排',color:input.color??'#87718a',
  state:input.state==='待完成'?'未完成':(input.state??'未完成'),endTime:input.endTime??'',
  actualDate:input.actualDate??'',actualNote:input.actualNote??''}
 if(section==='learning'){
  const kind=input.kind||'自学'
  const fallback={学校事务:'待办',自学:'准备学习',读书:'想读'}[kind]||'准备学习'
  return {...input,kind,course:input.course??'',author:input.author??'',due:input.due??'',progress:input.progress??'',
   state:learningStates[kind]?.includes(input.state)?input.state:fallback,url:input.url??'',note:input.note??''}
 }
 if(section==='info')return {...input,kind:input.kind||'其他小信息',tag:input.tag??'',extra:input.extra??'',url:input.url??'',note:input.note??''}
 if(section==='health')return {...input,sleep:input.sleep??'',exercise:input.exercise??'',mood:input.mood??'',note:input.note??'',title:input.title||'健康记录'}
 if(section==='finance')return {...input,tag:input.tag??'',note:input.note??''}
 if(section==='accounts')return {...input,url:input.url??'',note:input.note??''}
 if(section==='world')return {...input,kind:input.kind||'生活片段',note:input.note??''}
 return input
}
