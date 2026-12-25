import {commandArt} from './command-art';
import './choices.css';

export interface Choice {
 value:string;
 label:string;
 compact?:string;
 art?:string;
 detail?:string;
 cost?:number;
 seconds?:number;
 hint?:string;
 disabled?:boolean;
}
export function item(value:string|number,label:string,art=String(value),detail=''):Choice {
 return {value:String(value),label,art,detail};
}

// Keep a live button for each ID. Progress updates must not move focus or
// redirect a click onto the next order when the previous one completes.
export function choices(name:string,layout:string,entries:Choice[]=[],empty='',initial=entries[0]?.value??''){
 const root=document.createElement('div');
 root.className='choice-group '+layout;
 root.setAttribute('role','group');
 root.setAttribute('aria-label',name);
 const caption=document.createElement('strong');
 caption.className='choice-heading';
 caption.textContent=name;
 const grid=document.createElement('div');
 grid.className='choice-grid';
 const placeholder=document.createElement('small');
 placeholder.textContent=empty;
 root.append(caption,grid,placeholder);
 const buttons=new Map<string,HTMLButtonElement>();
 let current='',locked=false;
 function select(value:string){
  if(current===value)return;
  buttons.get(current)?.setAttribute('aria-pressed','false');
  current=buttons.has(value)?value:'';
  buttons.get(current)?.setAttribute('aria-pressed','true');
 }
 function make(key:string){
  const b=document.createElement('button');
  b.type='button';
  b.dataset.key=key;
  b.className='choice';
  b.setAttribute('aria-pressed','false');
  b.onclick=e=>{
   if(b.disabled)return;
   select(key);
   root.dispatchEvent(new Event('change',{bubbles:true}));
   if(e.detail&&!b.closest('[role=dialog]'))b.blur();
  };
  buttons.set(key,b);
  return b;
 }
 function render(rows:Choice[]){
  const keep=new Set(rows.map(o=>o.value));
  for(const [k,b] of buttons)if(!keep.has(k)){b.remove();buttons.delete(k);}
  if(!keep.has(current))current='';
  placeholder.hidden=!!rows.length||!empty;
  grid.hidden=!rows.length;
  const focused=document.activeElement;
  rows.forEach(({value,label,compact,art,detail,cost,seconds,hint,disabled},i)=>{
   const b=buttons.get(value)??make(value);
   if(grid.children[i]!==b)grid.insertBefore(b,grid.children[i]??null);
   if(b.dataset.art!==(art??value)){
    b.dataset.art=art??value;
    b.innerHTML=commandArt(art??value)+'<span class="choice-name"></span><small></small><em></em>';
   }
   const small=b.querySelector('small')!,title=b.querySelector('span')!;
   if(title.textContent!==label)title.textContent=label;
   if(compact)b.dataset.compact=compact;
   const extra=cost!==undefined?'鉱物 '+cost:detail??'';
   if(small.textContent!==extra)small.textContent=extra;
   small.hidden=!extra;
   const notes=b.querySelector('em')!;
   const effect=cost===undefined?'':detail??'';
   if(notes.textContent!==effect)notes.textContent=effect;
   notes.hidden=!effect;
   const time=seconds===undefined?'':'基本 '+seconds+'秒';
   if(time)b.dataset.time=seconds+'秒';
   else delete b.dataset.time;
   b.title=[label,effect,extra,time,hint].filter(Boolean).join(' ｜ ');
   b.setAttribute('aria-label',b.title);
   b.dataset.locked=disabled?'true':'false';
   b.disabled=locked||!!disabled;
  });
  if(focused instanceof HTMLButtonElement&&grid.contains(focused)&&document.activeElement!==focused)focused.focus({preventScroll:true});
 }
 function disable(on:boolean){
  if(locked===on)return;
  locked=on;
  for(const b of buttons.values())b.disabled=locked||b.dataset.locked==='true';
 }
 grid.onkeydown=e=>{
  if(e.target instanceof HTMLButtonElement&&e.key.startsWith('Arrow')){
   const all=Array.from(grid.querySelectorAll('button'));
   const n=getComputedStyle(grid).gridTemplateColumns.split(' ').length;
   const step=({ArrowLeft:-1,ArrowRight:1,ArrowUp:-n,ArrowDown:n} as Record<string,number>)[e.key];
   if(!step)return;
   e.preventDefault();
   for(let i=all.indexOf(e.target)+step;all[i];i+=step)if(!all[i].disabled){all[i].focus();break;}
  }
 };
 render(entries);
 select(initial);
 const group=Object.assign(root,{render,buttons,caption,grid,selectedLabel:()=>buttons.get(current)?.querySelector('span')?.textContent??''});
 return Object.defineProperties(group,{
  value:{get:()=>current,set:select},
  disabled:{get:()=>locked,set:disable}
 }) as typeof group & {value:string;disabled:boolean};
}
