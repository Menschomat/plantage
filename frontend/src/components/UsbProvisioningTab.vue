<script setup lang="ts">
import { ref, computed } from 'vue'
import { Cable, Check, Copy, AlertTriangle, CheckCircle2 } from '@lucide/vue'
import { WebSerialManager, isWebSerialSupported } from '../utils/webSerial'

type OnboardingState = {
  visible: boolean
  deviceId: string | null
  deviceKey: string
  deviceName: string
  deviceToken: string
  apiUrl: string
  wifiSsid: string
  wifiPassword: string
}

const props = defineProps<{
  state: OnboardingState
}>()

const emits = defineEmits<{
  done: []
}>()

const copiedValue = ref<string | null>(null)
const isProvisioning = ref(false)
const provisioningStatus = ref<string | null>(null)
const serialSupported = computed(() => isWebSerialSupported())

const hasRequiredFields = computed(() => {
  return props.state.wifiSsid.trim().length > 0 &&
         props.state.wifiPassword.trim().length > 0 &&
         props.state.apiUrl.trim().length > 0
})

async function copyValue(label: string, value: string) {
  if (!value) return
  try {
    await navigator.clipboard?.writeText(value)
    copiedValue.value = label
    window.setTimeout(() => {
      if (copiedValue.value === label) copiedValue.value = null
    }, 1500)
  } catch {
    copiedValue.value = null
  }
}

async function handleUsbProvision() {
  if (!hasRequiredFields.value) return
  const serialManager = new WebSerialManager()

  try {
    isProvisioning.value = true
    provisioningStatus.value = 'Connecting to USB device...'
    await serialManager.requestAndConnect(115200)

    provisioningStatus.value = 'Writing network & device credentials to flash...'
    await serialManager.provisionDeviceOverSerial(
      {
        ssid: props.state.wifiSsid.trim(),
        password: props.state.wifiPassword,
      },
      {
        apiUrl: props.state.apiUrl.trim(),
        deviceKey: props.state.deviceKey.trim(),
        deviceToken: props.state.deviceToken,
      }
    )

    provisioningStatus.value = 'Rebooting ESP32 into online mode...'
    await new Promise((resolve) => setTimeout(resolve, 1000))
    provisioningStatus.value = 'Provisioning complete! Device is online.'
    emits('done')
  } catch (err) {
    provisioningStatus.value = `Error: ${err instanceof Error ? err.message : 'Provisioning failed'}`
  } finally {
    await serialManager.disconnect()
    isProvisioning.value = false
  }
}
</script>

<template>
  <div class="space-y-4">
    <div v-if="!serialSupported" class="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-center space-y-2">
      <AlertTriangle class="size-8 text-amber-600 mx-auto" />
      <h4 class="text-sm font-bold text-text-primary">Web Serial Not Supported</h4>
      <p class="text-xs text-text-secondary max-w-md mx-auto leading-relaxed">
        Direct USB provisioning requires a desktop Chromium browser like <strong>Google Chrome, Microsoft Edge, or Opera</strong>. Please use the Wireless QR Code tab above.
      </p>
    </div>

    <div v-else class="grid gap-6 md:grid-cols-2">
      <div class="space-y-4">
        <div>
          <h4 class="text-xs font-bold text-brand uppercase tracking-wider mb-2">Target Network Credentials</h4>
          <div class="space-y-3">
            <div>
              <label class="block text-xxs font-bold uppercase tracking-wider text-text-muted mb-1">
                Wi-Fi SSID <span class="text-red-500">*</span>
              </label>
              <input
                v-model="state.wifiSsid"
                class="w-full rounded-xl border px-3 py-2 text-xs focus:ring-1 focus:outline-none text-text-primary"
                :class="!state.wifiSsid.trim() ? 'border-validation-border focus:border-validation-focus focus:ring-validation-focus' : 'border-card-border bg-card-bg focus:border-brand focus:ring-brand'"
                placeholder="e.g. MyWiFiNetwork"
                required
              >
            </div>
            <div>
              <label class="block text-xxs font-bold uppercase tracking-wider text-text-muted mb-1">
                Wi-Fi Password <span class="text-red-500">*</span>
              </label>
              <input
                v-model="state.wifiPassword"
                type="password"
                class="w-full rounded-xl border px-3 py-2 text-xs focus:ring-1 focus:outline-none text-text-primary"
                :class="!state.wifiPassword.trim() ? 'border-validation-border focus:border-validation-focus focus:ring-validation-focus' : 'border-card-border bg-card-bg focus:border-brand focus:ring-brand'"
                placeholder="Wi-Fi Password"
                required
              >
            </div>
          </div>
        </div>

        <div class="rounded-xl border border-panel-border bg-panel-bg p-3 space-y-3">
          <h4 class="text-xs font-bold text-brand uppercase tracking-wider">Device Connection Info</h4>
          <div class="grid grid-cols-2 gap-2">
            <div class="space-y-1">
              <label class="block text-xxs font-bold uppercase tracking-wider text-text-muted">Device Token</label>
              <div class="flex gap-1.5">
                <input :value="state.deviceToken" readonly class="min-w-0 flex-1 rounded-lg border border-panel-border bg-card-bg px-2 py-1.5 text-xxs font-mono text-text-secondary">
                <button class="inline-flex size-8 items-center justify-center rounded-lg border border-panel-border bg-card-bg text-text-muted hover:text-text-primary cursor-pointer" type="button" aria-label="Copy device token" @click="copyValue('token', state.deviceToken)">
                  <Check v-if="copiedValue === 'token'" class="size-3.5 text-brand" />
                  <Copy v-else class="size-3.5" />
                </button>
              </div>
            </div>
            <div class="space-y-1">
              <label class="block text-xxs font-bold uppercase tracking-wider text-text-muted">Device Key</label>
              <div class="flex gap-1.5">
                <input :value="state.deviceKey" readonly class="min-w-0 flex-1 rounded-lg border border-panel-border bg-card-bg px-2 py-1.5 text-xxs font-mono text-text-secondary">
                <button class="inline-flex size-8 items-center justify-center rounded-lg border border-panel-border bg-card-bg text-text-muted hover:text-text-primary cursor-pointer" type="button" aria-label="Copy device key" @click="copyValue('deviceKey', state.deviceKey)">
                  <Check v-if="copiedValue === 'deviceKey'" class="size-3.5 text-brand" />
                  <Copy v-else class="size-3.5" />
                </button>
              </div>
            </div>
          </div>

          <div class="border-t border-panel-border pt-3 space-y-1">
            <label class="block text-xxs font-bold uppercase tracking-wider text-text-muted">Backend API Base URL</label>
            <input v-model="state.apiUrl" class="w-full rounded-xl border border-card-border bg-card-bg px-2 py-1.5 text-xs text-text-primary focus:ring-1 focus:ring-brand focus:outline-none">
          </div>
        </div>
      </div>

      <div class="flex flex-col items-center justify-between rounded-2xl bg-panel-bg p-5 border border-panel-border text-center space-y-4">
        <div class="flex flex-col items-center justify-center flex-grow space-y-3">
          <div class="size-16 rounded-full bg-brand/10 border border-brand/20 flex items-center justify-center text-brand">
            <Cable class="size-8 animate-bounce" />
          </div>
          <h4 class="text-base font-bold text-text-primary">Direct USB Workbench Provisioning</h4>
          <p class="text-xs text-text-muted max-w-xs leading-relaxed">
            Plug your ESP32 into a USB port. Click below to write Wi-Fi and API keys directly into hardware memory with <strong>zero network switching</strong>.
          </p>
        </div>

        <div v-if="provisioningStatus" class="w-full rounded-xl bg-card-bg border border-panel-border p-3 text-xs font-semibold text-text-primary flex items-center justify-center gap-2">
          <CheckCircle2 v-if="provisioningStatus.includes('complete')" class="size-4 text-emerald-500" />
          <span :class="provisioningStatus.startsWith('Error') ? 'text-red-500' : 'text-text-primary'">{{ provisioningStatus }}</span>
        </div>

        <button
          class="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-brand py-3 text-sm font-semibold text-white hover:bg-brand-hover shadow-md cursor-pointer disabled:opacity-50"
          type="button"
          :disabled="!hasRequiredFields || isProvisioning"
          @click="handleUsbProvision"
        >
          <Cable class="size-4" />
          {{ isProvisioning ? 'Provisioning Device...' : 'Provision & Connect over USB' }}
        </button>
      </div>
    </div>
  </div>
</template>
