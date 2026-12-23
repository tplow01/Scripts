'use client'

import { useCallback, useEffect, useState, type ReactNode } from 'react'
import type { Btn, UtilityAction } from '@/lib/controls'
import { UTILITY_LABELS } from '@/lib/controls'
import type { ShellLayout } from '@/lib/useShellLayout'
import DPad from './shell/DPad'
import RoundBtn from './shell/RoundBtn'
import SystemOverlay from './shell/SystemOverlay'
import { DmgBtn, FlatIconBtn, QuestionGlyph, SpeakerIcon } from './shell/UtilityBtn'
import { SCREEN_GLASS, SHELL_BODY, STRIP_BLACK } from './shell/theme'

export type { Btn }

/**
 * The SCR!PTS wordmark on the console's bottom bezel band — the authored
 * pixel logo, sized to the strip height (was flat Press Start 2P text).
 */
function BezelWordmark({ stripHeight }: { stripHeight: number }) {
  return (
    <img
      src="/assets/wordmark.png"
      alt="SCR!PTS"
      style={{
        height: Math.round(stripHeight * 0.7),
        width: 'auto',
        imageRendering: 'pixelated',
        filter: 'drop-shadow(0 0 6px rgba(255,138,199,0.35))',
      }}
    />
  )
}

/**
 * LCD with the flat SCR!PTS strip as its bottom band. `framePad` is the black
 * frame shown around the LCD (CSS padding shorthand): desktop frames every
 * edge, landscape only left/right, portrait none — the strip itself is always
 * the bottom border.
 */
function ScreenModule({ children, overlay, stripHeight = 26, framePad = '0', lcdRadius = 0, style = {} }: {
  children: ReactNode; overlay: ReactNode; stripHeight?: number; framePad?: string; lcdRadius?: number; style?: React.CSSProperties
}) {
  // Compute padding with bottom zeroed: convert shorthand to full form
  const computePadding = (pad: string) => {
    const parts = pad.split(' ')
    if (parts.length === 1) return `${parts[0]} ${parts[0]} 0`
    return `${parts[0]} ${parts[1]} 0`
  }
  const padding = computePadding(framePad)
  return (
    <div style={{ background: STRIP_BLACK, display: 'flex', flexDirection: 'column', padding, ...style }}>
      <div style={{ flex: 1, position: 'relative', overflow: 'hidden', borderRadius: lcdRadius, background: STRIP_BLACK }}>
        {children}
        <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', background: SCREEN_GLASS }} />
        {overlay}
      </div>
      <div style={{ height: stripHeight, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <BezelWordmark stripHeight={stripHeight} />
      </div>
    </div>
  )
}

/** Live viewport size — used to size controls proportionally to the screen. */
function useViewport(): [number, number] {
  const [size, setSize] = useState<[number, number]>(() =>
    typeof window === 'undefined' ? [390, 750] : [window.innerWidth, window.innerHeight])
  useEffect(() => {
    const update = () => setSize([window.innerWidth, window.innerHeight])
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [])
  return size
}

/**
 * Real safe-area insets in px (notch / Dynamic Island / home indicator).
 * env() can't be read from JS directly, so measure a hidden probe element.
 */
function useSafeInsets(): [number, number] {
  const [insets, setInsets] = useState<[number, number]>([0, 0])
  useEffect(() => {
    const probe = document.createElement('div')
    probe.style.cssText =
      'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;' +
      'padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)'
    document.body.appendChild(probe)
    const read = () => {
      const cs = getComputedStyle(probe)
      setInsets([parseFloat(cs.paddingTop) || 0, parseFloat(cs.paddingBottom) || 0])
    }
    read()
    window.addEventListener('resize', read)
    window.addEventListener('orientationchange', read)
    return () => {
      window.removeEventListener('resize', read)
      window.removeEventListener('orientationchange', read)
      probe.remove()
    }
  }, [])
  return insets
}

export default function GameBoyShell({
  screen, onPress, onRelease, layout, onInventory, muted, onToggleMute, onOverlayChange,
}: {
  screen: ReactNode
  onPress: (b: Btn) => void
  /** Fired when a held button is let go (D-pad hold-to-walk). */
  onRelease?: (b: Btn) => void
  layout: ShellLayout
  onInventory: () => void
  muted: boolean
  onToggleMute: () => void
  /** SystemOverlay open/close — the page freezes Phaser input while open. */
  onOverlayChange?: (open: boolean) => void
}) {
  const [overlayKind, setOverlayKind] = useState<'social' | 'help' | null>(null)
  const [vw, vh] = useViewport()
  const [insetTop, insetBottom] = useSafeInsets()

  const setOverlay = useCallback((k: 'social' | 'help' | null) => {
    setOverlayKind((prev) => {
      const next = prev === k ? null : k
      onOverlayChange?.(next !== null)
      return next
    })
  }, [onOverlayChange])

  const closeOverlay = useCallback(() => {
    setOverlayKind((prev) => {
      if (prev !== null) onOverlayChange?.(false)
      return null
    })
  }, [onOverlayChange])

  // Desktop keys close an open overlay (X / Escape), matching B on touch.
  useEffect(() => {
    if (!overlayKind) return
    const onKey = (e: KeyboardEvent) => {
      if (['KeyX', 'Escape'].includes(e.code)) { e.preventDefault(); closeOverlay() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [overlayKind, closeOverlay])

  // Spec: overlays close on layout change (rotation would strand a stale overlay).
  useEffect(() => { closeOverlay() }, [layout, closeOverlay])

  const press = (b: Btn) => (e: React.PointerEvent) => {
    e.preventDefault()
    try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* noop */ }
    if (overlayKind && (b === 'B' || b === 'A')) { closeOverlay(); return }
    onPress(b)
  }
  const release = (b: Btn) => (e: React.PointerEvent) => { e.preventDefault(); onRelease?.(b) }
  const hold = (b: Btn) => ({
    onPointerDown: press(b),
    onPointerUp: release(b),
    onPointerCancel: release(b),
  })
  const pressPlain = (b: Btn) => {
    if (overlayKind && (b === 'B' || b === 'A')) { closeOverlay(); return }
    onPress(b)
  }

  const onUtility = (a: UtilityAction) => {
    if (a === 'inventory') { closeOverlay(); onInventory(); return }
    if (a === 'mute') { onToggleMute(); return }
    setOverlay(a === 'social' ? 'social' : 'help')
  }

  const overlay = overlayKind
    ? <SystemOverlay kind={overlayKind} mobile={layout !== 'desktop'} onClose={closeOverlay} />
    : null

  const rootStyle: React.CSSProperties = {
    background: SHELL_BODY, userSelect: 'none', WebkitUserSelect: 'none',
    WebkitTouchCallout: 'none', WebkitTapHighlightColor: 'transparent', touchAction: 'none',
  }

  // ── DESKTOP: 16:9 LCD wrapped by the black strip on all four sides,
  // wordmark in the bottom band, utility row below the frame on flat pink.
  if (layout === 'desktop') {
    const stripH = 28
    const frame = 16
    const railH = 56
    // Largest 16:9 screen that fits beside slim margins and the utility rail.
    const margin = 0.025 * Math.min(vw, vh)
    const maxW = vw - 2 * margin - 2 * frame
    const maxH = vh - 2 * margin - railH - stripH - frame
    const lcdW = Math.min(maxW, maxH * (16 / 9))
    const lcdH = lcdW * (9 / 16)
    return (
      <div className="w-screen flex flex-col items-center justify-center" style={{ ...rootStyle, height: '100dvh', gap: 6 }}>
        <div style={{
          background: STRIP_BLACK, borderRadius: 10, padding: `${frame}px ${frame}px 0`,
          boxShadow: '0 10px 26px rgba(0,0,0,0.35)',
        }}>
          <div style={{ width: lcdW, height: lcdH, position: 'relative', overflow: 'hidden', borderRadius: 4, background: STRIP_BLACK }}>
            {screen}
            <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', background: SCREEN_GLASS }} />
            {overlay}
          </div>
          <div style={{ height: stripH, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <BezelWordmark stripHeight={stripH} />
          </div>
        </div>
        <div style={{
          height: railH, width: lcdW + 2 * frame, position: 'relative',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <div style={{ position: 'absolute', left: 0 }}>
            <FlatIconBtn ariaLabel={muted ? 'Unmute' : 'Mute'} onPress={() => onUtility('mute')}>
              <SpeakerIcon size={19} muted={muted} />
            </FlatIconBtn>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 26 }}>
            <DmgBtn label={UTILITY_LABELS.social} pillWidth={40} onPress={() => onUtility('social')} />
            <DmgBtn label={UTILITY_LABELS.inventory} pillWidth={40} onPress={() => onUtility('inventory')} />
          </div>
          <div style={{ position: 'absolute', right: 0 }}>
            <FlatIconBtn ariaLabel="Help" onPress={() => onUtility('help')}>
              <QuestionGlyph size={18} />
            </FlatIconBtn>
          </div>
        </div>
      </div>
    )
  }

  // ── LANDSCAPE / TABLET: LCD centre; D-pad + A/B in flanks; utilities on a
  // bottom bar (mute | SOCIALS+INVENTORY | ?) so they never overlap the game.
  if (layout === 'landscape') {
    const utilBarBase = Math.max(54, Math.min(0.14 * vh, 64))
    // The home-indicator inset sits *below* the buttons: add it to the bar, don't
    // subtract it from the buttons' 44px, or they ride up over the black strip.
    const utilBarH = utilBarBase + insetBottom
    const safeLeft = 8
    const safeRight = 8
    // Flank width from available width, then size controls to fit inside it —
    // never grow the flank past ~18vw or let controls spill into the LCD.
    const flankW = Math.min(0.18 * vw, Math.max(0.12 * vw, 72))
    const dpadSize = Math.min(flankW - 16, 0.22 * (vh - utilBarH), 100)
    const absSize = Math.min((flankW - 16) / 2.15, 0.14 * (vh - utilBarH), 58)
    const dmgPill = Math.max(32, Math.min(0.05 * vw, 40))
    return (
      <div style={{ ...rootStyle, position: 'relative', height: '100dvh', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', left: flankW, right: flankW, top: 0, bottom: utilBarH }}>
          <ScreenModule overlay={overlay} stripHeight={22} framePad="0 10px" style={{ width: '100%', height: '100%' }}>{screen}</ScreenModule>
        </div>
        {/* Left flank: D-pad only */}
        <div style={{
          position: 'absolute', left: 0, width: flankW, top: 0, bottom: utilBarH,
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          paddingTop: 'env(safe-area-inset-top)', paddingLeft: 'env(safe-area-inset-left)',
          boxSizing: 'border-box', overflow: 'hidden',
        }}>
          <DPad size={dpadSize} hold={hold} />
        </div>
        {/* Right flank: A/B only */}
        <div style={{
          position: 'absolute', right: 0, width: flankW, top: 0, bottom: utilBarH,
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          paddingTop: 'env(safe-area-inset-top)', paddingRight: 'env(safe-area-inset-right)',
          boxSizing: 'border-box', overflow: 'hidden',
        }}>
          <div style={{ position: 'relative', width: absSize * 2.1, height: absSize * 1.8, touchAction: 'none', maxWidth: '100%' }}>
            <div style={{ position: 'absolute', top: 0, right: 0 }}><RoundBtn label="A" onPress={pressPlain} size={absSize} /></div>
            <div style={{ position: 'absolute', bottom: 0, left: 0 }}><RoundBtn label="B" onPress={pressPlain} size={absSize} /></div>
          </div>
        </div>
        {/* Utility bar: mute left · SOCIALS + INVENTORY centre · ? right */}
        <div style={{
          position: 'absolute', left: 0, right: 0, bottom: 0, height: utilBarH,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          paddingLeft: `max(${safeLeft}px, env(safe-area-inset-left))`,
          paddingRight: `max(${safeRight}px, env(safe-area-inset-right))`,
          paddingBottom: insetBottom,
          boxSizing: 'border-box',
        }}>
          <div style={{ position: 'absolute', left: `max(${safeLeft}px, env(safe-area-inset-left))` }}>
            <FlatIconBtn ariaLabel={muted ? 'Unmute' : 'Mute'} onPress={() => onUtility('mute')}>
              <SpeakerIcon size={18} muted={muted} />
            </FlatIconBtn>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: Math.min(20, 0.04 * vw) }}>
            <DmgBtn label={UTILITY_LABELS.social} pillWidth={dmgPill} onPress={() => onUtility('social')} />
            <DmgBtn label={UTILITY_LABELS.inventory} pillWidth={dmgPill} onPress={() => onUtility('inventory')} />
          </div>
          <div style={{ position: 'absolute', right: `max(${safeRight}px, env(safe-area-inset-right))` }}>
            <FlatIconBtn ariaLabel="Help" onPress={() => onUtility('help')}>
              <QuestionGlyph size={17} />
            </FlatIconBtn>
          </div>
        </div>
      </div>
    )
  }

  // ── PORTRAIT: full-bleed LCD takes the top 2/3 of the viewport; the bottom
  // third is a compact deck — D-pad left, A/B right, and one utility row
  // (mute · SOCIALS · INVENTORY · ?) along the bottom, all on the flat shell.
  const topPad = Math.max(24, insetTop) // grey band above the LCD (grows with a notch)
  const utilRowH = 44 // just the buttons' own height: the row hugs the bottom edge
  const utilBottomGap = 0 // the row sits flush with the bottom of the page area
  // Screen = 70% of the viewport (comfortably over 2/3) minus the home-indicator zone; the deck gets
  // exactly what's left, so the controls are sized from real space, not a guess.
  const screenH = Math.round((vh - insetBottom) * 0.70)
  const deckH = vh - topPad - screenH
  const controlsMinTop = 12 // clear space between the screen's black bezel and the top of the D-pad / A
  const controlsH = Math.max(80, deckH - insetBottom - utilBottomGap - utilRowH - 6 - controlsMinTop)
  const portraitDpadSize = Math.min(0.36 * vw, 150, controlsH)
  const portraitAbsSize = Math.max(44, Math.min(0.188 * vw, 83, controlsH / 1.8)) // never below the 44px tap minimum
  // Nudge D-pad + A/B down up to 5px, but only out of genuinely spare room, so B never crowds the utility row.
  const controlsAreaH = deckH - insetBottom - utilBottomGap - utilRowH
  const tallestControl = Math.max(portraitDpadSize, portraitAbsSize * 1.8)
  const controlsNudge = Math.max(0, Math.min(5, (controlsAreaH - tallestControl) / 2 - controlsMinTop - 6))
  // A's top edge lines up with the D-pad's top edge: both clusters hang from the
  // same line, and the pair is centred vertically as a block.
  const controlsTopPad = Math.max(controlsMinTop, (controlsAreaH - tallestControl) / 2)
  const dmgPillWidth = Math.max(36, Math.min(0.11 * vw, 44))
  // Put the mute / ? icons on the same horizontal line as the SOCIALS and
  // INVENTORY pills: DmgBtn stacks pill + label centred in a 44px box, so find
  // the pill's centre and shift the 44px icon boxes to match it.
  const pillH = Math.round(dmgPillWidth * 0.34)
  const labelH = Math.max(11, Math.round(dmgPillWidth * 0.3))
  const unitContentH = pillH + 5 + labelH
  const pillCentreY = (Math.max(44, unitContentH) - unitContentH) / 2 + pillH / 2
  const iconShift = Math.round(pillCentreY - 22) - 3 // optical: glyphs read low in their 44px box
  return (
    // paddingTop reserves a grey band above the LCD. A plain (non-home-screen)
    // Safari tab always paints its real status bar solid black no matter what
    // page content or meta tags say, so relying on env(safe-area-inset-top)
    // to "show shell grey through" the status bar doesn't work there — it
    // only helped in standalone/home-screen mode. Using a fixed minimum here
    // instead guarantees a visible grey band on every device regardless of
    // what Safari does with its own chrome above it, while max() still grows
    // it to cover a real notch/Dynamic Island's safe area when that's taller.
    <div className="w-screen flex flex-col" style={{ ...rootStyle, height: '100dvh', paddingTop: topPad }}>
      <div style={{ height: screenH, flexShrink: 0, overflow: 'hidden' }}>
        {/* framePad puts a 14px black frame line above the screen content,
            closing the seam between the grey cap above and the LCD below —
            the same black the bottom bezel already uses. */}
        <ScreenModule overlay={overlay} stripHeight={24} framePad="14px 0" style={{ width: '100%', height: '100%' }}>{screen}</ScreenModule>
      </div>
      <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
        {/* Control clusters */}
        <div style={{
          flex: 1, minHeight: 0, display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between',
          position: 'relative', top: controlsNudge, // nudge D-pad + A/B down when there's spare room
          padding: `${controlsTopPad}px 6% 0 7%`,
        }}>
          <DPad size={portraitDpadSize} hold={hold} />
          <div style={{ position: 'relative', width: portraitAbsSize * 2.1, height: portraitAbsSize * 1.8, touchAction: 'none', flexShrink: 0 }}>
            <div style={{ position: 'absolute', top: 0, right: 0 }}><RoundBtn label="A" onPress={pressPlain} size={portraitAbsSize} /></div>
            <div style={{ position: 'absolute', bottom: 0, left: 0 }}><RoundBtn label="B" onPress={pressPlain} size={portraitAbsSize} /></div>
          </div>
        </div>
        {/* Utility row: mute left · SOCIALS + INVENTORY centre · ? right */}
        <div style={{
          height: utilRowH, flexShrink: 0, position: 'relative', display: 'flex',
          alignItems: 'flex-end', justifyContent: 'center',
          paddingBottom: insetBottom + utilBottomGap, boxSizing: 'content-box',
          marginBottom: -1, // labels have ~5px of slack under them; tuck down so they read as sitting on the edge, but never clipped
        }}>
          <div style={{ position: 'absolute', left: 'calc(10px + env(safe-area-inset-left))', transform: `translateY(${iconShift}px)` }}>
            <FlatIconBtn ariaLabel={muted ? 'Unmute' : 'Mute'} onPress={() => onUtility('mute')}>
              <SpeakerIcon size={20} muted={muted} />
            </FlatIconBtn>
          </div>
          <div style={{ display: 'flex', gap: 20 }}>
            <DmgBtn label={UTILITY_LABELS.social} pillWidth={dmgPillWidth} onPress={() => onUtility('social')} />
            <DmgBtn label={UTILITY_LABELS.inventory} pillWidth={dmgPillWidth} onPress={() => onUtility('inventory')} />
          </div>
          <div style={{ position: 'absolute', right: 'calc(10px + env(safe-area-inset-right))', transform: `translateY(${iconShift}px)` }}>
            <FlatIconBtn ariaLabel="Help" onPress={() => onUtility('help')}>
              <QuestionGlyph size={19} />
            </FlatIconBtn>
          </div>
        </div>
      </div>
    </div>
  )
}
