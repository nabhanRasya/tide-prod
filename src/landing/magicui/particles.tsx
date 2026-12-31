"use client"

import React, {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
} from "react"

import { cn } from "./utils"

interface MousePosition {
  x: number
  y: number
}

// Tide: pelacakan kursor dimatikan agar tidak merender ulang di tiap gerakan.
const POSISI: MousePosition = {x: 0, y: 0}

interface ParticlesProps extends ComponentPropsWithoutRef<"div"> {
  /** The class name for the component. */
  className?: string
  /** The number of particles. */
  quantity?: number
  /** The staticity of the particles. */
  staticity?: number
  /** The ease of the particles. */
  ease?: number
  /** The size of the particles. */
  size?: number
  /** Whether to refresh the particles. */
  refresh?: boolean
  /** The color of the particles. */
  color?: string
  /** The x velocity of the particles. */
  vx?: number
  /** The y velocity of the particles. */
  vy?: number
}

function hexToRgb(hex: string): number[] {
  hex = hex.replace("#", "")

  if (hex.length === 3) {
    hex = hex
      .split("")
      .map((char) => char + char)
      .join("")
  }

  const hexInt = parseInt(hex, 16)
  const red = (hexInt >> 16) & 255
  const green = (hexInt >> 8) & 255
  const blue = hexInt & 255
  return [red, green, blue]
}

type Circle = {
  x: number
  y: number
  translateX: number
  translateY: number
  size: number
  alpha: number
  targetAlpha: number
  dx: number
  dy: number
  magnetism: number
}

export const Particles: React.FC<ParticlesProps> = ({
  className = "",
  quantity = 100,
  staticity = 50,
  ease = 50,
  size = 0.4,
  refresh = false,
  color = "#ffffff",
  vx = 0,
  vy = 0,
  ...props
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const canvasContainerRef = useRef<HTMLDivElement>(null)
  const context = useRef<CanvasRenderingContext2D | null>(null)
  const circles = useRef<Circle[]>([])
  const mousePosition = POSISI
  const mouse = useRef<{ x: number; y: number }>({ x: 0, y: 0 })
  const canvasSize = useRef<{ w: number; h: number }>({ w: 0, h: 0 })
  const dpr = typeof window !== "undefined" ? Math.min(window.devicePixelRatio || 1, 2) : 1
  const rafID = useRef<number | null>(null)
  const resizeTimeout = useRef<ReturnType<typeof setTimeout> | null>(null)
  const initCanvasRef = useRef<() => void>(() => {})
  const onMouseMoveRef = useRef<() => void>(() => {})
  const animateRef = useRef<() => void>(() => {})

  useEffect(() => {
    const container = canvasContainerRef.current
    if (!container) return

    if (canvasRef.current) {
      context.current = canvasRef.current.getContext("2d")
    }
    initCanvasRef.current()
    animateRef.current()

    const onVisibilityChange = () => {
      if (document.hidden) {
        if (rafID.current != null) {
          window.cancelAnimationFrame(rafID.current)
          rafID.current = null
        }
      } else if (rafID.current == null) {
        animateRef.current()
      }
    }
    document.addEventListener("visibilitychange", onVisibilityChange)

    const resizeObserver = new ResizeObserver(() => {
      if (resizeTimeout.current) {
        clearTimeout(resizeTimeout.current)
      }
      const { w, h } = canvasSize.current
      if (container.offsetWidth === w && container.offsetHeight === h) return

      resizeTimeout.current = setTimeout(() => {
        initCanvasRef.current()
      }, 200)
    })
    resizeObserver.observe(container)

    return () => {
      if (rafID.current != null) {
        window.cancelAnimationFrame(rafID.current)
        rafID.current = null
      }
      if (resizeTimeout.current) {
        clearTimeout(resizeTimeout.current)
      }
      document.removeEventListener("visibilitychange", onVisibilityChange)
      resizeObserver.disconnect()
    }
  }, [color])

  useEffect(() => {
    onMouseMoveRef.current()
  }, [mousePosition.x, mousePosition.y])

  useEffect(() => {
    initCanvasRef.current()
  }, [refresh, quantity])

  const onMouseMove = () => {
    if (canvasRef.current) {
      const rect = canvasRef.current.getBoundingClientRect()
      const { w, h } = canvasSize.current
      const x = mousePosition.x - rect.left - w / 2
      const y = mousePosition.y - rect.top - h / 2
      const inside = x < w / 2 && x > -w / 2 && y < h / 2 && y > -h / 2
      if (inside) {
        mouse.current.x = x
        mouse.current.y = y
      }
    }
  }

  const initCanvas = () => {
    if (canvasContainerRef.current && canvasRef.current && context.current) {
      canvasSize.current.w = canvasContainerRef.current.offsetWidth
      canvasSize.current.h = canvasContainerRef.current.offsetHeight

      canvasRef.current.width = canvasSize.current.w * dpr
      canvasRef.current.height = canvasSize.current.h * dpr
      canvasRef.current.style.width = `${canvasSize.current.w}px`
      canvasRef.current.style.height = `${canvasSize.current.h}px`
      context.current.setTransform(dpr, 0, 0, dpr, 0, 0)

      circles.current = []
      for (let i = 0; i < quantity; i++) {
        const circle = circleParams()
        drawCircle(circle)
      }
    }
  }

  const circleParams = (): Circle => {
    const x = Math.floor(Math.random() * canvasSize.current.w)
    const y = Math.floor(Math.random() * canvasSize.current.h)
    const translateX = 0
    const translateY = 0
    const pSize = Math.floor(Math.random() * 2) + size
    const alpha = 0
    const targetAlpha = parseFloat((Math.random() * 0.6 + 0.1).toFixed(1))
    const dx = (Math.random() - 0.5) * 0.1
    const dy = (Math.random() - 0.5) * 0.1
    const magnetism = 0.1 + Math.random() * 4
    return {
      x,
      y,
      translateX,
      translateY,
      size: pSize,
      alpha,
      targetAlpha,
      dx,
      dy,
      magnetism,
    }
  }

  const rgbStr = hexToRgb(color).join(", ")

  const drawCircle = (circle: Circle, update = false) => {
    const ctx = context.current
    if (ctx) {
      const { x, y, translateX, translateY, size: r, alpha } = circle
      ctx.beginPath()
      ctx.arc(x + translateX, y + translateY, r, 0, 2 * Math.PI)
      ctx.fillStyle = `rgba(${rgbStr}, ${alpha})`
      ctx.fill()

      if (!update) {
        circles.current.push(circle)
      }
    }
  }

  const clearContext = () => {
    if (context.current) {
      context.current.clearRect(
        0,
        0,
        canvasSize.current.w,
        canvasSize.current.h
      )
    }
  }

  const animate = () => {
    if (document.hidden) {
      rafID.current = null
      return
    }
    clearContext()
    const w = canvasSize.current.w
    const h = canvasSize.current.h
    const list = circles.current
    for (let i = list.length - 1; i >= 0; i--) {
      const circle = list[i]
      const cx = circle.x + circle.translateX
      const cy = circle.y + circle.translateY
      const closestEdge = Math.min(
        cx - circle.size,
        w - cx - circle.size,
        cy - circle.size,
        h - cy - circle.size
      )
      const remapClosestEdge = closestEdge <= 0 ? 0 : Math.min(1, closestEdge / 20)
      if (remapClosestEdge >= 1) {
        circle.alpha = Math.min(circle.targetAlpha, circle.alpha + 0.02)
      } else {
        circle.alpha = circle.targetAlpha * remapClosestEdge
      }
      circle.x += circle.dx + vx
      circle.y += circle.dy + vy
      circle.translateX +=
        (mouse.current.x / (staticity / circle.magnetism) - circle.translateX) /
        ease
      circle.translateY +=
        (mouse.current.y / (staticity / circle.magnetism) - circle.translateY) /
        ease

      drawCircle(circle, true)

      if (
        circle.x < -circle.size ||
        circle.x > w + circle.size ||
        circle.y < -circle.size ||
        circle.y > h + circle.size
      ) {
        list.splice(i, 1)
        const newCircle = circleParams()
        drawCircle(newCircle)
      }
    }
    rafID.current = window.requestAnimationFrame(animateRef.current)
  }

  // Layout effects run before the passive effects above that call these.
  useLayoutEffect(() => {
    initCanvasRef.current = initCanvas
    onMouseMoveRef.current = onMouseMove
    animateRef.current = animate
  })

  return (
    <div
      className={cn("pointer-events-none", className)}
      ref={canvasContainerRef}
      aria-hidden="true"
      {...props}
    >
      <canvas ref={canvasRef} className="size-full" />
    </div>
  )
}
