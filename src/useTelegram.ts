import { useEffect, useRef, useState } from 'react'

type TelegramEvent =
  | 'fullscreenChanged' | 'fullscreenFailed'
  | 'safeAreaChanged' | 'contentSafeAreaChanged'
  | 'activated' | 'deactivated'

type TelegramApp = {
  platform: string
  ready(): void
  expand(): void
  setHeaderColor(color: string): void
  setBackgroundColor(color: string): void
  setBottomBarColor?(color: string): void
  isVersionAtLeast(version: string): boolean
  onEvent(event: TelegramEvent, handler: () => void): void
  offEvent(event: TelegramEvent, handler: () => void): void
  isFullscreen?: boolean
  isActive?: boolean
  requestFullscreen?(): void
  exitFullscreen?(): void
  HapticFeedback?: { selectionChanged(): void }
}

declare global {
  interface Window { Telegram?: { WebApp?: TelegramApp } }
}

export function useTelegram() {
  const app = useRef<TelegramApp | null>(null)
  const [active, setActive] = useState(true)
  const [expanded, setExpanded] = useState(false)
  const [nativeFullscreen, setNativeFullscreen] = useState(false)
  const [inTelegram, setInTelegram] = useState(false)
  const [fullscreenFailed, setFullscreenFailed] = useState(false)

  useEffect(() => {
    const sdk = document.getElementById('telegram-sdk')
    const root = document.documentElement
    let dispose: (() => void) | undefined
    const connect = () => {
      const webApp = window.Telegram?.WebApp
      if (!webApp?.platform || webApp.platform === 'unknown' || app.current) return
      app.current = webApp
      root.setAttribute('data-telegram', '')
      setInTelegram(true)
      const supported = webApp.isVersionAtLeast('8.0') && !!webApp.requestFullscreen
      setNativeFullscreen(supported)
      const syncFullscreen = () => {
        setExpanded(!!webApp.isFullscreen)
        root.toggleAttribute('data-tg-fullscreen', !!webApp.isFullscreen)
        setFullscreenFailed(false)
      }
      const syncActivity = () => setActive(webApp.isActive !== false)
      const onFailure = () => setFullscreenFailed(!webApp.isFullscreen)
      webApp.onEvent('fullscreenChanged', syncFullscreen)
      webApp.onEvent('fullscreenFailed', onFailure)
      webApp.onEvent('activated', syncActivity)
      webApp.onEvent('deactivated', syncActivity)
      syncFullscreen()
      syncActivity()
      if (webApp.isVersionAtLeast('6.1')) {
        webApp.setHeaderColor('#000000')
        webApp.setBackgroundColor('#000000')
      }
      if (webApp.isVersionAtLeast('7.10')) webApp.setBottomBarColor?.('#000000')
      webApp.ready()
      webApp.expand()
      if (supported && !webApp.isFullscreen) webApp.requestFullscreen?.()
      dispose = () => {
        webApp.offEvent('fullscreenChanged', syncFullscreen)
        webApp.offEvent('fullscreenFailed', onFailure)
        webApp.offEvent('activated', syncActivity)
        webApp.offEvent('deactivated', syncActivity)
        root.removeAttribute('data-telegram')
        root.removeAttribute('data-tg-fullscreen')
        app.current = null
      }
    }
    const syncBrowser = () => {
      if (!app.current) setExpanded(!!document.fullscreenElement)
    }
    connect()
    sdk?.addEventListener('load', connect)
    document.addEventListener('fullscreenchange', syncBrowser)
    return () => {
      sdk?.removeEventListener('load', connect)
      document.removeEventListener('fullscreenchange', syncBrowser)
      dispose?.()
    }
  }, [])

  async function toggleFullscreen() {
    const webApp = app.current
    if (webApp && nativeFullscreen) {
      if (webApp.isFullscreen) webApp.exitFullscreen?.()
      else webApp.requestFullscreen?.()
      return
    }
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      setFullscreenFailed(true)
    }
  }

  return {
    active, expanded, fullscreenFailed, inTelegram, toggleFullscreen,
    canFullscreen: inTelegram ? nativeFullscreen : !!document.fullscreenEnabled,
    haptic: () => {
      if (app.current?.isVersionAtLeast('6.1')) app.current.HapticFeedback?.selectionChanged()
    },
  }
}
