import { useEffect, useRef } from 'react'
import { CountUp } from 'countup.js'

interface Props {
  value: number
  format: (n: number) => string
}

/** Counts from the figure currently shown to the new one. */
export default function CountingNumber({ value, format }: Props) {
  const ref = useRef<HTMLSpanElement>(null)
  const shown = useRef(value)
  const text = format(value)

  useEffect(() => {
    const counter = new CountUp(ref.current!, value, {
      startVal: shown.current,
      // two places so 8.9 is not rounded to 9 before it reaches the formatter
      decimalPlaces: 2,
      duration: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 0 : 0.6,
      formattingFn: n => {
        shown.current = n
        return format(n)
      },
    })
    counter.start()
    return () => counter.pauseResume()
  // `text` stands in for `format`, which is a new function on every render and would cut the count short
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, text])

  return <span ref={ref} />
}
