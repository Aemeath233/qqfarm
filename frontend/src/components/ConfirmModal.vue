<script setup>
import { onMounted, onUnmounted } from "vue";
import AppIcon from "./AppIcon.vue";

const props = defineProps({
  open: Boolean,
  title: { type: String, default: "请确认操作" },
  message: { type: String, default: "" },
  confirmText: { type: String, default: "确认" },
  danger: Boolean,
});

const emit = defineEmits(["confirm", "cancel"]);

function onKeydown(event) {
  if (props.open && event.key === "Escape") emit("cancel");
}

onMounted(() => window.addEventListener("keydown", onKeydown));
onUnmounted(() => window.removeEventListener("keydown", onKeydown));
</script>

<template>
  <div v-if="open" class="modal-backdrop" @click.self="emit('cancel')">
    <div
      class="modal-card"
      role="dialog"
      aria-modal="true"
      :aria-label="title"
    >
      <div class="modal-head">
        <span class="modal-badge" :class="{ danger }">
          <AppIcon :name="danger ? 'alert' : 'check'" :size="18" />
        </span>
        <h3>{{ title }}</h3>
      </div>
      <p class="modal-body">{{ message }}</p>
      <div class="modal-actions">
        <button type="button" @click="emit('cancel')">取消</button>
        <button
          type="button"
          :class="danger ? 'danger-solid' : 'primary'"
          @click="emit('confirm')"
        >
          {{ confirmText }}
        </button>
      </div>
    </div>
  </div>
</template>
