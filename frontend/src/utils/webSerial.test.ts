import { describe, expect, it } from 'vitest'
import {
  isWebSerialSupported,
  formatReplCommand,
  buildFileSaveScript,
  buildJsonSaveScript,
} from './webSerial'

describe('webSerial utilities', () => {
  it('detects Web Serial support based on navigator.serial', () => {
    const originalNavigator = globalThis.navigator
    // @ts-expect-error mocking navigator
    globalThis.navigator = { serial: {} }
    expect(isWebSerialSupported()).toBe(true)

    // @ts-expect-error mocking navigator
    globalThis.navigator = {}
    expect(isWebSerialSupported()).toBe(false)

    globalThis.navigator = originalNavigator
  })

  it('formats REPL commands with proper carriage returns', () => {
    expect(formatReplCommand('print("hello")')).toBe('print("hello")\r\n')
  })

  it('builds valid MicroPython file writing scripts', () => {
    const script = buildFileSaveScript('test.py', 'print("ok")')
    expect(script).toContain('with open("test.py", "w") as f:')
    expect(script).toContain('f.write(')
  })

  it('builds valid MicroPython JSON writing scripts', () => {
    const script = buildJsonSaveScript('wifi.json', { ssid: 'HomeWiFi', password: 'secret' })
    expect(script).toContain('import json')
    expect(script).toContain('with open("wifi.json", "w") as f:')
    expect(script).toContain('HomeWiFi')
  })
})
