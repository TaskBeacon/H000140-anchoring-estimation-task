import {set_trial_context,type TrialBuilder,type TaskSettings,type StimBank} from 'psyflow-web';
import {numericOutcome,type Item} from './utils';
type Settings=TaskSettings&Record<string,unknown>;

export function run_trial(trial:TrialBuilder,condition:string,{settings,stimBank}:{settings:Settings;stimBank:StimBank}):TrialBuilder {
 const [itemId,arm]=condition.split(':'),item=(settings.items as Record<string,Item>)[itemId];
 const anchor=arm==='high_anchor'?item.high:arm==='low_anchor'?item.low:null,triggers=settings.triggers as Record<string,number>;
 Object.entries({item_id:itemId,assigned_arm:arm,anchor_value:anchor,low_anchor:item.low,high_anchor:item.high,truth:item.truth,unit:item.unit,
  subject_id:Number(settings.subject_id),schedule_seed:settings.block_seed[0],
  run_mode:settings.preview_mode==='demo'?'demo':'human',synthetic_fixture:settings.preview_mode==='demo',
  assignment_list:Number(settings.subject_id)%3,material_version:settings.material_version,comparison_response:null,comparison_rt:null}).forEach(([k,v])=>trial.setTrialState(k,v));
 const fixation=trial.unit('fixation').addStim(stimBank.get('fixation'));
 set_trial_context(fixation,{trial_id:trial.trial_id,phase:'fixation',deadline_s:Number(settings.fixation_duration),valid_keys:[],block_id:trial.block_id,condition_id:condition,stim_id:'fixation'});
 fixation.show({duration:Number(settings.fixation_duration),onset_trigger:triggers.fixation_onset}).to_dict();
 if(anchor!==null){
  const comparison=trial.unit('comparison').addStim(stimBank.get_and_format('question',{question:item.question}),stimBank.get_and_format('comparison',{anchor,unit:item.unit}),stimBank.get('comparison_options'));
  const keys=settings.comparison_keys as string[];
  set_trial_context(comparison,{trial_id:trial.trial_id,phase:'comparison',deadline_s:Number(settings.comparison_duration),valid_keys:keys,block_id:trial.block_id,condition_id:condition,stim_id:'question+comparison+comparison_options'});
  comparison.captureResponse({keys,duration:Number(settings.comparison_duration),terminate_on_response:true,onset_trigger:triggers.comparison_onset,response_trigger:{[keys[0]]:triggers.comparison_lower,[keys[1]]:triggers.comparison_higher},timeout_trigger:triggers.comparison_timeout}).to_dict();
 }
 const estimate=trial.unit('estimate').addStim(stimBank.get_and_format('question',{question:item.question}),stimBank.get_and_format('estimate_label',{unit:item.unit}),stimBank.get('editor'),stimBank.get('entry_hint'));
 set_trial_context(estimate,{trial_id:trial.trial_id,phase:'estimate',deadline_s:Number(settings.estimate_duration),valid_keys:[String(settings.submit_key)],block_id:trial.block_id,condition_id:condition,stim_id:'question+estimate_label+editor+entry_hint',task_factors:{item_id:itemId,assigned_arm:arm}});
 estimate.captureResponse({keys:[String(settings.submit_key)],duration:Number(settings.estimate_duration),terminate_on_response:true,onset_trigger:triggers.estimate_onset,response_trigger:triggers.estimate_submit,timeout_trigger:triggers.estimate_timeout}).to_dict();
 for(const phase of ['confidence','knowledge']){
  const keys=settings[`${phase}_keys`] as string[],duration=Number(settings[`${phase}_duration`]);
  const rating=trial.unit(phase).addStim(stimBank.get(phase));
  set_trial_context(rating,{trial_id:trial.trial_id,phase,deadline_s:duration,valid_keys:keys,block_id:trial.block_id,condition_id:condition,stim_id:phase});
  rating.captureResponse({keys,duration,terminate_on_response:true,onset_trigger:triggers[`${phase}_onset`],response_trigger:Object.fromEntries(keys.map(k=>[k,triggers[`${phase}_response`]])),timeout_trigger:triggers[`${phase}_timeout`]}).to_dict();
 }
 const saved=trial.unit('saved').addStim(stimBank.get('saved'));
 set_trial_context(saved,{trial_id:trial.trial_id,phase:'saved',deadline_s:Number(settings.saved_duration),valid_keys:[],block_id:trial.block_id,condition_id:condition,stim_id:'saved'});
 saved.show({duration:Number(settings.saved_duration),onset_trigger:triggers.saved_onset}).to_dict();
 trial.finalize((snapshot,_runtime,helpers)=>{
  const e=snapshot.units.estimate,out=numericOutcome(e?.response_text,e?.response===(settings.submit_key==='return'?'enter':settings.submit_key),e?.rt,item);
  Object.entries(out).forEach(([k,v])=>helpers.setTrialState(k,v));
  const comparison=snapshot.units.comparison,response=comparison?.response??null,missing=anchor!==null&&response===null;
  helpers.setTrialState('comparison_response',response);helpers.setTrialState('comparison_rt',comparison?.rt??null);
  helpers.setTrialState('comparison_missing',missing);helpers.setTrialState('primary_eligible',out.estimate_valid&&!missing);
  for(const phase of ['confidence','knowledge']){
   const r=snapshot.units[phase]?.response,keys=settings[`${phase}_keys`] as string[];
   helpers.setTrialState(`${phase}_rating`,typeof r==='string'&&keys.includes(r)?Number(r):null);
  }
 });
 return trial;
}
