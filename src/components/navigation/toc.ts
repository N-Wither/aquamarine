import { AquamarineElement } from '../aquamarine-element.js'
import { html, css } from 'lit'

function makeEntry(
  depth: number,
  content: string,
  href: string,
): AqTocEntryElement {
  const entry = document.createElement('aq-toc-entry') as AqTocEntryElement
  entry.setAttribute('depth', Math.min(depth, 4).toString())
  entry.href = '#' + href
  entry.append(new Text(content))
  return entry
}

function getId(el: HTMLElement, index: number): string {
  return el.id == '' ? `heading-${index}` : el.id
}

export class AqTocElement extends AquamarineElement {
  static styles = css`
    :host {
      --background-color: var(--element-background-color);
    }

    :host {
      display: block;
      background-color: var(--background-color);
      padding: 0.5rem;
      box-shadow: var(--generic-box-shadow);
    }

    slot[name='title'] {
      display: block;
      font-weight: bold;
      font-size: 1.25rem;
      margin-block-end: 1rem;
    }
  `

  static properties = {
    detecttarget: {type: String}
  }

  /** The target element to detect headings in */
  declare detecttarget: string

  constructor() {
    super()
    this.detecttarget = ''
  }

  #observer = new IntersectionObserver((entries) => {
    const tocEntries = Array.from(this.children).filter((e) => e instanceof AqTocEntryElement)
    entries.forEach((entry) => {
      const targetEntry = tocEntries.find((e) => e.href == '#' + entry.target.id)
      if (entry.intersectionRatio > 0) {
        targetEntry?.setAttribute('active', '')
      } else {
        if ('#' + entry.target.id == tocEntries[tocEntries.length - 1].href) {
          if (entry.boundingClientRect.top < 0) {
            targetEntry?.setAttribute('active', '')
          } else {
            targetEntry?.removeAttribute('active')
          }
        } else {
          targetEntry?.removeAttribute('active')
        }
      }
    })
  })

  override render() {
    return html`
      <nav>
        <slot name="title">Table of Contents</slot>
        <slot></slot>
      </nav>
    `
  }

  connectedCallback() {
    super.connectedCallback()
    this.role = 'doc-toc'
    const target = this.detecttarget == '' ? document.documentElement : this.ownerDocument.querySelector(this.detecttarget)
    if (target == null) {
      console.warn(`Element not found: ${this.detecttarget}`)
      return
    }
    const headings = target.querySelectorAll(
      'h1, h2, h3, h4, h5, h6',
    ) as NodeListOf<HTMLHeadingElement>
    headings.forEach((heading, i) => {
      if (heading.id == '') {
        heading.id = getId(heading, i + 1)
      }
      this.appendChild(
        makeEntry(
          Number(heading.tagName.slice(1)),
          heading.textContent,
          getId(heading, i + 1),
        ),
      )
      this.#observer.observe(heading)
    })
  }
}

export class AqTocEntryElement extends AquamarineElement {
  static styles = css`
    :host {
      --border-width: var(--border-width-normal);
      --border-inactive-color: var(--generic-border-color);
      --border-active-color: var(--generic-accent-color);
      --hover-background-color: var(--element-hover-background-color);
      --basic-padding: 0.25rem;
      --padding-multiplier: 1;
    }
    :host([depth='2']) {
      --padding-multiplier: 2;
    }
    :host([depth='3']) {
      --padding-multiplier: 3;
    }
    :host([depth='4']) {
      --padding-multiplier: 4;
    }
    :host {
      display: block;
      border-inline-start: var(--border-width) solid
        var(--border-inactive-color);
      transition: var(--transition-time-fast);
    }
    :host([active]) {
      border-color: var(--border-active-color);
    }

    :host(:is(:hover, :focus-within)) {
      background-color: var(--hover-background-color);
      border-color: var(--border-active-color);
    }

    a[part=link] {
      display: block;
      text-decoration: none;
      color: var(--generic-text-color);
      padding: var(--basic-padding);
      padding-inline-start: calc(var(--basic-padding) * var(--padding-multiplier));
    }
  `

  static properties = {
    href: {type: String}
  }

  declare href: string

  constructor() {
    super()
    this.href = ''
  }

  override render() {
    return html` <a href=${this.href} part="link"><slot></slot></a> `
  }
}

customElements.define('aq-toc', AqTocElement)
customElements.define('aq-toc-entry', AqTocEntryElement)
