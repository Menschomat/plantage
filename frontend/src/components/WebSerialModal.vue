<script setup lang="ts">
import { ref, computed } from 'vue'
import { Cable, RefreshCw, RotateCcw, Trash2, Terminal, CheckCircle2, AlertTriangle } from '@lucide/vue'
import ModalShell from './ModalShell.vue'
import { WebSerialManager, isWebSerialSupported } from '../utils/webSerial'

defineProps<{
  open: boolean
}>()

const emit = defineEmits<{
  close: []
}>()

const serialManager = new WebSerialManager()
const isConnected = ref(false)
const isUpdating = ref(false)
const progressText = ref('')
const progressPercent = ref(0)
const logs = ref<string[]>([])
const serialSupported = computed(() => isWebSerialSupported())

function addLog(message: string) {
  logs.value.push(`[${new Date().toLocaleTimeString()}] ${message}`)
  if (logs.value.length > 200) logs.value.shift()
}

async function handleConnect() {
  try {
    addLog('Requesting USB serial port connection...')
    await serialManager.requestAndConnect(115200, (text) => {
      logs.value.push(text)
      if (logs.value.length > 200) logs.value.shift()
    })
    isConnected.value = true
    addLog('Connected successfully at 115200 baud.')
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Connection failed'
    addLog(`Error: ${msg}`)
  }
}

async function handleDisconnect() {
  await serialManager.disconnect()
  isConnected.value = false
  addLog('Disconnected USB serial port.')
}

async function handleSoftReset() {
  try {
    addLog('Sending Soft Reboot sequence (Ctrl+C Ctrl+D)...')
    await serialManager.softReset()
  } catch (err) {
    addLog(`Error: ${err instanceof Error ? err.message : 'Command failed'}`)
  }
}

async function handleHardReset() {
  try {
    addLog('Sending Hard Hardware Chip Reset command...')
    await serialManager.hardReset()
  } catch (err) {
    addLog(`Error: ${err instanceof Error ? err.message : 'Command failed'}`)
  }
}

async function handleFactoryReset() {
  if (!confirm('Are you sure you want to clear stored Wi-Fi & Device tokens? The board will restart in setup mode.')) return
  try {
    addLog('Clearing stored credentials (wifi.json, device_config.json)...')
    await serialManager.factoryWipe()
    addLog('Factory reset command executed successfully.')
  } catch (err) {
    addLog(`Error: ${err instanceof Error ? err.message : 'Factory reset failed'}`)
  }
}

async function handleUpdateFirmware() {
  try {
    isUpdating.value = true
    progressPercent.value = 0
    progressText.value = 'Fetching latest firmware bundle from backend...'
    addLog('Fetching firmware bundle from /api/v1/firmware/bundle...')

    const resp = await fetch('/api/v1/firmware/bundle')
    if (!resp.ok) throw new Error(`Backend returned ${resp.status}`)
    const data = await resp.json() as { version: string; files: Record<string, string> }

    addLog(`Loaded firmware version ${data.version} (${Object.keys(data.files).length} files).`)
    addLog('Flashing files to ESP32 flash memory...')

    await serialManager.flashFiles(data.files, (file, current, total) => {
      progressPercent.value = Math.round((current / total) * 100)
      progressText.value = `Flashing ${file} (${current}/${total})...`
      addLog(`Writing file ${file}...`)
    })

    addLog('Firmware update completed successfully! Board restarted.')
    progressText.value = 'Update Complete!'
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Firmware update failed'
    addLog(`Error: ${msg}`)
    progressText.value = `Failed: ${msg}`
  } finally {
    isUpdating.value = false
  }
}

function handleClose() {
  if (isConnected.value) {
    handleDisconnect()
  }
  emit('close')
}
</script>

<template>
  <ModalShell v-if="open" title="USB Hardware Tools (WebSerial)" max-width="max-w-4xl" @close="handleClose">
    <template #header>
      <div class="flex items-center justify-between w-full pr-6">
        <div>
          <h3 class="text-lg font-bold text-text-primary flex items-center gap-2">
            <Cable class="size-5 text-brand" />
            USB Hardware Tools (WebSerial)
          </h3>
          <p class="text-xs text-text-muted mt-0.5">Flash firmware, monitor live serial logs, or factory reset ESP32 boards over USB.</p>
        </div>
        <div class="flex items-center gap-2">
          <span v-if="isConnected" class="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-600 border border-emerald-500/20">
            <span class="size-2 rounded-full bg-emerald-500 animate-pulse"></span>
            Connected
          </span>
          <span v-else class="inline-flex items-center gap-1.5 rounded-full bg-panel-bg px-2.5 py-1 text-xs font-semibold text-text-muted border border-panel-border">
            Disconnected
          </span>
        </div>
      </div>
    </template>

    <div v-if="!serialSupported" class="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-center space-y-2">
      <AlertTriangle class="size-8 text-amber-600 mx-auto" />
      <h4 class="text-sm font-bold text-text-primary">Web Serial Not Supported</h4>
      <p class="text-xs text-text-secondary max-w-md mx-auto leading-relaxed">
        Web Serial API requires a desktop Chromium browser like <strong>Google Chrome, Microsoft Edge, or Opera</strong>.
      </p>
    </div>

    <div v-else class="space-y-4">
      <!-- Toolbar Controls -->
      <div class="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-panel-bg p-3 border border-panel-border">
        <div class="flex flex-wrap items-center gap-2">
          <button
            v-if="!isConnected"
            class="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-hover cursor-pointer shadow-sm"
            type="button"
            @click="handleConnect"
          >
            <Cable class="size-3.5" />
            Connect USB Device
          </button>
          <button
            v-else
            class="inline-flex items-center gap-1.5 rounded-lg border border-panel-border bg-card-bg px-3 py-1.5 text-xs font-semibold text-text-secondary hover:bg-panel-bg cursor-pointer"
            type="button"
            @click="handleDisconnect"
          >
            Disconnect
          </button>

          <div v-if="isConnected" class="flex flex-wrap items-center gap-2 border-l border-panel-border pl-2">
            <button
              class="inline-flex items-center gap-1 rounded-lg border border-panel-border bg-card-bg px-2.5 py-1.5 text-xs font-semibold text-text-primary hover:bg-panel-bg cursor-pointer"
              type="button"
              :disabled="isUpdating"
              @click="handleSoftReset"
            >
              <RefreshCw class="size-3 text-brand" />
              Soft Reboot
            </button>
            <button
              class="inline-flex items-center gap-1 rounded-lg border border-panel-border bg-card-bg px-2.5 py-1.5 text-xs font-semibold text-text-primary hover:bg-panel-bg cursor-pointer"
              type="button"
              :disabled="isUpdating"
              @click="handleHardReset"
            >
              <RotateCcw class="size-3 text-amber-600" />
              Hard Reset
            </button>
            <button
              class="inline-flex items-center gap-1 rounded-lg border border-red-500/30 bg-red-500/10 px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-500/20 cursor-pointer"
              type="button"
              :disabled="isUpdating"
              @click="handleFactoryReset"
            >
              <Trash2 class="size-3" />
              Factory Reset AP
            </button>
          </div>
        </div>

        <button
          v-if="isConnected"
          class="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer shadow-sm disabled:opacity-50"
          type="button"
          :disabled="isUpdating"
          @click="handleUpdateFirmware"
        >
          <CheckCircle2 class="size-3.5" />
          Update Firmware to Latest
        </button>
      </div>

      <!-- Firmware Update Progress Bar -->
      <div v-if="isUpdating || progressPercent > 0" class="rounded-xl border border-brand/30 bg-brand/5 p-3 space-y-1.5">
        <div class="flex items-center justify-between text-xs font-semibold text-text-primary">
          <span>{{ progressText }}</span>
          <span>{{ progressPercent }}%</span>
        </div>
        <div class="h-2 w-full overflow-hidden rounded-full bg-panel-bg border border-panel-border">
          <div class="h-full bg-brand transition-all duration-300" :style="{ width: progressPercent + '%' }"></div>
        </div>
      </div>

      <!-- Live Darkroom Serial Console -->
      <div class="rounded-2xl border border-stone-800 bg-stone-950 p-4 font-mono text-xs text-emerald-400 shadow-inner">
        <div class="flex items-center justify-between border-b border-stone-800 pb-2 mb-3 text-stone-400 text-xxs uppercase tracking-wider font-sans">
          <span class="flex items-center gap-1.5">
            <Terminal class="size-3 text-emerald-500" />
            Live Serial Console Output
          </span>
          <button class="hover:text-stone-200 cursor-pointer" type="button" @click="logs = []">Clear Log</button>
        </div>
        <pre class="h-64 overflow-y-auto whitespace-pre-wrap leading-relaxed selection:bg-emerald-900 selection:text-white" dir="ltr">{{ logs.join('') || 'Waiting for serial activity... Click "Connect USB Device" above.' }}</pre>
      </div>
    </div>
  </ModalShell>
</template>
