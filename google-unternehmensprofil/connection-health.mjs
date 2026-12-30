// Initial verification always distinguishes a stored credential from a live
// owner-authorized Google read. This module has no storage or posting functions.
const failures=new Set(['owner','credentials','not_connected','permission','missing','temporary','limit','reauthorize','offline','invalid','cancelled']);
export function connectionResponse(action,reply){
 const status=reply?.data?.status;
 if(failures.has(status))return status;
 if(reply?.ok===true){
   if(action==='status'&&status==='stored')return 'stored';
   if(action==='check'&&status==='verified')return 'verified';
   if(action==='remove'&&status==='removed')return 'removed';
 }
 return 'temporary';
}
export async function probeGoogleConnection(call){
 let stored=false;
 try{
   const first=connectionResponse('status',await call('status'));
   if(first!=='stored')return {status:first,stored};
   stored=true;
   return {status:connectionResponse('check',await call('check')),stored};
 }catch{return {status:'temporary',stored};}
}
export function connectionControls({status,stored}){
 return {
   connect:['not_connected','reauthorize','missing','permission','offline','removed','invalid','cancelled'].includes(status),
   check:!['owner','credentials','not_connected','removed'].includes(status),
   remove:stored&&status!=='owner',
   friedrichPosts:status==='verified',
   parkCheck:stored&&!['owner','credentials','reauthorize','not_connected','removed'].includes(status)
 };
}
