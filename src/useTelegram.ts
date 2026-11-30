import { useEffect, useState } from 'react'

type TelegramEvent = 'fullscreenChanged' | 'activated' | 'deactivated'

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
}

declare global {
  interface Window { Telegram?: { WebApp?: TelegramApp } }
}

export function useTelegram() {
  const [active, setActive] = useState(() => window.Telegram?.WebApp?.isActive !== false)

  useEffect(() => {
    const sdk = document.getElementById('telegram-sdk')
    const root = document.documentElement
    let dispose: (() => void) | undefined
    const connect = () => {
      const webApp = window.Telegram?.WebApp
      if (!webApp?.platform || webApp.platform === 'unknown' || dispose) return
      root.setAttribute('data-telegram', '')
      const syncFullscreen = () => root.toggleAttribute('data-tg-fullscreen', !!webApp.isFullscreen)
      const syncActivity = () => setActive(webApp.isActive !== false)
      webApp.onEvent('fullscreenChanged', syncFullscreen)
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
      if (webApp.isVersionAtLeast('8.0') && !webApp.isFullscreen) webApp.requestFullscreen?.()
      dispose = () => {
        webApp.offEvent('fullscreenChanged', syncFullscreen)
        webApp.offEvent('activated', syncActivity)
        webApp.offEvent('deactivated', syncActivity)
        root.removeAttribute('data-telegram')
        root.removeAttribute('data-tg-fullscreen')
      }
    }
    connect()
    sdk?.addEventListener('load', connect)
    return () => {
      sdk?.removeEventListener('load', connect)
      dispose?.()
    }
  }, [])

  return active
}
