export function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function cancelAnimations(element: Element | null) {
  element?.getAnimations().forEach((animation) => animation.cancel())
}
