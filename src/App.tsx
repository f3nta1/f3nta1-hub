import { ParticleAnimation } from './ParticleAnimation'
import { intro } from './particles/config'
import { useTelegram } from './useTelegram'

export default function App() {
  const active = useTelegram()

  return (
    <main className="hero">
      <ParticleAnimation active={active} />
      <h1 className="hero-title">{intro.brand}</h1>
      {intro.caption && <p className="hero-caption">{intro.caption}</p>}
    </main>
  )
}
