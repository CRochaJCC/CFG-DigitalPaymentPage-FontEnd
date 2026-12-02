import { createApp } from 'vue'
import { afterEach, describe, expect, it } from 'vitest'
import App from './App.vue'

describe('application banner', () => {
  let app
  let container

  afterEach(() => {
    app?.unmount()
    container?.remove()
  })

  it('displays the complete banner above the logo in its original header position', () => {
    container = document.createElement('div')
    document.body.append(container)
    app = createApp(App)
    app.mount(container)

    const banner = container.querySelector('.site-banner img')
    const header = container.querySelector('.site-header')
    const logo = header.querySelector('.brand img')
    const form = container.querySelector('.form-card')

    expect(container.querySelector('.masthead')).toBeNull()
    expect(logo.getAttribute('alt')).toBe('CanAccede International Management Ltd')
    expect(banner.getAttribute('alt')).toBe(
      'Canaccede Financial Group. We are here to help.',
    )
    expect(container.querySelector('.secure-label')).toBeNull()
    expect(banner.compareDocumentPosition(logo) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(banner.compareDocumentPosition(header) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(header.compareDocumentPosition(form) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })
})
