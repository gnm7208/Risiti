import 'fake-indexeddb/auto'
import '@testing-library/jest-dom/vitest'

// jsdom has no modal dialogs. This is enough to show and hide one.
HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
  this.open = true
}
HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
  this.open = false
}

// Nor does it match media queries or scroll.
window.matchMedia ??= ((query: string) => ({ matches: false, media: query })) as typeof window.matchMedia
window.scrollTo = () => undefined
