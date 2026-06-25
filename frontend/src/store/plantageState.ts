import { reactive, ref } from 'vue'
import type { Location, Metric, MetricReading, Plant, PlantMetricAssignment, SensorDevice } from '../api'

export const locations = ref<Location[]>([])
export const plants = ref<Plant[]>([])
export const devices = ref<SensorDevice[]>([])
export const metrics = ref<Metric[]>([])
export const assignmentsByPlant = ref<Record<string, PlantMetricAssignment[]>>({})
export const latestReadings = ref<Record<string, MetricReading | null>>({})

export const selectedLocationId = ref<string | 'all'>('all')
export const loading = ref(false)
export const saving = ref(false)
export const error = ref<string | null>(null)
export const notice = ref<string | null>(null)

export const activeTab = ref<'dashboard' | 'hardware'>('dashboard')
export const isLocationModalOpen = ref(false)
export const isPlantModalOpen = ref(false)
export const isDeviceModalOpen = ref(false)
export const isMetricModalOpen = ref(false)
export const showQrAdvanced = ref(false)

export const locationForm = reactive({
  id: null as string | null,
  name: '',
  description: '',
})

export const plantForm = reactive({
  id: null as string | null,
  name: '',
  species: '',
  notes: '',
  locationId: null as string | null,
})

export const deviceForm = reactive({
  id: null as string | null,
  deviceKey: '',
  name: '',
  mqttUsername: '',
})

export const metricForm = reactive({
  id: null as string | null,
  deviceId: null as string | null,
  metricKey: 'soil-1',
  type: 'soil_moisture',
  customType: '',
  name: '',
  unit: 'percent',
  plantId: null as string | null,
})

export const quickOnboarding = reactive({
  visible: false,
  plantId: null as string | null,
  plantName: '',
  useExistingDevice: false,
  selectedDeviceId: null as string | null,
  newDeviceName: '',
  useExistingMetric: false,
  selectedMetricId: null as string | null,
  metricName: '',
  metricKey: 'soil-1',
  metricType: 'soil_moisture',
  metricCustomType: '',
  metricUnit: 'percent',
  loading: false,
})

export const onboarding = reactive({
  visible: false,
  deviceId: null as string | null,
  deviceKey: '',
  deviceName: '',
  deviceToken: '',
  metricKey: 'soil-1',
  mqttHost: localStorage.getItem('plantage_mqtt_host') || '',
  mqttPort: localStorage.getItem('plantage_mqtt_port') || '1883',
  mqttUsername: localStorage.getItem('plantage_mqtt_username') || '',
  mqttPassword: localStorage.getItem('plantage_mqtt_password') || '',
  wifiSsid: localStorage.getItem('plantage_wifi_ssid') || '',
  wifiPassword: localStorage.getItem('plantage_wifi_password') || '',
})

export const onboardingQr = ref<string | null>(null)
