import './hud.css';

const shapes:Record<string,string>={
 司令官:'M3 6l5 5 4-8 4 8 5-5-2 12H5zM6 21h12',
 自動生産:'M3 11a9 9 0 0 1 16-5l2 3m0-6v6h-6m6 5a9 9 0 0 1-16 4l-2-3m0 6v-6h6M10 9l5 3-5 3z',
 施設:'M2 8l10-5 10 5-10 5zM2 13l10 5 10-5M2 18l10 5 10-5',
 戦術:'M3 6l9-4 9 4-1 9-8 7-8-7zM12 3v18',
 詳細:'M4 3h16v18H4zM8 8h8m-8 4h8m-8 4h5',
 探索:'M12 2a10 10 0 1 0 .1 0M8 16l2-6 6-2-2 6z',
 鉱物:'M2 14l4-8 8-3 7 7-1 7-9 4z M6 6l6 5 2-8m-2 8-1 10m1-10 9-1',
 エネルギー:'M14 2L4 14h7l-1 8 10-13h-7z',
 希少鉱石:'M12 2l6 6-1 9-5 5-6-6V8z M6 8h12m-6-6v20',
 部品:'M5 5h14v14H5z M9 9h6v6H9z M9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3',
 電力:'M4 14h4l3-10 3 16 3-10 2 4h3',
 人口:'M9 11a4 4 0 1 0 0-8 4 4 0 1 0 0 8M2 21v-2a7 6 0 0 1 14 0v2M16 4a4 4 0 0 1 0 7m1 3q5 0 5 7',
 拠点:'M5 22V3l7 1 8-1-3 5 3 5-8 1-7-1',
 研究:'M8 2h8m-6 0v7L3 20q0 2 2 2h14q2 0 2-2L14 9V2M7 14h10',
 メニュー:'M3 5h18M3 12h18M3 19h18',
 移動:'M2 9h10V3l10 9-10 9v-6H2z',
 採掘:'M3 21L16 8M6 3Q18 3 21 18L6 3z',
 建築:'M2 21V10l7-5v6l7-5v5h2V3h3v18zM6 16h1m4 0h1m4 0h1',
 修理:'M21 8a6 6 0 0 1-8 6l-7 7a2.5 2.5 0 0 1-3-4l7-7a6 6 0 0 1 7-8l-4 5 4 4z',
 停止:'M5 5h14v14H5z',
 自動作業:'M3 10a9 9 0 0 1 16-4l2 3m0-6v6h-6m6 5a9 9 0 0 1-16 4l-2-3m0 6v-6h6',
 攻撃:'M12 2v5m0 10v5M2 12h5m10 0h5M4 12a8 8 0 1 0 16 0 8 8 0 1 0-16 0',
 偵察:'M10 3a7 7 0 1 0 0 14 7 7 0 1 0 0-14m5 12 6 6',
 巡回:'M3 6h18l-4-4m4 16H3l4 4',
 生産:'M4 6l8-4 8 4v12l-8 4-8-4zM4 6l8 5 8-5m-8 5v11',
 設定:'M3 6h18M3 12h18M3 18h18M8 4v4m8 2v4m-6 2v4'
};
function icon(name:string){
 if(name==='車両')return `<svg viewBox="0 0 88 80" aria-hidden="true" style="width:96%;height:96%;stroke:#06121e;stroke-width:1.6;fill:#435c70">
 <ellipse cx="45" cy="64" rx="37" ry="10" fill="#071723"/>
 <path d="M14 37L49 24 77 35 77 55 42 70 12 58Z" fill="#263545"/>
 <path d="M15 35L50 22 79 33 44 48Z" fill="#adc6d4"/>
 <path d="M8 41L18 33 49 45 49 64 41 69 8 56Z" fill="#3d5666"/>
 <path d="M17 34L33 22 58 30 45 45Z" fill="#b7c8d2"/>
 <path d="M23 31L27 15 48 9 63 15 63 31 47 39Z" fill="#688397"/>
 <path d="M27 15L48 9 63 15 44 22Z" fill="#d0e3eb"/>
 <path d="M30 19L42 24 41 32 27 27Z" fill="#0c2536"/>
 <path d="M47 26L59 21 59 28 47 33Z" fill="#5bfff5"/>
 <path d="M58 12V3" stroke="#ebba61" stroke-width="3"/>
 <path d="M48 51L74 39Q84 37 82 51L77 59 50 72Q39 74 41 60Z" fill="#172737"/>
 <path d="M12 43L22 46V51L12 48ZM32 51L41 54V59L32 56Z" fill="#5bfff5" stroke="none"/>
 <circle cx="51" cy="61" r="6"/><circle cx="63" cy="56" r="6"/><circle cx="75" cy="50" r="6"/>
 </svg>`;

 const key=({部隊:'人口',司令部:'建築',管理:'設定',作業機:'採掘'} as Record<string,string>)[name]||name;
 return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+(shapes[key]||shapes.メニュー)+'"/></svg>';
}
function node<T extends keyof HTMLElementTagNameMap>(tag:T,cls:string,parent:HTMLElement){
 const el=document.createElement(tag);el.className=cls;parent.append(el);return el;
}
// The short line stays readable while playing. Hover and assistive names include
// input details that would otherwise compete with the current order on screen.
const help:Record<string,[string,string]>={
 作業機:['1台を選択','空いている作業機を優先して選び、カメラを移動'],
 建築:['施設を選ぶ','施設と費用を一覧表示。選択後、地面を左クリックで配置'],
 施設:['強化・解体','施設の強化、電力優先度、集合地点、解体を管理'],
 生産:['機体を予約','工場を選び、作る機体と予約順を指定'],
 自動生産:['目標数指定','目標に足りない機体や専用資源を自動補充'],
 探索:['遺跡を調査','発見した遺跡を選び、作業機で調査'],
 移動:['地面を指定','目的地を左クリック。地面の右クリックでも移動。Shiftで予約'],
 採掘:['資源を指定','採掘する鉱床やエネルギー源を左クリック。Shiftで予約'],
 修理:['味方・施設','損傷した味方か施設を左クリック。Shiftで予約'],
 停止:['予約も解除','選択機体の行動を停止し、行動予約もすべて解除'],
 自動作業:['採集を再開','今の指示と予約を解除して自動採集に戻す'],
 攻撃:['敵を指定','攻撃対象の敵を左クリック。Shiftで予約'],
 偵察:['自動で探索','選択機体で自動偵察を開始。範囲は戦術で設定'],
 巡回:['右で指定','右クリックで折り返し地点を指定。Pで巡回モードを切り替え'],
 戦術:['姿勢・撤退','戦闘姿勢、偵察範囲、自動撤退の条件を設定'],
 拠点:['採集優先度','拠点の状態を確認し、採集優先度を設定'],
 研究:['技術・装備','技術を研究し、機種ごとの装備を設定'],
 司令官:['スキル','司令官のスキルを使用・強化'],
 部隊:['編成・予約','部隊を登録し、行動予約を管理'],
 メニュー:['設定・図鑑','難易度、画質、音量、図鑑、統計、表示設定'],
 詳細:['操作・状態','ゲームの操作と文明の状態を確認']
};
function describe(b:HTMLButtonElement,name:string){
 b.dataset.command=name;
 b.title=name+' ｜ '+help[name][1];
 b.setAttribute('aria-label',b.title);
}
function button(parent:HTMLElement,name:string,run:()=>void){
 const b=node('button','cmd',parent);b.innerHTML=icon(name)+'<span>'+name+'</span>';
 describe(b,name);
 node('small','',b).textContent=help[name][0];
 b.onclick=e=>{if(e.detail)b.blur();run();};return b;
}
export function createHud(app:HTMLElement,drawer:HTMLElement,pages:Record<string,HTMLElement[]>,action:(key:string)=>void){
 const bar=node('div','hud-bar glass',app);
 const metrics=['鉱物','エネルギー','希少鉱石','部品','電力','人口'].map(name=>{
  const item=node('div','metric',bar);item.innerHTML=icon(name)+'<span>'+name+'</span><b></b>';return item;
 });
 bar.append(drawer.querySelector('.speeds')!);
 const hq=node('button','hq glass',app);
 hq.innerHTML=icon('司令部')+'<strong></strong><meter min="0"></meter>';
 const wave=node('div','wave glass',app),nav=node('div','nav',app);
 const dock=node('div','dock glass',app),info=node('button','identity',dock);
 info.innerHTML='<div class="portrait"></div><strong></strong><small></small><meter min="0"></meter><em></em>';
 info.title='詳細を開く';
 hq.title='拠点の管理と採集優先度';
 const readout=node('dl','readout',dock);
 const fields=Array.from({length:4},()=>[node('dt','',readout),node('dd','',readout)]);
 const commands=node('div','commands',dock);
 commands.setAttribute('role','group');commands.ariaLabel='選択中の命令';
 const shortcuts=node('div','shortcuts',dock);
 shortcuts.setAttribute('role','group');shortcuts.ariaLabel='すぐに建築';
 const hint=node('div','hint glass',app);hint.setAttribute('role','status');
 hint.hidden=true;
 const header=node('header','',drawer),tabs=node('div','tabs',drawer);
 const buttons=new Map<string,HTMLButtonElement>(),sections=new Map<string,HTMLElement>();
 let current='',opener:HTMLElement|null=null;
 function open(name=''){
  const from=document.activeElement;
  if(name&&!current)opener=from instanceof HTMLElement?from:null;
  current=name;drawer.hidden=!name;drawer.dataset.page=name;
  drawer.setAttribute('aria-label',name);
  for(const b of Array.from(nav.querySelectorAll<HTMLButtonElement>('button')))b.setAttribute('aria-pressed',String(b.dataset.command===name));
  for(const b of Array.from(commands.querySelectorAll<HTMLButtonElement>('button')))if(sections.has(b.dataset.command??''))b.setAttribute('aria-pressed',String(b.dataset.command===name));
  for(const [k,v] of sections)v.hidden=k!==name;
  for(const [k,b] of buttons)b.setAttribute('aria-pressed',String(k===name));
  header.firstChild!.textContent=name;
  purpose.textContent=name?help[name][1]:'';
  drawer.scrollTop=0;
  if(!name&&from&&drawer.contains(from))opener?.focus({preventScroll:true});
  if(name&&from?.matches(':focus-visible')&&!drawer.contains(from))focusFirst();
 }
 function focusFirst(){
  const page=sections.get(current);
  page?.querySelector<HTMLElement>('button:enabled,input:enabled')?.focus({preventScroll:true});
 }
 header.append(document.createElement('strong'));
 const purpose=node('small','purpose',header);
 const close=node('button','close',header);close.textContent='×';close.ariaLabel='閉じる';close.onclick=()=>open();
 for(const [name,items] of Object.entries(pages)){
  const page=node('div','page',drawer);page.append(...items);sections.set(name,page);
  const tab=node('button','',tabs);
  tab.innerHTML=icon(name)+'<span>'+name+'</span>';
  describe(tab,name);
  tab.onclick=e=>{open(name);if(!e.detail)focusFirst();};
  page.dataset.panel=name;
  buttons.set(name,tab);
 }
 for(const el of Array.from(drawer.children))if(el!==header&&el!==tabs&&el.parentElement===drawer&&!el.classList.contains('page'))sections.get('メニュー')!.append(el);
 for(const name of ['拠点','研究','司令官','部隊','メニュー'])button(nav,name,()=>open(current===name?'':name));
 hq.onclick=()=>open('拠点');info.onclick=()=>open('詳細');open();
 const menu=sections.get('メニュー')!;
 const settings=node('div','display-settings',menu);
 const caption=node('strong','',settings);caption.textContent='画面表示';
 function slider(label:string,min:number,max:number,key:string){
  const row=node('label','',settings);row.append(label);
  const input=node('input','',row);input.type='range';input.min=String(min);input.max=String(max);
  input.step='5';input.value='100';
  const value=node('output','',row);
  input.oninput=()=>{
   value.textContent=input.value+'%';
   app.style.setProperty(key,String(Number(input.value)/100));
  };
  input.dispatchEvent(new Event('input'));
 }
 slider('UIサイズ',80,115,'--hud-scale');
 slider('不透明度',55,100,'--hud-opacity');
 const routes=node('button','route-toggle',settings);
 let visible=true;
 function setRoutes(on:boolean){
  visible=on;
  routes.setAttribute('aria-pressed',String(on));
  routes.textContent='移動経路 '+(on?'ON':'OFF');
 }
 routes.onclick=()=>setRoutes(!visible);setRoutes(true);
 const legend=node('small','route-legend',settings);
 legend.textContent='水色の実線と丸は移動経路と目的地、黄色の点線と番号は予約順です。最大32体まで表示します。';
 const view=node('button','',settings);
 view.textContent='鑑賞モード（F8）';
 const resume=node('button','return-ui',app);resume.textContent='UIを表示（Esc）';resume.hidden=true;
 function viewing(on:boolean){
  open();action('');app.classList.toggle('viewing',on);resume.hidden=!on;
 }
 view.onclick=()=>viewing(true);resume.onclick=()=>viewing(false);
 window.addEventListener('keydown',e=>{
  if(app.querySelector('.title-screen,.wiki-panel:not([hidden]),.statistics-panel:not([hidden])'))return;
  if(e.key==='F8'&&!e.repeat){e.preventDefault();viewing(resume.hidden);}
  if(e.key==='Escape'&&!resume.hidden)viewing(false);
 });
 let last='',notice='',until=0;
 function message(text:string){notice=text;until=performance.now()+2700;}
 function update(values:(number|string)[],special:string,base:string,hp:number,max:number,raid:string,mode:string,title:string,status:string,health:number,total:number,prompt:string,active:string,facts:[string,string][]){
  facts.forEach(([label,value],i)=>{
   const [dt,dd]=fields[i];
   if(dt.textContent!==label)dt.textContent=label;
   if(dd.textContent!==value)dd.textContent=value;
  });
  metrics.forEach((el,i)=>{
   const label=i===3?special:el.querySelector('span')!.textContent!;
   const b=el.querySelector('b')!;
   if(i===3&&el.querySelector('span')!.textContent!==label)el.querySelector('span')!.textContent=label;
   if(b.textContent!==String(values[i])){b.textContent=String(values[i]);el.title=label+' '+values[i];}
  });
  hq.querySelector('strong')!.textContent=base+'　'+Math.ceil(hp)+' / '+Math.ceil(max);
  wave.textContent='⚠  '+raid;
  info.querySelector('strong')!.textContent=title;
  info.querySelector('small')!.textContent='HP '+Math.ceil(health)+' / '+Math.ceil(total);
  info.querySelector('em')!.textContent=status;
  for(const [el,n,m] of [[hq,hp,max],[info,health,total]] as const){
   const meter=el.querySelector('meter')!;meter.max=Math.max(1,m);meter.value=n;meter.low=m*.3;meter.high=m*.6;meter.optimum=m;
  }
  if(mode!==last){
   const focus=commands.contains(document.activeElement)?(document.activeElement as HTMLElement).dataset.command:null;
   last=mode;commands.replaceChildren();
   commands.classList.toggle('mixed',mode==='mixed');
   const keys=mode==='mixed'?['移動','攻撃','巡回','偵察','停止','採掘','建築','修理','自動作業','戦術']:mode==='worker'?['移動','採掘','建築','修理','停止','自動作業']:mode==='army'?['移動','攻撃','巡回','偵察','停止','戦術']:['作業機','建築','施設','生産','自動生産','探索'];
   info.querySelector('.portrait')!.innerHTML=icon(mode==='worker'?'車両':mode==='army'?'攻撃':'拠点');
   for(const k of keys)button(commands,k,()=>{
    const closing=k===current;
    if(current)open();
    action(k);
    if(sections.has(k)&&!closing)open(k);
   });
   if(focus)(commands.querySelector<HTMLButtonElement>('[data-command="'+focus+'"]')??commands.querySelector('button'))?.focus({preventScroll:true});
  }
  for(const b of Array.from(commands.children) as HTMLButtonElement[]){
   const pressed=String(b.dataset.command===active||b.dataset.command===current);
   if(b.getAttribute('aria-pressed')!==pressed)b.setAttribute('aria-pressed',pressed);
  }
  const text=performance.now()<until?notice:current?'':prompt;
  hint.hidden=!text;if(hint.textContent!==text)hint.textContent=text;
 }
 return {open,message,update,shortcuts,showRoutes:()=>visible&&resume.hidden};
}
