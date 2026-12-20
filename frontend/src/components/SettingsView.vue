<script setup>
import { ref } from "vue";
import AppIcon from "./AppIcon.vue";
import ToggleSwitch from "./ToggleSwitch.vue";

const props = defineProps({
  draft: Object,
  taskIntervalHours: [Number, String],
  ready: Boolean,
  busy: Boolean,
});

const emit = defineEmits([
  "update:taskIntervalHours",
  "disconnect",
  "change-password",
]);

const currentPassword = ref("");
const newPassword = ref("");
const confirmPassword = ref("");
const passwordError = ref("");

async function handlePasswordForm() {
  passwordError.value = "";
  if (newPassword.value.length < 12) {
    passwordError.value = "新管理密码至少需要 12 位。";
    return;
  }
  if (newPassword.value !== confirmPassword.value) {
    passwordError.value = "两次输入的新密码不一致。";
    return;
  }
  emit("change-password", {
    currentPassword: currentPassword.value,
    newPassword: newPassword.value,
    done: () => {
      currentPassword.value = "";
      newPassword.value = "";
      confirmPassword.value = "";
    },
  });
}
</script>

<template>
  <p class="page-intro">修改设置后点击底部保存栏生效，下一操作周期自动应用；暂停仍维持心跳。</p>

  <div class="settings-grid">
    <section class="panel settings-panel">
      <h2>种植与自动操作</h2>
      <p class="muted">自动管理当前已解锁的全部土地。</p>

      <div class="setting-row">
        <div>
          <b>购种方式</b>
          <small>按优先级选择，买不起时继续下一种。</small>
        </div>
        <select v-model="draft.purchase_mode" aria-label="购种方式">
          <option value="funds">按现有金币购种</option>
          <option value="inventory">只用库存</option>
          <option value="budget">限制每轮预算</option>
        </select>
      </div>
      <div v-if="draft.purchase_mode === 'budget'" class="setting-row">
        <div>
          <b>每轮购种预算</b>
          <small>单轮最多花费金币数。</small>
        </div>
        <input
          v-model.number="draft.purchase_budget"
          aria-label="每轮购种预算"
          type="number"
          min="0"
          max="1000000"
        />
      </div>
      <div class="setting-row">
        <div>
          <b>白萝卜回退</b>
          <small>优先植物都不可用时尝试白萝卜。</small>
        </div>
        <ToggleSwitch
          :model-value="Boolean(draft.fallback_radish)"
          label="白萝卜回退"
          @update:model-value="draft.fallback_radish = $event"
        />
      </div>
      <div class="setting-row">
        <div>
          <b>施肥</b>
          <small>新播种后一次；只用已有肥料。</small>
        </div>
        <select v-model="draft.fertilizer" aria-label="施肥方式">
          <option value="off">不施肥</option>
          <option value="normal">普通化肥一次</option>
          <option value="organic">有机化肥一次</option>
        </select>
      </div>
      <div class="setting-row">
        <div>
          <b>自动浇水、除草、除虫</b>
          <small>每轮种收前自动检查自家土地。</small>
        </div>
        <ToggleSwitch
          :model-value="Boolean(draft.auto_care)"
          label="自动浇水除草除虫"
          @update:model-value="draft.auto_care = $event"
        />
      </div>
      <div class="setting-row">
        <div>
          <b>自动领取每日任务</b>
          <small>只领已完成、未领取的每日任务。</small>
        </div>
        <ToggleSwitch
          :model-value="Boolean(draft.auto_claim)"
          label="自动领取每日任务"
          @update:model-value="draft.auto_claim = $event"
        />
      </div>
      <div class="setting-row">
        <div>
          <b>自动出售收获物</b>
          <small>保留种子、肥料与超变金豆豆果实。</small>
        </div>
        <ToggleSwitch
          :model-value="Boolean(draft.auto_sell)"
          label="自动出售收获物"
          @update:model-value="draft.auto_sell = $event"
        />
      </div>
      <div class="setting-row">
        <div>
          <b>自动购买稀有金币种子</b>
          <small>仅买金币槽位，自动跳过钻石商品和付费刷新。</small>
        </div>
        <ToggleSwitch
          :model-value="Boolean(draft.auto_buy_rare_seeds)"
          label="自动购买稀有金币种子"
          @update:model-value="draft.auto_buy_rare_seeds = $event"
        />
      </div>
      <div v-if="draft.auto_buy_rare_seeds" class="setting-row">
        <div>
          <b>稀有商店单轮金币预算</b>
          <small>设为 0 表示不限制（仍以现有金币为上限）。</small>
        </div>
        <input
          v-model.number="draft.rare_shop_budget"
          aria-label="稀有商店单轮金币预算"
          type="number"
          min="0"
          max="100000000"
        />
      </div>
    </section>

    <section class="panel settings-panel">
      <h2>操作间隔与状态检查</h2>
      <p class="muted">降低请求频率，避免过于机械的连续动作。</p>

      <div class="setting-row">
        <div>
          <b>操作前随机等待</b>
          <small>开启后每次随机等待 1～3 秒；心跳独立运行。</small>
        </div>
        <ToggleSwitch
          :model-value="Boolean(draft.random_action_delays)"
          label="操作前随机等待"
          @update:model-value="draft.random_action_delays = $event"
        />
      </div>
      <div class="setting-row">
        <div>
          <b>成熟后复查</b>
          <small>固定在预计成熟后 5 秒检查；每块地按实际成熟时间安排。</small>
        </div>
        <span class="tag">5 秒</span>
      </div>
      <div class="setting-row">
        <div>
          <b>随机播种顺序</b>
          <small>每次随机打乱可种空地顺序。</small>
        </div>
        <ToggleSwitch
          :model-value="Boolean(draft.random_plant_order)"
          label="随机播种顺序"
          @update:model-value="draft.random_plant_order = $event"
        />
      </div>
      <div class="setting-row">
        <div>
          <b>每日任务查询间隔（小时）</b>
          <small>默认 4 小时；手动领奖时会立即核对。</small>
        </div>
        <input
          :value="taskIntervalHours"
          aria-label="每日任务查询间隔小时"
          type="number"
          :min="1 / 60"
          max="24"
          step="0.5"
          @input="
            emit(
              'update:taskIntervalHours',
              $event.target.value === '' ? '' : Number($event.target.value),
            )
          "
        />
      </div>
      <div class="setting-row">
        <div>
          <b>每日自动分享领奖</b>
          <small>默认关闭；客户端自报分享领化肥礼包 ×5（不调用 QQ）。</small>
        </div>
        <ToggleSwitch
          :model-value="Boolean(draft.auto_daily_share)"
          label="每日自动分享领奖"
          @update:model-value="draft.auto_daily_share = $event"
        />
      </div>
      <div class="setting-row">
        <div>
          <b>成长任务使用分享翻倍</b>
          <small>默认关闭；开启后领成长任务会先上报分享获取多倍奖励。</small>
        </div>
        <ToggleSwitch
          :model-value="Boolean(draft.share_task_multiplier)"
          label="成长任务使用分享翻倍"
          @update:model-value="draft.share_task_multiplier = $event"
        />
      </div>
    </section>
  </div>

  <section class="panel password-panel">
    <div class="panel-heading">
      <div>
        <h2>
          <AppIcon name="key" :size="17" />
          修改管理密码
        </h2>
        <p>修改后会自动删除 initial-password.txt 并让其他已登录会话失效。</p>
      </div>
    </div>
    <form class="password-grid" @submit.prevent="handlePasswordForm">
      <label>
        当前密码
        <input
          v-model="currentPassword"
          type="password"
          autocomplete="current-password"
          required
          placeholder="输入当前密码"
        />
      </label>
      <label>
        新密码（至少 12 位）
        <input
          v-model="newPassword"
          type="password"
          autocomplete="new-password"
          required
          minlength="12"
          placeholder="至少 12 位字符"
        />
      </label>
      <label>
        确认新密码
        <input
          v-model="confirmPassword"
          type="password"
          autocomplete="new-password"
          required
          minlength="12"
          placeholder="再次输入新密码"
        />
      </label>
      <div class="password-submit">
        <button class="primary" :disabled="busy">更新管理密码</button>
      </div>
      <p v-if="passwordError" class="form-error">{{ passwordError }}</p>
    </form>
  </section>

  <section class="panel danger-zone">
    <div>
      <h3>会话连接管理</h3>
      <p class="muted">
        {{
          ready
            ? "农场当前已连接，暂停或关闭网页仍维持心跳。断开后需重新导入 SAZ。"
            : "当前未连接农场，点击上方“导入 SAZ”重新授权。"
        }}
      </p>
    </div>
    <button
      class="danger"
      :disabled="busy || !ready"
      @click="emit('disconnect')"
    >
      断开农场连接
    </button>
  </section>
</template>
