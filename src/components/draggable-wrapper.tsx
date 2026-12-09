"use client"

import { useEffect, useRef, type HTMLAttributes } from "react"
import { cn } from "@/lib/utils"

/** Píxeles que hay que mover el mouse antes de considerar que es un arrastre y no un click. */
const DRAG_THRESHOLD = 5
/** Desaceleración de la inercia (por milisegundo). Más alto = se frena antes. */
const FRICTION = 0.004
/** Velocidad (px/ms) por debajo de la cual la inercia se detiene. */
const MIN_VELOCITY = 0.02
/** Si el mouse se quedó quieto más de esto antes de soltar, no hay inercia. */
const RELEASE_IDLE_MS = 80

/**
 * Scroll horizontal arrastrando con el mouse, con inercia al soltar.
 * En pantallas táctiles no hace nada: se usa el scroll nativo.
 */
const useDragScroll = () => {
	const ref = useRef<HTMLDivElement>(null)

	useEffect(() => {
		const el = ref.current
		if (!el) return

		let pointerId: number | null = null
		let dragging = false
		let suppressClick = false
		let startX = 0
		let startScroll = 0
		let position = 0
		let lastX = 0
		let lastTime = 0
		let velocity = 0
		let frame = 0
		let max = 0

		const cancelFrame = () => {
			cancelAnimationFrame(frame)
			frame = 0
		}

		const scheduleScroll = () => {
			if (frame) return
			frame = requestAnimationFrame(() => {
				frame = 0
				el.scrollLeft = position
			})
		}

		const runMomentum = () => {
			let previous = performance.now()

			const step = (now: number) => {
				const dt = now - previous
				previous = now
				velocity *= Math.exp(-FRICTION * dt)
				position = Math.min(max, Math.max(0, position + velocity * dt))
				el.scrollLeft = position

				const atEdge = position <= 0 || position >= max
				frame = Math.abs(velocity) < MIN_VELOCITY || atEdge ? 0 : requestAnimationFrame(step)
			}

			frame = requestAnimationFrame(step)
		}

		const onPointerDown = (e: PointerEvent) => {
			if (e.pointerType !== "mouse" || e.button !== 0) return
			cancelFrame()
			pointerId = e.pointerId
			dragging = false
			velocity = 0
			startX = lastX = e.clientX
			lastTime = e.timeStamp
			startScroll = position = el.scrollLeft
			max = el.scrollWidth - el.clientWidth
		}

		const onPointerMove = (e: PointerEvent) => {
			if (e.pointerId !== pointerId) return
			const dx = e.clientX - startX

			if (!dragging) {
				if (Math.abs(dx) < DRAG_THRESHOLD) return
				dragging = true
				// La captura se activa recién aquí para no romper los clicks normales en los links
				el.setPointerCapture(e.pointerId)
				el.dataset.dragging = ""
			}

			const dt = e.timeStamp - lastTime
			if (dt > 0) velocity = 0.8 * ((lastX - e.clientX) / dt) + 0.2 * velocity
			lastX = e.clientX
			lastTime = e.timeStamp

			position = Math.min(max, Math.max(0, startScroll - dx))
			scheduleScroll()
		}

		const endDrag = (e: PointerEvent, withMomentum: boolean) => {
			if (e.pointerId !== pointerId) return
			pointerId = null
			if (!dragging) return

			dragging = false
			delete el.dataset.dragging
			cancelFrame()
			el.scrollLeft = position

			// Evita que el click que dispara el navegador al soltar abra un link
			suppressClick = true
			setTimeout(() => (suppressClick = false))

			if (withMomentum && e.timeStamp - lastTime < RELEASE_IDLE_MS) runMomentum()
		}

		const onPointerUp = (e: PointerEvent) => endDrag(e, true)
		const onPointerCancel = (e: PointerEvent) => endDrag(e, false)

		const onClickCapture = (e: MouseEvent) => {
			if (!suppressClick) return
			e.preventDefault()
			e.stopPropagation()
			suppressClick = false
		}

		const onDragStart = (e: DragEvent) => e.preventDefault()

		el.addEventListener("pointerdown", onPointerDown)
		el.addEventListener("pointermove", onPointerMove)
		el.addEventListener("pointerup", onPointerUp)
		el.addEventListener("pointercancel", onPointerCancel)
		el.addEventListener("click", onClickCapture, true)
		el.addEventListener("dragstart", onDragStart)
		el.addEventListener("wheel", cancelFrame, { passive: true })

		return () => {
			cancelFrame()
			el.removeEventListener("pointerdown", onPointerDown)
			el.removeEventListener("pointermove", onPointerMove)
			el.removeEventListener("pointerup", onPointerUp)
			el.removeEventListener("pointercancel", onPointerCancel)
			el.removeEventListener("click", onClickCapture, true)
			el.removeEventListener("dragstart", onDragStart)
			el.removeEventListener("wheel", cancelFrame)
		}
	}, [])

	return ref
}

type Props = HTMLAttributes<HTMLDivElement>

export const DraggableWrapper: React.FC<Props> = ({ className, children, ...delegated }) => {
	const ref = useDragScroll()

	return (
		<div
			ref={ref}
			// Mientras se arrastra: cursor de agarre y sin hover en los hijos (evita repintados)
			className={cn("data-dragging:cursor-grabbing data-dragging:*:pointer-events-none", className)}
			{...delegated}
		>
			{children}
		</div>
	)
}
