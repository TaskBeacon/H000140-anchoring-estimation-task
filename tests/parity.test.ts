import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {parsePsyflowConfig,TaskSettings,StimBank,PsyflowStagePlugin,type TrialSnapshot} from 'psyflow-web';
import {buildTrials} from '../main';
import {assignedConditions,numericOutcome,validateSubjectId,type Item} from '../src/utils';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),source=path.resolve(root,'../T000140-anchoring-estimation-task');
const text=fs.readFileSync(`${root}/config/config.yaml`,'utf8'),cfg=parsePsyflowConfig(text);
const fixture: {subject_id:number;labels:string[];order:string[]}[]=JSON.parse(fs.readFileSync(`${root}/references/validation/python_schedule.json`,'utf8'));
const create=(sid:number)=>{const s=TaskSettings.from_dict(cfg.task_config);s.triggers=cfg.trigger_config;s.add_subinfo({subject_id:sid});return s;};
const settings=create(140),bank=new StimBank(cfg.stim_config),trials=buildTrials(settings,bank).filter(t=>!t.exclude_from_reduced);
const runtime={getReducedRows:()=>[],sumReducedField:()=>0};
describe('T/H140 full canonical semantics',()=>{
 it('keeps byte-identical config and actual native BlockUnit orders',()=>{
  expect(text).toBe(fs.readFileSync(`${source}/config/config.yaml`,'utf8'));
  for(const c of fixture){const s=create(c.subject_id);expect(assignedConditions(s.item_ids as string[],s.conditions,c.subject_id)).toEqual(c.labels);
   const rows=buildTrials(s,bank).filter(t=>!t.exclude_from_reduced);
   expect(rows.map(t=>t.condition)).toEqual(c.order);
   expect(s.block_seed).toEqual([140031+c.subject_id]);
   for(const row of rows)expect(row.trial_state).toMatchObject({subject_id:c.subject_id,schedule_seed:s.block_seed[0]});}
  expect(buildTrials(settings,bank).filter(t=>!t.exclude_from_reduced).map(t=>t.condition)).toEqual(fixture.find(x=>x.subject_id===140)!.order);
 });
 it('rejects repeat, missing and weighted trial plans',()=>{
  for(const change of [{total_trials:6},{conditions:['high_anchor','baseline','baseline']},
                       {item_ids:[]},{condition_weights:[1,2,3]},{total_blocks:3}]){
   expect(()=>buildTrials(Object.assign(create(140),change),bank)).toThrow(/one unweighted block|all three anchoring arms/);
  }
 });
 it('labels walkthroughs separately from human responses',()=>{
  for(const demo of [true,false]){
   const s=create(140);
   if(demo)s.preview_mode='demo';
   const rows=buildTrials(s,bank).filter(t=>!t.exclude_from_reduced);
   expect(rows).toHaveLength(9);
   for(const row of rows)expect(row.trial_state).toMatchObject({run_mode:demo?'demo':'human',synthetic_fixture:demo});
  }
 });
 it('validates IDs and rotates every item across three lists without repeats',()=>{
  for(const bad of [null,true,100,1000,'1e2','101.0',101.1,' 101','001'])expect(()=>validateSubjectId(bad)).toThrow();
  const ids=settings.item_ids as string[],arms=settings.conditions;
  for(let sid=101;sid<=999;sid++){const labels=assignedConditions(ids,arms,sid);expect(new Set(labels.map(x=>x.split(':')[0])).size).toBe(9);for(const arm of arms)expect(labels.filter(x=>x.endsWith(':'+arm))).toHaveLength(3);}
  ids.forEach((_,i)=>expect(new Set([141,142,143].map(sid=>assignedConditions(ids,arms,sid)[i].split(':')[1]))).toEqual(new Set(arms)));
 });
 it('has exact stages, deadlines and empty editors with no comparison for baseline',()=>{
  for(const t of trials){const anchored=t.trial_state.assigned_arm!=='baseline';expect(t.units.map(u=>u.unit_label)).toEqual(anchored?['fixation','comparison','estimate','confidence','knowledge','saved']:['fixation','estimate','confidence','knowledge','saved']);
   expect(t.units.map(u=>u.duration)).toEqual(anchored?[.5,10,30,5,5,.5]:[.5,30,5,5,.5]);
   const e=t.units.find(u=>u.unit_label==='estimate')!;expect(e.response_cfg?.keys).toEqual(['return']);expect(e.response_cfg?.terminate_on_response).toBe(true);expect(e.response_cfg?.response_trigger).toBe(31);
  }
 });
 it('matches recorded Python outcome fixtures field for field',()=>{
  const cases: {text:string;submitted:boolean;rt:number|null;item:Item;outcome:unknown}[]=JSON.parse(fs.readFileSync(`${root}/references/validation/python_outcomes.json`,'utf8'));
  for(const c of cases)expect(numericOutcome(c.text,c.submitted,c.rt,c.item)).toEqual(c.outcome);
 });
 it('zero is valid; drafts, invalid and out of range do not become zero',()=>{
  const item=(settings.items as Record<string,Item>).earth_ocean;
  expect(numericOutcome('0',true,.2,item).estimate_value).toBe(0);
  expect(numericOutcome(0,true,.2,item).estimate_value).toBe(0);
  for(const [raw,status] of [['','blank'],['1,000','invalid_format'],['1e2','invalid_format'],['-1','invalid_format'],['101','out_of_range']]){const o=numericOutcome(raw,true,.2,item);expect(o.estimate_status).toBe(status);expect(o.estimate_value).toBeNull();}
  expect(numericOutcome('71',false,null,item)).toMatchObject({estimate_valid:false,estimate_status:'timeout',estimate_value:null,estimate_draft_value:71});
 });
 it('real stage plugin DOM Enter output flows into actual task finalizer',async()=>{
  const t=trials.find(x=>x.trial_state.assigned_arm==='baseline')!,stage=t.units.find(u=>u.unit_label==='estimate')!;
  const display=document.createElement('div');document.body.appendChild(display);
  const plugin=new PsyflowStagePlugin({} as never);
  const pending=plugin.trial(display,{stage,resolve_stage:()=>({context:{trial_id:t.trial_id,phase:'estimate',deadline_s:30,valid_keys:['return']},duration:30,min_wait:0,response_cfg:stage.response_cfg,stimuli:[{stim_id:'editor',spec:bank.resolve('editor')}]})} as never);
  const input=display.querySelector<HTMLInputElement>('input[data-psyflow-text-entry="true"]')!;
  expect(input.value).toBe('');input.value='0';input.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',code:'Enter',bubbles:true}));
  const result=await pending;expect(result.response).toBe('enter');expect(result.response_text).toBe('0');expect(result.timeout_triggered).toBe(false);
  const state={...t.trial_state},snapshot:TrialSnapshot={trial_id:t.trial_id,block_id:t.block_id,trial_index:t.trial_index,condition:t.condition,units:{estimate:{...result}},trial_state:state};
  for(const f of t.finalizers)f(snapshot,runtime,{setTrialState:(k,v)=>{state[k]=v},getUnitState:(u,k)=>snapshot.units[u]?.[k]});
  expect(state.estimate_submitted).toBe(true);expect(state.estimate_value).toBe(0);expect(state.primary_eligible).toBe(true);display.remove();
 });
 it('compiled finalizer preserves response branches and primary eligibility',()=>{
  for(const [arm,raw,comparison,response,eligible,status] of [
   ['baseline','0',null,'enter',true,'valid'],['high_anchor','100',null,'enter',false,'valid'],
   ['low_anchor','88','f',null,false,'timeout'],['high_anchor','bad','j','enter',false,'invalid_format']
  ] as const){
   const t=trials.find(x=>x.trial_state.assigned_arm===arm)!,state={...t.trial_state};
   const snapshot:TrialSnapshot={trial_id:t.trial_id,block_id:t.block_id,trial_index:t.trial_index,condition:t.condition,units:{estimate:{response_text:raw,response,rt:response?1.2:null},confidence:{response:'3'},knowledge:{response:null}},trial_state:state};
   if(arm!=='baseline')snapshot.units.comparison={response:comparison,rt:comparison?1:null};
   for(const f of t.finalizers)f(snapshot,runtime,{setTrialState:(k,v)=>{state[k]=v},getUnitState:(u,k)=>snapshot.units[u]?.[k]});
   expect(state.primary_eligible).toBe(eligible);expect(state.estimate_status).toBe(status);expect(state.confidence_rating).toBe(3);expect(state.knowledge_rating).toBeNull();
   if(arm==='baseline'){expect(state.estimate_value).toBe(0);expect(state.anchor_value).toBeNull();expect(state.comparison_response).toBeNull();}
  }
 });
});


