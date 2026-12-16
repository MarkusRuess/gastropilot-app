import {mountMenuPanel} from './cockpit.mjs?v=20261211-prep-date';
const viennaDay = new Intl.DateTimeFormat('sv-SE', {timeZone:'Europe/Vienna',year:'numeric',month:'2-digit',day:'2-digit'});
const percentLabel = new Intl.NumberFormat('de-AT', {maximumFractionDigits:1,minimumFractionDigits:1});
const dayLabel = new Intl.DateTimeFormat('de-AT', {dateStyle:'long',timeZone:'Europe/Vienna'});
const lines = [
  'Ein herzliches Grüß Gott macht den Anfang.', 'Am Tisch merkt man schnell, wer gerade Zeit für eine Empfehlung hat.',
  'Wer nachfragt, muss später weniger raten.', 'Wenn es voll wird, hilft ein kurzer Blick zum Team.',
  'Lieber einmal klar nachfragen als zweimal nachtragen.', 'Freundlich bleiben geht auch, wenn es schnell gehen muss.',
  'Ein guter Tipp ist kurz und passt zur Bestellung.', 'Gäste merken, wenn wir ihnen wirklich zuhören.',
  'Wer gerade Luft hat, hilft dort, wo es eng wird.', 'Ein Danke am richtigen Moment bleibt hängen.',
  'Bei einer neuen Mehlspeise hilft ein Satz dazu, wie sie schmeckt.', 'Auch Stammgäste freuen sich über etwas Neues.',
  'Wenn etwas aus ist, gleich eine passende Alternative nennen.', 'Ein guter Service lässt dem Gast Zeit für seine Entscheidung.',
  'Eine kurze Rückmeldung ist besser als Rätselraten.', 'Ein Lächeln beim Verabschieden kostet keine Zeit.',
  'Sonderwünsche lieber gleich eindeutig notieren.', 'Die beste Empfehlung ist die, die man selbst gern bestellt.',
  'Wenn sich jemand nicht entscheiden kann, reichen meist zwei Vorschläge.', 'Am Telefon hilft es, die Abholzeit kurz zu wiederholen.',
  'Auch in der Hektik ist Zeit für ein freundliches Wort.', 'Ein genauer Blick auf den Bon erspart Rückfragen.',
  'Ein klares Nein ist genauso in Ordnung wie ein Ja.', 'Wer den Gast beim Namen kennt, darf ihn ruhig begrüßen.',
  'Ein kurzer Wechsel im Team kann viel Ruhe bringen.', 'Was am Tisch gut ankommt, ruhig dem Team weitersagen.',
  'Wenn du etwas nicht weißt, frag nach. Das kommt besser an als Raten.', 'Ein guter Tipp ist einer, den der Gast brauchen kann.',
  'Bei Wartezeit hilft eine ehrliche Auskunft mehr als ein Versprechen.', 'Erst zuhören, dann empfehlen.',
  'Ein ruhiger Ton macht auch volle Stunden leichter.'
];

export const todayVienna = (date = new Date()) => viennaDay.format(date);
export function dayOverview(rows, progress, now = new Date()) {
  const date = todayVienna(now);
  const localRows = rows.filter(row => {
    const event = new Date(row.event_at ?? '');
    return Number.isFinite(+event) && todayVienna(event) === date;
  });
  const active = row => !['declined','collected','cancelled'].includes(row.status);
  const p = progress?.day === date && Number.isFinite(progress.percent) && progress.percent >= 0 ? progress.percent : null;
  const [year,month,day] = date.split('-').map(Number);
  const daysLeft = new Date(Date.UTC(year,month,0)).getUTCDate() - day;
  const rotation = Math.floor(Date.UTC(year,month-1,day)/86400000);
  return {date,daysLeft,percent:p,orders:localRows.filter(row=>row.kind==='order'&&active(row)).length,
    reservations:localRows.filter(row=>row.kind==='reservation_request'&&active(row)).length,
    line:lines[rotation%lines.length],goalReached:p!==null&&p>=100};
}

const bonDay = new Intl.DateTimeFormat('de-AT', {dateStyle:'short',timeZone:'Europe/Vienna'});
const bonCount = new Intl.NumberFormat('de-AT',{maximumFractionDigits:1});
const bonEuro = new Intl.NumberFormat('de-AT',{style:'currency',currency:'EUR'});

const yoyPct = new Intl.NumberFormat('de-AT',{minimumFractionDigits:1,maximumFractionDigits:1,signDisplay:'exceptZero'});
const yoyDate = new Intl.DateTimeFormat('de-AT',{day:'numeric',month:'long',timeZone:'Europe/Vienna'});
export function teamDecemberComparison(v) {
  if(!v || !Number.isFinite(v.change_percent) || v.change_percent < -100
    || typeof v.through!=='string' || !/^2026-12-(0[1-9]|[12][0-9]|3[01])$/.test(v.through)) return null;
  const day = new Date(v.through+'T12:00:00Z');
  return {percent:yoyPct.format(v.change_percent)+' %',
    cutoff:'1. bis '+yoyDate.format(day)+' · gleicher Zeitraum 2025'};
}

export function teamSalesOverview(data) {
  if(!data || typeof data!=='object' || Array.isArray(data))return null;
  const stamp=typeof data.sales_through==='string' && /^\d{4}-\d{2}-\d{2}$/.test(data.sales_through)
    ? new Date(data.sales_through+'T12:00:00Z'):null;
  const through=stamp&&Number.isFinite(+stamp)&&stamp.toISOString().slice(0,10)===data.sales_through?stamp:null;
  const amount=v=>through&&Number.isFinite(v)&&v>=0?v:null;
  const articles=[...new Set((Array.isArray(data.articles)?data.articles:[]).filter(v=>typeof v==='string').map(v=>v.trim()).filter(v=>v.length>0&&v.length<=200))].slice(0,30);
  return {through,receipts:amount(data.receipt_average_per_day),average:amount(data.average_receipt),articles};
}

export function mountTeamDayOverview(host,{showSales=true}={}) {
  const doc = host.ownerDocument;
  const make = (tag, text) => Object.assign(doc.createElement(tag), {textContent:text??''});
  const section = make('section');section.className = 'friedrich-day-overview';
  section.setAttribute('aria-label','Überblick für heute');
  const top = make('div');top.className='friedrich-day-top';
  const title = make('h2','Das Friedrich'), clock = make('strong');
  const quote = make('p');quote.className='friedrich-day-quote';
  const metric = make('strong');metric.className='friedrich-day-metric';
  const metricHint=make('span'),metricRow=make('p'),foot=make('div');
  metricRow.className='friedrich-day-metric-row';foot.className='friedrich-day-foot';
  const progress=make('progress');progress.max=100;progress.setAttribute('aria-label','Monatsziel erreicht');
  const counts=make('p');counts.className='friedrich-day-counts';
  const stamp=make('small');
  const adviceBox=make('div');adviceBox.className='friedrich-sales-motivation';adviceBox.hidden=true;
  const advice=make('p','Zur Melange eine Mehlspeise, zum Bauerntoast ein Getränk anbieten. Ein Nein ist okay.');
  advice.className='friedrich-sales-advice';
  adviceBox.append(make('strong','Aktiv beraten gehört zur Bestellannahme.'),advice);
  const sales=make('div');sales.className='friedrich-sales-strip';sales.setAttribute('aria-label','BONit-Belegübersicht');sales.setAttribute('role','group');sales.hidden=true;
  const receipt=make('strong'),avg=make('strong'),target=make('strong','30 €'),salesStamp=make('small');
  salesStamp.className='friedrich-sales-stamp';
  for(const [value,name] of [[receipt,'Ø Rechnungen je Verkaufstag'],[avg,'Ø je Rechnung (brutto)'],[target,'Teamziel je Rechnung']]){
    const cell=make('span');cell.append(value,make('span',name));sales.append(cell);
  }
  const targetRow=make('div');targetRow.className='friedrich-sales-target';
  const meter=make('progress');meter.className='friedrich-sales-meter';meter.max=100;
  const targetPercent=make('small');targetRow.append(meter,targetPercent);targetRow.hidden=true;
  const salesFoot=make('div');salesFoot.className='friedrich-sales-foot';salesFoot.append(salesStamp,targetRow);
  sales.append(salesFoot);
  const comparison=make('div');comparison.hidden=true;comparison.className='friedrich-sales-yoy';
  const compareText=make('div');compareText.className='friedrich-sales-yoy-text';
  const compareValue=make('strong'),compareDate=make('small');
  compareValue.className='friedrich-sales-yoy-value';
  compareText.append(make('span','Dezember vs. Vorjahr'),compareDate);
  comparison.append(compareText,compareValue);
  const articlesBox=make('section');articlesBox.className='friedrich-cockpit-top';
  const articleList=make('ol');articleList.setAttribute('aria-label','Top 30 Artikel');
  articlesBox.append(articleList);
  const articlesMenu=showSales?mountMenuPanel(host,{id:'friedrich-top-articles',title:'Top 30 Artikel',subtitle:'Das sollte immer da sein',panel:articlesBox}):null;
  articlesMenu?.setVisible(false);
  let renderedArticles=[];
  function renderSales(input){
    const summary=teamSalesOverview(input);
    sales.hidden=!summary;
    receipt.textContent=summary?.receipts==null?'–':bonCount.format(summary.receipts);
    avg.textContent=summary?.average==null?'–':bonEuro.format(summary.average);
    const ratio=summary?.average==null?null:Math.round(summary.average/30*100);
    targetRow.hidden=ratio===null;
    if(ratio!==null){
      meter.value=Math.min(ratio,100);
      meter.setAttribute('aria-label','Anteil am Teamziel je Rechnung');
      meter.setAttribute('aria-valuetext',ratio+' % vom Teamziel je Rechnung');
      meter.dataset.band=ratio>=90?'green':ratio>=65?'amber':'red';
      targetPercent.textContent=ratio+' %';
    }
    salesStamp.textContent=summary?.through?'BONit · letzter Abschlusstag: '+bonDay.format(summary.through):'Noch kein abgeschlossener BONit-Tag verfügbar.';
    const yoy=teamDecemberComparison(input?.december_yoy);
    comparison.hidden=!yoy;
    compareValue.textContent=yoy?.percent??'';
    comparison.dataset.trend=!yoy?'neutral':input.december_yoy.change_percent<0?'lower':input.december_yoy.change_percent>0?'higher':'neutral';
    compareDate.textContent=yoy?.cutoff??'';
    const next=summary?.articles??[];
    if(next.length!==renderedArticles.length||next.some((value,i)=>value!==renderedArticles[i])){
      articleList.replaceChildren(...next.map((name,i)=>{const li=make('li');const rank=make('span',String(i+1).padStart(2,'0'));rank.className='friedrich-article-rank';rank.setAttribute('aria-hidden','true');li.append(rank,make('span',name));return li;}));renderedArticles=next;
    }
    articlesMenu?.setVisible(Boolean(next.length));
  }
  top.append(title,clock);
  metricRow.append(metric,metricHint);foot.append(counts);if(!showSales)foot.append(stamp);
  section.append(top,quote,metricRow,progress);
  if(showSales)section.append(comparison);
  if(showSales){section.classList.add('friedrich-day-overview-sales');section.append(adviceBox);}
  section.append(foot);
  if(showSales)section.append(sales);
  host.prepend(section);section.hidden=true;
  return {clear(){section.hidden=true;adviceBox.hidden=true;renderSales(null);},update(rows,goal,now=new Date(),summary=null){
    const data=dayOverview(rows,goal,now);
    clock.textContent=data.daysLeft===0?'Letzter Tag des Monats':data.daysLeft+(data.daysLeft===1?' Tag':' Tage')+' bis Monatsende';
    quote.textContent=data.line;
    metric.textContent=data.percent===null?'Noch kein Wert':percentLabel.format(data.percent)+' %';
    metricHint.textContent=data.percent===null?'Monatsziel: kein bestätigter Stand verfügbar':data.goalReached?'des Monatsziels · Ziel erreicht!':'des Monatsziels erreicht';
    progress.hidden=data.percent===null;
    if(data.percent!==null){progress.value=Math.min(data.percent,100);progress.setAttribute('aria-valuetext',metric.textContent);}
    counts.textContent='Heute noch aktiv: '+data.orders+(data.orders===1?' Bestellung':' Bestellungen')+' · '+data.reservations+(data.reservations===1?' Reservierung':' Reservierungen');
    stamp.textContent='Stand: '+dayLabel.format(now);
    if(showSales){renderSales(summary);adviceBox.hidden=false;}section.hidden=false;
  }};
}
