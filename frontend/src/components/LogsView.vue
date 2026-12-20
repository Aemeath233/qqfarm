<script setup>
import { computed, ref } from "vue";
import AppIcon from "./AppIcon.vue";

const props = defineProps({
  logs: Array,
  logScope: String,
  busy: Boolean,
  logOperation: Function,
  logState: Function,
  logSummary: Function,
});

const emit = defineEmits(["update:scope", "refresh"]);

const query = ref("");

const scopes = [
  ["business", "核心记录"],
  ["errors", "仅异常"],
  ["all", "全部原始"],
];

const filteredLogs = computed(() => {
  const needle = query.value.trim().toLowerCase();
  if (!needle) return props.logs;
  return props.logs.filter((log) => {
    const text = [
      props.logOperation(log.operation),
      props.logState(log.state),
      props.logSummary(log),
      JSON.stringify(log.details || {}),
    ]
      .join(" ")
      .toLowerCase();
    return text.includes(needle);
  });
});

function stateTone(state) {
  if (["failed", "unknown", "rejected", "stopped"].includes(state)) return "bad";
  if (["unconfirmed", "unavailable", "skipped", "cancelled"].includes(state)) return "warn";
  if (["confirmed", "success", "acknowledged"].includes(state)) return "ok";
  return "";
}
</script>

<template>
  <section class="panel">
    <div class="panel-heading">
      <div>
        <h2>操作日志</h2>
        <p>
          保留最近 7 天。默认隐藏心跳与底层成功回包，避免核心记录被刷掉。
        </p>
      </div>
      <div class="log-controls">
        <div class="segmented" role="tablist" aria-label="日志范围">
          <button
            v-for="[value, label] in scopes"
            :key="value"
            type="button"
            role="tab"
            :aria-selected="logScope === value"
            :class="{ active: logScope === value }"
            @click="emit('update:scope', value)"
          >
            {{ label }}
          </button>
        </div>
        <button :disabled="busy" @click="emit('refresh')">
          <AppIcon name="refresh" :size="15" />
          刷新
        </button>
      </div>
    </div>

    <div v-if="logs.length" class="plant-filters">
      <div class="search-box">
        <AppIcon name="search" :size="15" class="search-icon" />
        <input
          v-model="query"
          placeholder="筛选日志内容、错误码或种子名"
          aria-label="筛选日志"
        />
        <button
          v-if="query"
          type="button"
          class="clear-btn"
          aria-label="清空筛选"
          @click="query = ''"
        >
          ×
        </button>
      </div>
      <span class="muted count-pill tabular">显示 {{ filteredLogs.length }} / {{ logs.length }} 条</span>
    </div>

    <div v-if="filteredLogs.length" class="table-scroll">
      <table class="logs-table">
        <thead>
          <tr>
            <th>时间</th>
            <th>操作</th>
            <th>结果</th>
            <th>摘要</th>
            <th>原始详情</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="log in filteredLogs" :key="log.id">
            <td class="tabular nowrap">
              {{
                new Date(log.at * 1000).toLocaleString("zh-CN", {
                  hour12: false,
                })
              }}
            </td>
            <td class="nowrap"><b>{{ logOperation(log.operation) }}</b></td>
            <td class="nowrap">
              <span class="tag" :class="stateTone(log.state)">
                {{ logState(log.state) }}
              </span>
            </td>
            <td class="log-summary">{{ logSummary(log) }}</td>
            <td class="log-details">
              <details>
                <summary>展开</summary>
                <pre>{{ JSON.stringify(log.details, null, 2) }}</pre>
              </details>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <p v-else class="empty">
      {{ logs.length ? "没有匹配的日志记录" : "当前分类下暂无运行日志" }}
    </p>
  </section>
</template>
