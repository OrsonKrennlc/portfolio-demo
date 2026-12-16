const language = document.querySelector('#language')
const views = document.querySelector('.views')
const projects = document.querySelector('.projects')
const labels = document.querySelectorAll('[data-zh], [data-label]')
for (const el of labels) el.dataset.en = el.getAttribute('aria-label') || el.textContent

function setLanguage(zh) {
  document.documentElement.lang = zh ? 'zh-CN' : 'en'
  for (const el of labels) {
    if (el.dataset.label) el.setAttribute('aria-label', zh ? el.dataset.label : el.dataset.en)
    else el.textContent = zh ? el.dataset.zh : el.dataset.en
  }
  document.title = document.querySelector('h1 span').textContent + ' — Jerry Shen'
  const next = language.querySelector('span')
  next.lang = zh ? 'en' : 'zh-CN'
  next.textContent = zh ? 'English' : '中文'
}

function setView(list) {
  projects.classList.toggle('list', list)
  for (const button of views.children) {
    button.setAttribute('aria-pressed', (button.dataset.view === 'list') === list)
  }
}

// Preserve the visitor’s choices when returning from a demo.
function remember() {
  try {
    sessionStorage.setItem('portfolio.index', JSON.stringify({
      zh: document.documentElement.lang === 'zh-CN',
      list: projects.classList.contains('list')
    }))
  } catch {}
}
try {
  const saved = JSON.parse(sessionStorage.getItem('portfolio.index'))
  if (saved?.zh) setLanguage(true)
  if (saved?.list) setView(true)
} catch {}
language.addEventListener('click', () => {
  setLanguage(document.documentElement.lang === 'en')
  remember()
})
views.addEventListener('click', event => {
  const button = event.target.closest('button')
  if (!button) return
  setView(button.dataset.view === 'list')
  remember()
})
views.hidden = language.hidden = false
