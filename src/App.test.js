import { createApp } from 'vue'
import { afterEach, describe, expect, it } from 'vitest'
import App from './App.vue'

describe('application shell', () => {
  let app
  let container

  afterEach(() => {
    app?.unmount()
    container?.remove()
  })

  it('renders the welcome information before the verification form and the accessible banner', () => {
    container = document.createElement('div')
    document.body.append(container)
    app = createApp(App)
    app.mount(container)

    const banner = container.querySelector('.site-banner')
    const welcome = container.querySelector('.customer-info')
    const form = container.querySelector('.form-card')

    expect(banner).not.toBeNull()
    expect(welcome).not.toBeNull()
    expect(form).not.toBeNull()
    expect(banner.getAttribute('role')).toBe('img')
    expect(banner.getAttribute('aria-label')).toBe(
      'Canaccede Financial Group. We are here to help.',
    )
    expect(welcome.querySelector('h1')?.textContent).toBe('Welcome to the payment portal')
    expect(welcome.querySelector('p')?.textContent.replace(/\s+/g, ' ').trim()).toBe(
      'Here you can make secure online payments through the ZoomRails platform. To continue, we need to authenticate your identity. If you need assistance, please contact our Customer Experience line.',
    )
    expect(welcome.getAttribute('lang')).toBe('en')
    expect(welcome.compareDocumentPosition(form) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(banner.compareDocumentPosition(form) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(container.querySelector('img')).toBeNull()
  })
})
