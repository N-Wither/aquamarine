import { css, html } from 'lit'
import { AquamarineElement } from './aquamarine-element.js'
import './icon.js'

export interface AqNavLink {
  icon: string
  name: string
  url: string
}

export class AqNavElement extends AquamarineElement {
  static links: Readonly<Record<string, AqNavLink>> = {
    home: { icon: 'home', name: 'Home', url: '/' },
  }

  static styles = css`
    :host {
      --nav-link-gap: 0.5rem;
      --nav-link-padding: 0.5rem;

      display: flex;
    }

    nav {
      display: flex;
    }

    @media (orientation: portrait) {
      :host {
        flex: 1;
        align-items: center;
      }

      nav {
        flex: 1;
        flex-direction: column;
      }
    }

    a {
      display: flex;
      align-items: center;
      gap: var(--nav-link-gap);
      padding: var(--nav-link-padding);
      color: inherit;
      text-decoration: none;
      transition: var(--transition-time-fast);
    }

    a:is(:hover, :focus-visible) {
      background-color: var(--element-hover-background-color);
    }

    a:active {
      box-shadow: inset var(--generic-box-shadow-inset);
    }

    aq-icon {
      font-size: 1.2rem;
    }
  `

  override render() {
    const { links } = this.constructor as typeof AqNavElement

    return html`
      <nav>
        ${Object.values(links).map(({ icon, name, url }) => html`
          <a href=${url}>
            <aq-icon name=${icon} aria-hidden="true"></aq-icon>
            ${name}
          </a>
        `)}
      </nav>
    `
  }
}

customElements.define('aq-nav', AqNavElement)

declare global {
  interface HTMLElementTagNameMap {
    'aq-nav': AqNavElement
  }
}
