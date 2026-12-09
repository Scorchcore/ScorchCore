'use strict';
const ForgeS1 = (() => {
  const KEY='scorchcore-forge-s1-demo-v1';
  const C = {
    aqua:{label:'Aqua',icon:'◇',lore:'Canaliza pulsos de marea en una coraza de cristal frío.',results:['Marea de Cuarzo','Gota de Prisma','Vórtice Boreal']},
    planta:{label:'Planta',icon:'✿',lore:'Responde a la energía con brotes de mineral vivo.',results:['Brote de Jade','Raíz Esmeralda','Corona de Musgo']},
    bestia:{label:'Bestia',icon:'⟁',lore:'Condensa el calor en un núcleo ámbar de carga breve.',results:['Garra de Ámbar','Crepúsculo de Bronce','Colmillo de Ocre']}
  };
  const CHAPTERS=[
    {name:'Chispa de Génesis',task:'Completa tu primera transmutación.',reward:'Sello de Génesis',points:100,done:s=>s.items.length>=1},
    {name:'Pulso del Altar',task:'Completa 3 transmutaciones.',reward:'Runa del Altar',points:125,done:s=>s.items.length>=3},
    {name:'Núcleos en Armonía',task:'Descubre 2 naturalezas distintas.',reward:'Sello de Afinidad',points:150,done:s=>new Set(s.items.map(i=>i.kind)).size>=2},
    {name:'Maestría Petit',task:'Completa 5 transmutaciones y explora las 3 naturalezas de la demo.',reward:'Emblema de Prospector',points:225,done:s=>s.items.length>=5 && new Set(s.items.map(i=>i.kind)).size>=3}
  ];
  const fresh=()=>({ore:10, energy:8, items:[],network:{x:false,discord:false},everConnected:false,vote:null,reaction:null});
  const own=(obj,k)=>Object.hasOwn(obj,k);
  function normalize(raw) {
    const s=fresh();
    if(!raw||typeof raw!=='object') return s;
    if(Number.isSafeInteger(raw.ore) && raw.ore>=0 && raw.ore<=10) s.ore=raw.ore;
    if(Number.isSafeInteger(raw.energy) && raw.energy>=0 && raw.energy<=8) s.energy=raw.energy;
    if(Array.isArray(raw.items)) s.items=raw.items.filter(i=>i && own(C,i.kind) && Number.isInteger(i.variant) && C[i.kind].results[i.variant]).slice(0,99);
    s.network={x:raw.network?.x===true,discord:raw.network?.discord===true};
    s.everConnected=raw.everConnected===true||s.network.x||s.network.discord;
    if(['Aqua','Planta','Bestia'].includes(raw.vote)) s.vote=raw.vote;
    if(['Fuego','Energía'].includes(raw.reaction)) s.reaction=raw.reaction;
    return s;
  }
  function load(getValue=()=>localStorage.getItem(KEY)){try{return normalize(JSON.parse(getValue()))}catch{return fresh()}}
  function score(s){
    const chapters=CHAPTERS.map(c=>({...c,completed:c.done(s)}));
    const forge=chapters.reduce((total,c)=>total+(c.completed?c.points:0),0);
    const social=20*(Number(s.everConnected)+Number(!!s.vote)+Number(!!s.reaction));
    return {forge,social,levels:chapters.filter(c=>c.completed).length,chapters};
  }
  function transmute(s,kind){
    if(!own(C,kind)) return {error:'Elige una naturaleza disponible.'};
    if(s.items.length>=99) return {error:'La Bóveda de prueba está llena.'};
    if(s.ore<2||s.energy<1) return {error:'No alcanza. Recarga los materiales de prueba.'};
    const variant=s.items.filter(i=>i.kind===kind).length%C[kind].results.length;
    const items=[...s.items,{kind,variant}];
    const state={...s,ore:s.ore-2,energy:s.energy-1,items};
    return {state,gain:score(state).forge-score(s).forge,name:C[kind].results[variant]};
  }
  function resupply(s){return {...s,ore:10,energy:8}}
  function socialize(s,type,value){
    if(type==='connect' && own(s.network,value)){
      const enabled=!s.network[value];
      return {...s,network:{...s.network,[value]:enabled},everConnected:s.everConnected||enabled};
    }
    if(type==='vote' && ['Aqua','Planta','Bestia'].includes(value)) return {...s,vote:value};
    if(type==='react' && ['Fuego','Energía'].includes(value)) return {...s,reaction:value};
    return s;
  }
  return {C,KEY,fresh,load,score,transmute,resupply,socialize};
})();
if(typeof document!=='undefined'){
  const F=ForgeS1, $=id=>document.getElementById(id);
  const $$=sel=>[...document.querySelectorAll(sel)];
  let s=F.load(),kind='aqua',selected=null,busy=false;
  const stage=document.querySelector('.stage'),notice=$('notice');
  const save=next=>{s=next;try{localStorage.setItem(F.KEY,JSON.stringify(s));return true}catch{return false}};
  const set=(id,val)=>{$(id).textContent=val};
  const inform=(v,persisted=true)=>{notice.textContent=v+(persisted?'':' El navegador no guardó el cambio al cerrar la página.')};
  function show(id,focus=false){
    if(!['forja','pase','boveda','comunidad'].includes(id)) return;
    for(const b of $$('[data-view]')){
      if(b.dataset.view===id) b.setAttribute('aria-current','page');
      else b.removeAttribute('aria-current');
      $(b.dataset.view).hidden=b.dataset.view!==id;
    }
    inform('');
    if(focus){const heading=$(id).querySelector('h2');heading.setAttribute('tabindex','-1');heading.focus({preventScroll:true});}
  }
  function sync(){
    const val=F.score(s);
    set('ore',s.ore);set('energy',s.energy);set('total',val.forge+val.social);
    set('pass-game',val.forge+' / 600');set('pass-social',val.social+' / 60');set('pass-level',val.levels+' / 4');
    $('progress').value=val.forge;
    $('chapters').innerHTML=val.chapters.map((c,i)=>'<li data-complete="'+c.completed+'"><small>SEMANA '+(i+1)+' · '+(c.completed?'✓ COMPLETADA':'+ '+c.points+' PTS')+'</small><b>'+c.name+'</b><span>'+c.task+'</span><span>Hito de muestra: '+c.reward+'</span></li>').join('');
    stage.dataset.kind=kind;set('stage-class',F.C[kind].label.toUpperCase());
    for(const b of $$('.class-grid [data-kind]')){
      b.setAttribute('aria-pressed',String(kind===b.dataset.kind));b.disabled=busy;
    }
    $('transmute').disabled=busy;$('resupply').disabled=busy;
    for(const b of $$('[data-connect]')){
      const yes=s.network[b.dataset.connect];
      const label=b.dataset.connect==='x'?'X':'Discord';
      set(b.dataset.connect+'-status',yes?'Conexión simulada activa':'No conectada');
      b.textContent=yes?'Desconectar':'Simular conexión';
      b.setAttribute('aria-label',(yes?'Desconectar ':'Simular conexión con ')+label);
    }
    for(const b of $$('[data-vote]')) b.setAttribute('aria-pressed',String(s.vote===b.dataset.vote));
    for(const b of $$('[data-react]')) b.setAttribute('aria-pressed',String(s.reaction===b.dataset.react));
    set('poll-status',s.vote?'Tu elección: '+s.vote:'Aún no votaste.');
    set('react-status',s.reaction?'Tu reacción: '+s.reaction:'Aún no reaccionaste.');
  }
  function vault(){
    $('inventory').innerHTML=s.items.length?s.items.map((v,i)=>{
      const entry=F.C[v.kind];
      return '<button type="button" data-item="'+i+'" aria-pressed="'+(selected===i)+'"><img src="geoda.svg" alt=""><small>PETIT · '+entry.label+' · #'+(i+1)+'</small><b>'+entry.results[v.variant]+'</b></button>';
    }).reverse().join(''):'<p class="empty">Aún está vacía. Transmuta una geoda en el altar para llenar tu primera ficha.</p>';
    inspect();
  }
  function inspect(){
    const target=$('inspection'),item=s.items[selected];
    if(!item){target.textContent='';return}
    const info=F.C[item.kind];
    target.innerHTML='<strong>'+info.icon+' '+info.results[item.variant]+'</strong><br>'+info.lore+'<br><span class="muted">Ejemplar #'+(selected+1)+' · Resultado ilustrativo · No emitido en blockchain.</span>';
    for(const b of $$('[data-item]')) b.setAttribute('aria-pressed',String(Number(b.dataset.item)===selected));
  }
  for(const btn of $$('[data-view],[data-jump]')) btn.addEventListener('click',()=>show(btn.dataset.view||btn.dataset.jump,!!btn.dataset.jump));
  for(const btn of $$('.class-grid [data-kind]')) btn.addEventListener('click',()=>{
    kind=btn.dataset.kind;sync();set('stage-state','NÚCLEO LISTO');inform('');
  });
  $('transmute').addEventListener('click',()=>{
    if(busy) return;
    const result=F.transmute(s,kind);
    if(result.error){inform(result.error);return}
    busy=true;
    const persisted=save(result.state);
    set('stage-state','TRANSMUTANDO');stage.classList.add('ignition');sync();inform('');
    const reveal=()=>{
      busy=false;stage.classList.remove('ignition');set('stage-state','GEODA ABIERTA');
      const box=$('forge-result'),name=document.createElement('strong'),detail=document.createElement('span');
      name.textContent=result.name;detail.textContent=(result.gain?'+'+result.gain+' puntos de Forja · ':'')+'Resultado de prueba guardado en Bóveda.';
      box.replaceChildren(name,detail);sync();vault();
      if(!persisted) inform('Transmutación realizada durante esta sesión.',false);
      if(document.activeElement===document.body && !$('forja').hidden) $('transmute').focus({preventScroll:true});
    };
    setTimeout(reveal,window.matchMedia('(prefers-reduced-motion: reduce)').matches?40:870);
  });
  $('resupply').addEventListener('click',()=>{
    if(s.ore===10&&s.energy===8){inform('Tus materiales ya están al máximo.');return;}
    const persisted=save(F.resupply(s));sync();inform('Mineral y energía de prueba recargados. No suma puntos.',persisted);
  });
  $('inventory').addEventListener('click',event=>{
    const tile=event.target.closest('[data-item]');if(!tile)return;
    selected=Number(tile.dataset.item);inspect();
  });
  for(const [type,key] of [['connect','connect'],['vote','vote'],['react','react']]) for(const b of $$('[data-'+key+']')){
    b.addEventListener('click',()=>{
      const old=F.score(s).social;
      const persisted=save(F.socialize(s,type,b.dataset[key]));sync();
      const delta=F.score(s).social-old;
      const msg=type==='connect'?'Vínculo simulado actualizado.':type==='vote'?'Voto local registrado.':'Reacción local registrada.';
      inform(msg+(delta?' +'+delta+' pts de comunidad.':''),persisted);
    });
  }
  $('copy').addEventListener('click',async()=>{
    const draft=$('draft');
    try{await navigator.clipboard.writeText(draft.value);inform('Borrador copiado. No se publicó nada.');}
    catch{draft.focus();draft.select();inform('El navegador no pudo copiar automáticamente. El texto quedó seleccionado para copiarlo.');}
  });
  if(s.items.length){
    const last=s.items.at(-1), html=$('forge-result');
    html.firstElementChild.textContent=F.C[last.kind].results[last.variant];
    html.lastElementChild.textContent='Última transmutación de prueba. Puedes verla en Bóveda.';
  }
  sync();vault();
}
