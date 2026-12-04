import React, { useEffect, useRef } from 'react'

/**
 * CityTownBackdrop
 * Authentic Studio Ghibli / Makoto Shinkai painted anime townscape layered with
 * buttery 60fps Ken Burns motion, drifting cherry blossom petals, glowing lantern blooms,
 * swallows in the upper sky, and smooth organic anime silhouettes of pedestrians,
 * a cyclist, and pets strolling in seamless infinite loop along the cobblestone lane.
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

    // Pre-seeded floating anime sakura petals
    const petals = Array.from({ length: 28 }, (_, i) => ({
      xSeed: (i * 0.6180339) % 1,
      ySeed: (i * 0.381966) % 1,
      fallSpeed: 16 + (i % 6) * 4.2,
      driftSpeed: 11 + (i % 5) * 3.5,
      swayAmp: 10 + (i % 4) * 5,
      swayFreq: 0.9 + (i % 5) * 0.28,
      spinFreq: 1.6 + (i % 4) * 0.5,
      size: 3.4 + (i % 3) * 1.4,
      hueShift: i % 3,
    }))

    // Golden sunlit pollen / air motes
    const motes = Array.from({ length: 20 }, (_, i) => ({
      xSeed: ((i * 0.7548) % 1),
      ySeed: ((i * 0.5698) % 1),
      r: 1.2 + (i % 3) * 0.8,
      speed: 5 + (i % 4) * 2.2,
      phase: i * 1.3,
    }))

    // Distant swallows gliding across the bright open sky
    const birds = [
      { speed: 18, phase: 0.08, yFrac: 0.14, scale: 0.9, wingFreq: 4.1 },
      { speed: 19.5, phase: 0.13, yFrac: 0.165, scale: 0.74, wingFreq: 4.5 },
      { speed: 16, phase: 0.54, yFrac: 0.11, scale: 0.68, wingFreq: 3.8 },
    ]

    // Organic Bezier anime pedestrian walking gently
    const drawAnimeWalker = (x, groundY, scale, dir, t, walkFreq, coatColor, scarfColor, umbrellaColor) => {
      const ph = t * walkFreq
      const stride = Math.sin(ph)
      const bob = Math.abs(Math.cos(ph)) * 2.1

      ctx.save()
      ctx.translate(x, groundY - bob * scale)
      ctx.scale(dir * scale, scale)

      // Soft warm ground contact shadow
      ctx.fillStyle = 'rgba(42, 28, 22, 0.22)'
      ctx.beginPath()
      ctx.ellipse(0, bob + 1.5, 11, 2.6, 0, 0, Math.PI * 2)
      ctx.fill()

      // Articulated legs with smooth knee bend
      ctx.strokeStyle = coatColor
      ctx.lineWidth = 2.6
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ;[stride, -stride].forEach((s, idx) => {
        const kneeX = s * 4.5
        const kneeY = -8.5 + (idx === 0 ? Math.max(0, -s) : Math.max(0, s)) * 1.4
        const footX = s * 8.2
        ctx.beginPath()
        ctx.moveTo(idx === 0 ? -1.5 : 1.5, -17)
        ctx.quadraticCurveTo(kneeX, kneeY, footX, 0)
        ctx.stroke()
      })

      // Flowing anime trench coat / cardigan with trailing hem sway
      const hemSway = Math.sin(ph) * 2.2
      ctx.fillStyle = coatColor
      ctx.beginPath()
      ctx.moveTo(-5.5, -35)
      ctx.quadraticCurveTo(-8.5, -24, -10.5 - hemSway, -11)
      ctx.quadraticCurveTo(0, -9.5, 8.5 - hemSway * 0.4, -12)
      ctx.quadraticCurveTo(6.5, -24, 5, -35)
      ctx.closePath()
      ctx.fill()

      // Soft scarf / hair motion
      ctx.fillStyle = scarfColor
      ctx.beginPath()
      ctx.moveTo(-3, -36)
      ctx.quadraticCurveTo(-11, -35 + Math.sin(t * 4.2) * 2.4, -15, -31 + Math.cos(t * 3.8) * 2.0)
      ctx.quadraticCurveTo(-9, -31, -2, -33)
      ctx.closePath()
      ctx.fill()

      // Rounded anime head silhouette + hair fringe
      ctx.fillStyle = coatColor
      ctx.beginPath()
      ctx.arc(0.5, -41.5, 5.2, 0, Math.PI * 2)
      ctx.fill()
      ctx.beginPath()
      ctx.arc(-1.8, -42.5, 3.4, 0, Math.PI * 2)
      ctx.fill()

      // Gentle translucent parasol / umbrella
      if (umbrellaColor) {
        ctx.strokeStyle = coatColor
        ctx.lineWidth = 1.6
        ctx.beginPath()
        ctx.moveTo(2, -26)
        ctx.lineTo(4.5, -54)
        ctx.stroke()

        ctx.fillStyle = umbrellaColor
        ctx.beginPath()
        ctx.ellipse(4.5, -51, 18, 7.5, -0.06, Math.PI, Math.PI * 2)
        ctx.closePath()
        ctx.fill()
      }

      ctx.restore()
    }

    // Organic rounded anime puppy / Shiba pup trotting happily
    const drawAnimePup = (x, groundY, scale, dir, t, trotFreq, furColor, bellyColor) => {
      const ph = t * trotFreq
      const fStride = Math.sin(ph) * 4.6
      const bStride = Math.sin(ph + Math.PI * 0.85) * 4.6
      const bounce = Math.abs(Math.sin(ph)) * 2.0
      const wag = Math.sin(t * 10.5) * 0.45

      ctx.save()
      ctx.translate(x, groundY - bounce * scale)
      ctx.scale(dir * scale, scale)

      ctx.fillStyle = 'rgba(42, 28, 22, 0.2)'
      ctx.beginPath()
      ctx.ellipse(0, bounce + 1, 9.5, 2.2, 0, 0, Math.PI * 2)
      ctx.fill()

      // Trotting paws
      ctx.strokeStyle = furColor
      ctx.lineWidth = 2.2
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(5.5, -7)
      ctx.lineTo(5.5 + fStride, 0)
      ctx.moveTo(3, -7)
      ctx.lineTo(3 - fStride * 0.75, 0)
      ctx.moveTo(-6, -7)
      ctx.lineTo(-6 + bStride, 0)
      ctx.moveTo(-8.5, -7)
      ctx.lineTo(-8.5 - bStride * 0.75, 0)
      ctx.stroke()

      // Fluffy rounded torso
      ctx.fillStyle = furColor
      ctx.beginPath()
      ctx.ellipse(-1, -10.5, 10, 5.2, 0, 0, Math.PI * 2)
      ctx.fill()

      ctx.fillStyle = bellyColor
      ctx.beginPath()
      ctx.ellipse(0.5, -9, 6.5, 3, 0, 0, Math.PI * 2)
      ctx.fill()

      // Curled Shiba-style fluffy tail wagging
      ctx.save()
      ctx.translate(-10, -12.5)
      ctx.rotate(-0.4 + wag)
      ctx.strokeStyle = furColor
      ctx.lineWidth = 2.8
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.arc(-1, -3, 3.6, 0.2, Math.PI * 1.45)
      ctx.stroke()
      ctx.restore()

      // Head + perky ears + cute snout
      ctx.fillStyle = furColor
      ctx.beginPath()
      ctx.arc(9, -15.5, 5.0, 0, Math.PI * 2)
      ctx.fill()
      // Pointy ears
      ctx.beginPath()
      ctx.moveTo(6.2, -19.2)
      ctx.lineTo(5.2, -23.8)
      ctx.lineTo(8.8, -20.2)
      ctx.moveTo(9.8, -20.0)
      ctx.lineTo(11.4, -23.6)
      ctx.lineTo(12.8, -18.8)
      ctx.fill()
      // Snout
      ctx.beginPath()
      ctx.ellipse(13.2, -14.2, 3.2, 2.1, 0, 0, Math.PI * 2)
      ctx.fill()

      ctx.restore()
    }

    // Smooth organic anime cyclist gliding across cobblestone lane
    const drawAnimeCyclist = (x, groundY, scale, dir, t, speed, silhouette, scarfColor, lightColor) => {
      const wheelRot = (t * speed * dir) / 10
      const pedalAngle = t * speed * 0.16

      ctx.save()
      ctx.translate(x, groundY)
      ctx.scale(dir * scale, scale)

      // Soft puddle & ground shadow
      ctx.fillStyle = 'rgba(42, 28, 22, 0.22)'
      ctx.beginPath()
      ctx.ellipse(0, 1.5, 23, 3.2, 0, 0, Math.PI * 2)
      ctx.fill()

      // Wheels with smooth rotating spokes
      ;[-15, 15].forEach((wx) => {
        ctx.strokeStyle = silhouette
        ctx.lineWidth = 2.0
        ctx.beginPath()
        ctx.arc(wx, -10.5, 10, 0, Math.PI * 2)
        ctx.stroke()

        ctx.lineWidth = 0.85
        for (let s = 0; s < 5; s++) {
          const a = wheelRot + (s * Math.PI) / 5
          ctx.beginPath()
          ctx.moveTo(wx - Math.cos(a) * 9.5, -10.5 - Math.sin(a) * 9.5)
          ctx.lineTo(wx + Math.cos(a) * 9.5, -10.5 + Math.sin(a) * 9.5)
          ctx.stroke()
        }
      })

      // Clean vintage step-through bicycle frame + front basket
      ctx.strokeStyle = silhouette
      ctx.lineWidth = 2.0
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.beginPath()
      ctx.moveTo(-15, -10.5)
      ctx.lineTo(-3, -22)
      ctx.lineTo(10.5, -22)
      ctx.lineTo(15, -10.5)
      ctx.moveTo(-3, -22)
      ctx.lineTo(0, -10.5)
      ctx.lineTo(-15, -10.5)
      ctx.moveTo(10.5, -22)
      ctx.lineTo(9.5, -28.5)
      ctx.lineTo(13.5, -28.5)
      ctx.stroke()

      // Soft wire basket
      ctx.lineWidth = 1.3
      ctx.strokeRect(12.5, -28, 6, 5.5)

      // Warm golden dynamo glow beam
      ctx.fillStyle = lightColor
      ctx.beginPath()
      ctx.moveTo(16.5, -23)
      ctx.lineTo(52, -10)
      ctx.lineTo(52, -31)
      ctx.closePath()
      ctx.fill()

      // Pedaling leg
      const kx = Math.cos(pedalAngle) * 4.5
      const ky = Math.sin(pedalAngle) * 4.5
      ctx.strokeStyle = silhouette
      ctx.lineWidth = 2.7
      ctx.beginPath()
      ctx.moveTo(-3, -25)
      ctx.quadraticCurveTo(kx + 3, -17 + ky * 0.4, kx, -10.5 + ky)
      ctx.stroke()

      // Organic arched cyclist torso + arm + head
      ctx.fillStyle = silhouette
      ctx.beginPath()
      ctx.moveTo(-6, -24)
      ctx.quadraticCurveTo(-1, -36, 6.5, -38.5)
      ctx.quadraticCurveTo(10, -35, 3, -23)
      ctx.closePath()
      ctx.fill()

      ctx.beginPath()
      ctx.arc(8, -42.5, 4.8, 0, Math.PI * 2)
      ctx.fill()

      ctx.lineWidth = 2.0
      ctx.beginPath()
      ctx.moveTo(6.5, -35)
      ctx.quadraticCurveTo(9, -31, 12.5, -28.5)
      ctx.stroke()

      // Flowing anime scarf fluttering in breeze
      ctx.strokeStyle = scarfColor
      ctx.lineWidth = 2.8
      ctx.beginPath()
      ctx.moveTo(4, -38.5)
      ctx.bezierCurveTo(
        -4, -40 + Math.sin(t * 6.5) * 3.2,
        -11, -35 + Math.cos(t * 5.8) * 3.0,
        -19, -38 + Math.sin(t * 7.2) * 3.5
      )
      ctx.stroke()

      ctx.restore()
    }

    // Neighborhood cat resting & gently curling its tail on stone ledge
    const drawAnimeCat = (x, y, scale, t, color) => {
      const sway = Math.sin(t * 2.2) * 4.5
      ctx.save()
      ctx.translate(x, y)
      ctx.scale(scale, scale)

      ctx.fillStyle = color
      ctx.beginPath()
      ctx.ellipse(0, -6, 5.2, 6.2, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.beginPath()
      ctx.arc(1.5, -13.5, 4.0, 0, Math.PI * 2)
      ctx.fill()
      // Cat ears
      ctx.beginPath()
      ctx.moveTo(-1.5, -16)
      ctx.lineTo(-2.5, -20.5)
      ctx.lineTo(0.8, -17)
      ctx.moveTo(2.4, -17)
      ctx.lineTo(4.8, -20.5)
      ctx.lineTo(5.0, -16)
      ctx.fill()
      // Tail wave
      ctx.strokeStyle = color
      ctx.lineWidth = 2.0
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(-3.5, -2)
      ctx.bezierCurveTo(-11, -3 + sway * 0.4, -13, -11 + sway * 0.3, -8, -14 + sway * 0.25)
      ctx.stroke()
      ctx.restore()
    }

    const drawFrame = (now) => {
      const t = (now - startTime) / 1000
      const isDark = theme === 'dark'

      ctx.clearRect(0, 0, width, height)

      const inkMain = isDark ? 'rgba(244, 228, 210, 0.72)' : 'rgba(54, 38, 34, 0.68)'
      const inkSoft = isDark ? 'rgba(224, 206, 188, 0.46)' : 'rgba(78, 58, 52, 0.45)'
      const scarfTint = isDark ? 'rgba(232, 108, 108, 0.65)' : 'rgba(147, 4, 0, 0.56)'
      const pupFur = isDark ? 'rgba(235, 198, 148, 0.78)' : 'rgba(146, 90, 52, 0.74)'
      const pupBelly = isDark ? 'rgba(255, 244, 226, 0.75)' : 'rgba(248, 232, 212, 0.7)'
      const umbrellaTint = isDark ? 'rgba(220, 234, 255, 0.35)' : 'rgba(147, 4, 0, 0.26)'
      const lampCone = isDark ? 'rgba(255, 202, 110, 0.22)' : 'rgba(255, 204, 118, 0.24)'

      const scaleFactor = Math.max(0.76, Math.min(1.16, width / 1280))
      const laneY = Math.round(height * 0.915)
      const span = width + 220

      // 1. Subtle warm glowing lantern & marquee blooms synced softly with the painted background
      const pulseA = 0.7 + 0.3 * Math.sin(t * 1.45)
      const pulseB = 0.7 + 0.3 * Math.cos(t * 1.15 + 1.2)
      ;[
        { x: width * 0.24, y: height * 0.66, r: 95 * scaleFactor, alpha: 0.16 * pulseA },
        { x: width * 0.81, y: height * 0.71, r: 105 * scaleFactor, alpha: 0.18 * pulseB },
      ].forEach((g) => {
        const grad = ctx.createRadialGradient(g.x, g.y, 4, g.x, g.y, g.r)
        grad.addColorStop(0, `rgba(255, 196, 98, ${g.alpha.toFixed(3)})`)
        grad.addColorStop(1, 'rgba(255, 196, 98, 0)')
        ctx.fillStyle = grad
        ctx.beginPath()
        ctx.arc(g.x, g.y, g.r, 0, Math.PI * 2)
        ctx.fill()
      })

      // 2. Gliding swallows in open bright upper sky
      ctx.strokeStyle = inkSoft
      ctx.lineWidth = 1.45
      ctx.lineCap = 'round'
      birds.forEach((b) => {
        const bx = ((t * b.speed + b.phase * (width + 180)) % (width + 180)) - 90
        const by = height * b.yFrac + Math.sin(t * 0.8 + b.phase * 9) * 10
        const wing = Math.sin(t * b.wingFreq + b.phase * 6) * 4.5 * b.scale
        ctx.beginPath()
        ctx.moveTo(bx - 7.5 * b.scale, by + wing)
        ctx.quadraticCurveTo(bx - 3 * b.scale, by - 2.5 * b.scale, bx, by)
        ctx.quadraticCurveTo(bx + 3 * b.scale, by - 2.5 * b.scale, bx + 7.5 * b.scale, by + wing)
        ctx.stroke()
      })

      // 3. Peaceful calico cat sitting on right garden curb waving tail
      drawAnimeCat(width * 0.72, height * 0.89, 0.88 * scaleFactor, t, inkMain)

      // 4. Seamless infinite looping anime characters & pets along the sunlit foreground street:
      // A) Anime cyclist riding effortlessly right -> left
      const cyclistX = width + 110 - ((t * 48 + span * 0.22) % span)
      drawAnimeCyclist(cyclistX, laneY - 8, 0.94 * scaleFactor, -1, t, 1.35, inkMain, scarfTint, lampCone)

      // B) Anime student walking an adorable Shiba pup left -> right
      const walkerX = ((t * 28 + span * 0.14) % span) - 110
      const walkerY = laneY + 6
      drawAnimeWalker(walkerX, walkerY, 0.94 * scaleFactor, 1, t, 4.4, inkMain, scarfTint, umbrellaTint)
      const pupX = walkerX + 36 * scaleFactor
      drawAnimePup(pupX, walkerY + 1, 0.92 * scaleFactor, 1, t, 8.2, pupFur, pupBelly)

      // Delicate drooping leash linking hand and puppy
      ctx.strokeStyle = inkSoft
      ctx.lineWidth = 1.15
      ctx.beginPath()
      ctx.moveTo(walkerX + 6 * scaleFactor, walkerY - 19 * scaleFactor)
      ctx.quadraticCurveTo(
        (walkerX + pupX) / 2,
        walkerY - 4 * scaleFactor,
        pupX + 6 * scaleFactor,
        walkerY - 12 * scaleFactor
      )
      ctx.stroke()

      // C) Unhurried distant commuter strolling softly left -> right behind them
      const farWalkerX = ((t * 20 + span * 0.68) % span) - 110
      drawAnimeWalker(farWalkerX, laneY - 14, 0.74 * scaleFactor, 1, t, 3.6, inkSoft, 'rgba(38, 91, 154, 0.42)', null)

      // 5. Floating cherry blossom (sakura) petals tumbling across sunlit scene
      petals.forEach((p) => {
        const px = ((p.xSeed * width + t * p.driftSpeed + Math.sin(t * p.swayFreq + p.ySeed * 8) * p.swayAmp) % (width + 60)) - 30
        const py = ((p.ySeed * height + t * p.fallSpeed) % (height + 40)) - 20
        const rot = t * p.spinFreq + p.xSeed * 6
        const tilt = Math.cos(t * 2.1 + p.xSeed * 5)

        ctx.save()
        ctx.translate(px, py)
        ctx.rotate(rot)
        ctx.scale(1, Math.max(0.32, Math.abs(tilt)))

        ctx.fillStyle =
          p.hueShift === 0
            ? 'rgba(255, 198, 212, 0.85)'
            : p.hueShift === 1
            ? 'rgba(255, 224, 232, 0.82)'
            : 'rgba(244, 174, 194, 0.76)'

        ctx.beginPath()
        ctx.moveTo(0, -p.size)
        ctx.bezierCurveTo(p.size, -p.size * 0.6, p.size, p.size * 0.7, 0, p.size)
        ctx.bezierCurveTo(-p.size, p.size * 0.7, -p.size, -p.size * 0.6, 0, -p.size)
        ctx.fill()
        ctx.restore()
      })

      // 6. Soft drifting warm dust motes
      motes.forEach((m) => {
        const mx = (m.xSeed * width + Math.sin(t * 0.55 + m.phase) * 14 + width) % width
        const my = (m.ySeed * height - t * m.speed + height * 10) % height
        const glowAlpha = 0.25 + 0.2 * Math.sin(t * 1.8 + m.phase)
        ctx.fillStyle = `rgba(255, 232, 175, ${glowAlpha.toFixed(2)})`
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
            transform: scale(1.03) translate3d(-0.7%, -0.35%, 0);
          }
          50% {
            transform: scale(1.065) translate3d(0.7%, 0.35%, 0);
          }
          100% {
            transform: scale(1.03) translate3d(-0.7%, -0.35%, 0);
          }
        }
      `}</style>

      {/* Layer 1: Authentic hand-painted Makoto Shinkai / Ghibli townscape with silky 44s GPU Ken Burns breath */}
      <div
        style={{
          position: 'absolute',
          inset: '-2%',
          opacity: isDark ? 0.22 : 0.35,
          mixBlendMode: isDark ? 'normal' : 'multiply',
          filter: isDark
            ? 'brightness(0.62) contrast(1.1) saturate(1.12)'
            : 'brightness(1.06) saturate(0.96)',
          WebkitMaskImage:
            'radial-gradient(ellipse 92% 84% at 50% 42%, rgba(0,0,0,0.42) 0%, rgba(0,0,0,0.78) 54%, rgba(0,0,0,1) 100%)',
          maskImage:
            'radial-gradient(ellipse 92% 84% at 50% 42%, rgba(0,0,0,0.42) 0%, rgba(0,0,0,0.78) 54%, rgba(0,0,0,1) 100%)',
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
            objectPosition: '50% 62%',
            display: 'block',
          }}
        />
      </div>

      {/* Layer 2: Silky 60fps living anime overlays (cyclist, dog-walker, cat, swallows, petals, glowing lanterns) */}
      <canvas
        ref={canvasRef}
        style={{
          position: 'relative',
          zIndex: 1,
          width: '100%',
          height: '100%',
          display: 'block',
          opacity: isDark ? 0.56 : 0.48,
        }}
      />
    </div>
  )
}
