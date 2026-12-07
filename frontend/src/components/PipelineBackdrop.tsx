import { useEffect, useRef } from 'react'
import { motion } from 'framer-motion'

interface PipelineBackdropProps {
  isAnalyzing?: boolean
  detectedTechnology?: string
}

interface StageNode {
  id: number
  label: string
  meta: string
  rx: number
  ry: number
}

interface StageEdge {
  from: number
  to: number
  cpOffsetY: number
}

interface Packet {
  edgeIndex: number
  t: number
  speed: number
  size: number
}

interface FloatingToken {
  text: string
  rx: number
  ry: number
  vy: number
  alpha: number
}

const STAGE_NODES: StageNode[] = [
  { id: 0, label: 'git push', meta: 'main@7c3f1a', rx: 0.36, ry: 0.76 },
  { id: 1, label: 'checkout', meta: 'actions/v4', rx: 0.46, ry: 0.57 },
  { id: 2, label: 'stack detect', meta: 'ast + lockfile', rx: 0.56, ry: 0.34 },
  { id: 3, label: 'cache restore', meta: 'hit 94%', rx: 0.58, ry: 0.69 },
  { id: 4, label: 'lint & audit', meta: '0 issues', rx: 0.69, ry: 0.21 },
  { id: 5, label: 'build artifact', meta: '14.2s', rx: 0.71, ry: 0.48 },
  { id: 6, label: 'test matrix', meta: '3/3 passed', rx: 0.73, ry: 0.76 },
  { id: 7, label: 'containerize', meta: 'ghcr.io', rx: 0.84, ry: 0.34 },
  { id: 8, label: 'smoke verify', meta: '200 OK', rx: 0.85, ry: 0.63 },
  { id: 9, label: 'deploy prod', meta: 'live', rx: 0.93, ry: 0.48 },
]

const STAGE_EDGES: StageEdge[] = [
  { from: 0, to: 1, cpOffsetY: -20 },
  { from: 1, to: 2, cpOffsetY: -35 },
  { from: 1, to: 3, cpOffsetY: 30 },
  { from: 2, to: 4, cpOffsetY: -24 },
  { from: 2, to: 5, cpOffsetY: 18 },
  { from: 3, to: 5, cpOffsetY: -20 },
  { from: 3, to: 6, cpOffsetY: 22 },
  { from: 4, to: 7, cpOffsetY: 20 },
  { from: 5, to: 7, cpOffsetY: -18 },
  { from: 5, to: 8, cpOffsetY: 18 },
  { from: 6, to: 8, cpOffsetY: -18 },
  { from: 7, to: 9, cpOffsetY: 16 },
  { from: 8, to: 9, cpOffsetY: -16 },
]

const CODE_TOKENS = [
  'on: [push, pull_request]',
  'runs-on: ubuntu-latest',
  'uses: actions/checkout@v4',
  'cache: maven',
  'cache: pip',
  'npm ci && npm test',
  'mvn -B package',
  'pytest --cov',
  'steps: [build, verify]',
  'status: healthy',
]

function cubicBezierPoint(
  p0x: number,
  p0y: number,
  p1x: number,
  p1y: number,
  p2x: number,
  p2y: number,
  p3x: number,
  p3y: number,
  t: number,
): { x: number; y: number } {
  const u = 1 - t
  const tt = t * t
  const uu = u * u
  const uuu = uu * u
  const ttt = tt * t

  return {
    x: uuu * p0x + 3 * uu * t * p1x + 3 * u * tt * p2x + ttt * p3x,
    y: uuu * p0y + 3 * uu * t * p1y + 3 * u * tt * p2y + ttt * p3y,
  }
}

export default function PipelineBackdrop({
  isAnalyzing = false,
  detectedTechnology,
}: PipelineBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const analyzingRef = useRef(isAnalyzing)
  const techRef = useRef(detectedTechnology)

  useEffect(() => {
    analyzingRef.current = isAnalyzing
  }, [isAnalyzing])

  useEffect(() => {
    techRef.current = detectedTechnology
  }, [detectedTechnology])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let width = window.innerWidth
    let height = window.innerHeight
    let dpr = Math.min(window.devicePixelRatio || 1, 2)

    const resize = () => {
      width = window.innerWidth
      height = window.innerHeight
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    resize()
    window.addEventListener('resize', resize)

    const packets: Packet[] = STAGE_EDGES.flatMap((_, edgeIndex) => [
      {
        edgeIndex,
        t: (edgeIndex * 0.17) % 1,
        speed: 0.0024 + (edgeIndex % 3) * 0.00055,
        size: 2.3,
      },
      {
        edgeIndex,
        t: (edgeIndex * 0.17 + 0.52) % 1,
        speed: 0.0021 + ((edgeIndex + 1) % 3) * 0.00045,
        size: 1.7,
      },
    ])

    const nodePulses = new Float32Array(STAGE_NODES.length)

    const floatingTokens: FloatingToken[] = CODE_TOKENS.map((text, idx) => ({
      text,
      rx: 0.42 + ((idx * 0.19) % 0.52),
      ry: (idx * 0.11 + 0.08) % 0.92,
      vy: 0.00018 + (idx % 4) * 0.00005,
      alpha: 0.045 + (idx % 3) * 0.02,
    }))

    let speedMultiplier = 1
    let time = 0
    let animationFrameId = 0

    const drawFrame = () => {
      const targetSpeed = analyzingRef.current ? 2.8 : 1
      speedMultiplier += (targetSpeed - speedMultiplier) * 0.05
      time += 0.016 * speedMultiplier

      ctx.clearRect(0, 0, width, height)

      // Subtle dark base gradient
      const bgGrad = ctx.createRadialGradient(
        width * 0.68,
        height * 0.45,
        40,
        width * 0.55,
        height * 0.5,
        Math.max(width, height) * 0.85,
      )
      bgGrad.addColorStop(0, '#071b14')
      bgGrad.addColorStop(0.45, '#030b08')
      bgGrad.addColorStop(1, '#000000')
      ctx.fillStyle = bgGrad
      ctx.fillRect(0, 0, width, height)

      // Subtle architectural DevOps dot grid
      const gridSpacing = 38
      ctx.fillStyle = 'rgba(255, 255, 255, 0.045)'
      for (let gx = (width % gridSpacing) / 2; gx < width; gx += gridSpacing) {
        for (let gy = (height % gridSpacing) / 2; gy < height; gy += gridSpacing) {
          ctx.fillRect(gx, gy, 1, 1)
        }
      }

      // Floating subtle YAML/CLI telemetry tokens
      ctx.font = "500 11px 'JetBrains Mono', monospace"
      for (const token of floatingTokens) {
        if (!reducedMotion) {
          token.ry -= token.vy * speedMultiplier
          if (token.ry < -0.05) token.ry = 1.05
        }
        const tx = token.rx * width
        const ty = token.ry * height
        const boost = analyzingRef.current ? 1.5 : 1
        ctx.fillStyle = `rgba(110, 231, 183, ${token.alpha * boost})`
        ctx.fillText(token.text, tx, ty)
      }

      // Compute node screen coordinates with gentle breathing motion
      const coords = STAGE_NODES.map((node, i) => {
        const driftX = reducedMotion ? 0 : Math.sin(time * 0.7 + i * 0.9) * 5
        const driftY = reducedMotion ? 0 : Math.cos(time * 0.6 + i * 1.1) * 5
        return {
          x: node.rx * width + driftX,
          y: node.ry * height + driftY,
        }
      })

      // Draw pipeline Bezier tracks
      for (const edge of STAGE_EDGES) {
        const start = coords[edge.from]
        const end = coords[edge.to]
        const dx = end.x - start.x
        const cp1x = start.x + dx * 0.45
        const cp1y = start.y + edge.cpOffsetY * 0.35
        const cp2x = end.x - dx * 0.45
        const cp2y = end.y - edge.cpOffsetY * 0.35

        ctx.beginPath()
        ctx.moveTo(start.x, start.y)
        ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, end.x, end.y)
        ctx.strokeStyle = analyzingRef.current
          ? 'rgba(16, 185, 129, 0.24)'
          : 'rgba(16, 185, 129, 0.13)'
        ctx.lineWidth = 1.25
        ctx.stroke()

        // Inner hairline highlight
        ctx.beginPath()
        ctx.moveTo(start.x, start.y)
        ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, end.x, end.y)
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)'
        ctx.lineWidth = 0.6
        ctx.stroke()
      }

      // Update & draw flowing CI/CD packets
      for (const packet of packets) {
        if (!reducedMotion) {
          packet.t += packet.speed * speedMultiplier
          if (packet.t >= 1) {
            packet.t -= 1
            const destNode = STAGE_EDGES[packet.edgeIndex].to
            nodePulses[destNode] = 1
          }
        }

        const edge = STAGE_EDGES[packet.edgeIndex]
        const start = coords[edge.from]
        const end = coords[edge.to]
        const dx = end.x - start.x
        const cp1x = start.x + dx * 0.45
        const cp1y = start.y + edge.cpOffsetY * 0.35
        const cp2x = end.x - dx * 0.45
        const cp2y = end.y - edge.cpOffsetY * 0.35

        // Draw luminous trail
        const trailSteps = 8
        for (let s = trailSteps; s >= 1; s--) {
          const tt = Math.max(0, packet.t - s * 0.015)
          const pt = cubicBezierPoint(
            start.x,
            start.y,
            cp1x,
            cp1y,
            cp2x,
            cp2y,
            end.x,
            end.y,
            tt,
          )
          const fade = (1 - s / (trailSteps + 1)) * 0.42
          ctx.beginPath()
          ctx.arc(pt.x, pt.y, packet.size * (1 - s * 0.06), 0, Math.PI * 2)
          ctx.fillStyle = `rgba(16, 185, 129, ${fade})`
          ctx.fill()
        }

        // Draw bright packet head
        const head = cubicBezierPoint(
          start.x,
          start.y,
          cp1x,
          cp1y,
          cp2x,
          cp2y,
          end.x,
          end.y,
          packet.t,
        )
        const glow = ctx.createRadialGradient(head.x, head.y, 0, head.x, head.y, packet.size * 5)
        glow.addColorStop(0, 'rgba(236, 253, 245, 0.95)')
        glow.addColorStop(0.35, 'rgba(16, 185, 129, 0.6)')
        glow.addColorStop(1, 'rgba(16, 185, 129, 0)')
        ctx.beginPath()
        ctx.arc(head.x, head.y, packet.size * 5, 0, Math.PI * 2)
        ctx.fillStyle = glow
        ctx.fill()
      }

      // Draw DAG stage nodes & micro-labels
      for (let i = 0; i < STAGE_NODES.length; i++) {
        nodePulses[i] = Math.max(0, nodePulses[i] - 0.025)
        const pulse = nodePulses[i]
        const { x, y } = coords[i]
        const node = STAGE_NODES[i]

        // Expanding ripple ring when a packet lands
        if (pulse > 0.02) {
          ctx.beginPath()
          ctx.arc(x, y, 8 + (1 - pulse) * 20, 0, Math.PI * 2)
          ctx.strokeStyle = `rgba(16, 185, 129, ${pulse * 0.45})`
          ctx.lineWidth = 1.2
          ctx.stroke()
        }

        // Outer glass ring
        ctx.beginPath()
        ctx.arc(x, y, 7, 0, Math.PI * 2)
        ctx.fillStyle = 'rgba(4, 14, 10, 0.85)'
        ctx.fill()
        ctx.strokeStyle =
          pulse > 0.15
            ? `rgba(110, 231, 183, ${0.4 + pulse * 0.5})`
            : 'rgba(255, 255, 255, 0.16)'
        ctx.lineWidth = 1.2
        ctx.stroke()

        // Core emerald indicator dot
        ctx.beginPath()
        ctx.arc(x, y, 2.6 + pulse * 0.9, 0, Math.PI * 2)
        ctx.fillStyle = pulse > 0.2 ? '#6ee7b7' : '#10b981'
        ctx.fill()

        // Stage label (hide far-left nodes on narrow mobile screens so text stays clean)
        if (width >= 768 || node.rx > 0.5) {
          const labelText =
            i === 2 && techRef.current ? techRef.current.toLowerCase() : node.label
          ctx.font = "500 10.5px 'JetBrains Mono', monospace"
          ctx.fillStyle = `rgba(255, 255, 255, ${0.34 + pulse * 0.35})`
          ctx.fillText(labelText, x + 13, y + 3)
        }
      }

      if (!reducedMotion) {
        animationFrameId = window.requestAnimationFrame(drawFrame)
      }
    }

    drawFrame()

    return () => {
      window.removeEventListener('resize', resize)
      if (animationFrameId) {
        window.cancelAnimationFrame(animationFrameId)
      }
    }
  }, [])

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        overflow: 'hidden',
        pointerEvents: 'none',
      }}
    >
      <canvas ref={canvasRef} style={{ position: 'absolute', inset: 0, display: 'block' }} />

      {/* Emerald Aurora atmospheric glow */}
      <motion.div
        animate={{
          opacity: isAnalyzing ? [0.22, 0.36, 0.22] : [0.14, 0.22, 0.14],
          scale: isAnalyzing ? [1, 1.06, 1] : [1, 1.03, 1],
        }}
        transition={{
          duration: isAnalyzing ? 2.4 : 7,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        style={{
          position: 'absolute',
          top: '-14%',
          left: '52%',
          transform: 'translateX(-50%)',
          width: '1040px',
          height: '740px',
          background:
            'radial-gradient(ellipse at 50% 35%, rgba(16,185,129,0.22) 0%, rgba(4,120,87,0.12) 38%, transparent 70%)',
        }}
      />

      {/* Left readability vignette so bottom-left headline & controls stay crisp */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'linear-gradient(to right, rgba(0,0,0,0.68) 0%, rgba(0,0,0,0.34) 42%, rgba(0,0,0,0.08) 100%)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'linear-gradient(to bottom, rgba(0,0,0,0.25) 0%, transparent 25%, transparent 65%, rgba(0,0,0,0.35) 100%)',
        }}
      />
    </div>
  )
}
