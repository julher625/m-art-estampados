import { useEffect, useRef } from 'react'

interface Particle {
  x: number; y: number
  vx: number; vy: number
  size: number
  alpha: number
  life: number; maxLife: number
  shape: 0 | 1 | 2   // 0=circle, 1=star4, 2=diamond
  rot: number; rotV: number
}

function spawn(w: number, h: number, randomY = false): Particle {
  const maxLife = 160 + Math.random() * 200
  return {
    x: Math.random() * w,
    y: randomY ? Math.random() * h : h + 12,
    vx: (Math.random() - 0.5) * 0.7,
    vy: -(Math.random() * 1.2 + 0.4),
    size: Math.random() * 3.5 + 1.5,
    alpha: 0,
    life: randomY ? Math.random() * maxLife : 0,
    maxLife,
    shape: Math.floor(Math.random() * 3) as 0 | 1 | 2,
    rot: Math.random() * Math.PI * 2,
    rotV: (Math.random() - 0.5) * 0.03,
  }
}

function drawStar(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  const n = 4, inner = r * 0.38
  ctx.beginPath()
  for (let i = 0; i < n * 2; i++) {
    const a = (i * Math.PI) / n - Math.PI / 2
    const d = i % 2 === 0 ? r : inner
    i === 0 ? ctx.moveTo(x + Math.cos(a) * d, y + Math.sin(a) * d)
             : ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d)
  }
  ctx.closePath()
  ctx.fill()
}

export default function ParticleBackground() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext('2d')!
    const COUNT = 55

    const resize = () => {
      canvas.width  = canvas.offsetWidth
      canvas.height = canvas.offsetHeight
    }
    resize()
    window.addEventListener('resize', resize)

    const ps: Particle[] = Array.from({ length: COUNT }, () =>
      spawn(canvas.width, canvas.height, true)
    )

    let raf: number

    const tick = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height)

      for (const p of ps) {
        p.life++
        p.x  += p.vx
        p.y  += p.vy
        p.rot += p.rotV

        if (p.life >= p.maxLife || p.y < -20) {
          Object.assign(p, spawn(canvas.width, canvas.height))
          continue
        }

        const t = p.life / p.maxLife
        p.alpha = t < 0.12 ? t / 0.12 : t > 0.72 ? (1 - t) / 0.28 : 1

        ctx.save()
        ctx.globalAlpha = p.alpha * 0.55
        ctx.fillStyle = 'white'
        ctx.shadowColor = 'white'
        ctx.shadowBlur = p.size * 3

        if (p.shape === 0) {
          ctx.beginPath()
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2)
          ctx.fill()
        } else if (p.shape === 1) {
          ctx.translate(p.x, p.y)
          ctx.rotate(p.rot)
          drawStar(ctx, 0, 0, p.size * 1.5)
        } else {
          ctx.translate(p.x, p.y)
          ctx.rotate(p.rot + Math.PI / 4)
          const s = p.size * 1.1
          ctx.fillRect(-s, -s, s * 2, s * 2)
        }

        ctx.restore()
      }

      raf = requestAnimationFrame(tick)
    }

    raf = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [])

  return (
    <canvas
      ref={ref}
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 4,
      }}
    />
  )
}
