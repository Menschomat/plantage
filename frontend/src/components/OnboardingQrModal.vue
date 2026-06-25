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
  metricKey: string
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
  showAdvanced: boolean
  metricsByDeviceId: Record<string, Metric[]>
}>()

defineEmits<{
  close: []
  'update:showAdvanced': [showAdvanced: boolean]
}>()

const copiedValue = ref<string | null>(null)
const hasWifiSsid = computed(() => props.state.wifiSsid.trim().length > 0)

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
  <ModalShell title="ESP32 Onboarding Setup" max-width="max-w-2xl" @close="$emit('close')">
    <template #header>
      <div>
        <h3 class="text-lg font-bold text-stone-800">ESP32 Onboarding Setup</h3>
        <p class="text-xs text-stone-500 mt-0.5">Pre-fill configuration for: <span class="font-mono font-bold text-[#2d6a4f]">{{ state.deviceName }}</span></p>
      </div>
    </template>

    <div class="grid gap-6 md:grid-cols-2">
      <div class="space-y-4">
        <div>
          <h4 class="text-xs font-bold text-[#2d6a4f] uppercase tracking-wider mb-2">Network Credentials</h4>
          <div class="space-y-3">
            <div>
              <label class="block text-xxs font-bold uppercase tracking-wider text-stone-500 mb-1">Wi-Fi SSID (Required)</label>
              <input v-model="state.wifiSsid" class="w-full rounded-xl border border-[#cbd5c4] px-3 py-2 text-xs focus:border-[#2d6a4f] focus:ring-1 focus:ring-[#2d6a4f]" placeholder="e.g. MyWiFiNetwork" required>
              <p v-if="!hasWifiSsid" class="mt-1 text-xxs font-semibold text-amber-700">Enter the Wi-Fi network name to generate the setup QR.</p>
            </div>
            <div>
              <label class="block text-xxs font-bold uppercase tracking-wider text-stone-500 mb-1">Wi-Fi Password (Optional for open networks)</label>
              <input v-model="state.wifiPassword" type="password" class="w-full rounded-xl border border-[#cbd5c4] px-3 py-2 text-xs focus:border-[#2d6a4f] focus:ring-1 focus:ring-[#2d6a4f]" placeholder="Wi-Fi Password">
            </div>
          </div>
        </div>

        <div class="rounded-xl border border-stone-200 bg-stone-50 p-3 space-y-2">
          <h4 class="text-xs font-bold text-[#2d6a4f] uppercase tracking-wider">Manual Setup Values</h4>

          <div class="space-y-1">
            <label class="block text-xxs font-bold uppercase tracking-wider text-stone-500">Device Token</label>
            <div class="flex gap-1.5">
              <input :value="state.deviceToken" readonly class="min-w-0 flex-1 rounded-lg border border-stone-200 bg-white px-2 py-1.5 text-xxs font-mono text-stone-700">
              <button class="inline-flex size-8 items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-500 hover:text-[#2d6a4f]" type="button" aria-label="Copy device token" @click="copyValue('token', state.deviceToken)">
                <Check v-if="copiedValue === 'token'" class="size-3.5 text-[#2d6a4f]" />
                <Copy v-else class="size-3.5" />
              </button>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-2">
            <div class="space-y-1">
              <label class="block text-xxs font-bold uppercase tracking-wider text-stone-500">Device Key</label>
              <div class="flex gap-1.5">
                <input :value="state.deviceKey" readonly class="min-w-0 flex-1 rounded-lg border border-stone-200 bg-white px-2 py-1.5 text-xxs font-mono text-stone-700">
                <button class="inline-flex size-8 items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-500 hover:text-[#2d6a4f]" type="button" aria-label="Copy device key" @click="copyValue('deviceKey', state.deviceKey)">
                  <Check v-if="copiedValue === 'deviceKey'" class="size-3.5 text-[#2d6a4f]" />
                  <Copy v-else class="size-3.5" />
                </button>
              </div>
            </div>

            <div class="space-y-1">
              <label class="block text-xxs font-bold uppercase tracking-wider text-stone-500">Metric Key</label>
              <div class="flex gap-1.5">
                <input :value="state.metricKey" readonly class="min-w-0 flex-1 rounded-lg border border-stone-200 bg-white px-2 py-1.5 text-xxs font-mono text-stone-700">
                <button class="inline-flex size-8 items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-500 hover:text-[#2d6a4f]" type="button" aria-label="Copy metric key" @click="copyValue('metricKey', state.metricKey)">
                  <Check v-if="copiedValue === 'metricKey'" class="size-3.5 text-[#2d6a4f]" />
                  <Copy v-else class="size-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>

        <div class="pt-1">
          <button
            type="button"
            class="text-xs font-bold text-[#2d6a4f] hover:text-[#1e4d35] flex items-center gap-1 cursor-pointer select-none"
            @click="$emit('update:showAdvanced', !showAdvanced)"
          >
            <span>{{ showAdvanced ? 'Hide Advanced Connection Settings' : 'Show Advanced Connection Settings' }}</span>
          </button>
        </div>

        <div v-if="showAdvanced" class="border-t border-stone-100 pt-3 space-y-3">
          <h4 class="text-xs font-bold text-[#2d6a4f] uppercase tracking-wider mb-2">MQTT Broker & Device Keys</h4>

          <div class="grid grid-cols-3 gap-2">
            <div class="col-span-2">
              <label class="block text-xxs font-bold uppercase tracking-wider text-stone-500 mb-1">MQTT Host</label>
              <input v-model="state.mqttHost" class="w-full rounded-xl border border-[#cbd5c4] px-2 py-1.5 text-xs focus:border-[#2d6a4f] focus:ring-1 focus:ring-[#2d6a4f]">
            </div>
            <div>
              <label class="block text-xxs font-bold uppercase tracking-wider text-stone-500 mb-1">MQTT Port</label>
              <input v-model="state.mqttPort" type="number" class="w-full rounded-xl border border-[#cbd5c4] px-2 py-1.5 text-xs focus:border-[#2d6a4f] focus:ring-1 focus:ring-[#2d6a4f]">
            </div>
          </div>

          <div class="grid grid-cols-2 gap-2">
            <div>
              <label for="onboardingMqttUsername" class="block text-xxs font-bold uppercase tracking-wider text-stone-500 mb-1">MQTT Username (Optional)</label>
              <input id="onboardingMqttUsername" v-model="state.mqttUsername" class="w-full rounded-xl border border-[#cbd5c4] px-2 py-1.5 text-xs focus:border-[#2d6a4f] focus:ring-1 focus:ring-[#2d6a4f]" placeholder="Username">
            </div>
            <div>
              <label for="onboardingMqttPassword" class="block text-xxs font-bold uppercase tracking-wider text-stone-500 mb-1">MQTT Password (Optional)</label>
              <input id="onboardingMqttPassword" v-model="state.mqttPassword" type="password" class="w-full rounded-xl border border-[#cbd5c4] px-2 py-1.5 text-xs focus:border-[#2d6a4f] focus:ring-1 focus:ring-[#2d6a4f]" placeholder="Password">
            </div>
          </div>

          <div class="grid grid-cols-2 gap-2">
            <div>
              <label class="block text-xxs font-bold uppercase tracking-wider text-stone-500 mb-1">Device Key</label>
              <input :value="state.deviceKey" disabled class="w-full rounded-xl bg-stone-50 border border-stone-200 px-2 py-1.5 text-xs font-mono text-stone-500">
            </div>
            <div>
              <label class="block text-xxs font-bold uppercase tracking-wider text-stone-500 mb-1">Metric Key</label>
              <select v-model="state.metricKey" class="w-full rounded-xl border border-[#cbd5c4] px-2 py-1.5 text-xs focus:border-[#2d6a4f] focus:ring-1 focus:ring-[#2d6a4f] bg-white">
                <option v-for="metric in metricsByDeviceId[state.deviceId ?? ''] ?? []" :key="metric.id" :value="metric.metricKey">
                  {{ metric.metricKey }} · {{ metric.name }}
                </option>
                <option value="soil-1">soil-1</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      <div class="flex flex-col items-center justify-between rounded-2xl bg-stone-50 p-4 border border-stone-200 text-center">
        <div class="flex flex-col items-center justify-center flex-grow">
          <div class="mb-3 rounded-xl bg-white p-3 shadow-md border border-stone-150">
            <img v-if="hasWifiSsid && qrCode" :src="qrCode" alt="ESP32 onboarding QR" class="size-44">
            <QrCode v-else class="size-12 text-stone-400 animate-pulse" />
          </div>
          <h4 class="text-sm font-bold text-stone-800">{{ hasWifiSsid ? 'Scan this QR Code' : 'Wi-Fi Required' }}</h4>
          <p class="mt-1 text-xxs text-stone-500 max-w-xs leading-relaxed">
            <template v-if="hasWifiSsid">
              Pre-filled credentials are saved inside browser memory and synchronized into this QR.
            </template>
            <template v-else>
              Enter the Wi-Fi network name before scanning or copying setup values.
            </template>
          </p>
        </div>

        <div class="mt-4 w-full border-t border-stone-200 pt-3 text-left">
          <span class="text-xxs font-bold text-[#2d6a4f] uppercase tracking-wide">Onboarding Steps:</span>
          <ol class="mt-1 list-decimal list-inside text-xxs text-stone-600 space-y-1 leading-normal">
            <li>Power up your ESP32 board.</li>
            <li>Connect your phone/tablet to the <code class="bg-white px-1 py-0.5 rounded border border-stone-200 font-mono">plantage-setup</code> network.</li>
            <li>Scan this QR using your phone's native camera. Open the URL.</li>
            <li>The setup fields are prefilled. Tap <b>Save and reboot</b>.</li>
          </ol>
        </div>
      </div>
    </div>

    <div class="mt-6 flex justify-end border-t border-stone-100 pt-4">
      <button class="rounded-lg bg-[#2d6a4f] px-5 py-2 text-sm font-semibold text-white hover:bg-[#1e4d35] cursor-pointer" type="button" @click="$emit('close')">
        Done
      </button>
    </div>
  </ModalShell>
</template>
