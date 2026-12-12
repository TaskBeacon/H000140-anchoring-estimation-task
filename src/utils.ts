export type Item={question:string;unit:string;truth:number;low:number;high:number;max_value:number};
export function validateSubjectId(value:unknown):number {
 const s=String(value);if(!/^[1-9][0-9]{2}$/.test(s)||Number(s)<101||Number(s)>999)throw new Error('subject_id must be a three-digit integer from101 through999');
 return Number(s);
}
export function assignedConditions(itemIds:string[],arms:string[],subjectId:unknown):string[]{
 const sid=validateSubjectId(subjectId);
 if(!itemIds.length||itemIds.length%3||new Set(itemIds).size!==itemIds.length||arms.length!==3||
    !['high_anchor','low_anchor','baseline'].every(arm=>arms.includes(arm))){
   throw new Error('Need unique items in multiples of three and all three anchoring arms');
 }
 return itemIds.map((item,i)=>`${item}:${arms[(i+sid%3)%3]}`);
}
export function numericOutcome(text:unknown,submitted:boolean,rt:unknown,item:Item){
 const raw=String(text??''),clean=raw.trim(),syntax=/^[0-9]+(?:\.[0-9]+)?$/.test(clean);
 const value=syntax?Number(clean):null,inRange=syntax&&value!==null&&value>=0&&value<=item.max_value,valid=submitted&&inRange;
 const status=!submitted?'timeout':!clean?'blank':!syntax?'invalid_format':!inRange?'out_of_range':'valid';
 return {estimate_text:raw,estimate_submitted:submitted,estimate_valid:valid,estimate_status:status,
  estimate_value:valid?value:null,estimate_draft_value:inRange?value:null,estimate_submit_rt_s:submitted&&rt!=null?Number(rt):null,
  relative_error:valid?(value!-item.truth)/item.truth:null,anchor_scaled_estimate:valid?(value!-item.low)/(item.high-item.low):null};
}
