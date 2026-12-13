import { html, css } from 'lit'
import { Task } from '@lit/task'
import { parseBlob } from 'music-metadata'
import { createLocalizer, type LanguageMap } from '../utils/localize.js'
import './slider.js'
import './icon.js'
import './tooltip.js'
import { AqSliderElement } from './slider.js'
import { AqTooltipElement } from './tooltip.js'
import { AquamarineElement } from './aquamarine-element.js'

interface ParseMetaDataResult {
  title: string
  author: string
}

const cachedFiles = new WeakMap<File, ParseMetaDataResult>()

export class AqAudioElement extends AquamarineElement {
  static get properties() {
    return {
      src: { type: String },
      thumbnail: { type: String },
      loop: { type: Boolean },
      name: { type: String },
      sub: { type: String },
      layout: { type: String },
      downloadable: { type: Boolean },
      playlist: { state: true },
      _currentTime: { state: true },
      _duration: { state: true },
      _playing: { state: true },
      _volume: { state: true },
    }
  }

  static get styles() {
    return css`
      :host {
        display: flex;
        background-color: var(--background-color);
        max-height: min-content;
        box-shadow: var(--general-shadow);
        margin: 0.5rem;
        align-items: stretch;
        flex-direction: column;
      }
      :host([layout='vertical']) {
        max-width: min-content;
      }

      :host {
        --cover-size: 6rem;
        --button-size: 2rem;
        --progress-height: 1rem;
      }

      ::selection {
        background-color: var(--selection-background);
        color: inherit;
      }

      .player {
        display: flex;
      }
      :host([layout='horizontal']) .player {
        flex-direction: row;
      }
      :host([layout='vertical']) .player {
        flex-direction: column;
        width: max-content;
        max-width: 100%;
      }

      .image-container {
        flex-shrink: 0;
        /* height: var(--cover-size); */
        height: 100%;
        aspect-ratio: 1 / 1;
        max-height: 30rem;
        width: var(--cover-size);
      }
      :host([layout='vertical']) .image-container {
        display: flex;
        justify-content: center;
        height: unset;
        width: 100%;
        max-width: 100%;
      }

      .image-container img {
        width: 100%;
        height: 100%;
      }
      :host([layout='vertical']) .image-container img {
        width: unset;
      }

      .controls {
        display: flex;
        flex-direction: column;
        /* grid-template-rows: auto var(--progress-height) auto; */
        width: 100%;
      }

      .sub,
      .playlist-item-author {
        font-size: small;
      }

      .title {
        padding: 0.2em;
        display: flex;
        gap: 1em;
        justify-content: space-between;
      }
      :host([layout='vertical']) .title {
        flex-direction: column;
        justify-content: start;
        gap: 0.2rem;
      }

      .info {
        padding-inline: 0.2rem;
      }

      .progress-container {
        height: var(--progress-height);
        background-color: var(--background-color-dk);
        cursor: pointer;
        position: relative;
      }

      .progress-container:is(:hover, :focus) .progress {
        filter: brightness(110%);
      }

      .progress {
        position: absolute;
        left: 0;
        top: 0;
        height: 100%;
        background-color: var(--accent-color);
        transition:
          filter 0.2s,
          width 0.2s;
      }

      .progress[holding] {
        transition: filter 0.2s;
      }

      .time {
        display: flex;
        justify-content: center;
        align-items: center;
        padding-inline: 0.2em;
      }
      :host([layout='vertical']) .time {
        display: block;
      }

      .buttons {
        display: flex;
        flex-wrap: wrap;
      }

      .playlist {
        display: flex;
        flex-direction: column;
        max-width: 100%;
        overflow-y: auto;
        max-height: 10rem;
      }

      .playlist-item {
        display: flex;
        flex-direction: column;
        gap: 0.1rem;
        text-align: left;
        font-size: inherit;
        padding: 0.2em;
        padding-inline: 0.4rem;
        background-color: transparent;
        border-top: 0.1rem solid var(--border-color);
        cursor: pointer;
      }

      .playlist-item:first-of-type {
        border-top: none;
      }

      button:not(.playlist-item) {
        height: var(--button-size);
        width: var(--button-size);
      }

      aq-slider {
        padding-inline: 0.4em;
        width: 6em;
      }

      aq-icon {
        --icon-font-size: 1rem;
      }

      select {
        padding-block: 0;
        width: 5rem;
      }

      label.playback-rate {
        display: flex;
        align-items: center;
        margin-inline-end: 0.2rem;
        gap: 0.2rem;
      }
    `
  }

  static lang: LanguageMap = {
    default: {
      play: 'Play',
      pause: 'Pause',
      stop: 'Stop',
      volume: 'Volume',
      mute: 'Mute',
      unmute: 'Unmute',
      playback: 'Playback Speed',
      download: 'Download',
      rewind: 'Rewind',
      forward: 'Forward',
    },
    'zh-cn': {
      play: '播放',
      pause: '暂停',
      stop: '停止',
      volume: '音量',
      mute: '静音',
      unmute: '取消静音',
      playback: '播放速度',
      download: '下载',
      rewind: '快退',
      forward: '快进',
    },
  }

  static async parseMetaData(file: File): Promise<ParseMetaDataResult> {
    if (cachedFiles.has(file)) {
      return cachedFiles.get(file) as ParseMetaDataResult
    }
    const metadata = await parseBlob(file)
    const result = {
      title: metadata.common?.title ?? file.name,
      author: metadata.common?.artists?.join(', ') ?? '',
    }
    cachedFiles.set(file, result)
    return result
  }

  #localize = createLocalizer(AqAudioElement.lang)

  constructor() {
    super()
    this.downloadable = true
    this.name = ''
    this.src = ''
    this.loop = false
    this.metadata = null
    this.layout = 'horizontal'
    this.playlist = []
  }

  declare downloadable: boolean
  declare name: string
  declare src: string
  declare loop: boolean
  declare metadata: any
  declare layout: 'horizontal' | 'vertical'
  declare playlist: File[]
  sub = ''
  thumbnail = ''
  _currentTime = 0
  _duration = 0
  _volume = 100
  _playing = false

  connectedCallback() {
    super.connectedCallback()
    this.setAttribute('layout', 'horizontal')
  }

  disconnectedCallback() {
    super.disconnectedCallback()
    URL.revokeObjectURL(this.#currentBlobUrl as string)
    URL.revokeObjectURL(this.#coverArtBlobUrl as string)
  }

  #renderPlaylist = new Task(this, {
    /**
     *
     * @param {[File[]]} param0
     * @returns
     */
    task: async ([files]) => {
      const promises = files.map((file) => AqAudioElement.parseMetaData(file))
      return Promise.allSettled(promises).then((results) =>
        results.map((result, i) =>
          result.status === 'fulfilled'
            ? { file: files[i], ...result.value }
            : { file: files[i], title: '[Error loading file]', author: '' },
        ),
      )
    },
    args: () => [this.playlist],
  })

  render() {
    return html`
      <audio
        src="${this.src}"
        ?loop="${this.loop}"
        @timeupdate=${() => {
          this.#trackProgress()
          this.dispatchEvent(new CustomEvent('timeupdate'))
        }}
        @durationchange=${() => {
          this.#trackProgress()
          this.dispatchEvent(new CustomEvent('durationchange'))
        }}
        @ended=${() => {
          this.#audioEnded()
          this.dispatchEvent(new CustomEvent('ended'))
        }}
      ></audio>
      <div class="player">
        ${this.thumbnail
          ? html`<div class="image-container">
              <img src="${this.thumbnail}" alt="thumbnail" />
            </div>`
          : ''}
        <div class="controls">
          <div class="title">
            <div class="info">
              <div class="name">${this.name}</div>
              <div class="sub">${this.sub}</div>
            </div>
            <div class="time">
              ${this.#formatTime(this._currentTime)}/${this.#formatTime(
                this._duration,
              )}
            </div>
          </div>
          <div
            class="progress-container"
            role="progressbar"
            aria-valuenow="0"
            aria-valuemin="0"
            aria-valuemax="100"
            tabindex="0"
            @keydown=${this.#progressKeyDown}
            @click=${this.#progressClick}
            @mousedown=${this.#progressMousedown}
            @mousemove=${this.#progressMousemove}
            @mouseup=${this.#progressMouseup}
            @mouseleave=${this.#progressMouseup}
          >
            <div class="progress"></div>
          </div>
          <div class="buttons">
            <aq-tooltip placement="bottom" class="play-container">
              <button @click=${this.togglePlay}>
                <aq-icon
                  name=${this._playing ? 'pause' : 'play_arrow'}
                ></aq-icon>
              </button>
              <div slot="tooltip">${this.#localize('play')}</div>
            </aq-tooltip>
            <aq-tooltip placement="bottom" class="play-container">
              <button @click=${this.stop}>
                <aq-icon name="stop_circle"></aq-icon>
              </button>
              <div slot="tooltip">${this.#localize('stop')}</div>
            </aq-tooltip>
            <aq-tooltip placement="bottom">
              <button @click=${() => this.timelapse(-5)}>
                <aq-icon name="fast_rewind"></aq-icon>
              </button>
              <div slot="tooltip">${this.#localize('rewind')}</div>
            </aq-tooltip>
            <aq-tooltip placement="bottom">
              <button @click=${() => this.timelapse(5)}>
                <aq-icon name="fast_forward"></aq-icon>
              </button>
              <div slot="tooltip">${this.#localize('forward')}</div>
            </aq-tooltip>
            <aq-tooltip placement="bottom" class="volume-container">
              <button class="volume" @click=${this.toggleMute}>
                <aq-icon
                  name=${this._volume == 0 ? 'volume_off' : 'volume_up'}
                ></aq-icon>
              </button>
              <div slot="tooltip">${this.#localize('mute')}</div>
            </aq-tooltip>
            <aq-slider
              value="100"
              @input=${(e: Event) => this.setVolume((e.target as AqSliderElement).value / 100)}
            ></aq-slider>
            <label class="playback-rate">
              <aq-icon name="speed"></aq-icon>${this.#localize('playback')}
              <select
                @change=${(e: Event) => (this.playbackRate = Number((e.target as HTMLSelectElement).value))}
              >
                <option value="0.5">0.5x</option>
                <option value="0.75">0.75x</option>
                <option value="1" selected>1x</option>
                <option value="1.25">1.25x</option>
                <option value="1.5">1.5x</option>
                <option value="2">2x</option>
              </select>
            </label>
            <aq-tooltip placement="bottom">
              <button @click=${this.downloadAudio}>
                <aq-icon name="download"></aq-icon>
              </button>
              <div slot="tooltip">${this.#localize('download')}</div>
            </aq-tooltip>
          </div>
        </div>
      </div>
      <div class="playlist">
        <slot name="playlist">
          ${this.#renderPlaylist.render({
            pending: () => html`<div>Loading...</div>`,
            complete: (datas) => {
              return datas.map(
                (data) => html`
                  <button
                    class="playlist-item"
                    @click=${async () => {
                      await this.loadFile(data.file)
                      this.play()
                    }}
                  >
                    <div class="playlist-item-name">${data.title}</div>
                    <div class="playlist-item-author">${data.author}</div>
                  </button>
                `,
              )
            },
            error: (e) => html`<div>Error loading playlist: ${e}</div>`,
          })}
        </slot>
      </div>
    `
  }

  get #audioElement(): HTMLAudioElement {
    return this.renderRoot.querySelector('audio') as HTMLAudioElement
  }
  get #volumeButton(): HTMLButtonElement {
    return this.renderRoot.querySelector('button.volume') as HTMLButtonElement
  }
  get #volumeSlider(): AqSliderElement {
    return this.renderRoot.querySelector('aq-slider') as AqSliderElement
  }
  get #volumeButtonTooltip() {
    const tooltip = this.renderRoot.querySelector('.volume-container') as AqTooltipElement
    return tooltip.tooltipContent as HTMLElement
  }
  get #playButtonTooltip() {
    const tooltip = this.renderRoot.querySelector('.play-container') as AqTooltipElement
    return tooltip.tooltipContent as HTMLElement
  }
  get #progressContainer(): HTMLDivElement {
    return this.renderRoot.querySelector('.progress-container') as HTMLDivElement
  }
  get #progressBar(): HTMLDivElement {
    return this.renderRoot.querySelector('.progress') as HTMLDivElement
  }
  get audio() {
    return this.#audioElement
  }

  get volume() {
    return this.#audioElement?.volume
  }
  set volume(value) {
    this.#audioElement.volume = value
  }

  get duration() {
    return isNaN(this.#audioElement?.duration ?? 0)
      ? 0
      : this.#audioElement.duration
  }

  get currentTime() {
    return isNaN(this.#audioElement?.currentTime ?? 0)
      ? 0
      : this.#audioElement.currentTime
  }
  set currentTime(value) {
    this.#audioElement.currentTime = value
  }

  get paused() {
    return this.#audioElement?.paused
  }

  get ended() {
    return this.#audioElement?.ended
  }

  get playbackRate() {
    return this.#audioElement?.playbackRate
  }
  set playbackRate(value) {
    this.#audioElement.playbackRate = value
  }

  #mouseDown = false
  #currentBlobUrl: string | undefined = undefined
  #coverArtBlobUrl: string | undefined = undefined

  #formatTime(time: number) {
    time = time ?? 0
    const hours = Math.floor(time / 3600)
    const minutes = Math.floor(time / 60)
    const seconds = Math.floor(time % 60)
    if (time >= 3600) {
      return `${hours.toString()}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`
    } else {
      return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`
    }
  }

  #trackProgress() {
    const progress = (this.currentTime / this.duration) * 100
    const bar = this.renderRoot.querySelector('.progress') as HTMLElement
    bar.style.width = `${progress}%`
    this._currentTime = this.currentTime
    this._duration = this.duration
    this.#progressContainer.ariaValueNow = progress.toFixed(1)
  }

  play() {
    if (this.src) this.#audioElement.play()
    if (this.paused == false) {
      this._playing = true
      this.#playButtonTooltip.innerText = this.#localize('pause')
    }
    this.dispatchEvent(new CustomEvent('play'))
  }

  pause() {
    this.#audioElement.pause()
    if (this.paused == true) {
      this._playing = false
      this.#playButtonTooltip.innerText = this.#localize('play')
    }
  }

  stop() {
    this.#audioElement.pause()
    this.#audioElement.currentTime = 0
    this._playing = false
    this.#playButtonTooltip.innerText = this.#localize('play')
  }

  togglePlay() {
    if (this.paused) {
      this.play()
    } else {
      this.pause()
    }
  }

  toggleMute() {
    if (this.volume === 0) {
      this.setVolume(1)
      this.#volumeButtonTooltip.innerText = this.#localize('mute')
    } else {
      this.setVolume(0)
      this.#volumeButtonTooltip.innerText = this.#localize('unmute')
    }
  }

  timelapse(seconds: number) {
    this.#audioElement.currentTime += seconds
  }

  setVolume(volume: number) {
    this.#volumeSlider.value = volume * 100
    this.#audioElement.volume = volume
    this._volume = volume
  }

  #audioEnded() {
    if (this.loop) {
      this.currentTime = 0
      this.play()
    } else {
      this.pause()
    }
  }

  #progressKeyDown(e: KeyboardEvent) {
    if (e.key === 'ArrowRight') {
      this.timelapse(5)
    }
    if (e.key === 'ArrowLeft') {
      this.timelapse(-5)
    }
    if (e.key === 'ArrowUp') {
      this.volume = this.volume + 0.1
    }
    if (e.key === 'ArrowDown') {
      this.volume = this.volume - 0.1
    }
  }

  #getProgressPercentage(e: MouseEvent) {
    let rect = this.#progressContainer.getBoundingClientRect()
    let startX = rect.left
    let endX = rect.right
    let length = endX - startX
    let cursorX = e.clientX - startX
    let percentage = cursorX / length
    return percentage
  }

  #progressClick(e: MouseEvent) {
    // if not left click, ignore
    if (e.button != 0) return
    let percentage = this.#getProgressPercentage(e)
    this.currentTime = this.duration * percentage
    this.#progressContainer.ariaValueNow = (percentage * 100).toFixed(1)
  }

  #progressMousedown(e: MouseEvent) {
    this.#mouseDown = true
    this.#progressClick(e)
    this.#progressBar.setAttribute('holding', '')
  }

  #progressMousemove(e: MouseEvent) {
    if (this.#mouseDown) {
      this.#progressClick(e)
    }
  }

  #progressMouseup() {
    this.#mouseDown = false
    this.#progressBar.removeAttribute('holding')
  }

  downloadAudio() {
    if (this.src == undefined) return
    let link = document.createElement('a')
    link.href = this.src
    link.download = this.name
    link.click()
  }

  addToPlaylist(file: File) {
    this.playlist = [...this.playlist, file]
  }

  removeFromPlaylist(file: File) {
    this.playlist = this.playlist.filter((f) => f !== file)
  }

  /**
   * Directly set audio source from a File object and parse metadata from it.
   */
  async loadFile(file: File) {
    if (file instanceof Blob == false) return
    URL.revokeObjectURL(this.#currentBlobUrl as string)
    URL.revokeObjectURL(this.#coverArtBlobUrl as string)
    let url = URL.createObjectURL(file)
    let coverUrl = undefined
    this.src = url
    this.#currentBlobUrl = url

    const metadata = await parseBlob(file)
    const artisits = metadata.common?.artists?.join(', ') ?? ''
    const title = metadata.common?.title ?? file.name
    const album = metadata.common?.album ?? ''
    const picture = metadata.common?.picture?.[0]
    this.metadata = metadata

    this.name = title
    this.sub = (artisits + album).length > 0 ? `\n${artisits} | ${album}` : ''
    if (picture) {
      const pictureData = picture.data as Uint8Array<ArrayBuffer>
      const blob = new Blob([pictureData], { type: picture.format })
      coverUrl = URL.createObjectURL(blob)
      this.thumbnail = coverUrl
      this.#coverArtBlobUrl = coverUrl
    }

    if (this._playing) {
      this.stop()
    }
  }
}

customElements.define('aq-audio', AqAudioElement)

declare global {
  interface HTMLElementTagNameMap {
    'aq-audio': AqAudioElement
  }
}
