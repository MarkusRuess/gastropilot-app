const number=value=>(typeof value==='number'||(typeof value==='string'&&value.trim()!==''))?Number(value):NaN;
const norm=value=>typeof value==='string'?value.trim().toLocaleLowerCase('de-AT').replace(/\s+/g,' '):'';
const inMonth=(date,month)=>typeof date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(date)&&date.startsWith(month+'-');

// Sales × recipe/unit cost. This is not a purchases or inventory calculation.
export function calculatedFriedrichCost({sales,closings,costs,month}){
  if(!Array.isArray(sales)||!Array.isArray(closings)||!/^\d{4}-\d{2}$/.test(month??''))return {state:'sales_missing'};
  const byDay=new Map(),prices=new Map();
  let unreliable=false,missing=false,hasSale=false,net=0,netCost=0;
  for(const closing of closings){
    const day=closing?.closing_date;
    if(!inMonth(day,month))continue;
    const gross=number(closing.gross_amount),dayNet=number(closing.net_amount);
    if(byDay.has(day)||!Number.isFinite(gross)||!Number.isFinite(dayNet)||gross<0||dayNet<0){unreliable=true;continue;}
    byDay.set(day,{gross,details:0,seen:false});net+=dayNet;
  }
  for(const item of Array.isArray(costs)?costs:[]){
    const key=norm(item?.article_name),price=number(item?.cost_net);
    if(!key||!Number.isFinite(price)||price<=0)continue;
    prices.set(key,!prices.has(key)||prices.get(key)===price?price:null);
  }
  for(const row of sales){
    const day=row?.closing_date;
    if(!inMonth(day,month))continue;
    const q=number(row.quantity),g=number(row.gross_amount),closing=byDay.get(day);
    if(!closing||!Number.isFinite(q)||!Number.isFinite(g)||(!q&&g!==0)||q*g<0){unreliable=true;continue;}
    closing.details+=g;closing.seen=true;
    if(q===0)continue;
    if(q>0)hasSale=true;
    const price=prices.get(norm(row.article_name));
    if(price==null){missing=true;continue;}
    netCost+=q*price;
  }
  if(missing)return {state:'recipes_missing'};
  if(!hasSale||unreliable||net<=0||netCost<0||!Number.isFinite(netCost)||
     [...byDay.values()].some(d=>(!d.seen&&d.gross>0)||Math.abs(d.details-d.gross)>.05))
    return {state:'sales_missing'};
  return {state:'ready',percent:Math.round(netCost/net*1000)/10};
}
