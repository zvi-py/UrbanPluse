import React, { useEffect, useRef } from 'react'

/**
 * CityTownBackdrop
 * Calming, low-opacity looping Japanese-illustrator watercolor & ink town trace
 * rendered smoothly on Canvas behind the Home menu (cyclist, strolling people,
 * dog-walker, roaming cats, birds, swaying lanterns, gentle rain/petals).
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

    // Pre-seeded deterministic floating petals / gentle mist motes
    const motes = Array.from({ length: 34 }, (_, i) => ({
      xSeed: (i * 173.3) % 1,
      ySeed: (i * 97.7) % 1,
      speed: 14 + (i % 7) * 4.5,
      swayAmp: 6 + (i % 5) * 3,
      swayFreq: 0.7 + (i % 4) * 0.25,
      size: 1.6 + (i % 3) * 0.9,
      isRain: i % 3 !== 0,
    }))

    // Pre-seeded gentle birds gliding across upper sky
    const birds = [
      { speed: 24, phase: 0.12, yFrac: 0.16, scale: 1.0, wingFreq: 4.2 },
      { speed: 26, phase: 0.17, yFrac: 0.185, scale: 0.85, wingFreq: 4.6 },
      { speed: 21, phase: 0.62, yFrac: 0.13, scale: 0.78, wingFreq: 3.9 },
    ]

    const drawPersonWithUmbrella = (x, groundY, scale, dir, t, walkSpeed, coatColor, umbrellaColor, hasBag = false) => {
      const phase = t * walkSpeed * 5.2
      const bob = Math.abs(Math.sin(phase)) * 2.2 * scale
      const legA = Math.sin(phase) * 7.5 * scale
      const legB = Math.sin(phase + Math.PI) * 7.5 * scale

      ctx.save()
      ctx.translate(x, groundY - bob)
      ctx.scale(dir * scale, scale)

      // Soft ground contact shadow
      ctx.fillStyle = 'rgba(28, 22, 20, 0.18)'
      ctx.beginPath()
      ctx.ellipse(0, bob + 1, 10, 2.5, 0, 0, Math.PI * 2)
      ctx.fill()

      // Legs
      ctx.strokeStyle = coatColor
      ctx.lineWidth = 2.6
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(-2, -16)
      ctx.lineTo(legA, 0)
      ctx.moveTo(2, -16)
      ctx.lineTo(legB, 0)
      ctx.stroke()

      // Long Japanese-style trench/student coat
      ctx.fillStyle = coatColor
      ctx.beginPath()
      ctx.moveTo(-6, -34)
      ctx.lineTo(6, -34)
      ctx.lineTo(9, -12)
      ctx.lineTo(-9, -12)
      ctx.closePath()
      ctx.fill()

      // Optional backpack / satchel
      if (hasBag) {
        ctx.fillStyle = 'rgba(147, 4, 0, 0.45)'
        ctx.beginPath()
        ctx.roundRect(-10, -32, 6, 12, 2)
        ctx.fill()
      }

      // Head
      ctx.fillStyle = coatColor
      ctx.beginPath()
      ctx.arc(0, -40, 4.6, 0, Math.PI * 2)
      ctx.fill()

      // Tilted translucent paper/cloth umbrella
      if (umbrellaColor) {
        ctx.strokeStyle = coatColor
        ctx.lineWidth = 1.6
        ctx.beginPath()
        ctx.moveTo(3, -25)
        ctx.lineTo(5, -52)
        ctx.stroke()

        ctx.fillStyle = umbrellaColor
        ctx.beginPath()
        ctx.arc(4, -44, 17, Math.PI * 1.06, Math.PI * 1.94)
        ctx.closePath()
        ctx.fill()
      }

      ctx.restore()
    }

    const drawDog = (x, groundY, scale, dir, t, speed, color) => {
      const phase = t * speed * 9.5
      const trotBob = Math.abs(Math.sin(phase)) * 1.8 * scale
      const fLeg = Math.sin(phase) * 4.5 * scale
      const bLeg = Math.sin(phase + Math.PI) * 4.5 * scale
      const tailWag = Math.sin(t * 9) * 0.45

      ctx.save()
      ctx.translate(x, groundY - trotBob)
      ctx.scale(dir * scale, scale)

      // Shadow
      ctx.fillStyle = 'rgba(28, 22, 20, 0.16)'
      ctx.beginPath()
      ctx.ellipse(0, trotBob + 1, 9, 2, 0, 0, Math.PI * 2)
      ctx.fill()

      // Legs
      ctx.strokeStyle = color
      ctx.lineWidth = 2.1
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(5, -7)
      ctx.lineTo(5 + fLeg, 0)
      ctx.moveTo(3, -7)
      ctx.lineTo(3 - fLeg * 0.7, 0)
      ctx.moveTo(-6, -7)
      ctx.lineTo(-6 + bLeg, 0)
      ctx.moveTo(-8, -7)
      ctx.lineTo(-8 - bLeg * 0.7, 0)
      ctx.stroke()

      // Torso
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.ellipse(-1, -10, 9.5, 4.6, 0, 0, Math.PI * 2)
      ctx.fill()

      // Wagging tail
      ctx.save()
      ctx.translate(-9.5, -11.5)
      ctx.rotate(-0.7 + tailWag)
      ctx.strokeStyle = color
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.quadraticCurveTo(-4, -5, -2, -8)
      ctx.stroke()
      ctx.restore()

      // Head + Snout + Floppy ear
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.arc(8.5, -15, 4.2, 0, Math.PI * 2)
      ctx.fill()
      ctx.beginPath()
      ctx.ellipse(12, -14, 3, 2, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.beginPath()
      ctx.ellipse(7, -14.5, 1.7, 3.2, 0.25, 0, Math.PI * 2)
      ctx.fill()

      ctx.restore()
    }

    const drawCyclist = (x, groundY, scale, dir, t, speed, color, warmColor) => {
      const wheelRot = (t * speed * dir) / 11
      const pedalAngle = t * speed * 0.22

      ctx.save()
      ctx.translate(x, groundY)
      ctx.scale(dir * scale, scale)

      // Ground shadow
      ctx.fillStyle = 'rgba(28, 22, 20, 0.16)'
      ctx.beginPath()
      ctx.ellipse(0, 1, 22, 3, 0, 0, Math.PI * 2)
      ctx.fill()

      // Two spoked wheels
      ;[-14, 14].forEach((wx) => {
        ctx.strokeStyle = color
        ctx.lineWidth = 1.9
        ctx.beginPath()
        ctx.arc(wx, -10, 9.5, 0, Math.PI * 2)
        ctx.stroke()

        ctx.lineWidth = 0.8
        for (let s = 0; s < 4; s++) {
          const a = wheelRot + (s * Math.PI) / 4
          ctx.beginPath()
          ctx.moveTo(wx - Math.cos(a) * 9, -10 - Math.sin(a) * 9)
          ctx.lineTo(wx + Math.cos(a) * 9, -10 + Math.sin(a) * 9)
          ctx.stroke()
        }
      })

      // Frame
      ctx.strokeStyle = color
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(-14, -10)
      ctx.lineTo(-2, -21)
      ctx.lineTo(10, -21)
      ctx.lineTo(14, -10)
      ctx.moveTo(-2, -21)
      ctx.lineTo(0, -10)
      ctx.lineTo(-14, -10)
      ctx.stroke()

      // Handlebars & basket
      ctx.beginPath()
      ctx.moveTo(10, -21)
      ctx.lineTo(9, -27)
      ctx.lineTo(13, -27)
      ctx.stroke()

      // Warm dynamo lamp cone
      ctx.fillStyle = warmColor
      ctx.beginPath()
      ctx.moveTo(15, -23)
      ctx.lineTo(44, -12)
      ctx.lineTo(44, -28)
      ctx.closePath()
      ctx.fill()

      // Rider torso leaning cleanly + scarf + pedaling leg
      const kneeX = Math.cos(pedalAngle) * 4.5
      const kneeY = Math.sin(pedalAngle) * 4.5
      ctx.strokeStyle = color
      ctx.lineWidth = 2.6
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(-3, -24)
      ctx.lineTo(kneeX + 2, -16 + kneeY * 0.4)
      ctx.lineTo(kneeX, -10 + kneeY)
      ctx.stroke()

      ctx.fillStyle = color
      ctx.beginPath()
      ctx.moveTo(-6, -23)
      ctx.lineTo(4, -36)
      ctx.lineTo(9, -34)
      ctx.lineTo(0, -22)
      ctx.closePath()
      ctx.fill()

      // Rider head + arm to handlebar
      ctx.beginPath()
      ctx.arc(6.5, -40, 4.2, 0, Math.PI * 2)
      ctx.fill()
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(5, -34)
      ctx.lineTo(11, -27)
      ctx.stroke()

      // Trailing breeze scarf
      ctx.strokeStyle = 'rgba(147, 4, 0, 0.55)'
      ctx.lineWidth = 2.2
      ctx.beginPath()
      ctx.moveTo(3, -36)
      ctx.quadraticCurveTo(-5, -37 + Math.sin(t * 7) * 2.5, -12, -34 + Math.cos(t * 6) * 2.5)
      ctx.stroke()

      ctx.restore()
    }

    const drawAwningCat = (x, y, t, color) => {
      const tailSway = Math.sin(t * 2.4) * 5
      ctx.save()
      ctx.translate(x, y)
      ctx.fillStyle = color
      // Sitting body
      ctx.beginPath()
      ctx.ellipse(0, -5, 4.8, 5.5, 0, 0, Math.PI * 2)
      ctx.fill()
      // Head + pointy ears
      ctx.beginPath()
      ctx.arc(1.5, -12, 3.6, 0, Math.PI * 2)
      ctx.fill()
      ctx.beginPath()
      ctx.moveTo(-1.2, -14)
      ctx.lineTo(-2, -18)
      ctx.lineTo(0.8, -15)
      ctx.moveTo(2.2, -15)
      ctx.lineTo(4.2, -18)
      ctx.lineTo(4.5, -14)
      ctx.fill()
      // Curled tail
      ctx.strokeStyle = color
      ctx.lineWidth = 1.8
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(-3, -2)
      ctx.quadraticCurveTo(-11, -3 + tailSway * 0.4, -9, -10 + tailSway * 0.3)
      ctx.stroke()
      ctx.restore()
    }

    const drawFrame = (now) => {
      const t = (now - startTime) / 1000
      const isDark = theme === 'dark'

      ctx.clearRect(0, 0, width, height)

      // Painterly Japanese watercolor / sumi-e ink trace palette
      const ink = isDark ? 'rgba(240, 226, 210, 0.65)' : 'rgba(58, 44, 40, 0.72)'
      const inkSoft = isDark ? 'rgba(220, 205, 190, 0.38)' : 'rgba(84, 68, 62, 0.42)'
      const roofFill = isDark ? 'rgba(110, 88, 78, 0.42)' : 'rgba(130, 102, 92, 0.34)'
      const wallFill = isDark ? 'rgba(68, 56, 52, 0.45)' : 'rgba(218, 205, 192, 0.55)'
      const hillFar = isDark ? 'rgba(92, 106, 98, 0.25)' : 'rgba(144, 158, 140, 0.28)'
      const hillMid = isDark ? 'rgba(78, 92, 82, 0.34)' : 'rgba(116, 132, 112, 0.35)'
      const warmGlow = isDark ? 'rgba(255, 194, 92, 0.55)' : 'rgba(236, 152, 62, 0.48)'
      const warmHalo = isDark ? 'rgba(255, 180, 72, 0.18)' : 'rgba(242, 162, 70, 0.22)'
      const crimsonAccent = isDark ? 'rgba(214, 92, 92, 0.52)' : 'rgba(147, 4, 0, 0.42)'

      const horizonY = Math.round(height * 0.84)
      const streetTopY = horizonY + 8
      const scaleFactor = Math.max(0.78, Math.min(1.18, width / 1280))

      // 1. Distant misty Japanese mountain/hill washes
      ctx.fillStyle = hillFar
      ctx.beginPath()
      ctx.moveTo(0, horizonY)
      for (let x = 0; x <= width + 60; x += 60) {
        const y = horizonY - 125 - Math.sin(x * 0.0042) * 42 - Math.cos(x * 0.009) * 18
        ctx.lineTo(x, y)
      }
      ctx.lineTo(width, horizonY)
      ctx.closePath()
      ctx.fill()

      ctx.fillStyle = hillMid
      ctx.beginPath()
      ctx.moveTo(0, horizonY)
      for (let x = 0; x <= width + 50; x += 50) {
        const y = horizonY - 72 - Math.cos(x * 0.0055 + 1.2) * 28 - Math.sin(x * 0.011) * 12
        ctx.lineTo(x, y)
      }
      ctx.lineTo(width, horizonY)
      ctx.closePath()
      ctx.fill()

      // 2. Gliding gentle birds across calm upper sky
      ctx.strokeStyle = inkSoft
      ctx.lineWidth = 1.4
      birds.forEach((b) => {
        const bx = ((t * b.speed + b.phase * (width + 160)) % (width + 160)) - 80
        const by = height * b.yFrac + Math.sin(t * 0.9 + b.phase * 10) * 10
        const wing = Math.sin(t * b.wingFreq + b.phase * 6) * 4.5 * b.scale
        ctx.beginPath()
        ctx.moveTo(bx - 7 * b.scale, by + wing)
        ctx.quadraticCurveTo(bx - 3 * b.scale, by - 2 * b.scale, bx, by)
        ctx.quadraticCurveTo(bx + 3 * b.scale, by - 2 * b.scale, bx + 7 * b.scale, by + wing)
        ctx.stroke()
      })

      // 3. Charming Town Skyline Buildings (Anchored smoothly across bottom lane)
      const laneW = Math.min(width, 1380)
      const laneLeft = (width - laneW) / 2

      // Helper to draw a Japanese-inspired tiled town storefront
      const drawShop = (x, w, h, roofType, labelWarmGlow = true, hasShoji = true) => {
        const topY = horizonY - h
        // Main body
        ctx.fillStyle = wallFill
        ctx.strokeStyle = ink
        ctx.lineWidth = 1.3
        ctx.fillRect(x, topY, w, h)
        ctx.strokeRect(x, topY, w, h)

        // Tiled curved / sloped roof
        ctx.fillStyle = roofFill
        ctx.beginPath()
        if (roofType === 'gable') {
          ctx.moveTo(x - 10, topY + 2)
          ctx.lineTo(x + w / 2, topY - 26)
          ctx.lineTo(x + w + 10, topY + 2)
        } else {
          ctx.moveTo(x - 10, topY + 2)
          ctx.quadraticCurveTo(x + w * 0.5, topY - 12, x + w + 10, topY + 2)
          ctx.lineTo(x + w + 6, topY - 18)
          ctx.lineTo(x - 6, topY - 18)
        }
        ctx.closePath()
        ctx.fill()
        ctx.stroke()

        // Upper windows with cozy warm interior glow
        if (hasShoji) {
          const cols = w > 140 ? 3 : 2
          const winW = 24
          const gapX = (w - cols * winW) / (cols + 1)
          for (let c = 0; c < cols; c++) {
            const wx = x + gapX + c * (winW + gapX)
            const wy = topY + 18
            if (labelWarmGlow) {
              ctx.fillStyle = warmGlow
              ctx.fillRect(wx, wy, winW, 28)
            }
            ctx.strokeStyle = inkSoft
            ctx.strokeRect(wx, wy, winW, 28)
            // Shoji lattice lines
            ctx.beginPath()
            ctx.moveTo(wx + winW / 2, wy)
            ctx.lineTo(wx + winW / 2, wy + 28)
            ctx.moveTo(wx, wy + 14)
            ctx.lineTo(wx + winW, wy + 14)
            ctx.stroke()
          }
        }

        // Shopfront wooden awning
        const awnY = horizonY - 46
        ctx.fillStyle = crimsonAccent
        ctx.beginPath()
        ctx.moveTo(x + 4, awnY)
        ctx.lineTo(x + w - 4, awnY)
        ctx.lineTo(x + w + 2, awnY + 12)
        ctx.lineTo(x - 2, awnY + 12)
        ctx.closePath()
        ctx.fill()
        ctx.strokeStyle = ink
        ctx.stroke()

        // Warm lit ground-floor glass window
        if (labelWarmGlow) {
          ctx.fillStyle = warmGlow
          ctx.fillRect(x + 14, awnY + 15, w - 28, 29)
        }
        ctx.strokeStyle = inkSoft
        ctx.strokeRect(x + 14, awnY + 15, w - 28, 29)
      }

      // Draw row of serene shops & campus theater across the background lane
      const buildings = [
        { rx: 0.02, w: 175, h: 128, type: 'sloped', glow: true },
        { rx: 0.16, w: 145, h: 108, type: 'gable', glow: true },
        { rx: 0.28, w: 132, h: 94, type: 'sloped', glow: false },
        { rx: 0.56, w: 148, h: 112, type: 'gable', glow: true },
        { rx: 0.69, w: 162, h: 122, type: 'sloped', glow: true },
        { rx: 0.84, w: 146, h: 102, type: 'gable', glow: true },
      ]
      buildings.forEach((b) => {
        drawShop(laneLeft + laneW * b.rx, b.w * scaleFactor, b.h * scaleFactor, b.type, b.glow)
      })

      // Feature Left-Center Marquee Awning (nodding directly to the warm cinema marquee in user's reference!)
      const marqX = laneLeft + laneW * 0.04
      const marqW = 158 * scaleFactor
      const marqY = horizonY - 56 * scaleFactor
      ctx.fillStyle = warmHalo
      ctx.beginPath()
      ctx.ellipse(marqX + marqW / 2, marqY + 12, marqW * 0.65, 36, 0, 0, Math.PI * 2)
      ctx.fill()
      // String of warm twinkling bulbs under marquee
      for (let b = 0; b < 11; b++) {
        const bx = marqX + 10 + (b * (marqW - 20)) / 10
        const pulse = 0.65 + 0.35 * Math.sin(t * 2.6 + b * 0.7)
        ctx.fillStyle = `rgba(255, 200, 95, ${(0.85 * pulse).toFixed(2)})`
        ctx.beginPath()
        ctx.arc(bx, marqY + 9, 2.5, 0, Math.PI * 2)
        ctx.fill()
      }

      // 4. Utility poles & gentle catenary overhead wires (classic Japanese town touch)
      const poleXs = [laneLeft + laneW * 0.14, laneLeft + laneW * 0.52, laneLeft + laneW * 0.87]
      const poleTopY = horizonY - 178 * scaleFactor
      ctx.strokeStyle = inkSoft
      ctx.lineWidth = 2.2
      poleXs.forEach((px) => {
        ctx.beginPath()
        ctx.moveTo(px, horizonY)
        ctx.lineTo(px, poleTopY)
        ctx.moveTo(px - 12, poleTopY + 14)
        ctx.lineTo(px + 12, poleTopY + 14)
        ctx.stroke()
      })
      ctx.lineWidth = 0.9
      for (let i = 0; i < poleXs.length - 1; i++) {
        const x1 = poleXs[i]
        const x2 = poleXs[i + 1]
        ;[14, 24].forEach((offset) => {
          ctx.beginPath()
          ctx.moveTo(x1, poleTopY + offset)
          ctx.quadraticCurveTo((x1 + x2) / 2, poleTopY + offset + 22, x2, poleTopY + offset)
          ctx.stroke()
        })
      }

      // 5. Swaying paper lanterns + warm streetlamps + gentle tea steam
      const lanternXs = [laneLeft + laneW * 0.2, laneLeft + laneW * 0.62, laneLeft + laneW * 0.75]
      lanternXs.forEach((lx, idx) => {
        const sway = Math.sin(t * 1.4 + idx * 1.9) * 2.8
        const ly = horizonY - 40 * scaleFactor
        ctx.strokeStyle = ink
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.moveTo(lx, ly - 8)
        ctx.lineTo(lx + sway * 0.5, ly)
        ctx.stroke()

        ctx.fillStyle = warmHalo
        ctx.beginPath()
        ctx.arc(lx + sway, ly + 6, 16, 0, Math.PI * 2)
        ctx.fill()

        ctx.fillStyle = crimsonAccent
        ctx.beginPath()
        ctx.ellipse(lx + sway, ly + 6, 4.5, 6.5, sway * 0.04, 0, Math.PI * 2)
        ctx.fill()
      })

      // Vintage iron streetlamps casting warm pools onto the wet road
      ;[laneLeft + laneW * 0.34, laneLeft + laneW * 0.78].forEach((sx) => {
        const lampTop = horizonY - 115 * scaleFactor
        ctx.strokeStyle = ink
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.moveTo(sx, horizonY)
        ctx.lineTo(sx, lampTop)
        ctx.quadraticCurveTo(sx + 8, lampTop - 8, sx + 14, lampTop)
        ctx.stroke()

        // Lamp glow halo
        ctx.fillStyle = warmHalo
        ctx.beginPath()
        ctx.arc(sx + 14, lampTop + 4, 28, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = warmGlow
        ctx.beginPath()
        ctx.arc(sx + 14, lampTop + 3, 5, 0, Math.PI * 2)
        ctx.fill()

        // Soft puddle shimmer underneath
        const shimmer = 0.7 + 0.3 * Math.sin(t * 2.1 + sx)
        ctx.fillStyle = `rgba(246, 174, 80, ${(0.22 * shimmer).toFixed(2)})`
        ctx.beginPath()
        ctx.ellipse(sx + 14, streetTopY + 18, 24, 5, 0, 0, Math.PI * 2)
        ctx.fill()
      })

      // Rising gentle steam curls from tea shop center-left
      ctx.strokeStyle = inkSoft
      ctx.lineWidth = 1.2
      for (let s = 0; s < 3; s++) {
        const age = (t * 0.45 + s * 0.33) % 1
        const stX = laneLeft + laneW * 0.23 + Math.sin(age * 6 + s) * 6
        const stY = horizonY - 34 * scaleFactor - age * 28
        ctx.globalAlpha = Math.sin(age * Math.PI) * 0.55
        ctx.beginPath()
        ctx.arc(stX, stY, 3 + age * 4, 0, Math.PI * 2)
        ctx.stroke()
      }
      ctx.globalAlpha = 1

      // Perched cat waving its tail calmly on the tea-shop awning
      drawAwningCat(laneLeft + laneW * 0.21, horizonY - 46 * scaleFactor, t, ink)

      // 6. Soft cobblestone / misty street plane
      ctx.strokeStyle = inkSoft
      ctx.lineWidth = 1.2
      ctx.beginPath()
      ctx.moveTo(0, horizonY)
      ctx.lineTo(width, horizonY)
      ctx.stroke()

      ctx.fillStyle = isDark ? 'rgba(30, 26, 24, 0.32)' : 'rgba(176, 162, 152, 0.22)'
      ctx.fillRect(0, horizonY, width, height - horizonY)

      // 7. Looping Moving People & Pets along the lane!
      const span = width + 220

      // A) Person walking a happy trotting dog (left -> right)
      const dogWalkerX = ((t * 26 + span * 0.18) % span) - 110
      const dogWalkerY = horizonY + 18
      drawPersonWithUmbrella(dogWalkerX, dogWalkerY, 0.88 * scaleFactor, 1, t, 1.0, ink, 'rgba(147, 4, 0, 0.38)', true)
      const pupX = dogWalkerX + 34 * scaleFactor
      drawDog(pupX, dogWalkerY + 1, 0.9 * scaleFactor, 1, t, 1.0, ink)
      // Gentle curved leash connecting hand to dog collar
      ctx.strokeStyle = inkSoft
      ctx.lineWidth = 1.1
      ctx.beginPath()
      ctx.moveTo(dogWalkerX + 7 * scaleFactor, dogWalkerY - 19 * scaleFactor)
      ctx.quadraticCurveTo((dogWalkerX + pupX) / 2, dogWalkerY - 5 * scaleFactor, pupX + 7 * scaleFactor, dogWalkerY - 12 * scaleFactor)
      ctx.stroke()

      // B) Peaceful Student Cyclist gliding (right -> left)
      const cyclistX = width + 110 - ((t * 42 + span * 0.55) % span)
      drawCyclist(cyclistX, horizonY + 26, 0.92 * scaleFactor, -1, t, 1.35, ink, warmHalo)

      // C) Unhurried foreground umbrella walker (left -> right, large gentle parallax trace!)
      const fgX = ((t * 32 + span * 0.72) % span) - 110
      drawPersonWithUmbrella(fgX, horizonY + 46, 1.16 * scaleFactor, 1, t, 0.95, inkSoft, 'rgba(38, 91, 154, 0.36)', false)

      // D) Far cozy commuter & walking cat companion (right -> left)
      const catOwnerX = width + 100 - ((t * 20 + span * 0.12) % span)
      drawPersonWithUmbrella(catOwnerX, horizonY + 10, 0.75 * scaleFactor, -1, t, 0.85, inkSoft, null, true)
      drawDog(catOwnerX + 24 * scaleFactor, horizonY + 11, 0.62 * scaleFactor, -1, t, 0.85, inkSoft)

      // 8. Soft drifting rain streaks & floating petals across the serene scene
      motes.forEach((m) => {
        const dropY = ((m.ySeed * height + t * m.speed) % (height + 40)) - 20
        const driftX = ((m.xSeed * width + Math.sin(t * m.swayFreq + m.xSeed * 8) * m.swayAmp - t * 6) % (width + 40) + width + 40) % (width + 40) - 20
        if (m.isRain) {
          ctx.strokeStyle = isDark ? 'rgba(215, 224, 240, 0.25)' : 'rgba(110, 118, 130, 0.26)'
          ctx.lineWidth = 0.9
          ctx.beginPath()
          ctx.moveTo(driftX, dropY)
          ctx.lineTo(driftX - 2.2, dropY + 9)
          ctx.stroke()
        } else {
          ctx.fillStyle = isDark ? 'rgba(249, 200, 212, 0.35)' : 'rgba(194, 84, 110, 0.32)'
          ctx.beginPath()
          ctx.ellipse(driftX, dropY, m.size, m.size * 0.6, t + m.xSeed * 6, 0, Math.PI * 2)
          ctx.fill()
        }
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
        opacity: theme === 'dark' ? 0.28 : 0.25,
        WebkitMaskImage:
          'linear-gradient(to bottom, rgba(0,0,0,0.22) 0%, rgba(0,0,0,0.75) 28%, rgba(0,0,0,1) 76%, rgba(0,0,0,0.88) 100%)',
        maskImage:
          'linear-gradient(to bottom, rgba(0,0,0,0.22) 0%, rgba(0,0,0,0.75) 28%, rgba(0,0,0,1) 76%, rgba(0,0,0,0.88) 100%)',
      }}
    >
      <canvas
        ref={canvasRef}
        style={{
          width: '100%',
          height: '100%',
          display: 'block',
        }}
      />
    </div>
  )
}
