/* Правила пяти дней «Росы». Тексты и действия хранятся в sasha-script.js. */
(() => {
'use strict';
const {scenes,cast,mail,bonus:B,epilogue}=KV.sashaScript;
const identity={...cast,
  danya:'Даня снимает, монтирует и автоматизирует всё, до чего дотянется. Включая полив искусственного фикуса.',
  igor:'Игорь руководит производством. Хочет, чтобы в ролике однажды показали всю смену. У рук, которые закрывают тюбики, есть имена.',
  veronika:'Вероника Павловна, главный технолог. Знает состав всех кремов «Росы». Даже тех, которые ещё не придумали.',
  lena:'Лена отвечает за шоурум. Узнаёт постоянных покупателей по тому, как они открывают тестер.'
};

const names={film:'Серия коротких роликов',cafe:'Партнёрство с «Воронкой»',vk:'Покупка из ролика ВКонтакте',club:'Клуб покупателей «Росы»'};
const metrics={film:'переходы к товару',cafe:'заявки на пробу',vk:'добавления в корзину',club:'заявки на уведомление'};
const money=v=>(v*1000).toLocaleString('ru-RU')+' ₽';
function ledger(f){
  const rows=[['Лера · съёмка',30],['Костя · аванс',40]];
  if(f.lera==='vk')rows.push(['Лера · размещение',60]);
  if(f.lera==='rights')rows.push(['Лера · права на ролик',20]);
  if(f.kostya==='return')rows.push(['Возврат за вычетом студии',-30]);
  if(f.kostya==='new')rows.push(['Костя · новый формат',20]);
  if(f.anya)rows.push(['Аня · публикация',f.anya==='rush'?70:60]);
  if(f.gift==='ad')rows.push(['Дополнительный обзор',10]);
  if(f.replacement==='store')rows.push(['Витрина сети',10]);
  if(f.plan==='pilot')rows.push(['Пробная неделя',10]);
  if(f.plan==='series')rows.push(['Месячная программа',40]);
  const remaining=230-rows.reduce((sum,r)=>sum+r[1],0);
  return {remaining,rows:[...rows.map(([l,v])=>l+' · '+money(v)),remaining<0?'Не хватает '+money(-remaining):'Остаток из 230 000 ₽ — '+money(remaining)]};
}
const contact=(f)=>f.anya==='later'?'Аня · 9 января':'Аня · 5 января';
const artist=(f)=>f.lera==='vk'?'Лера · '+(f.reply==='meet'?'3':'8')+' января':f.lera==='rights'?'Лера · права на ролик у «Росы»':'Лера · только съёмка';
const production=f=>f.kostya==='return'?'Костя · вернул 30 000 ₽':f.kostya==='crew'?'Костя · три коротких ролика':'Костя · эфир во ВКонтакте';

const routes=Object.keys(metrics);
// Копируем только изменяемые части, чтобы прохождения и повторные открытия не меняли сценарий.
function node(id,patch={}){
  const base=scenes[id];
  const s={body:'',...base,...patch};
  if(s.letter)s.title=mail[s.letter].subject;
  s.actions=s.actions.map(a=>({value:true,delta:[],...a}));
  return s;
}
function sequence(...items){
  return items.flat(Infinity).filter(Boolean).map(s=>typeof s==='string'?node(s):s);
}
function extra(key,at,goal,title,chat,label,details={}){
  return {key,at,goal,title,kind:'chat',chat,body:'',actions:[{label,value:true,delta:[]}],...details};
}
function marking(late){
  const prefix=late?'fix':'m';
  const proof=node('fixproof',{key:prefix+'proof'});
  if(!late)proof.actions[0].after=B.verified;
  return [node('fixinfo',{key:prefix+'info'}),node('fixsend',{key:prefix+'send'}),proof];
}
function reportRows(f){
  return [artist(f),production(f),contact(f),'На утро 26 декабря перечислено 70 000 ₽',ledger(f).rows.at(-1)];
}
function morning(f){
  const wait=f.reply==='wait',cancel=f.reply==='cancel';
  const contracts=node('contracts');
  if(cancel)contracts.actions[0].after=[...contracts.actions[0].after,...B.legalPanic];
  const lera=node('lera',{chat:[...scenes.lera.chat,...(wait||cancel?B.dateLost:B.date)]});
  const anya=node('anya',{chat:[...scenes.anya.chat,...(cancel?f.apology==='sorry'?B.sorry:B.pressure:B.normal)]});
  if(!cancel)anya.actions=[{label:'Подтвердить 5 января за 60 000 ₽',value:'ok',delta:[0,5]}];
  else if(f.apology!=='sorry')anya.actions=anya.actions.slice(1);
  for(const a of anya.actions)a.after=B.wrapCall;
  const report=node('report',{rows:reportRows(f)}),r=B.report;
  report.actions[0].after=[...report.actions[0].after,...(r[f.lera==='vk'&&(wait||cancel)?'late':f.lera]||[]),
    ...(r[f.kostya]||[]),...(r[f.anya]||[]),...(r[f.replacement]||[])];
  const meal=extra('meal','igor','Уточни у Игоря список гостей','Один Игорь или два?',B.askIgor,'Написать Тамаре Ивановне');
  meal.actions[0].after=B.toTamara;
  return sequence('call','reply',
    wait?['late','explain','replacement']:cancel?['panic','apology','studio']:'appointment',
    f.menu&&!f.finance&&meal,'finance','payments','receipt','postit','law',
    !f.conference&&contracts,'conference',lera,'kostya',anya,'mark',f.mark==='check'&&marking(false),
    report,node('boss',{chat:[...(f.report==='facts'?B.director:[]),...scenes.boss.chat,...(f.karaoke?B.karaoke:B.noKaraoke)]}),
    'cliff');
}
function giftMail(f){return ['toVera',f.gift==='ad'?'toSonyaAd':'toSonya','toMila']}
function gifts(f){
  const letters=giftMail(f);
  // Подписи и адреса скрыты, пока игрок подбирает пары.
  const rows=letters.map(id=>mail[id].body.replace(/^(Мила|Соня|Вера), /,'').replace(/^./u,c=>c.toUpperCase()));
  const answer=node('mila',{rows});
  answer.actions[0].sent=letters;
  return sequence('greeting','draft','halt','inside','recipients','gift',
    f.gift==='lab'?'packlena':['print','packc_line'],answer,'shelf');
}
function audit(f){
  const pinned=node('pinned');
  if(f.mark==='check')pinned.actions[0].after=[...pinned.actions[0].after,...B.earlyCheck];
  const restore=node('restore');
  if(f.mark==='check')restore.actions[0].after=B.earlyCheck;
  return sequence('discount','bot','price','archive','auditLaw',pinned,
    f.pinned==='wipe'&&!f.schedule&&restore,
    f.mark!=='check'&&[node('missed',{chat:f.mark==='word'?B.lateCheck:scenes.missed.chat}),marking(true)],
    'schedule','toBoss');
}
function balance(f){
  const {remaining,rows}=ledger(f),s=node('funds',{rows,chat:[...scenes.funds.chat,...(remaining<0?B.shortage:B.funds)]});
  if(remaining>=0)return s;
  const choices=[];
  if(f.kostya==='new')choices.push({label:'Согласовать с Костей съёмку в рамках аванса',value:'crew',after:B.newCost,delta:[],revise:{kostya:'crew'}});
  if(f.replacement==='store')choices.push({label:'Заменить витрину бесплатным каталогом',value:'catalog',after:B.catalogCost,delta:[],revise:{replacement:'catalog'}});
  if(!choices.length)return s;
  // При двух перерасходах после первого согласования нужно проверить смету ещё раз.
  s.key='balance'+choices.map(x=>x.value).join('');
  s.actions=choices;
  return s;
}
function pilot(f){
  const variants={
    film:[node('access'),node('testveronika',{chat:[...(f.kostya==='crew'?B.team:B.noTeam),...scenes.testveronika.chat]}),'cut'],
    cafe:['partner','testigor',node('printCafe',{body:B.cafe[f.partner]||'',rows:[B.taste]})],
    vk:['stock','testc_stand','author',!f.compare&&'sendTest'],
    club:['guests','clubTest','clubForm']
  };
  const i=Math.max(0,routes.indexOf(f.route));
  const rows=B.tests[i].split('. ').slice(1).join('. ').split('. Б ').map((s,j)=>j?'Б '+s:s);
  const compare=node('compare',{rows,needed:[i===1||i===2?0:1],body:'Сравниваем '+metrics[routes[i]]+'. Какой вариант возьмём на защиту?'});
  const funds=balance(f);
  return sequence(!f.funds&&funds,'route',variants[f.route]||[],compare,'result',
    f.replacement==='catalog'&&['catalog','toRuslan']);
}
function defence(f){
  const {remaining}=ledger({...f,plan:null}),metric=metrics[f.route];
  const plan=node('plan',{body:names[f.route]+'. '+(remaining>=0?'Свободно '+money(remaining):'Не хватает '+money(-remaining))+'.',rows:ledger({...f,plan:null}).rows});
  plan.actions.forEach((a,i)=>{
    const cost=[10,40,0,0][i];
    if(i<3){
      a.disabled=remaining<cost;
      a.label+= (cost?' за '+money(cost):'')+(a.disabled?' · не хватает '+money(cost-remaining):'. В резерве '+money(remaining-cost));
    }
  });
  const legal=node('checkLegal');
  if(f.askedLeave)legal.actions[0].after=[...legal.actions[0].after,...B.boarding];
  const promise=node('promise');
  for(const a of promise.actions)a.draft=a.value;
  const solo=f.promise==='alone';
  const owner=solo?node('owner',{at:'c_printer',goal:'Забери расписание у принтера',title:'Две страницы',chat:B.print,rows:[B.schedule]}):node('owner');
  if(solo)owner.actions[0].after=B.lastLine;
  const pitch=node('pitch',{rows:[...reportRows(f),names[f.route],B.tests[routes.indexOf(f.route)],'Считаем '+metric]});
  const Q=B.follow,available=ledger(f).remaining;
  const questions=available<0?B.deficit:available===0&&f.plan==='series'?B.reserve:[];
  const history=f.report==='blame'||f.explain==='blame'?Q.blame:f.report==='promise'?Q.promise:
    f.reply==='wait'?Q[f.replacement]:f.reply==='cancel'?Q.cancel:f.mark!=='check'?Q.mark:[];
  pitch.actions[0].after=[...pitch.actions[0].after,...(B.pitch[f.route]||[]),...(f.result==='adapt'?B.adapt:[]),
    ...questions,...(history||[]),...(solo?Q.alone:[])];
  const final=node('final',{chat:[...(approved(f)?B.accepted:B.later),...B.wish]});
  return sequence(node('checkMoney',{chat:[...B.santa,...(f.meal?B.container:[]),...B.meeting,...scenes.checkMoney.chat],rows:ledger(f).rows}),
    legal,promise,owner,plan,node('metric',{needed:[routes.indexOf(f.route)],rows:routes.map(id=>metrics[id]),body:scenes.metric.body+'\n'+(B.tests[routes.indexOf(f.route)]||'')}),
    'invite',pitch,final);
}
const approved=f=>f.plan!=='defer'&&f.pitch==='show'&&ledger(f).remaining>=0;
function ending(f,stats){
  const success=approved(f);
  const title=success&&f.promise==='share'&&f.result==='adapt'&&stats[0]>=65&&stats[1]>=60?'Маркетинговый гений':
    success&&stats[0]>=60?'Карьерный успех':f.promise==='share'&&stats[1]>=60?'Любимчик команды':'Декабрь победил';
  return [title,epilogue[title].chat.map(([who,line])=>who+' — '+line).join('\n')];
}
KV.sasha={identity,ledger,ending,days:[morning,gifts,audit,pilot,defence],giftMail,
 titles:['А мы уже всё оплатили','Вы нам ничего не должны. Но пост желательно завтра','Интернет помнит всё','А где теперь брать клиентов?','Сделайте вирусно!']};
})();
