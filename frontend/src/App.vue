<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { Laptop, Moon, Sun } from '@lucide/vue'
import AppHeader from './components/AppHeader.vue'
import DeviceFormModal from './components/DeviceFormModal.vue'
import LocationFormModal from './components/LocationFormModal.vue'
import MetricFormModal from './components/MetricFormModal.vue'
import OnboardingQrModal from './components/OnboardingQrModal.vue'
import PlantFormModal from './components/PlantFormModal.vue'
import QuickOnboardingModal from './components/QuickOnboardingModal.vue'
import StatusAlert from './components/StatusAlert.vue'
import { usePlantageStore } from './store/usePlantageStore'
import { useReadingsStream } from './composables/useReadingsStream'
import DashboardView from './views/DashboardView.vue'
import HardwareView from './views/HardwareView.vue'

const {
  activeTab,
  assignmentsByPlant,
  closeOnboarding,
  deviceForm,
  devices,
  editDevice,
  editLocation,
  editMetric,
  editPlant,
  error,
  filteredPlants,
  handleDeviceNameInput,
  handleMetricNameInput,
  handleSaveDevice,
  handleSaveLocation,
  handleSaveMetric,
  handleSavePlant,
  isDeviceModalOpen,
  isLocationModalOpen,
  isMetricModalOpen,
  isPlantModalOpen,
  latestReadings,
  locationForm,
  locations,
  metricAssignments,
  metricForm,
  metricsByDeviceId,
  notice,
  onboarding,
  onboardingQr,
  plantCountByLocation,
  plantForm,
  plants,
  quickOnboarding,
  removeAssignment,
  removeDevice,
  removeLocation,
  removeMetric,
  removePlant,
  resetDeviceForm,
  resetLocationForm,
  resetMetricForm,
  resetPlantForm,
  rotateDeviceToken,
  saving,
  selectedLocationId,
  startQuickOnboarding,
  submitQuickOnboarding,
  unassignedMetricsByDevice,
  loading,
} = usePlantageStore()

const { connected: liveConnected } = useReadingsStream()

const currentTheme = ref<'light' | 'dark' | 'auto'>('auto')

const updateThemeClasses = (theme: 'light' | 'dark' | 'auto') => {
  if (theme === 'dark') {
    document.documentElement.classList.remove('light')
    document.documentElement.classList.add('dark')
  } else if (theme === 'light') {
    document.documentElement.classList.remove('dark')
    document.documentElement.classList.add('light')
  } else {
    document.documentElement.classList.remove('dark', 'light')
    if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.add('light')
    }
  }
}

const toggleTheme = () => {
  let nextTheme: 'light' | 'dark' | 'auto' = 'auto'
  if (currentTheme.value === 'auto') {
    nextTheme = 'light'
  } else if (currentTheme.value === 'light') {
    nextTheme = 'dark'
  } else {
    nextTheme = 'auto'
  }
  
  localStorage.setItem('theme', nextTheme)
  currentTheme.value = nextTheme
  updateThemeClasses(nextTheme)
}

onMounted(() => {
  const saved = localStorage.getItem('theme')
  if (saved === 'light' || saved === 'dark' || saved === 'auto') {
    currentTheme.value = saved
  } else {
    currentTheme.value = 'auto'
  }
  updateThemeClasses(currentTheme.value)
  
  const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
  mediaQuery.addEventListener('change', () => {
    if (currentTheme.value === 'auto') {
      updateThemeClasses('auto')
    }
  })
})
</script>

<template>
  <main class="min-h-screen bg-app-bg text-app-text font-sans antialiased">
    <AppHeader v-model:active-tab="activeTab" :loading="loading" :connected="liveConnected" />

    <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <StatusAlert v-if="error" kind="error" :message="error" @dismiss="error = null" />
      <StatusAlert v-if="notice" kind="success" :message="notice" @dismiss="notice = null" />

      <DashboardView
        v-if="activeTab === 'dashboard'"
        v-model:selected-location-id="selectedLocationId"
        :locations="locations"
        :plants="plants"
        :filtered-plants="filteredPlants"
        :plant-count-by-location="plantCountByLocation"
        :assignments-by-plant="assignmentsByPlant"
        :latest-readings="latestReadings"
        @add-location="isLocationModalOpen = true; resetLocationForm()"
        @edit-location="(location) => { editLocation(location); isLocationModalOpen = true }"
        @delete-location="removeLocation"
        @add-plant="isPlantModalOpen = true; resetPlantForm()"
        @edit-plant="(plant) => { editPlant(plant); isPlantModalOpen = true }"
        @delete-plant="removePlant"
        @remove-assignment="removeAssignment"
        @quick-onboard="startQuickOnboarding"
      />

      <HardwareView
        v-else-if="activeTab === 'hardware'"
        :devices="devices"
        :metrics-by-device-id="metricsByDeviceId"
        :metric-assignments="metricAssignments"
        :latest-readings="latestReadings"
        @add-device="isDeviceModalOpen = true; resetDeviceForm()"
        @edit-device="(device) => { editDevice(device); isDeviceModalOpen = true }"
        @delete-device="removeDevice"
        @request-setup-token="rotateDeviceToken"
        @edit-metric="(metric) => { editMetric(metric); isMetricModalOpen = true }"
        @delete-metric="removeMetric"
      />
    </div>

    <LocationFormModal
      v-if="isLocationModalOpen"
      :form="locationForm"
      :saving="saving"
      @close="isLocationModalOpen = false"
      @save="handleSaveLocation"
    />

    <PlantFormModal
      v-if="isPlantModalOpen"
      :form="plantForm"
      :locations="locations"
      :saving="saving"
      @close="isPlantModalOpen = false"
      @save="handleSavePlant"
    />

    <DeviceFormModal
      v-if="isDeviceModalOpen"
      :form="deviceForm"
      :saving="saving"
      @close="isDeviceModalOpen = false"
      @save="handleSaveDevice"
      @name-input="handleDeviceNameInput"
    />

    <MetricFormModal
      v-if="isMetricModalOpen"
      :form="metricForm"
      :devices="devices"
      :plants="plants"
      :saving="saving"
      @close="isMetricModalOpen = false"
      @save="handleSaveMetric"
      @name-input="handleMetricNameInput"
    />

    <QuickOnboardingModal
      v-if="quickOnboarding.visible"
      :state="quickOnboarding"
      :devices="devices"
      :unassigned-metrics-by-device="unassignedMetricsByDevice"
      @close="quickOnboarding.visible = false"
      @submit="submitQuickOnboarding"
    />

    <OnboardingQrModal
      v-if="onboarding.visible"
      :state="onboarding"
      :qr-code="onboardingQr"
      @close="closeOnboarding"
    />

    <!-- Floating Theme Toggle Button -->
    <button
      class="fixed bottom-4 left-4 z-50 flex items-center gap-1.5 rounded-full border border-card-border bg-card-bg px-3 py-1.5 text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-panel-bg shadow-md cursor-pointer transition-all active:scale-95"
      type="button"
      @click="toggleTheme"
    >
      <Sun v-if="currentTheme === 'light'" class="size-3.5 text-amber-500" />
      <Moon v-else-if="currentTheme === 'dark'" class="size-3.5 text-indigo-400" />
      <Laptop v-else class="size-3.5 text-brand" />
      <span class="capitalize text-xxs tracking-wide font-bold">{{ currentTheme }}</span>
    </button>
  </main>
</template>
