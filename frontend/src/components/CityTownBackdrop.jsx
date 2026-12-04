import React, { useEffect, useRef } from 'react'

/**
 * CityTownBackdrop
 * Cohesive Studio Ghibli / Makoto Shinkai painted anime townscape.
 * Combines the hand-painted watercolor illustration (/art/anime_town_bg.jpg)
 * with silky GPU camera breath and purely atmospheric painted overlays
 * (drifting sakura petals, warm lantern & storefront blooms, sunlit dust motes,
 * wispy clouds, and distant sky swallows) with zero clashing vector figures.
 */
export default function CityTownBackdrop({ theme = 'light' }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let animId = null
    let width = 0
    let height = 0
    const startTime = performance.now()

    const resize = () => {
      const parent = canvas.parentElement
      if (!parent) return
      const rect = parent.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = Math.max(320, Math.floor(rect.width))
      height = Math.max(320, Math.floor(rect.height))
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    resize()
    window.addEventListener('resize', resize)

    // Drifting watercolor sakura cherry-blossom petals synced to the left & right sakura trees
    const petals = Array.from({ length: 48 }, (_, i) => ({
      xSeed: (i * 0.6180339) % 1,
      ySeed: (i * 0.381966) % 1,
      fallSpeed: 15 + (i % 6) * 3.6,
      driftSpeed: 12 + (i % 5) * 3.2,
      swayAmp: 12 + (i % 4) * 5.0,
      swayFreq: 0.85 + (i % 5) * 0.24,
      spinFreq: 1.3 + (i % 4) * 0.45,
      size: 5.0 + (i % 4) * 1.25,
      hueShift: i % 3,
    }))

    // Warm golden sunlit air motes floating softly upward
    const motes = Array.from({ length: 24 }, (_, i) => ({
      xSeed: (i * 0.7548) % 1,
      ySeed: (i * 0.5698) % 1,
      r: 1.1 + (i % 3) * 0.85,
      speed: 4.5 + (i % 4) * 1.9,
      phase: i * 1.3,
    }))

    // Delicate atmospheric swallows gliding only in the open upper sky
    const birds = [
      { speed: 15, phase: 0.1, yFrac: 0.13, scale: 0.72, wingFreq: 3.6 },
      { speed: 16.5, phase: 0.16, yFrac: 0.155, scale: 0.6, wingFreq: 4.0 },
      { speed: 13.5, phase: 0.58, yFrac: 0.1, scale: 0.56, wingFreq: 3.4 },
    ]

    const drawFrame = (now) => {
      const t = (now - startTime) / 1000
      const isDark = theme === 'dark'

      ctx.clearRect(0, 0, width, height)

      const scaleFactor = Math.max(0.76, Math.min(1.16, width / 1280))

      // 1. Gentle golden-hour sunbeam wash from the distant painted valley
      const sunPulse = 0.78 + 0.22 * Math.sin(t * 0.55)
      const sunGrad = ctx.createRadialGradient(
        width * 0.52,
        height * 0.36,
        10,
        width * 0.52,
        height * 0.42,
        width * 0.42
      )
      sunGrad.addColorStop(0, `rgba(255, 224, 166, ${(isDark ? 0.06 : 0.14 * sunPulse).toFixed(3)})`)
      sunGrad.addColorStop(1, 'rgba(255, 224, 166, 0)')
      ctx.fillStyle = sunGrad
      ctx.beginPath()
      ctx.arc(width * 0.52, height * 0.42, width * 0.42, 0, Math.PI * 2)
      ctx.fill()

      // 2. Soft breathing glows aligned with the painted awning, streetlamps, and hanging lanterns
      const pulseA = 0.72 + 0.28 * Math.sin(t * 1.3)
      const pulseB = 0.72 + 0.28 * Math.cos(t * 1.05 + 1.1)
      ;[
        { x: width * 0.24, y: height * 0.58, r: 92 * scaleFactor, alpha: (isDark ? 0.22 : 0.16) * pulseA },
        { x: width * 0.38, y: height * 0.63, r: 58 * scaleFactor, alpha: (isDark ? 0.16 : 0.11) * pulseB },
        { x: width * 0.79, y: height * 0.55, r: 105 * scaleFactor, alpha: (isDark ? 0.24 : 0.17) * pulseB },
      ].forEach((g) => {
        const grad = ctx.createRadialGradient(g.x, g.y, 4, g.x, g.y, g.r)
        grad.addColorStop(0, `rgba(255, 198, 108, ${g.alpha.toFixed(3)})`)
        grad.addColorStop(1, 'rgba(255, 198, 108, 0)')
        ctx.fillStyle = grad
        ctx.beginPath()
        ctx.arc(g.x, g.y, g.r, 0, Math.PI * 2)
        ctx.fill()
      })

      // 3. Soft distant swallows in upper pastel sky (matches painted taupe ink tone)
      ctx.strokeStyle = isDark ? 'rgba(220, 208, 196, 0.32)' : 'rgba(116, 98, 90, 0.28)'
      ctx.lineWidth = 1.15
      ctx.lineCap = 'round'
      birds.forEach((b) => {
        const bx = ((t * b.speed + b.phase * (width + 180)) % (width + 180)) - 90
        const by = height * b.yFrac + Math.sin(t * 0.75 + b.phase * 9) * 8
        const wing = Math.sin(t * b.wingFreq + b.phase * 6) * 4.0 * b.scale
        ctx.beginPath()
        ctx.moveTo(bx - 7 * b.scale, by + wing)
        ctx.quadraticCurveTo(bx - 2.8 * b.scale, by - 2.2 * b.scale, bx, by)
        ctx.quadraticCurveTo(bx + 2.8 * b.scale, by - 2.2 * b.scale, bx + 7 * b.scale, by + wing)
        ctx.stroke()
      })

      // 4. Drifting watercolor cherry blossom (sakura) petals
      petals.forEach((p) => {
        const px =
          ((p.xSeed * width + t * p.driftSpeed + Math.sin(t * p.swayFreq + p.ySeed * 8) * p.swayAmp) %
            (width + 60)) -
          30
        const py = ((p.ySeed * height + t * p.fallSpeed) % (height + 40)) - 20
        const rot = t * p.spinFreq + p.xSeed * 6
        const tilt = Math.cos(t * 2.0 + p.xSeed * 5)

        ctx.save()
        ctx.translate(px, py)
        ctx.rotate(rot)
        ctx.scale(1, Math.max(0.38, Math.abs(tilt)))

        ctx.fillStyle =
          p.hueShift === 0
            ? 'rgba(244, 134, 174, 0.92)'
            : p.hueShift === 1
            ? 'rgba(255, 178, 206, 0.90)'
            : 'rgba(232, 108, 152, 0.86)'
        ctx.strokeStyle = isDark ? 'rgba(255, 224, 236, 0.42)' : 'rgba(196, 72, 118, 0.28)'
        ctx.lineWidth = 0.7

        // Notched sakura petal silhouette
        const s = p.size
        ctx.beginPath()
        ctx.moveTo(0, s * 0.95)
        ctx.bezierCurveTo(s * 1.15, s * 0.45, s * 1.05, -s * 0.72, s * 0.28, -s * 0.92)
        ctx.lineTo(0, -s * 0.56)
        ctx.lineTo(-s * 0.28, -s * 0.92)
        ctx.bezierCurveTo(-s * 1.05, -s * 0.72, -s * 1.15, s * 0.45, 0, s * 0.95)
        ctx.closePath()
        ctx.fill()
        ctx.stroke()
        ctx.restore()
      })

      // 5. Delicate drifting sunlit motes
      motes.forEach((m) => {
        const mx = (m.xSeed * width + Math.sin(t * 0.55 + m.phase) * 14 + width) % width
        const my = (m.ySeed * height - t * m.speed + height * 10) % height
        const glowAlpha = (isDark ? 0.34 : 0.24) + 0.18 * Math.sin(t * 1.6 + m.phase)
        ctx.fillStyle = `rgba(255, 232, 178, ${glowAlpha.toFixed(2)})`
        ctx.beginPath()
        ctx.arc(mx, my, m.r, 0, Math.PI * 2)
        ctx.fill()
      })

      if (!reducedMotion) {
        animId = requestAnimationFrame(drawFrame)
      }
    }

    animId = requestAnimationFrame(drawFrame)

    return () => {
      window.removeEventListener('resize', resize)
      if (animId) cancelAnimationFrame(animId)
    }
  }, [theme])

  const isDark = theme === 'dark'

  return (
    <div
      aria-hidden="true"
      data-testid="city-town-backdrop"
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 0,
        pointerEvents: 'none',
        overflow: 'hidden',
      }}
    >
      <style>{`
        @keyframes up-anime-kenburns {
          0% {
            transform: scale(1.03) translate3d(-0.6%, -0.3%, 0);
          }
          50% {
            transform: scale(1.06) translate3d(0.6%, 0.3%, 0);
          }
          100% {
            transform: scale(1.03) translate3d(-0.6%, -0.3%, 0);
          }
        }
      `}</style>

      {/* Layer 1: Authentic hand-painted Studio Ghibli / Makoto Shinkai townscape with silky 44s GPU Ken Burns motion */}
      <div
        style={{
          position: 'absolute',
          inset: '-2%',
          opacity: isDark ? 0.42 : 0.66,
          mixBlendMode: isDark ? 'normal' : 'multiply',
          filter: isDark
            ? 'brightness(0.76) contrast(1.08) saturate(1.22)'
            : 'brightness(1.02) saturate(1.24)',
          WebkitMaskImage:
            'radial-gradient(ellipse 95% 88% at 50% 42%, rgba(0,0,0,0.68) 0%, rgba(0,0,0,0.92) 52%, rgba(0,0,0,1) 100%)',
          maskImage:
            'radial-gradient(ellipse 95% 88% at 50% 42%, rgba(0,0,0,0.68) 0%, rgba(0,0,0,0.92) 52%, rgba(0,0,0,1) 100%)',
          willChange: 'transform',
          animation: 'up-anime-kenburns 44s ease-in-out infinite',
        }}
      >
        <img
          src="/art/anime_town_bg.jpg?v=1"
          alt=""
          draggable={false}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: '50% 24%',
            display: 'block',
          }}
        />
      </div>

      {/* Layer 2: Painterly atmospheric anime life (sakura petals, glowing lanterns, warm sunbeams, distant swallows) */}
      <canvas
        ref={canvasRef}
        style={{
          position: 'relative',
          zIndex: 1,
          width: '100%',
          height: '100%',
          display: 'block',
          opacity: isDark ? 0.85 : 0.92,
        }}
      />
    </div>
  )
}
