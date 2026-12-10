import {planAuthenticatedWooOrder} from './order.mjs';
const domain='https://dasfriedrich.at';
const MAX=512*1024;
const isoUtc=s=>typeof s==='string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z?$/.test(s)?(s.endsWith('Z')?s:s+'Z'):null;
const textEncoder=new TextEncoder();
const json=(status,body)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
export function createWooHandler({secret,store,storeContact,storeDisplay}) {
  return async request=>{
    if(request.method!=='POST')return json(405,{error:'method'});
    if(typeof secret!=='string'||!/^\S{32,128}$/.test(secret))return json(503,{error:'not_configured'});
    // Woo tests that the delivery URL exists when a webhook is enabled.
    // Its unsigned form ping cannot reach the order store.
    if(request.headers.get('content-type')?.split(';')[0]==='application/x-www-form-urlencoded'
       && !request.headers.has('x-wc-webhook-signature'))return new Response(null,{status:204});
    const source=request.headers.get('x-wc-webhook-source')??'';
    const topic=request.headers.get('x-wc-webhook-topic');
    const signed=request.headers.get('x-wc-webhook-signature')??'';
    if(source.replace(/\/$/,'')!==domain||!['order.created','order.updated'].includes(topic)
       ||!(/^[a-z0-9+/]{43}=$/i.test(signed)))return json(401,{error:'unauthorized'});
    const length=Number(request.headers.get('content-length')??0);
    if(length>MAX)return json(413,{error:'size'});
    let body;
    try{
      const reader=request.body?.getReader();
      if(!reader)return json(400,{error:'body'});
      const parts=[];let total=0;
      for(;;){const {done,value}=await reader.read();if(done)break;total+=value.length;
        if(total>MAX){await reader.cancel();return json(413,{error:'size'});}
        parts.push(value);
      }
      body=new Uint8Array(total);let offset=0;
      for(const value of parts){body.set(value,offset);offset+=value.length;}
      const key=await crypto.subtle.importKey('raw',textEncoder.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['verify']);
      if(!(await crypto.subtle.verify('HMAC',key,Uint8Array.from(atob(signed),c=>c.charCodeAt(0)),body)))
        return json(401,{error:'unauthorized'});
    }catch{return json(400,{error:'body'});}
    let order;
    try{order=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(body));}catch{return json(400,{error:'json'});}
    if(!Number.isSafeInteger(order?.id)||order.id<1)return json(422,{error:'order_id'});
    const modified=isoUtc(order.date_modified_gmt??order.date_created_gmt);
    if(!modified)return json(422,{error:'order_timestamp'});
    if(modified&&!Number.isFinite(Date.parse(modified)))return json(422,{error:'order_timestamp'});
    const operation=planAuthenticatedWooOrder(order);
    let kind=operation.action;
    if(order.status==='completed')kind='complete';
    const rawNumber=String(order.number??'');
    const number=/^\d{1,12}$/.test(rawNumber)?rawNumber:null;
    try{
      const result=await store({order_id:order.id,number,modified,kind,
        ...(kind==='order'?{day:operation.pickup.day,start:operation.pickup.start,end:operation.pickup.end,positions:operation.details.positions}:{}),
        ...(kind==='review'?{reason:operation.reason}:{}),
      });
      if(storeContact&&kind==='order'&&number&&['order','duplicate'].includes(result)&&order.billing&&typeof order.billing==='object'){
        const name=[order.billing.first_name,order.billing.last_name].filter(x=>typeof x==='string').map(x=>x.trim()).filter(Boolean).join(' ');
        const phone=typeof order.billing.phone==='string'?order.billing.phone.trim():'';
        await storeContact({p_order_id:order.id,p_number:number,p_source_modified:modified,p_customer_name:name,p_customer_phone:phone});
      }
      if(storeDisplay&&kind==='order'&&number&&['order','duplicate'].includes(result)){
        const billing=order.billing??{};
        const clean=v=>typeof v==='string'?v.trim():'';
        const cent=v=>/^[0-9]{1,7}(?:\.[0-9]{1,2})?$/.test(String(v))?Math.round(Number(v)*100):null;
        const items=order.line_items.map(l=>{const net=cent(l.total),tax=cent(l.total_tax);return {
          p:l.name,q:l.quantity,price:net===null||tax===null?null:net+tax,sku:clean(l.sku),image:clean(l.image?.src)
        };});
        const address=[clean(billing.address_1),clean(billing.address_2),[clean(billing.postcode),clean(billing.city)].filter(Boolean).join(' ')].filter(Boolean).join(', ');
        await storeDisplay({p_order_id:order.id,p_number:number,p_source_modified:modified,p_details:{currency:order.currency,total:cent(order.total),method:order.payment_method==='cod'?'cod':'other',address,items}});
      }
      return json(200,{outcome:result});
    }catch{return json(503,{error:'not_saved'});}
  };
}
