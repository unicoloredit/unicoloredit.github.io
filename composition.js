(() => {
  const {nodes, letters, pics} = compositionData
  const $ = id => document.getElementById(id)
  const wheel = $('wheel'), zones = $('zones'), select = $('sector')
  const panel = $('inspect')
  const all = Object.keys(letters).join('')
  const svg = (parent, name, attrs) => {
    const el = document.createElementNS('http://www.w3.org/2000/svg', name)
    Object.entries(attrs).forEach(([key,val]) => el.setAttribute(key, val))
    parent.append(el)
    return el
  }
  const root = {title:'UniColor-300K', count:305845, letters:all, color:'#275ca4'}
  let pinned = false, active = '', example = ''
  const reset = () => display('', 'A', false)
  const options = (group, parent) => {
    for (const [id,n] of Object.entries(nodes)) {
      if (n.group !== parent) continue
      const opt = new Option((parent !== null && ![86,95].includes(parent) ? '　' : '') + n.title, id)
      group.append(opt)
      options(group, Number(id))
    }
  }
  options(select, null)
  function display(id, key, lock) {
    id = String(id)
    const n = nodes[id] || root
    const family = nodes[n.group]
    const linked = n.letters || family.letters
    const letter = key || linked[0]
    if (id === active && letter === example && lock === pinned) return
    pinned = lock
    active = id
    example = letter
    panel.classList.toggle('locked', pinned)
    panel.style.setProperty('--accent', n.color)
    select.value = id
    $('family').textContent = (pinned ? 'Pinned · ' : '') + (family ? family.title : 'Training set')
    $('sector-title').textContent = n.title
    $('total').textContent = n.count.toLocaleString('en-US')
    $('ratio').textContent = id ? (100*n.count/root.count).toFixed(2) + '%' : '100%'
    const info = letters[letter]
    const caption = (!n.letters ? 'Related example ' : 'Example ') + letter
    $('examples-label').textContent = caption + ' · ' + nodes[info.sector].title
    $('sample-text').textContent = '“' + info.prompt + '”'
    const labels = info.images.length === 2 ? ['Source','Target'] : ['Source','Reference','Target']
    $('sample-pictures').replaceChildren(...info.images.map((v,j) => {
      const a = document.createElement('a')
      a.href = 'composition/' + v + '.webp'
      a.target = '_blank'
      a.rel = 'noopener'
      const img = new Image()
      img.src = a.href
      img.alt = 'Example ' + letter + ' ' + labels[j]
      a.append(img, labels[j])
      return a
    }))
    for (const b of $('letter-picks').children) {
      b.setAttribute('aria-pressed', b.textContent === letter)
      b.classList.toggle('related', !!id && linked.includes(b.textContent))
    }
    wheel.classList.toggle('active', !!id)
    if (!id) return
    const path = n.d
    $('crop-sector').firstElementChild.setAttribute('d', path)
    $('rim').setAttribute('d', path)
    $('rim').setAttribute('stroke', n.color)
    $('samples-lit').replaceChildren()
    const shown = key ? letter : linked
    for (const l of shown) {
      for (const v of letters[l].images) {
        const group = svg($('samples-lit'), 'g', {class:'magnify'})
        const [x,y,w,h] = pics[v]
        group.style.transformOrigin = ((x+w/2-237.4)/736.5*100)+'% '+((y+h/2+.1)/678.85*100)+'%'
        svg(group, 'use', {href:'#plate', 'clip-path':'url(#photo-'+v+')'})
        svg(group, 'rect', {x,y,width:w,height:h,fill:'none',stroke:n.color,'stroke-width':1.7})
      }
    }
  }
  function bind(el, id, key) {
    el.addEventListener('pointerenter', e => {
      if (!pinned && e.pointerType !== 'touch') display(id,key,false)
    })
    el.addEventListener('click', () => {
      if (pinned && active === String(id) && (!key || key === example)) reset()
      else display(id,key,true)
    })
  }
  for (const [id,n] of Object.entries(nodes)) {
    const part = svg(zones,'path',{d:n.d,'data-node':id})
    part.setAttribute('aria-label', n.title)
    bind(part, id)
  }
  const defs = wheel.querySelector('defs')
  for (const [key, info] of Object.entries(letters)) {
    for (const v of info.images) {
      const [x,y,width,height] = pics[v]
      const clip = svg(defs,'clipPath',{id:'photo-'+v})
      svg(clip,'rect',{x,y,width,height})
      const hit = svg(zones,'rect',{x,y,width,height,'data-key':key})
      bind(hit,info.sector,key)
    }
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = key
    button.title = 'Example ' + key + ' · ' + nodes[info.sector].title
    button.setAttribute('aria-label',button.title)
    bind(button,info.sector,key)
    $('letter-picks').append(button)
  }
  const leave = () => { if (!pinned) reset() }
  wheel.addEventListener('pointerleave',leave)
  wheel.addEventListener('pointermove',e => { if (e.target === wheel && e.pointerType !== 'touch') leave() })
  $('letter-picks').addEventListener('pointerleave',leave)
  $('unpin').onclick = reset
  select.onchange = () => select.value ? display(select.value,null,true) : reset()
  document.addEventListener('keydown',e => {if (e.key === 'Escape') reset()})
  reset()
})()
