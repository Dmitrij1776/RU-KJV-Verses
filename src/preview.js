import { targetAt } from './target.js'
import { showCard } from './card.js'
import { address } from './match.js'

export function mount(load, reader = false) {
  let card, active, pending, leaving
  function close() {
    clearTimeout(pending)
    clearTimeout(leaving)
    card?.remove()
    card = active = leaving = null
  }

  function leave() {
    if (!leaving && active) leaving = setTimeout(close, 320)
  }

  async function inspect(target, point) {
    const ref = target.isConnected && targetAt(target, point, reader)
    if (!ref) return leave()
    clearTimeout(leaving)
    leaving = null
    if (active?.title === address(ref) && active.target === target) return
    close()
    const request = active = { title: address(ref), target }
    try {
      const rows = await load(ref)
      if (request !== active) return
      if (!target.isConnected || !rows?.length) return close()
      const rect = target.getBoundingClientRect()
      card = showCard(ref, rows, point ?? { x: rect.left + rect.width / 2, y: rect.top })
    } catch (error) {
      if (request === active) close()
      console.warn('RU-KJV-Verses', error)
    }
  }

  function schedule(event, point) {
    // Outline links navigate within the chapter. Cancel even a pending preview.
    if (reader && event.target.closest?.('.chapter-outline')) return close()
    clearTimeout(pending)
    if (event.target === card) {
      clearTimeout(leaving)
      leaving = null
      return
    }
    if (!point && card?.shadowRoot.activeElement) return
    if (active && event.target !== active.target) leave()
    pending = setTimeout(() => inspect(event.target, point), 90)
  }

  document.addEventListener('pointermove', event => {
    if (event.pointerType !== 'touch' && !event.buttons) schedule(event, { x: event.clientX, y: event.clientY })
  }, true)
  document.addEventListener('focusin', event => {
    if (event.target.matches?.(':focus-visible')) schedule(event)
  }, true)
  document.addEventListener('focusout', event => {
    if (event.target === card || event.target === active?.target) leave()
  }, true)
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') close()
    if (event.key === 'Tab' && !event.shiftKey && card && event.target === active.target) {
      event.preventDefault()
      card.shadowRoot.querySelector('a').focus()
    }
  }, true)
  document.addEventListener('pointerout', e => { if (!e.relatedTarget) close() }, true)
  document.addEventListener('pointerdown', e => { if (e.target !== card) close() }, true)
  window.addEventListener('scroll', close, true)
  window.addEventListener('resize', close)
  window.addEventListener('blur', close)
}
