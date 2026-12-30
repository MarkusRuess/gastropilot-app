// Read-only current Google OAuth health for the existing, explicitly authorized
// Das Friedrich location. No arbitrary brand/account/location input is accepted.
import {TARGET} from './core.mjs';
export const HEALTH_URL='https://mybusinessbusinessinformation.googleapis.com/v1/'+TARGET+'?readMask=name,title';
export async function friedrichHealth(get){
 try{
   const response=await get(HEALTH_URL);
   if(!response?.ok){
     const status=response?.status;
     return {status:status===401?'reauthorize':status===403?'permission':status===404?'missing':status===429?'limit':'temporary'};
   }
   if(response.data?.name!==TARGET)return {status:'missing'};
   if(typeof response.data?.title!=='string'||!response.data.title.trim())return {status:'temporary'};
   // Do not return Google profile information, tokens or raw provider errors.
   return {status:'verified'};
 }catch{return {status:'temporary'};}
}
