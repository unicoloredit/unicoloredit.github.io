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
 let mode=0,portrait=0,look=1,source=0,ref=2,level=3,row=0,side=0,timer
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
  <div class="tools">Portrait ${group('Portrait',[0,1].map(i=>button('portrait'+i,i+1,i===portrait)).join(''))} Select a style. Hold the edited portrait to see the original.</div>`
 }
 function transfer(){
  const picker=(name,count,active,id)=>group(name,Array.from({length:count},(_,i)=>tile(name+i,id+i*(name==='Source'?10:1),name+' '+(i+1),active===i)).join(''))
  return `<div class="intro">Choose a source and a reference to explore all 20 combinations.</div>
  <div class="frames">${frame(621+10*source,'Source')}${frame(612+ref,'Reference')}${frame(622+10*source+ref,'Result')}</div>
  <div class="tools">${picker('Source',4,source,621)}${button('shuffle','Shuffle')}${picker('Reference',5,ref,612)}</div>`
 }
 const hue=()=>level?'Increase image hue by '+level*20+'%':'Original images'
 function intensity(){
  return `<div class="frames pair">${frame(511+level,'Street')}${frame(521+level,'Skyline')}</div>
  <div class="bar"><strong aria-live="polite">${hue()}</strong><input type="range" aria-label="Hue increase in percent" min="0" max="100" step="20" value="${level*20}">
  <div class="ticks">${[0,20,40,60,80,100].map(v=>'<span>'+v+'%</span>').join('')}</div></div>
  <div class="tools">${button('play','▶ Play')}${button('reset','Reset')}</div>`
 }
 function stop(){
  clearInterval(timer);timer=null
  const play=box.querySelector('[data-act=play]')
  if(play)play.textContent='▶ Play'
 }
 function setLevel(i){
  level=i
  box.querySelector('input').value=i*20
  box.querySelector('strong').textContent=hue()
  const ms=timer?800:360
  update(0,511+i,'Street',ms);update(1,521+i,'Skyline',ms)
 }
 function composite(){
  const start=711+10*row+3*side
  const param=['Hue −40%','Hue +50%','Temperature −60%'][Math.floor(row/2)]
  const style=looks[[8,4,8,4,9,8][row]]
  return `<div class="prompt"><strong>${param}</strong> + <span>${style}</span></div>
  <div class="frames">${frame(start,'Original')}${frame(start+1,side?style:param)}${frame(start+2,'Composite')}</div>
  <div class="tools">${group('Single edit',[0,1].map(i=>button('side'+i,i?'Style only':'Parameter only',side===i)).join(''))}
  ${group('Example',button('prev','← Previous')+(row+1)+' / 6'+button('next','Next →'))}</div>`
 }
 function render(){
  stop()
  const figure=[8,6,5,7][mode]
  if(!ready.has(figure))return load(figure)
  const view=document.createElement('template')
  view.innerHTML=[gallery,transfer,intensity,composite][mode]()
  const old=box.querySelectorAll('.frame')
  if(currentMode===mode && old.length){
   view.content.querySelectorAll('.frame').forEach((slot,i)=>{
    const target=slot.querySelector('img')
    slot.replaceWith(old[i])
    blend(old[i],target.src,target.alt,mode===1?620:520)
   })
  }
  box.replaceChildren(view.content)
  currentMode=mode
  if(mode===0){
   const preview=i=>update(1,styleId(i),looks[i],i?560:190)
   box.querySelectorAll('.tile').forEach((b,i)=>{
    b.onpointerenter=e=>{if(e.pointerType==='mouse')preview(i+1)}
    b.onpointerleave=()=>preview(look)
   })
   const target=box.querySelectorAll('.frame')[1]
   target.onpointerdown=e=>{target.setPointerCapture(e.pointerId);preview(0)}
   target.onlostpointercapture=()=>preview(look)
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
    update(1,styleId(i),looks[i])
    return
   case 'Source':source=i;break
   case 'Reference':ref=i;break
   case 'shuffle':{
    const n=(source*5+ref+1+Math.floor(Math.random()*19))%20
    source=Math.floor(n/5);ref=n%5;break
   }
   case 'play':
    if(timer){stop();return}
    setLevel(0);b.textContent='Ⅱ Pause'
    timer=setInterval(()=>{setLevel(level+1);if(level===5)stop()},850)
    return
   case 'reset':stop();setLevel(0);return
   case 'side':side=i;break
   case 'prev':row=(row+5)%6;break
   case 'next':row=(row+1)%6;break
  }
  render()
  root.querySelector('[data-act="'+action+'"]')?.focus({preventScroll:true})
 })
 box.oninput=e=>{stop();setLevel(+e.target.value/20)}
 const observer=new IntersectionObserver(entries=>{
  if(entries[0].isIntersecting){observer.disconnect();if(!box.children.length)render()}
 },{rootMargin:'500px'})
 observer.observe(root)
})()
