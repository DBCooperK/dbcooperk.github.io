// The Web stream is separate from the Android stream. No tag or ping before opt-in.
(() => {
  const id = 'G-9KKHBHBT1X'
  const base = '/kitty-bakery/'
  const origin = 'https://dbcooperk.github.io'
  const cookiePrefix = 'kittyweb'
  const choiceKey = 'dbc.kitty-bakery.web-consent.v1'
  const lifetime = 90 * 86400
  const panel = document.getElementById('site-consent')
  const settings = document.getElementById('site-choice')
  if (!panel || !settings) return

  const lang = document.documentElement.lang
  const canonical = document.querySelector('link[rel=canonical]')?.href
  const onSite = location.origin === origin && canonical?.startsWith(origin + base)
  let memory
  let allowed = false
  let started = false
  let pending = false
  let expiryTimer
  const disable = 'ga-disable-' + id
  window[disable] = true

  function preference() {
    if (memory) return memory
    try {
      const saved = JSON.parse(localStorage.getItem(choiceKey))
      if (saved && typeof saved.allow === 'boolean' && Number.isFinite(saved.expires) &&
          saved.expires > Date.now() && saved.expires <= Date.now() + lifetime * 1000) return saved
    } catch { /* Blocked storage defaults to no tracking. */ }
    return null
  }
  function forgetCookies() {
    try {
      for (const item of document.cookie.split(';')) {
        const name = item.split('=')[0].trim()
        if (!/^kittyweb_+ga(?:_[a-zA-Z0-9_]+)?$/.test(name)) continue
        for (const path of [base, base.slice(0, -1), '/']) {
          document.cookie = name + '=; Max-Age=0; Path=' + path + '; SameSite=Lax; Secure'
        }
      }
    } catch { /* Cookie access can be blocked by the browser. */ }
  }
  function tag() {
    window.dataLayer.push(arguments)
  }
  function measure(event, params) {
    if (!allowed || !onSite || window[disable]) return
    tag('event', event, {send_to:id, page_language:lang, ...params})
  }
  function start() {
    if (!onSite || started) return
    started = true
    // Never forward fragments, arbitrary query parameters, search input or referrer paths.
    let referrer = ''
    try {
      const from = new URL(document.referrer)
      if (/^https?:$/.test(from.protocol)) referrer = from.origin + '/'
    } catch { /* Direct visit */ }
    window.dataLayer = window.dataLayer || []
    tag('consent','default', {
      analytics_storage:'denied', ad_storage:'denied',
      ad_user_data:'denied', ad_personalization:'denied'
    })
    tag('consent','update',{analytics_storage:'granted'})
    // Apply these defaults before JS initialization. The Google container can
    // configure a destination itself before the explicit config command runs.
    const options = {
      send_page_view:false, page_location:canonical, page_referrer:referrer,
      cookie_prefix:cookiePrefix, cookie_domain:'none', cookie_path:base,
      cookie_flags:'SameSite=Lax;Secure', cookie_update:false, cookie_expires:lifetime,
      allow_google_signals:false, allow_ad_personalization_signals:false
    }
    tag('set',options)
    tag('js',new Date())
    tag('config',id,options)
    measure('page_view')
    const script = document.createElement('script')
    script.async = true
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id
    document.head.appendChild(script)
  }
  function show(open) {
    panel.hidden = !open
    settings.setAttribute('aria-expanded',String(open))
    if (!open) panel.querySelector('details').open = false
  }
  function sync() {
    const choice = preference()
    const previouslyAllowed = allowed
    allowed = choice?.allow === true
    window[disable] = !allowed
    clearTimeout(expiryTimer)
    if (choice) {
      // Avoid overflowing the browser timeout for the 90-day preference.
      expiryTimer = setTimeout(sync,Math.min(2147480000,choice.expires-Date.now()+1))
    }
    for (const button of panel.querySelectorAll('button[data-choice]')) {
      if (choice) button.setAttribute('aria-pressed',String((button.dataset.choice === 'yes') === allowed))
      else button.removeAttribute('aria-pressed')
    }
    show(!choice)
    if (allowed) {
      start()
    } else {
      forgetCookies()
      // Once downloaded, unload the entire tag on revocation, including pending callbacks.
      if (started && previouslyAllowed && !pending) {
        pending = true
        location.reload()
      }
    }
  }

  // Only fixed metadata and existing locale codes are used as event parameters.
  const screens = ['shelves','bakery','collection','puzzle']
  document.addEventListener('bakery:photo',e => {
    if (Number.isInteger(e.detail) && screens[e.detail]) {
      measure('screenshot_view',{screenshot_name:screens[e.detail]})
    }
  })
  document.querySelector('.soon')?.addEventListener('toggle',e => {
    if (e.currentTarget.open) measure('play_availability_open')
  })
  function outbound(e) {
    const a = e.target.closest('a[href]')
    if (!a || e.defaultPrevented || (e.type === 'auxclick' && e.button !== 1)) return
    if (a.matches('.language [hreflang]:not([aria-current])')) {
      if (a.origin === origin && a.pathname.startsWith(base) && /^[a-zA-Z-]{2,18}$/.test(a.lang)) {
        measure('language_change',{target_language:a.lang})
      }
      return
    }
    // A store click is not an install. The launch-region disclosure is a different event.
    if (a.origin === 'https://play.google.com' && a.pathname === '/store/apps/details' &&
        new URL(a.href).searchParams.get('id') === 'com.minigame.dbdevelop.kitty.triplesort.puzzle') {
      measure('play_store_click')
    }
  }
  document.addEventListener('click',outbound)
  document.addEventListener('auxclick',outbound)

  settings.hidden = false
  settings.addEventListener('click',() => {
    show(true)
    panel.querySelector('summary').focus({preventScroll:true})
  })
  panel.addEventListener('click',e => {
    const option = e.target.closest('button[data-choice]')
    if (!option) return
    const choice = {allow:option.dataset.choice === 'yes',expires:Date.now()+lifetime*1000}
    memory = choice
    try {
      localStorage.setItem(choiceKey,JSON.stringify(choice))
      memory = null
    } catch { /* Apply the choice for this page only. */ }
    sync()
  })
  window.addEventListener('storage',e => {
    if (e.key === choiceKey || e.key === null) {
      memory = null
      sync()
    }
  })
  window.addEventListener('pageshow',e => { if (e.persisted) sync() })
  sync()
})()
