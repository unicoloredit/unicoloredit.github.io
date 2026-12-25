(() => {
 const root=document.querySelector('#explore'), box=root.querySelector('#studio')
 const tabs=['Style Gallery','Reference Transfer','Intensity Control','Composite Editing']
 // IDs encode the figure, row and column. Reuse identical images across examples.

 const assets={},pending=new Set(),ready=new Set()
 const url=(id,small=false)=>assets[id+(small?'s':'')]
 window.uceLoadSet=(figure,data)=>{
  for(const [id,value] of Object.entries(data)){
   const bytes=Uint8Array.from(atob(value),c=>c.charCodeAt(0))
   assets[id]=URL.createObjectURL(new Blob([bytes],{type:'image/webp'}))
  }
  ready.add(figure)
  if(figure===[8,6,5,7][mode])render()
 }
 function load(figure){
  box.innerHTML='<div role="status">Loading examples…</div>'
  if(pending.has(figure))return
  pending.add(figure)
  const script=document.createElement('script')
  script.src='uce-set'+figure+'.js'
  script.onerror=()=>{
   pending.delete(figure)
   if(figure===[8,6,5,7][mode])box.innerHTML=button('retry','Retry loading examples')
  }
  document.head.append(script)
 }
 const looks=['Original','Golden Hour','Warm Tone','Teal & Orange','Warm Yellow','Dark Cinema','Orange Boost','Cool Tone','Fujifilm Cinema','Velvia']
 let mode=0,portrait=0,look=1,source=0,ref=2,level=60,timer
 const group=(label,content)=>'<div class="choices" role="group" aria-label="'+label+'">'+content+'</div>'
 function button(action,label,pressed,cls=''){
  return `<button type="button" data-act="${action}" class="${cls}" ${pressed===undefined?'':'aria-pressed="'+pressed+'"'}>${label}</button>`
 }
 function frame(id,label){
  return `<div class="frame"><img src="${url(id)}" alt="${label}"><span>${label}</span></div>`
 }
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 let currentMode=-1
 // Keep the visible layers in place until the next photo is decoded.
 async function blend(slot,src,label,duration=560){
  const caption=slot.querySelector('span')
  const active=caption.previousElementSibling
  const request=slot.requestId=(slot.requestId||0)+1
  if(active.src===src){
   active.alt=caption.textContent=label
   return
  }
  const next=new Image()
  next.src=src
  try{await next.decode()}catch{return}
  if(request!==slot.requestId||!slot.isConnected)return
  next.alt=caption.textContent=label
  active.setAttribute('aria-hidden','true')
  Object.assign(next.style,{position:'absolute',inset:'0',pointerEvents:'none'})
  caption.before(next)
  // An interrupted transition keeps blending underneath the new image.
  // Each completed layer retires only its older siblings.
  if(!reduced.matches && next.animate){
   const animation=next.animate([{opacity:0},{opacity:1}],{
    duration,easing:'cubic-bezier(.32,0,.18,1)'
   })
   await animation.finished.catch(()=>{})
  }
  while(next.previousElementSibling)next.previousElementSibling.remove()
  next.style.position=''
 }
 function update(index,id,label,duration){
  blend(box.querySelectorAll('.frame')[index],url(id),label,duration)
 }
 function tile(action,id,label,on,caption=''){
  return button(action,`<img src="${url(id,true)}" alt="${label}">${caption}`,on,'tile')
 }
 const styleId=i=>811+20*portrait+10*Math.floor(i/5)+i%5
 function gallery(){
  const tiles=looks.slice(1).map((name,i)=>tile('look'+(i+1),styleId(i+1),'',look===i+1,name)).join('')
  return `<div class="gallery">${frame(styleId(0),'Original')}${frame(styleId(look),looks[look])}<div class="looks">${tiles}</div></div>
  <div class="tools">Portrait ${group('Portrait',[0,1].map(i=>button('portrait'+i,i+1,i===portrait)).join(''))} Hold the edited portrait to compare.</div>`
 }
 function transfer(){
  const picker=(name,count,active,id)=>group(name,Array.from({length:count},(_,i)=>tile(name+i,id+i*(name==='Source'?10:1),name+' '+(i+1),active===i)).join(''))
  return `<div class="intro">Choose a source and a reference to explore all 20 combinations.</div>
  <div class="frames">${frame(621+10*source,'Source')}${frame(612+ref,'Reference')}${frame(622+10*source+ref,'Result')}</div>
  <div class="tools">${picker('Source',4,source,621)}${button('shuffle','Shuffle')}${picker('Reference',5,ref,612)}</div>`
 }
 // Intermediate percentages are display blends between the six recorded outputs.
 function intensity(){
  const scene=(base,title)=>`<div class="frame">${Array.from({length:6},(_,i)=>
   `<img src="${url(base+i)}" alt="${i?'':title}" style="position:absolute;inset:0;opacity:${i?0:1}">`).join('')}<span>${title}</span>
   <div class="hue-rail" aria-hidden="true"><i class="hue-handle"></i><b></b></div></div>`
  return `<div class="frames pair">${scene(511,'Street')}${scene(521,'Skyline')}</div>
  <div class="bar"><strong></strong><input type="range" aria-label="Hue increase in percent" min="0" max="100" step="1" value="${level}"></div>
  <div class="tools">${button('play','▶ Play')}${button('reset','Reset')}</div>
  <small>Model outputs at 20% intervals. Other values blend adjacent images.</small>`
 }
 function stop(){
  cancelAnimationFrame(timer);timer=null
  const play=box.querySelector('[data-act=play]')
  if(play)play.textContent='▶ Play'
 }
 function setLevel(value){
  level=Math.max(0,Math.min(100,Math.round(value)))
  const slider=box.querySelector('input')
  slider.value=level
  box.querySelector('.pair').style.setProperty('--hue-pos',level+'%')
  box.querySelectorAll('.hue-rail b').forEach(b=>b.textContent=level+'%')
  const label=level?'Hue +'+level+'%':'Original images'
  slider.setAttribute('aria-valuetext',label)
  box.querySelector('strong').textContent=label
  box.querySelectorAll('.pair img').forEach((img,i)=>{
   img.style.opacity=Math.min(1,Math.max(0,1+level/20-i%6))
  })
 }
 function playHue(){
  if(timer){stop();return}
  const start=level===100?0:level, time=performance.now()
  box.querySelector('[data-act=play]').textContent='Ⅱ Pause'
  function tick(now){
   setLevel(start+(now-time)/55)
   if(level===100)stop()
   else timer=requestAnimationFrame(tick)
  }
  timer=requestAnimationFrame(tick)
 }
 // Supplementary Fig. 7. Each entry maps a parameter and a style to a recorded output.
 const scenes=[
  [714,'Harbor',[[0,3,716],[1,3,736],[2,3,766]]],
  [711,'Skyline',[[0,3,713],[0,4,723]]],
  [724,'Sunlit portrait',[[0,4,726],[1,4,746]]],
  [731,'Street',[[1,3,733],[1,4,743]]],
  [751,'Doves',[[2,5,753],[2,3,763]]],
  [754,'Portrait',[[2,5,756]]]
 ]
 const edits=['Hue −40%','Hue +50%','Temp −60%','Fujifilm Cinema','Warm Yellow','Velvia']
 const colors=['#88e9ff,#285ecc,#352c86','#ffb2dd,#b647df,#5147c6','#b8fff8,#28babe,#146196','#ffda92,#418d91,#112d4f','#fff9a6,#ffb423,#ce481d','#fe879f,#be215e,#57209b']
 // The middle column of each triplet in Fig. 7 is the available standalone edit.
 const singles={714:3,711:0,724:4,731:1,751:2,754:5}
 function firstPick(index){
  const edit=singles[scenes[index][0]]
  return edit<3?[edit,null]:[null,edit]
 }
 let scene=0,picks=firstPick(0),grab=null
 const ball=i=>`<i class="mix-ball" style="--tones:${colors[i]}" aria-hidden="true"></i>`
 function composite(){
  const [src,name,recipes]=scenes[scene]
  function shelf(k,title){
   return `<div class="shelf" role="group" aria-label="${title}"><b>${title}</b><div>${[0,1,2].map(n=>{
    const i=k*3+n, available=recipes.some(r=>r[k]===i)
    return `<button type="button" data-ball="${i}" aria-pressed="false" ${available?'':'disabled title="Not available for this source"'}>${ball(i)}${edits[i]}</button>`
   }).join('')}</div></div>`
  }
  return `<div class="mix">
   <div class="intro">Compare the original and single edit. Drag a second ball onto the original, or tap it to combine.</div>
   <div class="mix-main">
    <div class="palette">${shelf(0,'Parameter')}${shelf(1,'Style')}</div>
    <div class="drop-photo">${frame(src,'Original')}<div class="badges"></div></div>
    <div class="mix-single">${frame(src+1,edits[singles[src]])}</div>
    <div class="mix-output">${frame(src,'Composite')}<div class="waiting"><div class="slots"></div><b></b></div></div>
   </div>
   <div class="mix-info"><div role="status"></div>${button('clearMix','Reset')}</div>
   ${group('Source image',scenes.map(([id,title],i)=>button('scene'+i,`<img alt="${title}" src="${url(id)}">`,scene===i,'tile')).join(''))}
   <small>Each source has one standalone edit. Available combinations vary by image.</small>
  </div>`
 }
 function paintMix(){
  const mix=box.querySelector('.mix')
  const [src,name,recipes]=scenes[scene]
  const first=singles[src], hasSingle=picks.includes(first)
  const single=mix.querySelector('.mix-single')
  single.hidden=!hasSingle
  mix.classList.toggle('show-single',hasSingle)
  const result=recipes.find(([a,b])=>a===picks[0]&&b===picks[1])
  mix.querySelectorAll('[data-ball]').forEach(b=>b.setAttribute('aria-pressed',picks.includes(+b.dataset.ball)))
  const badges=picks.map(i=>i===null?'<i class="empty"></i>':ball(i))
  mix.querySelector('.badges').innerHTML=picks.filter(i=>i!==null).map(ball).join('')
  mix.querySelector('.slots').innerHTML=badges.join(' + ')
  const missing=!hasSingle?'Start with '+edits[first]:picks[0]===null?'Add a parameter':'Add a style'
  mix.querySelector('.intro').textContent=!hasSingle?'Drag the highlighted ball onto the original to see the single edit.':result?'Compare the original, single edit and composite. Tap the second ball again to undo it.':'Drag a second ball onto the original, or tap it to combine the edits.'
  mix.querySelectorAll('[data-ball]').forEach(b=>{
   const id=+b.dataset.ball
   b.disabled=!recipes.some(r=>r[id<3?0:1]===id)||(!hasSingle&&id!==first)
  })
  mix.querySelector('.waiting b').textContent=missing
  mix.querySelector('[role=status]').textContent=picks.filter(i=>i!==null).map(i=>edits[i]).join('  +  ')||'Original'
  const output=mix.querySelector('.mix-output')
  output.setAttribute("aria-hidden",String(!result))
  if(!result)output.classList.remove('complete')
  const request=++mixVersion
  const target=result?result[2]:src
  output.dataset.output=result?target:''
  if(result && !output.classList.contains('complete')){
   const img=output.querySelector('img')
   img.src=url(target)
   img.decode().then(()=>{
    if(request===mixVersion)output.classList.add('complete')
   }).catch(()=>{})
  }else if(result)blend(output.querySelector('.frame'),url(target),'Composite',500)
  else{
   output.querySelector('.frame').outerHTML=frame(src,'Composite')
  }
 }
 let mixVersion=0
 function applyBall(i,drop){
  const k=i<3?0:1
  if(!scenes[scene][2].some(r=>r[k]===i))return
  if(!drop&&picks[k]===i&&i===singles[scenes[scene][0]])picks=[null,null]
  else picks[k]=!drop&&picks[k]===i?null:i
  paintMix()
  const area=box.querySelector('.drop-photo')
  if(!reduced.matches)area.animate([{transform:'scale(.982)'},{transform:'scale(1)'}],{duration:280})
 }
 function cancelGrab(){
  if(!grab)return
  grab.ghost.remove()
  grab.area.classList.remove('aim','over')
  grab=null
 }
 function setupMix(){
  const mix=box.querySelector('.mix'), area=mix.querySelector('.drop-photo')
  paintMix()
  mix.querySelectorAll('[data-ball]').forEach(b=>{
   const i=+b.dataset.ball
   let moved=false
   b.onclick=e=>{if(!e.detail||!moved)applyBall(i,false)}
   b.onpointerdown=e=>{
    if(b.disabled||e.button!==0||!e.isPrimary||grab)return
    moved=false
    b.setPointerCapture(e.pointerId)
    const ghost=b.firstElementChild.cloneNode()
    ghost.classList.add('mix-ghost')
    ghost.hidden=true
    document.body.append(ghost)
    grab={id:e.pointerId,x:e.clientX,y:e.clientY,area,ghost}
    area.classList.add('aim')
   }
   const inside=e=>{
    const r=area.getBoundingClientRect()
    return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom
   }
   b.onpointermove=e=>{
    if(grab?.id!==e.pointerId)return
    if(!moved&&Math.hypot(e.clientX-grab.x,e.clientY-grab.y)<5)return
    moved=true
    const g=grab.ghost
    g.hidden=false
    g.style.left=e.clientX+'px'
    g.style.top=e.clientY+'px'
    area.classList.toggle('over',inside(e))
   }
   b.onpointerup=e=>{
    if(grab?.id!==e.pointerId)return
    if(inside(e)){moved=true;applyBall(i,true)}
    cancelGrab()
   }
   b.onpointercancel=b.onlostpointercapture=cancelGrab
  })
 }
 window.addEventListener('blur',cancelGrab)
 function render(){
  stop()
  cancelGrab()
  controls.hidden=true
  const figure=[8,6,5,7][mode]
  if(!ready.has(figure))return load(figure)
  const view=document.createElement('template')
  view.innerHTML=[gallery,transfer,intensity,composite][mode]()
  const old=box.querySelectorAll('.frame')
  if(mode<2 && currentMode===mode && old.length){
   view.content.querySelectorAll('.frame').forEach((slot,i)=>{
    const target=slot.querySelector('img')
    slot.replaceWith(old[i])
    blend(old[i],target.src,target.alt,mode===1?620:520)
   })
  }
  box.replaceChildren(view.content)
  currentMode=mode
  if(mode===2)setLevel(level)
  showControls()
  if(mode===3)setupMix()
  if(mode===0){
   const preview=i=>update(1,styleId(i),looks[i],i?560:190)
   box.querySelectorAll('.tile').forEach((b,i)=>{
    b.onpointerenter=e=>{if(e.pointerType==='mouse')preview(i+1)}
    b.onpointerleave=()=>preview(look)
   })
   const target=box.querySelectorAll('.frame')[1]

   target.ondragstart=()=>false
   target.style.userSelect='none'
  }
 }
 const modes=root.querySelector('.modes')
 modes.innerHTML=tabs.map((t,i)=>button('mode'+i,t,i===0)).join('')
 root.addEventListener('click',e=>{
  const b=e.target.closest('[data-act]')
  if(!b)return
  const action=b.dataset.act, i=Number(action.slice(-1))
  switch(action.replace(/\d$/,'')){
   case 'mode':mode=i;Array.from(modes.children).forEach((t,j)=>t.setAttribute('aria-pressed',i===j));break
   case 'portrait':portrait=i;break
   case 'look':
    look=i
    box.querySelectorAll('.tile').forEach((t,j)=>t.setAttribute('aria-pressed',j+1===i))
    update(1,styleId(i),looks[i]);showControls()
    return
   case 'Source':source=i;break
   case 'Reference':ref=i;break
   case 'shuffle':{
    const n=(source*5+ref+1+Math.floor(Math.random()*19))%20
    source=Math.floor(n/5);ref=n%5;break
   }
   case 'play':playHue();return
   case 'reset':stop();setLevel(0);return
   case 'clearMix':picks=[null,null];paintMix();return
   case 'scene':scene=i;picks=firstPick(scene);break
  }
  render()
  root.querySelector('[data-act="'+action+'"]')?.focus({preventScroll:true})
 })
 box.oninput=e=>{stop();setLevel(+e.target.value)}
 // Keep the keyboard and pointer surface stable when a new example is rendered.
 const controls=document.createElement('div')
 controls.id='edit-keys'
 controls.hidden=true
 box.after(controls)
 box.tabIndex=0
 box.setAttribute('role','group')
 box.setAttribute('aria-describedby','edit-help')
 const axes=[['Style','Portrait'],['Reference','Source'],['Hue',''],['Source','']]
 const directions=['Left','Right','Up','Down']
 const css=document.createElement('style')
 css.textContent=`
.mix .mix-main{display:grid;grid-template-columns: .79fr 1fr 1fr;gap:20px;align-items:center}
.mix .palette{display:grid;gap:22px}
.mix .shelf>b{display:block;text-align:left;font-size:14px;color:#365891;margin-bottom:12px}
.mix .shelf:last-child>b{color:#794581}
.mix .shelf>div{display:grid;grid-template-columns:repeat(3,1fr);gap:4px}
#studio .mix [data-ball]{display:flex;align-items:center;flex-direction:column;gap:9px;border:0;border-radius:12px;color:#37435b;font-size:12px;padding:5px 0;background:transparent;touch-action:none;user-select:none;-webkit-touch-callout:none;cursor:grab;box-shadow:none}
#studio .mix [data-ball]:disabled{opacity:.38;cursor:default;filter:grayscale(.8);touch-action:auto}
.mix-ball{display:inline-block;border-radius:50%;width:clamp(40px,4.4vw,56px);aspect-ratio:1;background:radial-gradient(circle at 32% 23%,#ffffffee,transparent 19%),radial-gradient(circle at 36% 30%,var(--tones));box-shadow:inset 0 -4px 8px #15122c22,inset 1px 2px 4px #ffffff80,0 5px 10px -3px #28385855;transition:transform .18s}
.mix [aria-pressed=true] .mix-ball{outline:2px solid #4764a6;outline-offset:3px}
.mix [data-ball]:enabled:hover .mix-ball{transform:translateY(-3px)}
.mix-ghost:not([hidden]){position:fixed;z-index:99999;width:54px;transform:translate(-50%,-50%);pointer-events:none}
.mix-ghost[hidden]{display:none}
.mix .drop-photo,.mix .mix-output{position:relative;isolation:isolate;border-radius:14px;overflow:hidden;aspect-ratio:1}
#studio .mix .frame{cursor:default}
.mix .drop-photo.aim:after{content:"Drop here";position:absolute;inset:6px;display:grid;place-items:center;border:2px dashed white;border-radius:12px;background:#14254644;color:white;font-weight:bold;text-shadow:0 1px 6px #172330}
.mix .drop-photo.over:after{background:#2e68a477;border-style:solid}
.mix .badges{position:absolute;top:12px;left:12px;display:flex;gap:7px}
.mix .badges i{width:28px;border:2px solid white}
.mix .waiting{position:absolute;inset:0;background:linear-gradient(130deg,#f0f5ffef,#f4edffef);backdrop-filter:blur(17px);display:grid;place-content:center;gap:14px;color:#4a5773;font-size:14px;transition:opacity .45s}
.mix .complete .waiting{opacity:0;pointer-events:none}
.mix .slots{display:flex;justify-content:center;align-items:center;gap:12px;font-size:22px}
.mix .slots i{width:clamp(28px,4vw,48px);aspect-ratio:1;border-radius:50%}
.mix .empty{border:2px dashed #92a2bd;background:#ffffff70}
.mix .mix-info{display:flex;align-items:center;justify-content:center;gap:16px;margin:18px auto;color:#3e5075;font-weight:600;font-size:15px}
#studio .mix-info button{padding:7px 14px;background:white}
@media(max-width:950px){
 .mix .mix-main{grid-template-columns:1fr 1fr;gap:14px}
 .mix .palette{grid-column:1/-1;grid-row:2;grid-template-columns:1fr 1fr;gap:10px}
 .mix .shelf>b{text-align:center;margin-bottom:5px}
}
@media(max-width:580px){
 .mix .mix-main{gap:10px}
 .mix .palette{grid-template-columns:1fr}
 .mix .shelf{display:grid;grid-template-columns:24% 1fr;align-items:center}
 .mix .shelf>b{text-align:left;font-size:12px}
 #studio .mix [data-ball]{font-size:11px;gap:5px}
 .mix .mix-info{font-size:12px;gap:7px;margin:12px auto}
 .mix .waiting{font-size:11px;gap:6px}
 .mix .slots{gap:6px}
 .mix .badges i{width:21px}
 #studio .mix .choices{gap:6px}
 #studio .mix .choices button{width:min(11vw,44px)}
}
@media(prefers-reduced-motion:reduce){.mix .waiting,.mix-ball{transition:none}}

 .mix.show-single .mix-main{grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
 .mix.show-single .palette{grid-column:1/-1;grid-row:2;grid-template-columns:1fr 1fr;gap:22px;max-width:820px;margin:auto;width:100%}
 .mix.show-single .shelf{display:grid;grid-template-columns:24% 1fr;align-items:center}
 .mix.show-single .shelf>b{margin:0;text-align:left}
 .mix.show-single .mix-ball{width:42px}
 .mix.show-single .badges i{width:24px}
 .mix-single,.mix-output,.drop-photo{min-width:0}
 .mix-single .frame span:before{content:"Single · "}
 .mix .mix-info{margin:12px auto}
 @media(max-width:760px){
  .mix.show-single .palette{grid-template-columns:1fr;gap:6px}
  .mix.show-single .mix-main{gap:8px}
  #studio .mix-single .frame span:before{content:""}
  #studio .mix .frame span{left:4px;bottom:4px;max-width:calc(100% - 8px);font-size:10px;padding:3px 5px}
  .mix.show-single .badges i{width:16px}
  .mix .badges{left:6px;top:6px;gap:3px}
  .mix.show-single .slots i,.mix .slots i{width:21px}
  .mix .slots{gap:4px}
  .mix .waiting{font-size:11px;gap:6px}
  .mix .drop-photo.aim:after{font-size:12px}
 }
 #edit-keys:not([hidden]){display:flex;align-items:center;justify-content:center;gap:10px 22px;flex-wrap:wrap;margin:16px auto 0;font-size:14px;color:#53617a}
 #edit-keys .axis{display:flex;align-items:center;gap:7px;font-weight:600}
 #edit-keys button{padding:0;width:37px;height:34px;border-radius:9px;font:18px Arial;border:1px solid #ced9e7;box-shadow:0 2px 0 #dae1ec;background:white;color:#2a4775;touch-action:manipulation}
 #edit-keys button:hover,#edit-keys button:active,#edit-keys button.lit{background:#e6efff;color:#154483;box-shadow:none;transform:translateY(1px)}
 #studio:focus-visible{outline:3px solid #698ed6;outline-offset:3px}
 #studio .frame{touch-action:pan-y pinch-zoom;user-select:none;-webkit-user-select:none;cursor:ew-resize}
 #studio .frame img{pointer-events:none}
 #studio .hue-rail{position:absolute;left:24px;right:24px;top:68%;height:44px;transform:translateY(-50%);cursor:ew-resize}
 #studio .hue-rail:before{content:"";position:absolute;inset:calc(50% - 1px) 0 auto;height:2px;border-radius:4px;background:linear-gradient(to right,#fff 0 var(--hue-pos),#ffffff65 var(--hue-pos) 100%);box-shadow:0 1px 4px #14213b55}
 #studio .hue-rail:before{opacity:.15;transition:opacity .2s}
 #studio .frame:hover .hue-rail:before,#studio .pair.moving .hue-rail:before{opacity:1}
 #studio .hue-handle{position:absolute;left:var(--hue-pos);top:50%;transform:translate(-50%,-50%);width:44px;height:44px;display:grid;place-items:center;cursor:grab}
 #studio .hue-handle:before{content:"";width:20px;height:20px;background:white;border-radius:50%;box-shadow:0 0 0 1px #26324a33,0 0 0 5px #ffffff45,0 0 17px 5px #ffffff99,0 3px 9px #13244566;transition:transform .18s}
 #studio .hue-handle:hover:before,#studio .pair.moving .hue-handle:before{transform:scale(1.18)}
 #studio .pair.moving .frame{cursor:grabbing}
 #studio .hue-rail b{position:absolute;left:var(--hue-pos);top:0;transform:translate(-50%,-100%);min-width:42px;font:600 12px/21px Arial;color:white;background:#111b31c9;border-radius:14px;pointer-events:none}
 #studio .pair:not(.moving) .frame:first-child .hue-rail b{opacity:0}
 #studio .pair:not(.moving) .frame:first-child:hover .hue-rail b{opacity:1}
 @media(max-width:680px){#studio .hue-rail{top:61%}#studio .hue-handle:before{width:15px;height:15px}}
 #studio small{display:block;margin-top:10px;color:#59677c}
 #studio .bar input{position:absolute;width:1px;height:1px;margin:0;clip-path:inset(50%);overflow:hidden;pointer-events:none}
 #studio .bar:focus-within strong{outline:2px solid #405fab;outline-offset:4px;border-radius:4px}
 #edit-help{text-align:center;text-wrap:balance}
 @media(max-width:680px){#edit-help{width:100%;font-size:13px}#edit-keys:not([hidden]){gap:10px;font-size:12px}#edit-keys button{width:34px;height:37px}#edit-keys .axis{gap:4px}}
 `
 document.head.append(css)
 controls.innerHTML='<span id="edit-help"></span>'+[0,2].map(i=>
  '<div class="axis"><span></span>'+[i,i+1].map(j=>`<button type="button" data-direction="${j}">${'←→↑↓'[j]}</button>`).join('')+'</div>').join('')
 function showControls(){
  controls.hidden=false
  box.setAttribute('aria-label',tabs[mode])
  controls.firstElementChild.textContent=mode===3?'Switch source images with the arrow keys.':mode===2?'Drag either white dot to adjust hue in both photos.':'Drag sideways or use the arrow keys.'
  controls.querySelectorAll('.axis').forEach((axis,i)=>{
   const name=axes[mode][i]
   axis.style.display=name?'flex':'none'
   axis.firstChild.textContent=name
   axis.querySelectorAll('button').forEach((b,k)=>{
    b.setAttribute('aria-label',(k?'Next ':'Previous ')+name.toLowerCase())
    b.setAttribute('aria-keyshortcuts','Arrow'+directions[+b.dataset.direction])
   })
  })
 }
 const wrap=(v,n)=>(v%n+n)%n
 function move(j,amount=1){
  const d=(j%2?1:-1)*amount, vertical=j>1
  if(mode===2){stop();setLevel(level+5*d);return}
  if(mode===0){
   if(vertical)portrait=wrap(portrait+d,2)
   else{
    look=1+wrap(look-1+d,9)
    box.querySelectorAll('.tile').forEach((b,i)=>b.setAttribute('aria-pressed',i+1===look))
    update(1,styleId(look),looks[look],360)
    return
   }
  }else if(mode===1){
   if(vertical)source=wrap(source+d,4)
   else ref=wrap(ref+d,5)
  }else{scene=wrap(scene+d,scenes.length);picks=firstPick(scene)}
  const inside=box.contains(document.activeElement)
  render()
  if(inside)box.focus({preventScroll:true})
 }
 controls.onclick=e=>{
  const b=e.target.closest('[data-direction]')
  if(b)move(+b.dataset.direction)
 }
 root.addEventListener('keydown',e=>{
  if(controls.hidden||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.target.matches('input'))return
  const j=directions.findIndex(dir=>e.key==='Arrow'+dir)
  if(j<0||mode>=2&&j>1)return
  e.preventDefault()
  const key=controls.querySelectorAll('button')[j]
  key.classList.add('lit')
  clearTimeout(key.release)
  key.release=setTimeout(()=>key.classList.remove('lit'),160)
  move(j)
 })
 let drag=null
 function release(e){
  if(!drag||drag.id!==e.pointerId)return
  clearTimeout(drag.delay)
  if(drag.compare&&mode===0)update(1,styleId(look),looks[look],250)
  box.querySelector('.pair')?.classList.remove('moving')
  drag=null
 }
 function scrub(x){
  setLevel(100*(x-drag.rect.left-(drag.offset||0))/drag.rect.width)
 }
 box.addEventListener('pointerdown',e=>{
  const photo=e.target.closest('.frame')
  if(mode===3||!photo||!e.isPrimary||e.button!==0||controls.hidden)return
  box.focus({preventScroll:true})
  box.setPointerCapture(e.pointerId)
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,rect:photo.getBoundingClientRect(),step:0}
  if(mode===2){
   stop()
   box.querySelector('.pair').classList.add('moving')
   const rail=e.target.closest('.hue-rail')
   if(rail){
    drag.rect=rail.getBoundingClientRect()
    if(e.target.closest('.hue-handle'))drag.offset=e.clientX-drag.rect.left-drag.rect.width*level/100
   }
   if(e.pointerType==='mouse')scrub(e.clientX)
  }
  if(mode===0&&photo===box.querySelectorAll('.frame')[1]){
   drag.delay=setTimeout(()=>{drag.compare=true;update(1,styleId(0),looks[0],165)},160)
  }
 })
 box.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId||controls.hidden)return
  const dx=e.clientX-drag.x
  if(Math.abs(dx)<6&&!drag.step)return
  clearTimeout(drag.delay)
  if(mode===2){scrub(e.clientX);return}
  const step=Math.trunc(dx/Math.max(30,drag.rect.width/[9,5,1,6][mode]))
  const delta=step-drag.step
  if(!delta)return
  drag.step=step
  drag.compare=false
  move(delta>0?1:0,Math.abs(delta))
 })
 box.addEventListener('pointerup',e=>{
  if(drag&&drag.id===e.pointerId&&mode===2&&!controls.hidden)scrub(e.clientX)
  release(e)
 })
 box.addEventListener('lostpointercapture',release)
 box.addEventListener('pointercancel',release)

 const observer=new IntersectionObserver(entries=>{
  if(entries[0].isIntersecting){observer.disconnect();if(!box.children.length)render()}
 },{rootMargin:'500px'})
 observer.observe(root)
})()
