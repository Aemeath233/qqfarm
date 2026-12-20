<script setup>
import AppIcon from "./AppIcon.vue";
import ToggleSwitch from "./ToggleSwitch.vue";

defineProps({
  data: Object,
  draft: Object,
  ready: Boolean,
  busy: Boolean,
  claimableDailyCount: Number,
  num: Function,
});

const emit = defineEmits(["claim", "claim-all", "daily-share"]);

function taskPercent(task) {
  if (!task.total || task.total <= 0) return 0;
  return Math.min(100, Math.round((task.progress / task.total) * 100));
}
</script>

<template>
  <section class="panel share-card">
    <div class="share-copy">
      <h3>
        <AppIcon name="gift" :size="16" />
        每日分享奖励（化肥礼包 ×5）
      </h3>
      <p class="muted">
        客户端自报接口（不调用 QQ），默认关闭，可手动开启或单次触发。
      </p>
    </div>
    <div class="warehouse-actions">
      <label class="switch-inline">
        <ToggleSwitch
          :model-value="Boolean(draft.auto_daily_share)"
          label="每日自动分享"
          @update:model-value="draft.auto_daily_share = $event"
        />
        <span>每日自动分享</span>
      </label>
      <span v-if="data.daily_share_done" class="tag ok">今日已领取</span>
      <button
        v-else
        :disabled="busy || !ready"
        @click="emit('daily-share')"
      >
        立即分享领奖
      </button>
    </div>
  </section>

  <section class="panel">
    <div v-if="data.task_note" class="snapshot-warning" role="status">
      <AppIcon name="alert" :size="16" />
      <span>{{ data.task_note }}</span>
    </div>

    <div class="panel-heading">
      <div>
        <h2>任务奖励</h2>
        <p>成长任务已修复完成确认；分享翻倍默认关闭，可按需手动开启或单次使用。</p>
      </div>
      <div class="warehouse-actions">
        <label class="switch-inline">
          <ToggleSwitch
            :model-value="Boolean(draft.auto_claim)"
            label="自动领取每日任务"
            @update:model-value="draft.auto_claim = $event"
          />
          <span>自动领每日任务</span>
        </label>
        <label class="switch-inline">
          <ToggleSwitch
            :model-value="Boolean(draft.share_task_multiplier)"
            label="成长任务分享翻倍"
            @update:model-value="draft.share_task_multiplier = $event"
          />
          <span>成长任务分享翻倍</span>
        </label>
        <button
          v-if="claimableDailyCount > 0"
          class="primary"
          :disabled="busy || !ready"
          @click="emit('claim-all')"
        >
          <AppIcon name="gift" :size="15" />
          一键领取（{{ claimableDailyCount }}）
        </button>
      </div>
    </div>

    <article
      v-for="task in data.tasks"
      :key="task.id"
      class="task-row"
      :class="{ claimable: task.claimable, done: task.claimed }"
    >
      <div class="task-main">
        <div class="task-title">
          <span class="tag" :class="{ accent: task.type === 2 }">
            {{ task.type === 2 ? "每日" : "成长" }}
          </span>
          <b>{{ task.description || "任务 " + task.id }}</b>
        </div>
        <div class="task-progress-row">
          <div class="mini-progress" aria-hidden="true">
            <div
              class="mini-progress-bar"
              :style="{ width: taskPercent(task) + '%' }"
            ></div>
          </div>
          <small class="tabular">{{ num(task.progress) }} / {{ num(task.total) }}</small>
        </div>
        <div v-if="task.rewards?.length" class="rewards">
          <span v-for="reward in task.rewards" :key="reward.id">
            {{ reward.name }} ×{{ num(reward.count) }}
          </span>
        </div>
      </div>

      <span v-if="task.claimed" class="tag">已领取</span>
      <div
        v-else-if="task.type === 1 && task.claimable && task.share_multiple > 1"
        class="task-actions"
      >
        <button
          :disabled="busy || !ready"
          @click="emit('claim', task, false)"
        >
          直接领取
        </button>
        <button
          class="primary"
          :disabled="busy || !ready"
          @click="emit('claim', task, true)"
        >
          分享领 {{ task.share_multiple }} 倍
        </button>
      </div>
      <button
        v-else
        :class="{ primary: task.claimable }"
        :disabled="busy || !ready || !task.claimable"
        @click="emit('claim', task, false)"
      >
        {{ task.claimable ? "领取奖励" : "进行中" }}
      </button>
    </article>

    <p v-if="!data.tasks?.length" class="empty">连接农场后显示任务进度</p>
    <p class="footnote">
      任务完成状态来自游戏；已完成、已解锁且尚未领取时才可领奖。
    </p>
  </section>
</template>
