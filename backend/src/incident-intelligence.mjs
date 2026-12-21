export function assessIncidents(events,{now=Date.now(),windowMs=300000,threshold=3}={}){
 if(!Array.isArray(events)||events.length>10000||!Number.isSafeInteger(now)||!Number.isSafeInteger(windowMs)||windowMs<1||!Number.isSafeInteger(threshold)||threshold<1)throw Error('invalid input');
 const groups=new Map();
 for(const e of events){if(!e||typeof e.service!=='string'||!['error','critical'].includes(e.level)||!Number.isSafeInteger(e.at)||e.at>now||e.at<now-windowMs)continue;
 const g=groups.get(e.service)||{service:e.service,count:0,critical:0};g.count++;if(e.level==='critical')g.critical++;groups.set(e.service,g);}
 return [...groups.values()].filter(g=>g.critical||g.count>=threshold).map(g=>({...g,severity:g.critical?'critical':'warning',diagnosis:'unverified',recovery:'approval_required'}));
}
export function recoveryPreflight({incidentId,approval,evidence,now=Date.now()}){
 const eligible=typeof incidentId==='string'&&!!incidentId&&approval?.incidentId===incidentId&&approval?.action==='restart_service'&&Number.isSafeInteger(approval.expiresAt)&&approval.expiresAt>now&&evidence?.incidentId===incidentId&&evidence?.diagnosisVerified===true;
 return {eligibleForPolicyReview:eligible,executionAuthorized:false,executed:false};
}
