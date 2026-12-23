import {STORAGE_KEY,validateWorkspace,seedWorkspace} from './model.js';
export function loadWorkspace(storage=localStorage) {
  const raw=storage.getItem(STORAGE_KEY);
  return raw?validateWorkspace(JSON.parse(raw)):seedWorkspace();
}
export function saveWorkspace(data,storage=localStorage) {
  storage.setItem(STORAGE_KEY,JSON.stringify(data));
}
export function backupFile(workspace) {
  return new Blob([JSON.stringify(workspace,null,2)],{type:'application/json'});
}
export function downloadFile(blob,name) {
  const url=URL.createObjectURL(blob),link=document.createElement('a');
  link.href=url; link.download=name; document.body.append(link); link.click();
  setTimeout(()=>{link.remove();URL.revokeObjectURL(url)},60000);
}
export async function shareBackup(blob,name) {
  const file=new File([blob],name,{type:blob.type});
  if(navigator.canShare?.({files:[file]})) {await navigator.share({files:[file],title:'Assessia backup'}); return true}
  return false;
}
