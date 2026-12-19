const label = document.createElement('label')
const selector = document.createElement('select')
selector.id = 'theme-select'
selector.append(new Option('Default', ''), new Option('Antique', 'antique'))
label.append('Theme ', selector);
if (document.querySelector('.theme-selector')) {
  document.querySelector('.theme-selector').append(label)
} else {
  document.querySelector('main > h1').after(label)
}

const stylesheet = document.createElement('link')
stylesheet.id = 'preview-theme'
stylesheet.rel = 'stylesheet'

selector.addEventListener('change', () => {
  if (!selector.value) {
    stylesheet.remove()
    return
  }
  stylesheet.href = new URL(`../styles/themes/${selector.value}/main.css`, import.meta.url).href
  document.head.append(stylesheet)
})
