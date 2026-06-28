import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import UsbProvisioningTab from './UsbProvisioningTab.vue'

describe('UsbProvisioningTab.vue', () => {
  it('renders SSID and Password form inputs correctly', () => {
    const originalNavigator = globalThis.navigator
    // @ts-expect-error mocking navigator
    globalThis.navigator = { serial: {} }

    const wrapper = mount(UsbProvisioningTab, {
      props: {
        state: {
          visible: true,
          deviceId: 'dev-1',
          deviceKey: 'esp32-garden',
          deviceName: 'Garden ESP32',
          deviceToken: 'tok123',
          apiUrl: 'http://192.168.1.43:8080',
          wifiSsid: 'MyHomeWiFi',
          wifiPassword: 'password123',
        },
      },
    })

    expect(wrapper.text()).toContain('Provision & Connect over USB')
    const inputs = wrapper.findAll('input')
    const values = inputs.map((i) => (i.element as HTMLInputElement).value)
    expect(values).toContain('MyHomeWiFi')
    expect(values).toContain('esp32-garden')

    globalThis.navigator = originalNavigator
  })
})
