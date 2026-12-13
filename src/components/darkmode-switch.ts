import { html } from 'lit'
import { AqToolbarItemElement } from './toolbar.js'
import { createLocalizer, LanguageMap } from '../utils/localize.js'

type Theme = 'auto' | 'dark' | 'light'

export class AqDarkModeSwitch extends AqToolbarItemElement {
  static localStorageKey = 'page-theme'
  static darkThemeClassName = 'theme-dark'

  static properties = {
    currentTheme: { type: String }
  }

  static getDefaultTheme(): Theme {
    const stored = window.localStorage.getItem(this.localStorageKey)
    if (stored == 'light') {
      return 'light'
    } else if (stored == 'dark') {
      return 'dark'
    } else {
      return 'auto'
    }
  }

  static setDocumentTheme(theme: Theme) {
    switch (theme) {
      case 'dark': {
        document.documentElement.classList.add(this.darkThemeClassName)
        document.dispatchEvent(
          new CustomEvent('theme-change', { detail: { theme: 'dark' } }),
        )
        break
      }
      case 'light': {
        document.documentElement.classList.remove(this.darkThemeClassName)
        document.dispatchEvent(
          new CustomEvent('theme-change', { detail: { theme: 'light' } }),
        )
        break
      }
      default: {
        if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
          this.setDocumentTheme('dark')
        } else {
          this.setDocumentTheme('light')
        }
      }
    }
  }

  static lang: LanguageMap = {
    default: {
      'auto': 'Theme: System',
      'dark': 'Theme: Dark',
      'light': 'Theme: Light'
    },
    'zh-cn': {
      'auto': '主题：跟随系统',
      'dark': '主题：暗色',
      'light': '主题：亮色'
    }, 
  }

  constructor() {
    super()
    this.currentTheme = AqDarkModeSwitch.getDefaultTheme()
  }

  override render() {
    return html`
      <aq-tooltip placement="left">
        <button part="button" @click=${this.switchTheme}>
          <div part="icon" translate="no">brightness_medium</div>
        </button>
        <div slot="tooltip">${this.#localize(this.currentTheme)}</div>
      </aq-tooltip>
    `
  }

  get #icon(): HTMLDivElement {
    const queryString = '[part=icon]'
    return this.renderRoot.querySelector(queryString) as HTMLDivElement
  }

  #localize = createLocalizer(AqDarkModeSwitch.lang, 'document')
  declare currentTheme: Theme

  connectedCallback(): void {
    super.connectedCallback()
    const defaultTheme = AqDarkModeSwitch.getDefaultTheme()
    AqDarkModeSwitch.setDocumentTheme(defaultTheme)
    switch (defaultTheme) {
      case 'auto': {
        this.setIcon('brightness_medium')
        break
      }
      case 'dark': {
        this.setIcon('dark_mode')
        break
      }
      case 'light': {
        this.setIcon('light_mode')
        break
      }
    }
  }

  setIcon(content: string) {
    try {
      this.#icon.textContent = content
    } catch (_) {}
  }

  switchTheme() {
    switch (this.#icon.textContent) {
      case 'brightness_medium': {
        AqDarkModeSwitch.setDocumentTheme('dark')
        this.setIcon('dark_mode')
        this.currentTheme = 'dark'
        window.localStorage.setItem(AqDarkModeSwitch.localStorageKey, 'dark')
        break
      }
      case 'dark_mode': {
        AqDarkModeSwitch.setDocumentTheme('light')
        this.setIcon('light_mode')
        this.currentTheme = 'light'
        window.localStorage.setItem(AqDarkModeSwitch.localStorageKey, 'light')
        break
      }
      case 'light_mode': {
        AqDarkModeSwitch.setDocumentTheme('auto')
        this.setIcon('brightness_medium')
        this.currentTheme = 'auto'
        window.localStorage.setItem(AqDarkModeSwitch.localStorageKey, 'auto')
        break
      }
    }
  }
}

customElements.define('aq-darkmode-switch', AqDarkModeSwitch)

declare global {
  interface HTMLElementTagNameMap {
    'aq-darkmode-switch': AqDarkModeSwitch
  }
}
