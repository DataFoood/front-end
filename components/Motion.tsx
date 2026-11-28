'use client'

import { LazyMotion, MotionConfig, domMax, m, useScroll, useTransform, useReducedMotion } from 'motion/react'
import { useRef, type ReactNode } from 'react'

export function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={domMax} strict>
      <MotionConfig reducedMotion="user" transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}>
        {children}
      </MotionConfig>
    </LazyMotion>
  )
}

/** A janela da foto abre com a rolagem e se fecha ao voltar, sem prender o scroll. */
export function ScrollOpening({ children, className = '' }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 95%', 'start 35%'] })
  const clipPath = useTransform(scrollYProgress, [0, 1], ['inset(12% 8% 8% 8% round 80px)', 'inset(0% 0% 0% 0% round 16px)'])
  const y = useTransform(scrollYProgress, [0, 1], [55, 0])
  return <div ref={ref} className={className}><m.div className="scroll-opening" style={reduced ? { clipPath: 'none', y: 0 } : { clipPath, y }}>{children}</m.div></div>
}

export function Reveal({ children, className = '', delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  return (
    <m.div className={className} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }} transition={{ duration: 0.7, delay }}>
      {children}
    </m.div>
  )
}
