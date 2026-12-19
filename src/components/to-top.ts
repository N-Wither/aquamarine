import { createLocalizer, LanguageMap } from '../utils/localize.js'
import { AqToolbarItemElement, toolbarItemStyle } from './toolbar.js'
import { html, css, PropertyDeclarations } from 'lit'

export class AqToTopElement extends AqToolbarItemElement {
  static styles = [
    toolbarItemStyle,
    css`
      :host {
        --progress-bar-color: var(--generic-accent-color);
      }
      [part='progress'] {
        --prog: 0%;
        background-color: var(--progress-bar-color);
        height: 0.2rem;
        position: absolute;
        inset-block-end: 0;
        inset-inline-start: 0;
        width: var(--prog);
      }
    `,
  ]
  declare watch: string
  declare scrolltarget: string

  static lang: LanguageMap = {
    default: { 'to-top': 'Back to Top' },
    'zh-cn': { 'to-top': '回到顶部' }
  }

  #localize = createLocalizer(AqToTopElement.lang, 'document')

  override render() {
    return html`
      <aq-tooltip placement="left">
        <button
          part="button"
          @click=${this.#scrollToTop}
          aria-label="Back to Top"
        >
          <div part="icon">vertical_align_top</div>
          <div
            part="progress"
            role="progressbar"
            aria-valuemin="0"
            aria-valuemax="100"
            aria-valuenow="0"
            aria-label="Page Reading Progress"
          ></div>
        </button>
        <div slot="tooltip">${this.#localize('to-top')}</div>
      </aq-tooltip>
    `
  }

  static properties: PropertyDeclarations = {
    watch: {type: String},
    scrollTarget: {type: String}
  }

  scrollTrackingTarget: Window | Element = window

  constructor() {
    super()
    this.watch = '.page-content'
    this.scrolltarget = ''
  }

  target: Element | undefined
  #observer = new IntersectionObserver((entries) => {
    const entry = entries[0]
    if(entry.intersectionRatio <= 0){
      this.show()
    }
    else {
      this.hide()
    }
  })
  get #progressBar(): HTMLDivElement {
    return this.renderRoot.querySelector('[part=progress]') as HTMLDivElement
  }
  get #button(): HTMLButtonElement {
    return this.renderRoot.querySelector('button') as HTMLButtonElement
  }

  connectedCallback(): void {
    super.connectedCallback()
    if (this.watch == '') return
    this.hide()
    this.target = document.querySelector(this.watch) ?? undefined
    const observed = this.scrolltarget === '' ? document.querySelector('h1') : this.target
    if (!observed) return
    this.#observer.observe(observed)
    window.addEventListener('scroll', this.#trackScroll)
  }

  disconnectedCallback(): void {
    super.disconnectedCallback()
    window.removeEventListener('scroll', this.#trackScroll)
    this.#observer.disconnect()
  }

  #scrollToTop() {
    window?.scrollTo(0, 0)
    this.#button.blur()
  }

  #trackScroll = () => {
    if (this.#progressBar == undefined) return
    if (this.scrollTrackingTarget == undefined) return
    let value = 0
    if (this.scrollTrackingTarget instanceof Window) {
      value = window.scrollY / (document.documentElement.scrollHeight - window.innerHeight) * 100
    } else {
      const scrollableHeight = this.scrollTrackingTarget.scrollHeight - this.scrollTrackingTarget.clientHeight
      if (scrollableHeight < 0) value = 0
      else value = Math.min((this.scrollTrackingTarget.scrollTop / scrollableHeight) * 100, 100)
    }
    if (isNaN(value)) value = 0
    this.#progressBar.ariaValueNow = value.toFixed(0)
    this.#progressBar.style.setProperty('--prog', `${value.toFixed(0)}%`)
  }
}

customElements.define('aq-to-top', AqToTopElement)

declare global {
  interface HTMLElementTagNameMap {
    'aq-to-top': AqToTopElement
  }
}
