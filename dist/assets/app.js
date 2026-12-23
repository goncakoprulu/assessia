import {newAssessment,newCriterion,newStudent,setScore,summarize,validateWorkspace,exportCSV,seedWorkspace} from './model.js';
import {loadWorkspace,saveWorkspace,backupFile,downloadFile,shareBackup} from './storage.js';
const $=id=>document.getElementById(id);
const node=(tag,attrs={},...children)=>{
  const e=document.createElement(tag);
  for(const [k,v] of Object.entries(attrs)) {if(k==='class')e.className=v;else if(k==='text')e.textContent=v;else if(k==='value')e.value=v;else if(k.startsWith('on'))e.addEventListener(k.slice(2),v);else e.setAttribute(k,v)}
  for(const c of children)if(c!==null&&c!==undefined)e.append(c instanceof Node?c:document.createTextNode(c));return e;
};
let workspace, recoverable=false;
try{workspace=loadWorkspace()}catch(e){workspace=seedWorkspace();recoverable=true}
let view='assess', toastTimer, dialogAction;
const assessment=()=>workspace.assessments.find(a=>a.id===workspace.activeAssessment)||workspace.assessments[0];
const student=()=>assessment().students.find(s=>s.id===workspace.activeStudent)||assessment().students[0];
const initials=name=>name.trim().split(/\s+/).slice(0,2).map(x=>x[0].toUpperCase()).join('');
const labelStatus=sum=>sum.complete?'Complete':sum.count?'In progress':'Not started';
const statusPill=sum=>node('span',{class:'pill '+(sum.complete?'':sum.count?'draft':'empty'),text:labelStatus(sum)});
function toast(message){$('toast').textContent=message;$('toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('visible'),4500)}
function save(){
  if(recoverable){$('save-status').textContent='⚠ Previous data could not be read';$('save-status').classList.add('error');return}
  try{saveWorkspace(workspace);$('save-status').textContent='● Saved on this device';$('save-status').classList.remove('error')}
  catch{$('save-status').textContent='⚠ Not saved — back up now';$('save-status').classList.add('error')}
}
function metric(title,value,detail,accent=false,percent=null){
  const el=node('div',{class:'metric'+(accent?' accent':'')},node('p',{text:title}),node('strong',{text:value}));
  if(percent!==null){const fill=node('span');fill.style.width=percent+'%';el.append(node('div',{class:'progress'},fill))}
  el.append(node('small',{text:detail}));return el;
}
function renderMetrics(){
  const a=assessment(), summaries=a.students.map(s=>summarize(a,s)),finished=summaries.filter(s=>s.complete),n=a.students.length;
  const average=finished.length?Math.round(finished.reduce((sum,s)=>sum+s.percent,0)/finished.length*10)/10+'%':'—';
  $('metrics').replaceChildren(metric('Participants',String(n),'In this assessment'),metric('Completed',finished.length+' / '+n,'Ready for review',true,n?finished.length/n*100:0),metric('Average score',average,'Completed evaluations only'));
}
function changeStudent(id){workspace.activeStudent=id;save();renderRoster();renderDetail()}
function renderRoster(){
  const a=assessment(),s=student(),q=$('search').value.trim().toLowerCase();
  $('roster-list').replaceChildren();
  for(const r of a.students.filter(r=>r.name.toLowerCase().includes(q))){
    const sum=summarize(a,r);
    $('roster-list').append(node('button',{class:'person'+(r.id===s?.id?' active':''),'aria-pressed':r.id===s?.id?'true':'false',onclick:()=>changeStudent(r.id)},node('span',{class:'avatar',text:initials(r.name)}),node('span',{class:'person-info'},node('strong',{text:r.name}),node('small',{text:labelStatus(sum)})),node('span',{class:'person-score',text:sum.count?sum.total+'/'+sum.max:'—'})));
  }
  if(!$('roster-list').children.length)$('roster-list').append(node('p',{class:'empty-message',text:'No matching participants.'}));
  let mobile=$('mobile-roster');if(!mobile){mobile=node('select',{id:'mobile-roster',class:'mobile-roster','aria-label':'Choose participant',onchange:e=>changeStudent(e.target.value)});$('roster-list').before(mobile)}
  mobile.replaceChildren(...a.students.map(r=>node('option',{value:r.id,text:r.name})));mobile.value=s?.id||'';
}
function updateScoreOnly(){
  const s=student(),sum=summarize(assessment(),s);
  $('student-total').textContent=sum.count?sum.total:'—';$('student-status').replaceChildren(statusPill(sum));
  renderMetrics();renderRoster();
}
function noteField(title,value,change,min=3){
  const input=node('textarea',{rows:min,maxlength:10000,placeholder:'Add your notes...',oninput:e=>{change(e.target.value);save()}});
  input.value=value;return node('label',{},title,input);
}
function renderDetail(){
  const a=assessment(),s=student(),detail=$('detail');
  detail.replaceChildren();
  if(!s){detail.append(node('h2',{text:'No participants yet'}),node('p',{class:'empty-message',text:'Add a participant to begin scoring.'}),node('button',{class:'btn primary',onclick:addParticipant,text:'Add participant'}));return}
  const sum=summarize(a,s);
  const heading=node('div',{class:'detail-heading'},node('div',{},node('p',{class:'eyebrow',text:'EVALUATION'}),node('h2',{class:'student-name',text:s.name}),node('div',{id:'student-status'},statusPill(sum))),node('div',{class:'scorebox'},node('strong',{id:'student-total',text:sum.count?sum.total:'—'}),node('span',{text:' / '+sum.max}),node('p',{class:'eyebrow',text:'TOTAL SCORE'})));
  const table=node('div',{class:'rubric-table'});
  for(const c of a.criteria){
    const input=node('input',{type:'number',min:'0',max:String(c.max),step:'0.01',value:s.scores[c.id]??'',id:'score-'+c.id,'aria-label':c.label+' score',inputmode:'decimal',placeholder:'—'});
    input.addEventListener('input',()=>{
      try{setScore(a,s,c.id,input.value);input.setCustomValidity('');save();updateScoreOnly()}catch(e){input.setCustomValidity(e.message);input.reportValidity()}
    });
    input.addEventListener('blur',()=>{if(!input.validity.valid){input.value=s.scores[c.id]??'';input.setCustomValidity('')}});
    const max=node('button',{class:'max-btn',text:'Full '+c.max,onclick:()=>{input.value=c.max;setScore(a,s,c.id,c.max);save();updateScoreOnly()}});
    table.append(node('div',{class:'criterion-row'},node('label',{for:input.id},c.label,node('small',{text:c.max+' points available'})),input,max));
  }
  const notes=node('div',{class:'note-grid'},noteField('Observation / evidence',s.evidence,v=>s.evidence=v),noteField('Feedback & next steps',s.feedback,v=>s.feedback=v));
  const qs=node('div',{class:'questions'},node('div',{class:'section-header'},node('h3',{text:'Technical questions'}),node('button',{class:'btn secondary',text:'+ Question',onclick:()=>{if(s.questions.length>=30){toast('Maximum 30 questions.');return}s.questions.push({prompt:'',answer:'',next:''});save();renderDetail()}})));
  for(const [i,q] of s.questions.entries()){
    const question=node('div',{class:'question'},node('div',{class:'question-head'},node('h3',{text:'Question '+(i+1)}),node('button',{class:'text-btn danger',text:'Remove',onclick:()=>{if(confirm('Remove this question?')){s.questions.splice(i,1);save();renderDetail()}}})),noteField('Question asked',q.prompt,v=>q.prompt=v,2),noteField('Participant response',q.answer,v=>q.answer=v,2),noteField('Missing knowledge / follow-up',q.next,v=>q.next=v,2));
    qs.append(question)
  }
  const index=a.students.findIndex(x=>x.id===s.id);
  const next=node('button',{class:'btn primary',text:index<a.students.length-1?'Save & next participant':'Save evaluation',onclick:()=>{save();if(index<a.students.length-1)changeStudent(a.students[index+1].id);else toast('Evaluation saved.')}});
  detail.append(heading,table,notes,qs,node('div',{class:'detail-actions'},node('button',{class:'btn secondary',text:'Previous',onclick:()=>{if(index>0)changeStudent(a.students[index-1].id)}}),next))
}
function renderResults(){
  const a=assessment();
  const header=node('tr',{},...['Participant','Status','Score','Maximum','Percent'].map(x=>node('th',{text:x})));
  const table=node('table',{},node('thead',{},header),node('tbody',{},...a.students.map(s=>{const sum=summarize(a,s);return node('tr',{},node('td',{text:s.name}),node('td',{},statusPill(sum)),node('td',{text:sum.count?String(sum.total):'—'}),node('td',{text:String(sum.max)}),node('td',{text:sum.complete?sum.percent+'%':'—'}))})));
  $('results').replaceChildren(table)
}
function ask(title,label,initial,action){
  $('dialog-title').textContent=title;$('dialog-label').textContent=label;$('dialog-input').value=initial;dialogAction=action;$('dialog').showModal();$('dialog-input').focus()
}
function addParticipant(){ask('Add participant','Participant name','',name=>{assessment().students.push(newStudent(name));workspace.activeStudent=assessment().students.at(-1).id;save();renderAll()})}
function renderSetup(){
  const a=assessment();$('edit-title').value=a.title;
  $('rubric-total').textContent=a.criteria.reduce((n,c)=>n+c.max,0)+' total points';
  $('criteria-editor').replaceChildren(...a.criteria.map(c=>{
    const label=node('input',{value:c.label,'aria-label':'Criterion name',maxlength:'200',onchange:e=>{const v=e.target.value.trim();if(v)c.label=v;else e.target.value=c.label;save()}});
    const max=node('input',{type:'number',min:'1',max:'1000',value:c.max,'aria-label':'Criterion maximum',onchange:e=>{const val=Number(e.target.value);if(!Number.isInteger(val)||val<1||val>1000||a.students.some(s=>s.scores[c.id]>val)){toast('Choose a valid maximum not below any recorded score.');e.target.value=c.max;return}c.max=val;save();renderSetup();renderMetrics()}});
    const remove=node('button',{class:'icon-btn danger',text:'×','aria-label':'Remove criterion',onclick:()=>{if(a.criteria.length<=1){toast('Keep at least one criterion.');return}if(a.students.some(s=>Object.hasOwn(s.scores,c.id))&&!confirm('Remove this criterion and its recorded scores?'))return;a.criteria=a.criteria.filter(x=>x.id!==c.id);for(const s of a.students)delete s.scores[c.id];save();renderSetup();renderMetrics()}});
    return node('div',{class:'edit-row'},label,max,remove);
  }));
  $('roster-editor').replaceChildren(...a.students.map(s=>node('div',{class:'roster-edit-row'},node('input',{value:s.name,'aria-label':'Participant name',maxlength:'150',onchange:e=>{const name=e.target.value.trim();if(name)s.name=name;else e.target.value=s.name;save()}}),node('button',{class:'text-btn danger',text:'Remove',onclick:()=>{if(confirm('Remove '+s.name+' and all their evaluation notes?')){a.students=a.students.filter(x=>x.id!==s.id);save();renderAll()}}}))));
}
function selectView(next){view=next;for(const key of ['assess','results','setup']){$('nav-'+key).classList.toggle('selected',key===view);$(key+'-view').hidden=key!==view}renderAll()}
function renderAll(){
  const a=assessment();
  $('assessment').replaceChildren(...workspace.assessments.map(x=>node('option',{value:x.id,text:x.title})));$('assessment').value=a.id;$('title').textContent=a.title;renderMetrics();
  if(view==='assess'){renderRoster();renderDetail()}else if(view==='results')renderResults();else renderSetup()
}
$('nav-assess').onclick=()=>selectView('assess');$('nav-results').onclick=()=>selectView('results');$('nav-setup').onclick=()=>selectView('setup');
$('assessment').onchange=e=>{workspace.activeAssessment=e.target.value;workspace.activeStudent=assessment().students[0]?.id||'';save();renderAll()};
$('search').oninput=renderRoster;$('add-student').onclick=addParticipant;$('setup-add').onclick=addParticipant;
$('new-assessment').onclick=()=>ask('New assessment','Assessment title','',title=>{workspace.assessments.push(newAssessment(title,[newCriterion('Criteria 1',100)]));workspace.activeAssessment=workspace.assessments.at(-1).id;workspace.activeStudent='';save();selectView('setup')});
$('edit-title').onchange=e=>{const t=e.target.value.trim();if(t){assessment().title=t;save();renderAll()}};
$('add-criterion').onclick=()=>{assessment().criteria.push(newCriterion('New criterion',10));save();renderSetup();renderMetrics()};
$('bulk-add').onclick=()=>{for(const name of $('bulk-names').value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean)){if(name.length<=150&&!assessment().students.some(s=>s.name===name))assessment().students.push(newStudent(name))}$('bulk-names').value='';save();renderAll()};
$('dialog-form').onsubmit=e=>{e.preventDefault();const value=$('dialog-input').value.trim();if(value){$('dialog').close();dialogAction?.(value)}};$('cancel-dialog').onclick=()=>$('dialog').close();
const backupName=()=> 'assessia-backup-'+new Date().toISOString().slice(0,10)+'.json';
$('backup').onclick=()=>{downloadFile(backupFile(workspace),backupName());toast('Backup download requested. Check your downloads.')};
$('share-backup').onclick=async()=>{try{if(!await shareBackup(backupFile(workspace),backupName())){downloadFile(backupFile(workspace),backupName());toast('Backup download requested. Check your downloads.')}}catch(e){if(e.name!=='AbortError')toast('Sharing unavailable. Use Back up instead.')}};
$('restore').onclick=()=>$('restore-file').click();$('restore-file').onchange=async e=>{try{const file=e.target.files[0];if(!file)return;if(file.size>20_000_000)throw Error('Backup is too large.');const incoming=validateWorkspace(JSON.parse(await file.text()));if(!confirm('Replace your current workspace with this backup? Download a backup of current work first.'))return;workspace=incoming;recoverable=false;save();renderAll();toast('Backup restored.')}catch(err){toast(err.message||'Unable to restore backup.')}finally{e.target.value=''}};
$('csv').onclick=()=>{downloadFile(new Blob([exportCSV(assessment())],{type:'text/csv;charset=utf-8'}),'assessia-results.csv');toast('CSV download requested.')};
if(recoverable)toast('Saved data could not be read. Restore a backup before editing to avoid overwriting it.'); renderAll();save();
