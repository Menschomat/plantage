<script setup lang="ts">
import type { MetricReading } from '../api'
import { formatReading } from '../utils/metricHelpers'

defineProps<{
  reading: MetricReading | null | undefined
}>()
</script>

<template>
  <span class="font-bold text-[#1f5635] bg-white px-1.5 py-0.5 rounded border border-stone-200 shadow-sm">
    {{ formatReading(reading) }}
  </span>
</template>
