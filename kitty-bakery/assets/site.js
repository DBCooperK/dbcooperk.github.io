(() => {
  const one = selector => document.querySelector(selector)
  const all = selector => Array.from(document.querySelectorAll(selector))
  const picker = one('.language')
  const search = picker.querySelector('input')
  const lists = all('.language li')
  const region = one('.soon')
  const floating = [picker, region].filter(Boolean)
  const simplify = text => text.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()
  const matches = lists.map(li => {
    const link = li.firstElementChild
    return simplify([link.textContent, link.dataset.code, link.lang, link.hreflang].join(' '))
  })
  function filter(){
    const key = simplify(search.value)
    lists.forEach((li,i) => {li.hidden = !matches[i].includes(key)})
    picker.querySelector('label span').textContent = lists.filter(li => !li.hidden).length
  }
  picker.addEventListener('toggle', () => {
    if (!picker.open) {search.value = '';filter();return}
    picker.querySelector('ul').scrollTop = 0
    if (matchMedia('(pointer:fine)').matches) search.focus({preventScroll:true})
  })
  search.addEventListener('input', filter)
  search.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === 'ArrowDown') {
      const a = picker.querySelector('li:not([hidden]) a')
      if (!a) return
      if (e.key === 'Enter') a.click()
      else {e.preventDefault();a.focus()}
    }
  })
  for(const popup of floating){
    for(const event of ['click','focusin']) document.addEventListener(event, e => {
      if (popup.open && !popup.contains(e.target)) popup.open = false
    })
    document.addEventListener('keydown', e => {
      if (popup.open && e.key === 'Escape') {popup.open=false;popup.querySelector('summary').focus()}
    })
  }
  const d = one('dialog')
  if (!d?.showModal) return
  const links = all('[data-photo]')
  const img = d.querySelector('img')
  const dir = document.documentElement.dir === 'rtl' ? -1 : 1
  let cursor = 0, start = null
  function render(i){
    cursor = (i+links.length)%links.length
    const link = links[cursor]
    img.src = link.href
    img.alt = link.firstElementChild.alt
    document.dispatchEvent(new CustomEvent('bakery:photo', {detail:cursor}))
    d.querySelector('p').textContent = img.alt
    for (const b of all('button[data-step]')){
      const j = (cursor + Number(b.dataset.step) + links.length)%links.length
      b.setAttribute('aria-label',links[j].firstElementChild.alt)
    }
  }
  links.forEach((link,i)=>link.addEventListener('click', e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    render(i)
    d.showModal()
    d.querySelector('.close').focus()
  }))
  for(const b of all('button[data-step]')) b.addEventListener('click',() => render(cursor + Number(b.dataset.step)))
  d.addEventListener('click',e => {if (e.target===d || e.target.closest('.close')) d.close()})
  d.addEventListener('keydown',e => {
    if (['ArrowLeft','ArrowRight'].includes(e.key)) render(cursor+(e.key==='ArrowLeft'?-dir:dir))
  })
  img.addEventListener('touchstart', e => {start=e.touches[0].clientX},{passive:true})
  img.addEventListener('touchend',e => {
    const delta=e.changedTouches[0].clientX-start
    if (start!==null && Math.abs(delta)>50) render(cursor+(delta>0?-dir:dir))
    start=null
  })
})()
