const stripCdata = (value) => value.replace(/^\\s*<!\\[CDATA\\[([\\s\\S]*?)\\]\\]>\\s*$/i,"$1").trim();
function decodeEntities(value="") {
  return value.replace(/&#x([0-9a-f]+);/gi,(_,hex)=>String.fromCodePoint(parseInt(hex,16)))
    .replace(/&#(\\d+);/g,(_,num)=>String.fromCodePoint(Number(num)))
    .replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">")
    .replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'");
}
function tagValue(xml,name) {
  const escaped=name.replace(/[.*+?^${}()|[\\]\\\\]/g,"\\\\$&");
  const match=xml.match(new RegExp("<"+escaped+"(?:\\\\s[^>]*)?>([\\\\s\\\\S]*?)<\\\\/"+escaped+">","i"));
  return match ? decodeEntities(stripCdata(match[1])) : "";
}
function cleanText(value="") {
  return decodeEntities(value.replace(/<!\\[CDATA\\[([\\s\\S]*?)\\]\\]>/g,"$1"))
    .replace(/<script\\b[^>]*>[\\s\\S]*?<\\/script>/gi," ")
    .replace(/<style\\b[^>]*>[\\s\\S]*?<\\/style>/gi," ")
    .replace(/<[^>]+>/g," ").replace(/\\s+/g," ").trim();
}
function hostKey(host) { return host.toLowerCase().replace(/^www\\./,""); }
function ownHttpsUrl(value, feedUrl) {
  try {
    const url=new URL(decodeEntities(value.trim()),feedUrl);
    const feedHost=hostKey(new URL(feedUrl).hostname);
    if(url.protocol!=="https:"||hostKey(url.hostname)!==feedHost)return null;
    return url.href;
  } catch { return null; }
}
function imageFromItem(xml,feedUrl) {
  const candidates=[];
  const mediaTags=[...xml.matchAll(/<(?:media:content|media:thumbnail|enclosure)\\b([^>]*)>/gi)];
  for(const match of mediaTags){const attr=match[1].match(/\\burl\\s*=\\s*["']([^"']+)["']/i);if(attr)candidates.push(attr[1]);}
  const content=tagValue(xml,"content:encoded")||tagValue(xml,"description");
  const imgTags=[...content.matchAll(/<img\\b[^>]*>/gi)];
  for(const tag of imgTags){const src=tag[0].match(/\\bsrc\\s*=\\s*["']([^"']+)["']/i);if(src)candidates.push(src[1]);}
  for(const raw of candidates){
    const url=ownHttpsUrl(raw,feedUrl);
    if(!url)continue;
    const parsed=new URL(url);
    if(!parsed.pathname.includes("/wp-content/uploads/"))continue;
    if(!/\\.(?:jpe?g|png|webp|gif|mp4|mov)$/i.test(parsed.pathname))continue;
    return url;
  }
  return null;
}
export function parseWordPressFeed(xml,feedUrl) {
  const base=new URL(feedUrl);
  if(base.protocol!=="https:"||!/^\\/feed\\/?$/.test(base.pathname.replace(base.pathname.endsWith("/")?/$/:/$/,"/feed/"))){
    if(!base.pathname.endsWith("/feed/"))throw new Error("Feed-URL nicht zugelassen.");
  }
  const items=[...xml.matchAll(/<item(?:\\s[^>]*)?>([\\s\\S]*?)<\\/item>/gi)].map((match)=>{
    const item=match[1], title=cleanText(tagValue(item,"title")), link=ownHttpsUrl(tagValue(item,"link"),feedUrl);
    const guid=tagValue(item,"guid");
    const canonical=link||ownHttpsUrl(guid,feedUrl);
    const published=Date.parse(tagValue(item,"pubDate"));
    const html=tagValue(item,"content:encoded")||tagValue(item,"description");
    const excerpt=cleanText(html).slice(0,700);
    const imageUrl=imageFromItem(item,feedUrl);
    if(!title||!canonical||!imageUrl)return null;
    return {title,sourceUrl:canonical,imageUrl,publishedAt:Number.isFinite(published)?new Date(published).toISOString():null,excerpt};
  }).filter(Boolean);
  const unique=new Map();
  for(const item of items)if(!unique.has(item.sourceUrl))unique.set(item.sourceUrl,item);
  return [...unique.values()].sort((a,b)=>(Date.parse(b.publishedAt||"1970-01-01")-Date.parse(a.publishedAt||"1970-01-01")));
}
export function eligibleFeedItems(items,lastCheckedAt) {
  if(!lastCheckedAt)return items.slice(0,1);
  const cursor=Date.parse(lastCheckedAt);
  return items.filter(item=>item.publishedAt&&Date.parse(item.publishedAt)>cursor).slice(0,5);
}
export function draftBody(item) {
  const lines=[item.title,item.excerpt||"",item.sourceUrl].filter(Boolean);
  return lines.join("\\n\\n").slice(0,5000);
}
