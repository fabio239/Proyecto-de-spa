<template>
  <svg class="ondas" viewBox="0 0 800 100" preserveAspectRatio="none" aria-hidden="true">
    <path v-for="n in 9" :key="n" :style="{ '--n': n }"
      :d="`M-20 ${60 + n * 4} C210 ${-85 + n * 15}, 415 ${198 - n * 7}, 820 ${n * 8}`" />
  </svg>
</template>

<style scoped>
.ondas {
  position: absolute;
  inset: auto 0 0;
  width: 100%;
  height: 5rem;
  pointer-events: none;
  fill: none;
  stroke: currentColor;
  opacity: .19;
}
@media (prefers-reduced-motion: no-preference) {
  .ondas path {
    transform-origin: center;
    animation: oleaje 4s ease-in-out calc(var(--n) * 90ms) backwards;
  }
}
@keyframes oleaje {
  from { transform: translateY(55%) scaleY(.3); opacity: 0; }
  45% { transform: translateY(-12%) scaleY(1.15); }
}
</style>
