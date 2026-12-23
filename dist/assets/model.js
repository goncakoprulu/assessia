export const STORAGE_KEY = 'assessia.workspace.v1';
export const VERSION = 1;
const safeText = (v,limit=10000) => typeof v === 'string' && v.length <= limit;
const uid = () => globalThis.crypto?.randomUUID?.() || Date.now().toString(36)+Math.random().toString(36).slice(2);
export const newCriterion = (label='', max=10) => ({id:uid(),label,max});
export const newStudent = (name) => ({id:uid(),name,scores:{},evidence:'',feedback:'',questions:[]});
export function newAssessment(title, criteria, students=[]) {
  return {id:uid(),title,criteria,students:students.map(newStudent)};
}
export function isScore(value,max) {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= max && Math.abs(value*100-Math.round(value*100))<1e-7;
}
export function summarize(assessment,student) {
  const max=assessment.criteria.reduce((n,c)=>n+c.max,0);
  const scored=assessment.criteria.filter(c=>isScore(student.scores[c.id],c.max));
  const total=Math.round(scored.reduce((n,c)=>n+student.scores[c.id],0)*100)/100;
  return {total,max,count:scored.length,complete:scored.length===assessment.criteria.length,percent:max?Math.round(total/max*1000)/10:0};
}
export function setScore(assessment,student,criterionId,value) {
  const criterion=assessment.criteria.find(c=>c.id===criterionId);
  if(!criterion) throw Error('Unknown criterion.');
  if(value==='') {delete student.scores[criterionId]; return}
  const number=Number(value);
  if(!isScore(number,criterion.max)) throw Error('Score must be between 0 and '+criterion.max+'.');
  student.scores[criterionId]=number;
}
export function validateWorkspace(input) {
  const bad=()=>{throw Error('This is not a valid Assessia backup.')};
  const unique=arr=>new Set(arr).size===arr.length;
  if(!input||input.version!==VERSION||!Array.isArray(input.assessments)||!input.assessments.length||input.assessments.length>100) bad();
  if(!unique(input.assessments.map(a=>a?.id))) bad();
  for(const a of input.assessments) {
    if(!safeText(a?.id,100)||!safeText(a.title,150)||!a.title.trim()||!Array.isArray(a.criteria)||!a.criteria.length||a.criteria.length>60||!Array.isArray(a.students)||a.students.length>1000) bad();
    if(!unique(a.criteria.map(c=>c?.id))||!unique(a.students.map(s=>s?.id))) bad();
    for(const c of a.criteria) if(!safeText(c?.id,100)||!safeText(c.label,200)||!c.label.trim()||!Number.isInteger(c.max)||c.max<1||c.max>1000) bad();
    for(const s of a.students) {
      if(!safeText(s?.id,100)||!safeText(s.name,150)||!s.name.trim()||!safeText(s.evidence)||!safeText(s.feedback)||!s.scores||Array.isArray(s.scores)||typeof s.scores!=='object'||!Array.isArray(s.questions)||s.questions.length>30) bad();
      for(const [id,val] of Object.entries(s.scores)) {const c=a.criteria.find(c=>c.id===id);if(!c||!isScore(val,c.max))bad()}
      for(const q of s.questions) if(!safeText(q?.prompt,10000)||!safeText(q.answer,10000)||!safeText(q.next,10000))bad();
    }
  }
  if(!input.assessments.some(a=>a.id===input.activeAssessment)) input.activeAssessment=input.assessments[0].id;
  return input;
}
function valueForCSV(v) {
  let text=String(v??'');
  // Prevent spreadsheet formula injection from names and free-text feedback.
  if (/^[\s]*[=+\-@\t\r]/.test(text)) text="'"+text;
  return '"'+text.replaceAll('"','""')+'"';
}
export function exportCSV(a) {
  const header=['Student',...a.criteria.map(c=>c.label+' / '+c.max),'Total','Maximum','Status','Evidence','Feedback','Questions'];
  const rows=a.students.map(s=>{const sum=summarize(a,s);
    return [s.name,...a.criteria.map(c=>s.scores[c.id]??''),sum.count?sum.total:'',sum.max,sum.complete?'Complete':sum.count?'Draft':'Not started',s.evidence,s.feedback,s.questions.map(q=>[q.prompt,q.answer,q.next].join(' | ')).join('\n')];
  });
  return '\uFEFF'+[header,...rows].map(row=>row.map(valueForCSV).join(',')).join('\r\n');
}
export function seedWorkspace() {
  const criteria=[newCriterion('Working features',25),newCriterion('Code structure & architecture',20),newCriterion('Interface & usability',15),newCriterion('Validation & error handling',15),newCriterion('Version control & documentation',10),newCriterion('Presentation & technical understanding',15)];
  const a=newAssessment('Software project showcase',criteria,['Alex Morgan','Jamie Lee','Jordan Rivera','Taylor Reed','Casey Brooks','Riley Quinn','Sam Parker','Avery Ellis','Drew Martin','Charlie Lane']);
  const demoScores=[[23,18,14,13,9,14],[25,20,15,15,10,15],[21,16,13,11,8,10],[24,19,14,14,9,13]];
  demoScores.forEach((scores,i)=>scores.forEach((v,j)=>a.students[i].scores[criteria[j].id]=v));
  a.students[0].evidence='Demonstrated a working member list and a validated create form. Explained the request lifecycle clearly.';
  a.students[0].feedback='Strong technical understanding. Add a retry state when the API is unavailable.';
  a.students[0].questions=[{prompt:'How does a failed API request appear in the UI?',answer:'The error state renders a message and a retry action.',next:'Show the retry flow in a second example.'}];
  return {version:VERSION,assessments:[a],activeAssessment:a.id,activeStudent:a.students[0].id};
}
