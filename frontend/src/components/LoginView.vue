<script setup>
import AppIcon from "./AppIcon.vue";

defineProps({
  password: String,
  showPassword: Boolean,
  busy: Boolean,
  notice: String,
  connectionError: String,
});

const emit = defineEmits([
  "update:password",
  "toggle-password",
  "submit",
  "retry",
]);
</script>

<template>
  <main class="login-wrap">
    <form class="login-card" @submit.prevent="emit('submit')">
      <div class="brand-mark">农</div>
      <h1>农场管家</h1>
      <p class="muted">登录个人控制台，随时掌控你的农场与自动任务。</p>
      <label for="admin-password">管理密码</label>
      <div class="password-field">
        <input
          id="admin-password"
          :value="password"
          :type="showPassword ? 'text' : 'password'"
          autocomplete="current-password"
          required
          placeholder="输入管理密码"
          @input="emit('update:password', $event.target.value)"
        />
        <button
          type="button"
          class="icon-btn"
          :aria-label="showPassword ? '隐藏密码' : '显示密码'"
          @click="emit('toggle-password')"
        >
          <AppIcon :name="showPassword ? 'eye-off' : 'eye'" :size="18" />
        </button>
      </div>
      <button class="primary block" :disabled="busy">
        <AppIcon name="key" :size="16" />
        {{ busy ? "正在登录…" : "登录控制台" }}
      </button>
      <p v-if="notice || connectionError" class="form-error">
        {{ notice || connectionError }}
      </p>
      <button
        v-if="connectionError"
        type="button"
        class="block"
        :disabled="busy"
        @click="emit('retry')"
      >
        <AppIcon name="refresh" :size="15" />
        重试读取状态
      </button>
      <small>
        首次密码位于数据目录的 <code>initial-password.txt</code>，登录后可在“挂机设置”中修改密码。
      </small>
    </form>
  </main>
</template>
