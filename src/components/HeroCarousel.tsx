import { useState, useEffect, useCallback, useRef } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import ParticleBackground from './ParticleBackground'

const N = 3

const PRODUCTS = [
  {
    name: 'LOBO SAVAGE',
    category: 'Buzo Oversize',
    ghostText: 'BUZO',
    tag: 'Edición Limitada',
    desc: 'Buzo oversize 380gsm algodón premium. Estampa tu diseño al pecho completo. 100% personalizable.',
    price: '$ 89.900',
    bg: '#C41818',
    img: '/images/buzo.webp',
    bottomOffset: '2vh',
    mobileBottomOffset: '16vh',
    stock: 3,
    orders: 31,
  },
  {
    name: 'GATO SAVAGE',
    category: 'Camiseta',
    ghostText: 'CAMISETA',
    tag: 'La Más Vendida',
    desc: 'Camiseta urbana 280gsm. Elige tu diseño, lo estampamos al pecho. Tu imagen, tu estilo.',
    price: '$ 69.900',
    bg: '#C49008',
    img: '/images/camiseta.webp',
    bottomOffset: '10vh',
    mobileBottomOffset: '22vh',
    stock: 7,
    orders: 58,
  },
  {
    name: 'ZORRO BREAK',
    category: 'Taza Premium',
    ghostText: 'TAZA',
    tag: 'Nueva Llegada',
    desc: 'Taza 11oz cerámica premium. Estampa tu diseño en ambas caras. Apta microondas y lavavajillas.',
    price: '$ 45.900',
    bg: '#CC5C10',
    img: '/images/mug.webp',
    productImg: '/images/mug_blanco.webp',
    bottomOffset: '2vh',
    mobileBottomOffset: '16vh',
    stock: 12,
    orders: 19,
  },
]

type Role = 'center' | 'left' | 'right'

function getRole(index: number, active: number): Role {
  if (index === active) return 'center'
  if (index === (active + N - 1) % N) return 'left'
  return 'right'
}

const EASE = 'cubic-bezier(0.4, 0, 0.2, 1)'
const DUR = '650ms'
// Images are 1024×1536 = ratio 2:3 (width = height × 0.667)
const TRANS = `transform ${DUR} ${EASE}, filter ${DUR} ${EASE}, opacity ${DUR} ${EASE}, left ${DUR} ${EASE}, bottom ${DUR} ${EASE}, height ${DUR} ${EASE}, width ${DUR} ${EASE}`

function roleStyle(role: Role, mobile: boolean): React.CSSProperties {
  switch (role) {
    case 'center':
      return {
        left: '50%',
        bottom: mobile ? '1vh' : '2vh',
        height: mobile ? '60vh' : '82vh',
        width: mobile ? '40vh' : '54.7vh',  // 82 × 0.667 = 54.7
        transform: 'translateX(-50%)',
        filter: 'none',
        opacity: 1,
        zIndex: 20,
      }
    case 'left':
      return {
        left: mobile ? '9%' : '13%',
        bottom: mobile ? '6%' : '5%',
        height: mobile ? '24vh' : '30vh',
        width: mobile ? '16vh' : '20vh',   // 30 × 0.667 = 20
        transform: 'translateX(-50%)',
        filter: 'blur(1.5px)',
        opacity: 0.55,
        zIndex: 10,
      }
    case 'right':
      return {
        left: mobile ? '91%' : '87%',
        bottom: mobile ? '6%' : '5%',
        height: mobile ? '24vh' : '30vh',
        width: mobile ? '16vh' : '20vh',
        transform: 'translateX(-50%)',
        filter: 'blur(1.5px)',
        opacity: 0.55,
        zIndex: 10,
      }
  }
}

const GRAIN: React.CSSProperties = {
  position: 'absolute',
  inset: 0,
  pointerEvents: 'none',
  zIndex: 50,
  opacity: 0.22,
  backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.14'/%3E%3C/svg%3E")`,
  backgroundSize: '180px 180px',
}

const pad = (n: number) => String(n + 1).padStart(2, '0')

export default function HeroCarousel() {
  const [active, setActive] = useState(0)
  const [animating, setAnimating] = useState(false)
  const [mobile, setMobile] = useState(window.innerWidth < 640)
  const [visible, setVisible] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [designURL, setDesignURL] = useState<string | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  // Parallax refs (DOM direct — no re-render)
  const ghostRef    = useRef<HTMLDivElement>(null)
  const charsRef    = useRef<HTMLDivElement>(null)
  const mouseTarget = useRef({ x: 0, y: 0 })
  const mouseCur    = useRef({ x: 0, y: 0 })

  useEffect(() => {
    PRODUCTS.forEach(p => { const i = new Image(); i.src = p.img })
    const fn = () => setMobile(window.innerWidth < 640)
    window.addEventListener('resize', fn)
    return () => window.removeEventListener('resize', fn)
  }, [])

  const go = useCallback((dir: 'next' | 'prev') => {
    if (animating) return
    setAnimating(true)
    setVisible(false)
    setActive(p => dir === 'next' ? (p + 1) % N : (p + N - 1) % N)
    setTimeout(() => { setVisible(true); setAnimating(false) }, 320)
  }, [animating])

  useEffect(() => {
    const fn = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') go('next')
      if (e.key === 'ArrowLeft') go('prev')
    }
    window.addEventListener('keydown', fn)
    return () => window.removeEventListener('keydown', fn)
  }, [go])

  // Parallax — solo desktop, manipulación directa del DOM
  useEffect(() => {
    if (mobile) return
    const lerp = (a: number, b: number, t: number) => a + (b - a) * t

    const onMove = (e: MouseEvent) => {
      mouseTarget.current.x = (e.clientX / window.innerWidth  - 0.5) * 2
      mouseTarget.current.y = (e.clientY / window.innerHeight - 0.5) * 2
    }
    window.addEventListener('mousemove', onMove)

    let raf: number
    const tick = () => {
      const c = mouseCur.current
      const t = mouseTarget.current
      c.x = lerp(c.x, t.x, 0.055)
      c.y = lerp(c.y, t.y, 0.055)

      // Ghost text: se aleja del mouse (plano lejano)
      if (ghostRef.current)
        ghostRef.current.style.transform = `translate(${-c.x * 22}px, ${-c.y * 12}px)`

      // Personajes: siguen al mouse (plano cercano)
      if (charsRef.current)
        charsRef.current.style.transform = `translate(${c.x * 14}px, ${c.y * 9}px)`

      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)

    return () => {
      window.removeEventListener('mousemove', onMove)
      cancelAnimationFrame(raf)
      if (ghostRef.current) ghostRef.current.style.transform = ''
      if (charsRef.current) charsRef.current.style.transform = ''
    }
  }, [mobile])

  const p = PRODUCTS[active]

  // Canvas: dibuja la taza con el diseño encima
  useEffect(() => {
    if (!modalOpen || !p.productImg || !designURL) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')!
    const S = 360
    canvas.width = S
    canvas.height = S

    let cancelled = false

    const mug = new Image()
    mug.src = p.productImg
    mug.onload = () => {
      if (cancelled) return
      ctx.clearRect(0, 0, S, S)
      ctx.drawImage(mug, 0, 0, S, S)

      const design = new Image()
      design.src = designURL
      design.onload = () => {
        if (cancelled) return
        const ax = 52, ay = 62, aw = 152, ah = 210
        const off = document.createElement('canvas')
        off.width = aw; off.height = ah
        const octx = off.getContext('2d')!
        octx.drawImage(design, 0, 0, aw, ah)
        octx.globalCompositeOperation = 'destination-in'
        const grad = octx.createLinearGradient(0, 0, aw, 0)
        grad.addColorStop(0,    'rgba(0,0,0,0.1)')
        grad.addColorStop(0.12, 'rgba(0,0,0,1)')
        grad.addColorStop(0.88, 'rgba(0,0,0,1)')
        grad.addColorStop(1,    'rgba(0,0,0,0.1)')
        octx.fillStyle = grad
        octx.fillRect(0, 0, aw, ah)
        ctx.save()
        ctx.globalCompositeOperation = 'multiply'
        ctx.globalAlpha = 0.88
        ctx.drawImage(off, ax, ay)
        ctx.restore()
      }
    }

    // Cleanup: ignora cargas previas si el efecto corre de nuevo
    return () => { cancelled = true }
  }, [modalOpen, designURL, p.productImg])

  const handleFile = (file: File) => {
    if (!file.type.startsWith('image/')) return
    if (fileRef.current) fileRef.current.value = ''
    const url = URL.createObjectURL(file)
    setDesignURL(prev => { if (prev) URL.revokeObjectURL(prev); return url })
  }

  return (
    <div style={{
      backgroundColor: p.bg,
      transition: `background-color ${DUR} ${EASE}`,
      fontFamily: "'DM Sans', sans-serif",
      position: 'relative',
      width: '100%',
      overflow: 'hidden',
    }}>
      <div style={{ position: 'relative', width: '100%', height: '100vh', overflow: 'hidden' }}>

        {/* Grain */}
        <div style={GRAIN} />

        {/* Partículas */}
        <ParticleBackground />

        {/* Bottom gradient — stronger on mobile to anchor the UI */}
        <div style={{
          position: 'absolute',
          inset: 0,
          background: mobile
            ? 'linear-gradient(to top, rgba(0,0,0,0.82) 0%, rgba(0,0,0,0.65) 22%, rgba(0,0,0,0.28) 46%, transparent 65%)'
            : 'linear-gradient(to top, rgba(0,0,0,0.62) 0%, rgba(0,0,0,0.18) 45%, transparent 68%)',
          transition: `background ${DUR} ${EASE}`,
          zIndex: 6,
          pointerEvents: 'none',
        }} />

        {/* Vignette pulsante */}
        <div style={{
          position: 'absolute',
          inset: 0,
          background: 'radial-gradient(ellipse at 50% 45%, transparent 32%, rgba(0,0,0,0.68) 100%)',
          animation: 'breathe 4s ease-in-out infinite',
          pointerEvents: 'none',
          zIndex: 3,
        }} />

        {/* Ghost text */}
        <div ref={ghostRef} style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'center',
          paddingTop: mobile ? '16%' : '10%',
          pointerEvents: 'none',
          userSelect: 'none',
          zIndex: 2,
          overflow: 'hidden',
        }}>
          <span style={{
            fontFamily: "'Anton', sans-serif",
            fontSize: 'clamp(48px, 18vw, 280px)',
            fontWeight: 900,
            color: 'white',
            opacity: 0.75,
            lineHeight: 1,
            textTransform: 'uppercase',
            letterSpacing: '-0.03em',
            whiteSpace: 'nowrap',
          }}>
            {p.ghostText}
          </span>
        </div>

        {/* Brand — top left */}
        <div style={{
          position: 'absolute',
          top: 24,
          left: mobile ? 16 : 32,
          zIndex: 60,
        }}>
          <div style={{
            fontFamily: "'Anton', sans-serif",
            fontSize: 20,
            color: 'white',
            letterSpacing: '0.22em',
            lineHeight: 1,
          }}>
            M-ART
          </div>
          <div style={{
            fontSize: 9,
            color: 'rgba(255,255,255,0.6)',
            letterSpacing: '0.28em',
            textTransform: 'uppercase',
            marginTop: 3,
          }}>
            · Estampados Personalizados ·
          </div>
        </div>

        {/* Tag — top right */}
        <div style={{
          position: 'absolute',
          top: 24,
          right: mobile ? 16 : 32,
          zIndex: 60,
          opacity: visible ? 1 : 0,
          transition: 'opacity 260ms ease',
        }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '5px 13px',
            borderRadius: 999,
            border: '1px solid rgba(255,255,255,0.35)',
            backdropFilter: 'blur(10px)',
            background: 'rgba(255,255,255,0.14)',
          }}>
            <span style={{
              width: 5,
              height: 5,
              borderRadius: '50%',
              backgroundColor: 'white',
              display: 'inline-block',
              boxShadow: '0 0 5px white',
            }} />
            <span style={{
              fontSize: 10,
              fontWeight: 600,
              color: 'white',
              letterSpacing: '0.14em',
              textTransform: 'uppercase',
            }}>
              {p.tag}
            </span>
          </div>
        </div>

        {/* Carousel */}
        <div ref={charsRef} style={{ position: 'absolute', inset: 0, zIndex: 15 }}>
        {PRODUCTS.map((prod, i) => {
          const role = getRole(i, active)
          const rs = roleStyle(role, mobile)
          if (role === 'center') {
            if (mobile && prod.mobileBottomOffset) rs.bottom = prod.mobileBottomOffset
            else if (!mobile && prod.bottomOffset) rs.bottom = prod.bottomOffset
          }
          const isCenter = role === 'center'
          const clickable = isCenter && !!prod.productImg
          return (
            <div
              key={prod.name}
              onClick={clickable ? () => setModalOpen(true) : undefined}
              style={{
                position: 'absolute',
                transition: TRANS,
                willChange: 'transform, filter, opacity',
                cursor: clickable ? 'pointer' : 'default',
                ...rs,
              }}
            >
              <img
                src={prod.img}
                alt={prod.name}
                draggable={false}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'contain',
                  display: 'block',
                  userSelect: 'none',
                }}
              />
            </div>
          )
        })}
        </div>{/* /charsRef */}

        {/* Bottom-left: info + nav */}
        {/* ── DESKTOP: info columna izquierda ── */}
        {!mobile && (
          <div style={{
            position: 'absolute',
            bottom: 68,
            left: 48,
            zIndex: 60,
            maxWidth: 320,
            opacity: visible ? 1 : 0,
            transform: visible ? 'translateY(0)' : 'translateY(8px)',
            transition: 'opacity 280ms ease, transform 280ms ease',
          }}>
            <div style={{ fontSize: 10, fontWeight: 600, color: 'rgba(255,255,255,0.65)', letterSpacing: '0.2em', textTransform: 'uppercase', marginBottom: 3 }}>
              {p.category}
            </div>
            <p style={{ fontSize: 'clamp(13px, 1.4vw, 15px)', fontWeight: 500, color: 'white', lineHeight: 1.65, marginBottom: 14, maxWidth: 270, textShadow: '0 1px 8px rgba(0,0,0,0.5)' }}>
              {p.desc}
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20, flexWrap: 'wrap' }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', paddingLeft: 8, borderLeft: '2px solid rgba(255,255,255,0.55)' }}>
                <span style={{ fontSize: 14, fontWeight: 700, color: 'white', letterSpacing: '0.04em' }}>{p.price} COP</span>
              </div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '3px 9px', borderRadius: 999, background: 'rgba(255,255,255,0.18)', border: '1px solid rgba(255,255,255,0.3)' }}>
                <span style={{ fontSize: 9, color: 'white', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase' }}>✦ Personalizable</span>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              {(['prev', 'next'] as const).map(dir => (
                <button key={dir} onClick={() => go(dir)}
                  style={{ width: 52, height: 52, borderRadius: '50%', border: '1.5px solid rgba(255,255,255,0.4)', background: 'rgba(255,255,255,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'white', transition: 'transform 140ms ease, background 140ms ease' }}
                  onMouseEnter={e => { e.currentTarget.style.transform = 'scale(1.1)'; e.currentTarget.style.background = 'rgba(255,255,255,0.22)' }}
                  onMouseLeave={e => { e.currentTarget.style.transform = 'scale(1)'; e.currentTarget.style.background = 'rgba(255,255,255,0.12)' }}
                  aria-label={dir === 'prev' ? 'Anterior' : 'Siguiente'}>
                  {dir === 'prev' ? <ArrowLeft size={20} strokeWidth={2} /> : <ArrowRight size={20} strokeWidth={2} />}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ── DESKTOP: urgencia sobre CTA ── */}
        {!mobile && (
          <div style={{ position: 'absolute', bottom: 148, right: 40, zIndex: 60, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 5, opacity: visible ? 1 : 0, transition: 'opacity 280ms ease' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ width: 7, height: 7, borderRadius: '50%', backgroundColor: '#FF4444', boxShadow: '0 0 6px #FF4444', display: 'inline-block', animation: 'pulse 1.5s infinite' }} />
              <span style={{ fontSize: 11, fontWeight: 600, color: 'rgba(255,255,255,0.9)', letterSpacing: '0.06em' }}>Solo {p.stock} disponibles</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ fontSize: 10, color: 'rgba(255,255,255,0.6)' }}>✦</span>
              <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.7)', letterSpacing: '0.04em' }}>{p.orders} pedidos esta semana</span>
            </div>
          </div>
        )}

        {/* ── MOBILE: panel inferior completo ── */}
        {mobile && (
          <div style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            zIndex: 60,
            padding: '12px 16px 20px',
            opacity: visible ? 1 : 0,
            transform: visible ? 'translateY(0)' : 'translateY(6px)',
            transition: 'opacity 280ms ease, transform 280ms ease',
          }}>
            {/* Fila 1: categoría + urgencia */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 2 }}>
              <span style={{ fontSize: 9, fontWeight: 600, color: 'rgba(255,255,255,0.75)', letterSpacing: '0.2em', textTransform: 'uppercase' }}>
                {p.category}
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <span style={{ width: 5, height: 5, borderRadius: '50%', backgroundColor: '#FF4444', boxShadow: '0 0 4px #FF4444', display: 'inline-block', animation: 'pulse 1.5s infinite', flexShrink: 0 }} />
                <span style={{ fontSize: 9, fontWeight: 600, color: 'rgba(255,255,255,0.85)', letterSpacing: '0.03em' }}>
                  Solo {p.stock} disponibles
                </span>
              </div>
            </div>

            {/* Fila 2: descripción */}
            <p style={{ fontSize: 12, fontWeight: 500, color: 'white', lineHeight: 1.55, marginBottom: 6, paddingRight: 8, textShadow: '0 1px 6px rgba(0,0,0,0.6)' }}>
              {p.desc}
            </p>

            {/* Fila 3: precio + pedidos */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ paddingLeft: 7, borderLeft: '2px solid rgba(255,255,255,0.5)' }}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: 'white', letterSpacing: '0.03em' }}>{p.price} COP</span>
                </div>
              </div>
              <span style={{ fontSize: 9, color: 'rgba(255,255,255,0.72)', letterSpacing: '0.03em' }}>
                ✦ {p.orders} pedidos esta semana
              </span>
            </div>

            {/* Fila 4: nav + contador + CTA */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {(['prev', 'next'] as const).map(dir => (
                <button key={dir} onClick={() => go(dir)}
                  style={{ width: 40, height: 40, borderRadius: '50%', border: '1.5px solid rgba(255,255,255,0.35)', background: 'rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'white', flexShrink: 0 }}
                  aria-label={dir === 'prev' ? 'Anterior' : 'Siguiente'}>
                  {dir === 'prev' ? <ArrowLeft size={16} strokeWidth={2} /> : <ArrowRight size={16} strokeWidth={2} />}
                </button>
              ))}
              <span style={{ fontFamily: "'Space Mono', monospace", fontSize: 10, color: 'rgba(255,255,255,0.4)', letterSpacing: '0.1em', marginLeft: 4 }}>
                {pad(active)}/{pad(N - 1)}
              </span>
              <div style={{ flex: 1 }} />
              <a href={`https://wa.me/573008278367?text=${encodeURIComponent(`¡Hola M-ART! Quiero personalizar una *${p.category}*. ¿Cómo lo hacemos?`)}`}
                target="_blank" rel="noopener noreferrer"
                style={{ display: 'flex', alignItems: 'center', gap: 6, textDecoration: 'none' }}>
                <span style={{ fontFamily: "'Anton', sans-serif", fontSize: 18, color: 'white', textTransform: 'uppercase', letterSpacing: '-0.01em', lineHeight: 1 }}>
                  PERSONALIZA EL TUYO
                </span>
                <ArrowRight size={16} strokeWidth={2.5} color="white" />
              </a>
            </div>
          </div>
        )}

        {/* ── DESKTOP: counter ── */}
        {!mobile && (
          <div style={{ position: 'absolute', bottom: 36, left: '50%', transform: 'translateX(-50%)', zIndex: 60, fontFamily: "'Space Mono', monospace", fontSize: 10, color: 'rgba(255,255,255,0.45)', letterSpacing: '0.15em', userSelect: 'none', whiteSpace: 'nowrap' }}>
            {pad(active)} / {pad(N - 1)}
          </div>
        )}

        {/* CTA — bottom right (desktop only) */}
        {!mobile && <a
          href={`https://wa.me/573008278367?text=${encodeURIComponent(`¡Hola M-ART! Quiero personalizar una *${p.category}*. ¿Cómo lo hacemos?`)}`}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            position: 'absolute',
            bottom: 72,
            right: 40,
            zIndex: 60,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-end',
            gap: 5,
            textDecoration: 'none',
            cursor: 'pointer',
            opacity: 0.9,
            transition: 'opacity 180ms ease',
          }}
          onMouseEnter={e => {
            e.currentTarget.style.opacity = '1'
            const line = e.currentTarget.querySelector('.cta-line') as HTMLElement
            if (line) line.style.transform = 'scaleX(1)'
          }}
          onMouseLeave={e => {
            e.currentTarget.style.opacity = '0.9'
            const line = e.currentTarget.querySelector('.cta-line') as HTMLElement
            if (line) line.style.transform = 'scaleX(0)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{
              fontFamily: "'Anton', sans-serif",
              fontSize: `clamp(20px, 3.5vw, 52px)`,
              color: 'white',
              textTransform: 'uppercase',
              letterSpacing: '-0.02em',
              lineHeight: 1,
            }}>
              PERSONALIZA EL TUYO
            </span>
            <ArrowRight
              size={mobile ? 18 : 28}
              strokeWidth={2.25}
              color="white"
              style={{ flexShrink: 0 }}
            />
          </div>
          <div
            className="cta-line"
            style={{
              width: '100%',
              height: 2,
              backgroundColor: 'white',
              opacity: 0.65,
              transform: 'scaleX(0)',
              transformOrigin: 'right',
              transition: `transform 200ms ${EASE}`,
            }}
          />
        </a>}

      </div>

      {/* Modal producto */}
      {modalOpen && p.productImg && (() => {
        const previewSize = mobile ? 260 : 380
        return (
          <div
            onClick={() => setModalOpen(false)}
            style={{ position: 'fixed', inset: 0, zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(6px)' }}
          >
            <div
              onClick={e => e.stopPropagation()}
              style={{
                position: 'relative',
                background: 'white',
                borderRadius: 20,
                padding: mobile ? 20 : 36,
                maxWidth: mobile ? '92vw' : 820,
                width: mobile ? undefined : '90vw',
                maxHeight: '92vh',
                overflowY: 'auto',
                display: 'flex',
                flexDirection: mobile ? 'column' : 'row',
                alignItems: mobile ? 'center' : 'flex-start',
                gap: mobile ? 14 : 36,
                boxShadow: '0 32px 80px rgba(0,0,0,0.45)',
                animation: 'fadeIn 220ms ease',
              }}
            >
              {/* Cerrar */}
              <button onClick={() => setModalOpen(false)} aria-label="Cerrar" style={{ position: 'absolute', top: 14, right: 14, width: 34, height: 34, borderRadius: '50%', border: 'none', background: 'rgba(0,0,0,0.08)', cursor: 'pointer', fontSize: 20, color: '#333', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>×</button>

              {/* ── Columna izquierda: preview ── */}
              <div style={{ flexShrink: 0 }}>
                <img src={p.productImg} alt={p.category} style={{ width: previewSize, height: previewSize, objectFit: 'contain', borderRadius: 12, display: designURL ? 'none' : 'block' }} />
                <canvas ref={canvasRef} style={{ width: previewSize, height: previewSize, borderRadius: 12, display: designURL ? 'block' : 'none' }} />
              </div>

              {/* ── Columna derecha: controles ── */}
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: mobile ? 'center' : 'flex-start', gap: 16, flex: 1, paddingTop: mobile ? 0 : 8, width: mobile ? '100%' : undefined }}>

                {/* Encabezado */}
                <div style={{ textAlign: mobile ? 'center' : 'left' }}>
                  <div style={{ fontFamily: "'Anton', sans-serif", fontSize: mobile ? 20 : 28, letterSpacing: '0.06em', color: '#111', textTransform: 'uppercase' }}>{p.category}</div>
                  <div style={{ fontWeight: 700, fontSize: mobile ? 15 : 20, color: p.bg, marginTop: 3 }}>{p.price} COP</div>
                </div>

                {/* Upload */}
                <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }}
                  onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f) }} />
                <div
                  onClick={() => fileRef.current?.click()}
                  onDragOver={e => e.preventDefault()}
                  onDrop={e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) handleFile(f) }}
                  style={{
                    width: '100%',
                    border: `2px dashed ${designURL ? p.bg : '#ccc'}`,
                    borderRadius: 12,
                    padding: mobile ? '14px 16px' : '20px 22px',
                    cursor: 'pointer',
                    textAlign: 'center',
                    background: designURL ? `${p.bg}0f` : '#fafafa',
                    transition: 'all 200ms ease',
                  }}
                >
                  {designURL ? (
                    <div style={{ fontSize: 13, color: p.bg, fontWeight: 600 }}>✓ Diseño cargado — click para cambiar</div>
                  ) : (
                    <>
                      <div style={{ fontSize: mobile ? 22 : 28, marginBottom: 6 }}>🖼️</div>
                      <div style={{ fontSize: mobile ? 13 : 15, fontWeight: 600, color: '#333' }}>Sube tu diseño</div>
                      <div style={{ fontSize: mobile ? 11 : 12, color: '#888', marginTop: 3 }}>JPG, PNG o SVG · arrastra o haz click</div>
                    </>
                  )}
                </div>

                {/* Descripción */}
                <div style={{ fontSize: mobile ? 12 : 13, color: '#666', textAlign: mobile ? 'center' : 'left', lineHeight: 1.6 }}>{p.desc}</div>

                {/* CTA shimmer */}
                <a
                  href={`https://wa.me/573008278367?text=${encodeURIComponent(`¡Hola M-ART! Quiero personalizar una *${p.category}*. ¿Cómo lo hacemos?`)}`}
                  target="_blank" rel="noopener noreferrer"
                  className="btn-shimmer"
                  style={{
                    display: 'inline-flex', alignItems: 'center', gap: 8,
                    padding: mobile ? '12px 24px' : '15px 32px',
                    borderRadius: 999, background: p.bg, color: 'white',
                    textDecoration: 'none', fontFamily: "'Anton', sans-serif",
                    fontSize: mobile ? 16 : 20, letterSpacing: '0.05em',
                    textTransform: 'uppercase', boxShadow: `0 4px 20px ${p.bg}55`,
                    alignSelf: mobile ? 'center' : 'flex-start',
                  }}
                >
                  Personaliza el tuyo →
                </a>
              </div>
            </div>
          </div>
        )
      })()}
    </div>
  )
}
