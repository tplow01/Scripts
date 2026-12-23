import { beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * A minimal stand-in for HTMLAudioElement. jsdom's own <audio> stubs throw on
 * `.play()` (playback isn't implemented), so real Audio can't be used here —
 * this fake just tracks the state lib/music.ts touches.
 */
class FakeAudio {
  src: string
  loop = false
  preload = ''
  volume = 0
  currentTime = 0
  paused = true

  constructor(src: string) {
    this.src = src
    instances.push(this)
  }
  play() {
    this.paused = false
    return Promise.resolve()
  }
  pause() {
    this.paused = true
  }
}

let instances: FakeAudio[] = []

beforeEach(() => {
  vi.resetModules()
  instances = []
  vi.stubGlobal('Audio', FakeAudio)
  // The fade animation isn't under test here — a no-op RAF just stops it
  // from ever completing, which is fine since nothing below asserts on volume.
  vi.stubGlobal('requestAnimationFrame', () => 0)
})

describe('music', () => {
  it('seeks the grime track to the 20s drop before it starts playing', async () => {
    const { music } = await import('@/lib/music')
    music.start()
    music.setTrack('grime')

    const grime = instances.find((a) => a.src.includes('grime'))
    expect(grime).toBeDefined()
    // Set synchronously, before play() is even called.
    expect(grime!.currentTime).toBe(20)

    await Promise.resolve() // flush play().then(...)
    expect(grime!.paused).toBe(false)
  })

  it('leaves the lofi track untouched when switching back to it', async () => {
    const { music } = await import('@/lib/music')
    music.start()
    music.setTrack('grime')
    await Promise.resolve()

    music.setTrack('lofi')
    const lofi = instances.find((a) => a.src.includes('nujabes'))
    expect(lofi).toBeDefined()
    expect(lofi!.currentTime).toBe(0)
  })

  it('does not reseek grime on a no-op setTrack call', async () => {
    const { music } = await import('@/lib/music')
    music.start()
    music.setTrack('grime')
    const grime = instances.find((a) => a.src.includes('grime'))!
    grime.currentTime = 45 // pretend playback has moved on

    music.setTrack('grime') // already current — must be a no-op
    expect(grime.currentTime).toBe(45)
  })

  describe('screen lock / backgrounding', () => {
    const setHidden = (hidden: boolean) => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden })
      document.dispatchEvent(new Event('visibilitychange'))
    }

    it('pauses immediately when the page is hidden, without waiting on a fade', async () => {
      const { music } = await import('@/lib/music')
      music.start()
      await Promise.resolve()
      const lofi = instances.find((a) => a.src.includes('nujabes'))!
      expect(lofi.paused).toBe(false)

      // rAF is a no-op here, like in a locked page: a fade-out would never finish.
      setHidden(true)
      expect(lofi.paused).toBe(true)
      expect(lofi.volume).toBe(0)
    })

    it('resumes when the page is shown again, and stays off if it was never playing', async () => {
      const { music } = await import('@/lib/music')
      music.start()
      await Promise.resolve()
      const lofi = instances.find((a) => a.src.includes('nujabes'))!

      setHidden(true)
      setHidden(false)
      await Promise.resolve()
      expect(lofi.paused).toBe(false)

      music.stop(true) // player left the game world
      setHidden(true)
      setHidden(false)
      await Promise.resolve()
      expect(lofi.paused).toBe(true)
    })

    it('does not resume a track the player muted', async () => {
      const { music } = await import('@/lib/music')
      music.start()
      await Promise.resolve()
      const lofi = instances.find((a) => a.src.includes('nujabes'))!
      music.setMuted(true)
      setHidden(true)
      setHidden(false)
      await Promise.resolve()
      expect(lofi.paused).toBe(true)
    })
  })
})
