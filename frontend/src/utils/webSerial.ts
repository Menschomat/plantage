export interface WebSerialPort {
  open(options: { baudRate: number }): Promise<void>
  close(): Promise<void>
  readable: ReadableStream<Uint8Array> | null
  writable: WritableStream<Uint8Array> | null
}

export function isWebSerialSupported(): boolean {
  return typeof navigator !== 'undefined' && 'serial' in navigator
}

export function formatReplCommand(command: string): string {
  return command.trim().endsWith('\r\n') ? command : `${command}\r\n`
}

export function buildFileSaveScript(filename: string, content: string): string {
  const jsonContent = JSON.stringify(content)
  return `with open("${filename}", "w") as f:\n    f.write(${jsonContent})\n`
}

export function buildJsonSaveScript(filename: string, data: Record<string, unknown>): string {
  const jsonString = JSON.stringify(data)
  return `with open("${filename}", "w") as f:\n    f.write('''${jsonString}''')\n`
}

export class WebSerialManager {
  private port: WebSerialPort | null = null
  private writer: WritableStreamDefaultWriter<Uint8Array> | null = null
  private reader: ReadableStreamDefaultReader<Uint8Array> | null = null
  private reading = false

  async requestAndConnect(baudRate = 115200, onData?: (text: string) => void): Promise<void> {
    if (!isWebSerialSupported()) {
      throw new Error('Web Serial API is not supported in this browser.')
    }

    // @ts-expect-error navigator.serial interface
    this.port = await navigator.serial.requestPort()
    await this.port!.open({ baudRate })

    if (this.port!.writable) {
      this.writer = this.port!.writable.getWriter()
    }

    if (this.port!.readable && onData) {
      this.startReading(onData)
    }
  }

  private async startReading(onData: (text: string) => void) {
    if (!this.port?.readable) return
    this.reading = true
    this.reader = this.port.readable.getReader()
    const decoder = new TextDecoder()

    try {
      while (this.reading) {
        const { value, done } = await this.reader.read()
        if (done) break
        if (value) {
          onData(decoder.decode(value, { stream: true }))
        }
      }
    } catch {
      // Stream closed or error
    } finally {
      this.reader?.releaseLock()
    }
  }

  async sendRaw(text: string): Promise<void> {
    if (!this.writer) throw new Error('Serial port not connected.')
    const encoder = new TextEncoder()
    await this.writer.write(encoder.encode(text))
  }

  async sendReplCommand(cmd: string): Promise<void> {
    await this.sendRaw(formatReplCommand(cmd))
  }

  async softReset(): Promise<void> {
    await this.sendRaw('\x03\x04')
  }

  async hardReset(): Promise<void> {
    await this.sendRaw('\x03import machine; machine.reset()\r\n')
  }

  async factoryWipe(): Promise<void> {
    const wipeScript = 'import os; [os.remove(f) for f in ("wifi.json", "device_config.json") if f in os.listdir()]; import machine; machine.reset()\r\n'
    await this.sendRaw(`\x03${wipeScript}`)
  }

  async executeRawRepl(code: string): Promise<void> {
    await this.sendRaw('\x03') // Interrupt running code
    await new Promise((resolve) => setTimeout(resolve, 150))
    await this.sendRaw('\x01') // Ctrl+A (Enter Raw REPL mode)
    await new Promise((resolve) => setTimeout(resolve, 150))
    await this.sendRaw(code) // Send code payload
    await new Promise((resolve) => setTimeout(resolve, 150))
    await this.sendRaw('\x04') // Ctrl+D (Execute Raw REPL block)
    await new Promise((resolve) => setTimeout(resolve, 300))
    await this.sendRaw('\x02') // Ctrl+B (Exit Raw REPL mode)
    await new Promise((resolve) => setTimeout(resolve, 150))
  }

  async flashFiles(
    files: Record<string, string>,
    onProgress?: (fileName: string, current: number, total: number) => void
  ): Promise<void> {
    const fileEntries = Object.entries(files)
    let index = 0

    for (const [filename, content] of fileEntries) {
      index++
      if (onProgress) onProgress(filename, index, fileEntries.length)

      const script = buildFileSaveScript(filename, content)
      await this.executeRawRepl(script)
    }

    await this.hardReset()
  }

  async provisionDeviceOverSerial(
    wifi: { ssid: string; password: string },
    config: { apiUrl: string; deviceKey: string; deviceToken: string }
  ): Promise<void> {
    const wifiScript = buildJsonSaveScript('wifi.json', wifi)
    await this.executeRawRepl(wifiScript)

    const configScript = buildJsonSaveScript('device_config.json', config)
    await this.executeRawRepl(configScript)

    await this.hardReset()
  }

  async disconnect(): Promise<void> {
    this.reading = false
    try {
      await this.reader?.cancel()
    } catch {
      // Ignored
    }
    try {
      this.writer?.releaseLock()
    } catch {
      // Ignored
    }
    try {
      await this.port?.close()
    } catch {
      // Ignored
    }
    this.port = null
    this.writer = null
    this.reader = null
  }
}
