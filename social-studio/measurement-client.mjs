const stamp=value=>new Date(value).toISOString().replace(/\.\d{3}Z$/,'Z');
const field=v=>String(v??'').replace(/[;\r\n]/g,' ').trim();
export function observationLines(rows,brand){
 return rows.filter(r=>r.brand===brand).map(r=>[r.post_id,r.platform,stamp(r.published_at),stamp(r.measured_at),r.views,r.clicks,r.goal,r.actions,r.avg_seconds,r.duration_seconds,r.hook].map(field).join(';')).join('\n');
}
export function latestMeasurement(rows){
 return Math.max(...rows.map(r=>Date.parse(r.measured_at)));
}
