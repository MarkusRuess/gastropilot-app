const viennaDay = new Intl.DateTimeFormat('sv-SE', {timeZone:'Europe/Vienna',year:'numeric',month:'2-digit',day:'2-digit'});
const percentLabel = new Intl.NumberFormat('de-AT', {maximumFractionDigits:1,minimumFractionDigits:1});
const dayLabel = new Intl.DateTimeFormat('de-AT', {dateStyle:'long',timeZone:'Europe/Vienna'});
const lines = [
  'Gemeinsam Gas geben!',
  'Ein herzliches Willkommen macht den Unterschied.',
  'Gut vorbereitet, entspannt serviert.',
  'Ein kurzer Zuruf spart dem Team viele Wege.',
  'Kleine Aufmerksamkeiten bleiben Gästen in Erinnerung.',
  'Ein klarer Überblick bringt Ruhe in den Service.',
  'Wenn viel los ist: kurz abstimmen, dann gemeinsam weiter.'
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
    line:p!==null&&p>=100?'Monatsziel erreicht. Starkes Team!':lines[rotation%lines.length]};
}

export function mountTeamDayOverview(host) {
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
  top.append(title,clock);
  metricRow.append(metric,metricHint);foot.append(counts,stamp);
  section.append(top,quote,metricRow,progress,foot);
  host.prepend(section);section.hidden=true;
  return {clear(){section.hidden=true;},update(rows,goal,now=new Date()){
    const data=dayOverview(rows,goal,now);
    clock.textContent=data.daysLeft===0?'Letzter Tag des Monats':data.daysLeft+(data.daysLeft===1?' Tag':' Tage')+' bis Monatsende';
    quote.textContent=data.line;
    metric.textContent=data.percent===null?'Noch kein Wert':percentLabel.format(data.percent)+' %';
    metricHint.textContent=data.percent===null?'Monatsziel: kein bestätigter Stand verfügbar':'des Monatsziels erreicht';
    progress.hidden=data.percent===null;
    if(data.percent!==null){progress.value=Math.min(data.percent,100);progress.setAttribute('aria-valuetext',metric.textContent);}
    counts.textContent='Heute noch aktiv: '+data.orders+(data.orders===1?' Bestellung':' Bestellungen')+' · '+data.reservations+(data.reservations===1?' Reservierung':' Reservierungen');
    stamp.textContent='Stand: '+dayLabel.format(now);
    section.hidden=false;
  }};
}
