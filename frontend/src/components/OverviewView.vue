<script setup>
import { ref } from "vue";
import AppIcon from "./AppIcon.vue";

const props = defineProps({
  data: Object,
  draft: Object,
  clock: Number,
  ready: Boolean,
  snapshotFresh: Boolean,
  busy: Boolean,
  ripe: Number,
  needCare: Number,
  unlocked: Number,
  names: Object,
  num: Function,
  maturity: Function,
  seedName: Function,
});

const emit = defineEmits(["care", "reorder", "remove-seed", "goto"]);
const showDecisions = ref(false);

function growProgress(land) {
  if (land.status !== "growing" || !land.mature_at) return 0;
  const start = land.planted_at || land.mature_at - 3600;
  const total = Math.max(1, land.mature_at - start);
  const done = Math.min(total, Math.max(0, props.clock - start));
  return Math.round((done / total) * 100);
}
</script>

<template>
  <div v-if="data.lands.length || data.seeds.length" class="metrics" aria-label="农场摘要">
    <article>
      <span class="metric-label">
        <AppIcon name="user" :size="14" />
        {{ snapshotFresh ? "当前账号" : "上次连接账号" }}
      </span>
      <strong>{{ data.player.name || "待授权" }}</strong>
      <small>Lv. {{ data.player.level }}</small>
    </article>
    <article>
      <span class="metric-label">
        <AppIcon name="coin" :size="14" />
        金币余额
      </span>
      <strong class="tabular">{{ num(data.player.gold) }}</strong>
      <small class="tabular">本次购种花费 {{ num(data.metrics.coins_spent) }}</small>
    </article>
    <article>
      <span class="metric-label">
        <AppIcon name="grid" :size="14" />
        我的土地
      </span>
      <strong class="tabular">{{ data.lands.length }}<em>块</em></strong>
      <small>
        <template v-if="snapshotFresh">
          {{ ripe }} 块可收获<template v-if="needCare"> · {{ needCare }} 块需照料</template>
        </template>
        <template v-else>{{ ripe }} 块预计成熟，待联网确认</template>
      </small>
    </article>
    <article>
      <span class="metric-label">
        <AppIcon name="sprout" :size="14" />
        已解锁植物
      </span>
      <strong class="tabular">{{ unlocked }}<em>种</em></strong>
      <small>解锁状态以游戏商店为准</small>
    </article>
  </div>

  <div v-if="!snapshotFresh && data.updated_at" class="snapshot-warning" role="status">
    <AppIcon name="alert" :size="16" />
    <span>
      土地和库存为上次连接的数据（同步时间：{{
        new Date(data.updated_at * 1000).toLocaleString("zh-CN", { hour12: false })
      }}）。断线期间的变化需重新导入 SAZ 后确认。
    </span>
  </div>

  <div v-if="data.lands.length || data.seeds.length" class="overview-grid">
    <section class="panel">
      <div class="panel-heading">
        <div>
          <h2>我的农场</h2>
          <p>
            按每块土地的实际成熟时间自动调度
            <span v-if="data.next_check" class="tabular">
              · 下次检查
              {{
                new Date(data.next_check * 1000).toLocaleTimeString("zh-CN", {
                  hour12: false,
                })
              }}
            </span>
          </p>
        </div>
        <button :disabled="busy || !ready" @click="emit('care')">
          <AppIcon name="droplet" :size="15" />
          照料农场
        </button>
      </div>

      <div v-if="!data.lands.length" class="empty">导入授权后显示土地状态</div>
      <div v-else class="land-grid" :class="{ 'is-stale': !snapshotFresh }">
        <article
          v-for="land in data.lands"
          :key="land.id"
          class="land"
          :class="land.status"
        >
          <div class="land-top">
            <span class="tabular">#{{ String(land.id).padStart(2, "0") }}</span>
            <span class="land-badge" :class="land.status">
              <AppIcon
                v-if="land.status === 'mature'"
                name="wheat"
                :size="11"
              />
              {{
                !snapshotFresh && land.status === "mature"
                  ? "预计成熟"
                  : names[land.status]
              }}
            </span>
          </div>
          <b class="land-name">{{ land.name }}</b>
          <template v-if="land.status === 'growing' && land.mature_at">
            <div class="land-progress" aria-hidden="true">
              <div class="land-progress-bar" :style="{ width: growProgress(land) + '%' }"></div>
            </div>
            <small class="tabular">{{ maturity(land.mature_at - clock) }}</small>
          </template>
          <small v-else-if="land.master_id">关联 #{{ land.master_id }} 主地</small>
          <small v-else-if="land.plot_size === 2">占用四格</small>
          <div v-if="land.dry || land.weeds > 0 || land.insects > 0" class="land-flags">
            <span v-if="land.dry" class="flag dry" title="需要浇水">
              <AppIcon name="droplet" :size="11" /> 缺水
            </span>
            <span v-if="land.weeds > 0" class="flag weed" title="有杂草">
              <AppIcon name="weed" :size="11" /> 草{{ land.weeds }}
            </span>
            <span v-if="land.insects > 0" class="flag bug" title="有虫害">
              <AppIcon name="bug" :size="11" /> 虫{{ land.insects }}
            </span>
          </div>
        </article>
      </div>
    </section>

    <section class="panel plan-panel">
      <div class="plan-head">
        <h2>当前种植计划</h2>
        <button class="text-button" @click="emit('goto', 'plants')">编辑</button>
      </div>
      <p class="muted">从上到下优先选种，修改后点击底部保存栏生效。</p>

      <div
        v-for="(id, i) in draft.seed_priority"
        :key="id"
        class="priority-row"
      >
        <span class="rank tabular">{{ i + 1 }}</span>
        <b>{{ seedName(id) }}</b>
        <button
          :disabled="busy || i === 0"
          :aria-label="seedName(id) + '上移'"
          @click="emit('reorder', draft.seed_priority, i, -1)"
        >
          ↑
        </button>
        <button
          :disabled="busy || i === draft.seed_priority.length - 1"
          :aria-label="seedName(id) + '下移'"
          @click="emit('reorder', draft.seed_priority, i, 1)"
        >
          ↓
        </button>
        <button
          :disabled="busy"
          :aria-label="'移除' + seedName(id)"
          title="移除"
          @click="emit('remove-seed', id)"
        >
          ×
        </button>
      </div>

      <p v-if="!draft.seed_priority?.length" class="muted empty-inline">
        {{
          draft.fallback_radish
            ? "未选择优先植物，将使用白萝卜回退。"
            : "未选择植物：只收获已有作物，保留空地。"
        }}
      </p>

      <hr />
      <dl>
        <dt>购种方式</dt>
        <dd>
          {{
            draft.purchase_mode === "funds"
              ? "按现有金币"
              : draft.purchase_mode === "inventory"
                ? "只用库存"
                : num(draft.purchase_budget) + " 金币/轮"
          }}
        </dd>
        <dt>白萝卜回退</dt>
        <dd>{{ draft.fallback_radish ? "开启" : "关闭" }}</dd>
        <dt>施肥</dt>
        <dd>
          {{
            { off: "不施肥", normal: "普通肥一次", organic: "有机肥一次" }[
              draft.fertilizer
            ]
          }}
        </dd>
        <dt>自动领取每日任务</dt>
        <dd>{{ draft.auto_claim ? "开启" : "关闭" }}</dd>
        <dt>自动出售</dt>
        <dd>{{ draft.auto_sell ? "开启" : "关闭" }}</dd>
      </dl>

      <div class="plan-links">
        <button class="block" @click="emit('goto', 'plants')">
          <AppIcon name="sprout" :size="15" />
          选择植物
        </button>
        <button class="block" @click="emit('goto', 'settings')">
          <AppIcon name="settings" :size="15" />
          调整策略
        </button>
      </div>

      <div v-if="data.planting_decisions?.length" class="decisions-box">
        <button
          type="button"
          class="decisions-toggle"
          @click="showDecisions = !showDecisions"
        >
          <span>最近种植决策（{{ data.planting_decisions.length }}）</span>
          <span>{{ showDecisions ? "收起" : "展开" }}</span>
        </button>
        <ul v-if="showDecisions" class="decisions-list">
          <li v-for="(item, idx) in data.planting_decisions" :key="idx">
            <b>{{ seedName(item.seed) }}</b>
            <span v-if="item.planted" class="decision-ok">已种 {{ item.planted }} 块</span>
            <span v-else class="muted">{{ item.reason }}</span>
          </li>
        </ul>
      </div>
    </section>
  </div>
</template>
