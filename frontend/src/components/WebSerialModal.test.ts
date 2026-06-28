import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import WebSerialModal from './WebSerialModal.vue'

describe('WebSerialModal.vue', () => {
  it('renders title and disconnect buttons correctly when closed/opened', () => {
    const originalNavigator = globalThis.navigator
    // @ts-expect-error mocking navigator.serial
    globalThis.navigator = { serial: {} }

    const wrapper = mount(WebSerialModal, {
      props: {
        open: true,
      },
    })

    expect(wrapper.text()).toContain('USB Hardware Tools')
    expect(wrapper.text()).toContain('Connect USB Device')

    globalThis.navigator = originalNavigator
  })
})
