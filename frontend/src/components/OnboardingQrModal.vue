<script setup lang="ts">
import { computed, ref } from 'vue'
import { Check, Copy, QrCode } from '@lucide/vue'
import type { Metric } from '../api'
import ModalShell from './ModalShell.vue'

type OnboardingState = {
  visible: boolean
  deviceId: string | null
  deviceKey: string
  deviceName: string
  deviceToken: string
  mqttHost: string
  mqttPort: string
  mqttUsername: string
  mqttPassword: string
  wifiSsid: string
  wifiPassword: string
}

const props = defineProps<{
  state: OnboardingState
  qrCode: string | null
}>()

defineEmits<{
  close: []
}>()

const copiedValue = ref<string | null>(null)
const hasRequiredFields = computed(() => {
  return props.state.wifiSsid.trim().length > 0 &&
         props.state.wifiPassword.trim().length > 0 &&
         props.state.mqttHost.trim().length > 0 &&
         props.state.mqttPort.trim().length > 0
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
</script>

<template>
  <ModalShell title="ESP32 Onboarding Setup" max-width="max-w-3xl" @close="$emit('close')">
    <template #header>
      <div>
        <h3 class="text-lg font-bold text-text-primary">ESP32 Onboarding Setup</h3>
        <p class="text-xs text-text-muted mt-0.5">Pre-fill configuration for: <span class="font-mono font-bold text-brand">{{ state.deviceName }}</span></p>
      </div>
    </template>

    <div class="grid gap-6 md:grid-cols-2">
      <div class="space-y-4">
        <div>
          <h4 class="text-xs font-bold text-brand uppercase tracking-wider mb-2">Network Credentials</h4>
          <div class="space-y-3">
            <div>
              <label class="block text-xxs font-bold uppercase tracking-wider text-text-muted mb-1">
                SSID <span class="text-red-500">*</span>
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
                Password <span class="text-red-500">*</span>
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
          <h4 class="text-xs font-bold text-brand uppercase tracking-wider">Connection & Identity</h4>

          <div class="grid grid-cols-2 gap-2">
            <!-- Device Token -->
            <div class="space-y-1">
              <label class="block text-xxs font-bold uppercase tracking-wider text-text-muted">Device Token</label>
              <div class="flex gap-1.5">
                <input :value="state.deviceToken" readonly class="min-w-0 flex-1 rounded-lg border border-panel-border bg-card-bg px-2 py-1.5 text-xxs font-mono text-text-secondary">
                <button class="inline-flex size-8 items-center justify-center rounded-lg border border-panel-border bg-card-bg text-text-muted hover:text-text-primary" type="button" aria-label="Copy device token" @click="copyValue('token', state.deviceToken)">
                  <Check v-if="copiedValue === 'token'" class="size-3.5 text-brand" />
                  <Copy v-else class="size-3.5" />
                </button>
              </div>
            </div>

            <!-- Device Key -->
            <div class="space-y-1">
              <label class="block text-xxs font-bold uppercase tracking-wider text-text-muted">Device Key</label>
              <div class="flex gap-1.5">
                <input :value="state.deviceKey" readonly class="min-w-0 flex-1 rounded-lg border border-panel-border bg-card-bg px-2 py-1.5 text-xxs font-mono text-text-secondary">
                <button class="inline-flex size-8 items-center justify-center rounded-lg border border-panel-border bg-card-bg text-text-muted hover:text-text-primary" type="button" aria-label="Copy device key" @click="copyValue('deviceKey', state.deviceKey)">
                  <Check v-if="copiedValue === 'deviceKey'" class="size-3.5 text-brand" />
                  <Copy v-else class="size-3.5" />
                </button>
              </div>
            </div>
          </div>

          <!-- MQTT Broker settings inside the same card, styled beautifully -->
          <div class="border-t border-panel-border pt-3 space-y-3">
            <span class="block text-xxs font-bold uppercase tracking-wider text-text-muted">MQTT Broker Settings</span>
            <div class="grid grid-cols-3 gap-2">
              <div class="col-span-2">
                <label class="block text-xxs font-bold uppercase tracking-wider text-text-muted mb-1">
                  Host <span class="text-red-500">*</span>
                </label>
                <input
                  v-model="state.mqttHost"
                  class="w-full rounded-xl border px-2 py-1.5 text-xs focus:ring-1 focus:outline-none text-text-primary"
                  :class="!state.mqttHost.trim() ? 'border-validation-border focus:border-validation-focus focus:ring-validation-focus' : 'border-card-border bg-card-bg focus:border-brand focus:ring-brand'"
                  required
                >
              </div>
              <div>
                <label class="block text-xxs font-bold uppercase tracking-wider text-text-muted mb-1">
                  Port <span class="text-red-500">*</span>
                </label>
                <input
                  v-model="state.mqttPort"
                  type="number"
                  class="w-full rounded-xl border px-2 py-1.5 text-xs focus:ring-1 focus:outline-none text-text-primary"
                  :class="!state.mqttPort.trim() ? 'border-validation-border focus:border-validation-focus focus:ring-validation-focus' : 'border-card-border bg-card-bg focus:border-brand focus:ring-brand'"
                  required
                >
              </div>
            </div>

            <div class="grid grid-cols-2 gap-2">
              <div>
                <label for="onboardingMqttUsername" class="block text-xxs font-bold uppercase tracking-wider text-text-muted mb-1">Username (Optional)</label>
                <input id="onboardingMqttUsername" v-model="state.mqttUsername" class="w-full rounded-xl border border-card-border bg-card-bg px-2 py-1.5 text-xs focus:border-brand focus:ring-1 focus:ring-brand focus:outline-none text-text-primary" placeholder="Username">
              </div>
              <div>
                <label for="onboardingMqttPassword" class="block text-xxs font-bold uppercase tracking-wider text-text-muted mb-1">Password (Optional)</label>
                <input id="onboardingMqttPassword" v-model="state.mqttPassword" type="password" class="w-full rounded-xl border border-card-border bg-card-bg px-2 py-1.5 text-xs focus:border-brand focus:ring-1 focus:ring-brand focus:outline-none text-text-primary" placeholder="Password">
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="flex flex-col items-center justify-between rounded-2xl bg-panel-bg p-4 border border-panel-border text-center">
        <div class="flex flex-col items-center justify-center flex-grow">
          <div class="mb-3 rounded-xl bg-white p-3 shadow-md border border-panel-border">
            <img v-if="hasRequiredFields && qrCode" :src="qrCode" alt="ESP32 onboarding QR" class="size-44">
            <QrCode v-else class="size-12 text-text-muted animate-pulse" />
          </div>
          <h4 class="text-sm font-bold text-text-primary">{{ hasRequiredFields ? 'Scan this QR Code' : 'Setup Required' }}</h4>
          <p class="mt-1 text-xxs text-text-muted max-w-xs leading-relaxed">
            <template v-if="hasRequiredFields">
              Pre-filled credentials are saved inside browser memory and synchronized into this QR.
            </template>
            <template v-else>
              Enter SSID, Password, MQTT Host, and Port to generate the setup QR.
            </template>
          </p>
        </div>

        <div class="mt-4 w-full border-t border-panel-border pt-3 text-left">
          <span class="text-xxs font-bold text-brand uppercase tracking-wide">Onboarding Steps:</span>
          <ol class="mt-1 list-decimal list-inside text-xxs text-text-secondary space-y-1 leading-normal">
            <li>Power up your ESP32 board.</li>
            <li>Connect your phone/tablet to the <code class="bg-card-bg text-text-primary px-1 py-0.5 rounded border border-panel-border font-mono">plantage-setup</code> network.</li>
            <li>Scan this QR using your phone's native camera. Open the URL.</li>
            <li>The setup fields are prefilled. Tap <b>Save and reboot</b>.</li>
          </ol>
        </div>
      </div>
    </div>

    <div class="mt-6 flex justify-end border-t border-panel-border pt-4">
      <button class="rounded-lg bg-brand px-5 py-2 text-sm font-semibold text-white hover:bg-brand-hover cursor-pointer" type="button" @click="$emit('close')">
        Done
      </button>
    </div>
  </ModalShell>
</template>
