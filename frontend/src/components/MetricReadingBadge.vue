<script setup lang="ts">
import type { MetricReading } from '../api'
import { formatReading } from '../utils/metricHelpers'

defineProps<{
  reading: MetricReading | null | undefined
}>()
</script>

<template>
  <span class="whitespace-nowrap font-bold text-brand bg-card-bg px-1.5 py-0.5 rounded border border-card-border shadow-sm">
    {{ formatReading(reading) }}
  </span>
</template>
