(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const examples = document.querySelectorAll('#compare .demo')
  for (const row of examples) {
    const title = row.querySelector('h3')
    const name = title.textContent
    const source = row.querySelector('.sample img')
    const link = row.querySelector('.output')
    const result = link.querySelector('img')
    const host = document.createElement('div')
    host.className = 'output'
    link.replaceWith(host)
    link.className = 'full-edit'
    link.setAttribute('aria-label', 'Open full-size UniColorEdit result for ' + name)
    const wipe = document.createElement('div')
    wipe.className = 'wipe'
    wipe.tabIndex = 0
    wipe.setAttribute('role','slider')
    wipe.setAttribute('aria-label', name + ' — reveal UniColorEdit result')
    wipe.setAttribute('aria-valuemin', '0')
    wipe.setAttribute('aria-valuemax', '100')
    wipe.append(source.cloneNode(), result)
    host.append(link,wipe)
    const play = document.createElement('button')
    play.type = 'button'
    play.className = 'play-edit'
    title.append(play)
    let value = 100, frame = 0, start = null, progress = 0
    let running = false, visible = false, auto = !reduced.matches
    function draw(n) {
      value = Math.round(Math.max(0,Math.min(100,n)))
      wipe.style.setProperty('--split', value+'%')
      wipe.setAttribute('aria-valuenow',value)
      wipe.setAttribute('aria-valuetext',value+'% edited')
    }
    function state(text) {
      play.textContent = text
      play.setAttribute('aria-label',text+' '+name)
    }
    function stop(text) {
      cancelAnimationFrame(frame)
      running = false
      start = null
      state(text)
    }
    function animate(now) {
      if (!running) return
      if (start === null) start = now - progress * 5200
      progress = Math.min(1, (now-start)/5200)
      draw(50+50*Math.cos(2*Math.PI*progress))
      if (progress < 1) frame = requestAnimationFrame(animate)
      else stop('↻ Replay')
    }
    function begin() {
      if (running) return
      auto = false
      if (progress === 1) progress = 0
      running = true
      state('Ⅱ Pause')
      frame = requestAnimationFrame(animate)
    }
    function manual(n) {
      auto = false
      stop('▶ Play')
      draw(n)
      progress = 1 - Math.acos(value/50-1)/(2*Math.PI)
    }
    play.onclick = () => running ? stop('▶ Resume') : begin()
    function move(e) {
      const r = wipe.getBoundingClientRect()
      manual(100*(e.clientX-r.left)/r.width)
    }
    wipe.onpointerdown = e => {
      if (!e.isPrimary || e.button !== 0) return
      wipe.setPointerCapture(e.pointerId)
      move(e)
    }
    wipe.onpointermove = e => {
      if (wipe.hasPointerCapture(e.pointerId)) move(e)
    }
    wipe.onkeydown = e => {
      const n = {ArrowLeft:value-5,ArrowRight:value+5,Home:0,End:100}[e.key]
      if (typeof n !== 'number') return
      e.preventDefault()
      manual(n)
    }
    draw(100)
    state('▶ Play')
    const check = () => {
      if (auto && visible && source.naturalWidth && result.naturalWidth) begin()
    }
    source.addEventListener('load',check)
    result.addEventListener('load',check)
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(([entry]) => {
        visible = entry.intersectionRatio >= .45
        check()
      }, {threshold:.45})
      observer.observe(wipe)
    }
  }
  const viewer = document.createElement('dialog')
  viewer.id = 'large-edit'
  document.body.append(viewer)
  const expandIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7"/></svg>'
  viewer.addEventListener('click', event => {
    if (event.target === viewer) viewer.close()
  })
  for (const row of examples) {
    const heading = row.querySelector('h3')
    const label = heading.childNodes[1].textContent
    const enlarge = document.createElement('button')
    enlarge.type = 'button'
    enlarge.className = 'enlarge'
    const resetIcon = () => {
      enlarge.innerHTML = expandIcon
      enlarge.title = 'Enlarge comparison'
      enlarge.setAttribute('aria-label', 'Enlarge ' + label)
    }
    resetIcon()
    heading.append(enlarge)
    enlarge.onclick = () => {
      if (viewer.open) {
        viewer.close()
        return
      }
      const spacer = document.createElement('div')
      spacer.className = 'demo'
      spacer.style.height = row.getBoundingClientRect().height + 'px'
      row.replaceWith(spacer)
      viewer.append(row)
      viewer.setAttribute('aria-label', label)
      enlarge.textContent = '×'
      enlarge.title = 'Close'
      enlarge.setAttribute('aria-label', 'Close comparison')
      viewer.addEventListener('close', () => {
        spacer.replaceWith(row)
        resetIcon()
        enlarge.focus({preventScroll:true})
      }, {once:true})
      viewer.showModal()
      viewer.scrollTop = 0
      enlarge.focus({preventScroll:true})
    }
  }
  const tip = document.createElement('p')
  tip.className = 'demo-tip'
  tip.textContent = 'Drag a result to compare it with the source. Expand a caption for the full prompt.'
  document.querySelector('#compare').prepend(tip)
})()
