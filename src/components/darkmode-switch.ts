import { html } from 'lit'
import { AqToolbarItemElement } from './toolbar.js'

type Theme = 'auto' | 'dark' | 'light'

export class AqDarkModeSwitch extends AqToolbarItemElement {
  static localStorageKey = 'page-theme'
  static darkThemeClassName = 'theme-dark'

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

  override render() {
    return html`
      <button part="button" @click=${this.switchTheme}>
        <div part="icon" translate="no">brightness_medium</div>
      </button>
    `
  }

  get #icon(): HTMLDivElement {
    const queryString = '[part=icon]'
    return this.renderRoot.querySelector(queryString) as HTMLDivElement
  }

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
        window.localStorage.setItem(AqDarkModeSwitch.localStorageKey, 'dark')
        break
      }
      case 'dark_mode': {
        AqDarkModeSwitch.setDocumentTheme('light')
        this.setIcon('light_mode')
        window.localStorage.setItem(AqDarkModeSwitch.localStorageKey, 'light')
        break
      }
      case 'light_mode': {
        AqDarkModeSwitch.setDocumentTheme('auto')
        this.setIcon('brightness_medium')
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
