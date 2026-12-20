<script setup>
import { computed, ref } from "vue";
import AppIcon from "./AppIcon.vue";
import ToggleSwitch from "./ToggleSwitch.vue";

const props = defineProps({
  data: Object,
  draft: Object,
  actions: Array,
  ready: Boolean,
  busy: Boolean,
  visibleFriends: Array,
  leaderboard: Array,
  friendSearch: String,
  friendFilter: String,
  friendName: Function,
});

const emit = defineEmits([
  "update:friendSearch",
  "update:friendFilter",
  "toggle-friend",
  "reorder",
  "batch-friends",
  "manual-action",
  "resume",
]);

const tab = ref("strategy");
const batchKind = ref("steal");

const todayTotals = computed(() => props.data?.friend_stats?.totals || {});

function friendTotalToday(friend) {
  const t = friend.today || {};
  return (
    (t.help?.plots || 0) +
    (t.steal?.plots || 0) +
    (t.insects?.plots || 0) +
    (t.weeds?.plots || 0)
  );
}

function quotaPercent(quota) {
  if (!quota || !quota.shared_maximum) return 0;
  return Math.min(100, Math.round((quota.shared_used / quota.shared_maximum) * 100));
}
</script>

<template>
  <div class="subtabs" role="tablist" aria-label="好友互动视图">
    <button
      type="button"
      role="tab"
      :aria-selected="tab === 'strategy'"
      :class="{ active: tab === 'strategy' }"
      @click="tab = 'strategy'"
    >
      <AppIcon name="users" :size="15" />
      策略与名单
    </button>
    <button
      type="button"
      role="tab"
      :aria-selected="tab === 'ranking'"
      :class="{ active: tab === 'ranking' }"
      @click="tab = 'ranking'"
    >
      <AppIcon name="trophy" :size="15" />
      今日排行
      <span v-if="leaderboard.length" class="tab-count tabular">{{ leaderboard.length }}</span>
    </button>
    <button
      type="button"
      role="tab"
      :aria-selected="tab === 'timing'"
      :class="{ active: tab === 'timing' }"
      @click="tab = 'timing'"
    >
      <AppIcon name="sliders" :size="15" />
      巡查参数
    </button>
  </div>

  <template v-if="tab === 'strategy'">
    <section class="panel">
      <div class="panel-heading">
        <div>
          <h2>互动策略</h2>
          <p>
            各类操作有独立开关与好友名单，保存后生效。
            <span v-if="data.running && data.next_friend_check" class="tabular">
              下次好友检查：{{
                new Date(data.next_friend_check * 1000).toLocaleTimeString("zh-CN", {
                  hour12: false,
                })
              }}
            </span>
          </p>
        </div>
      </div>

      <div class="friend-strategies">
        <article v-for="[kind, label, description] in actions" :key="kind">
          <div class="toggle-line">
            <b>{{ label }}</b>
            <ToggleSwitch
              :model-value="Boolean(draft['friend_' + kind])"
              :label="'开启' + label"
              @update:model-value="draft['friend_' + kind] = $event"
            />
          </div>
          <small>{{ description }}</small>

          <div v-if="data.friend_blocks?.[kind]" class="friend-block">
            <b>已暂停</b>
            <p>{{ data.friend_blocks[kind] }}</p>
            <button
              :disabled="busy || !ready"
              @click="emit('resume', kind)"
            >
              恢复{{ label }}
            </button>
          </div>
          <p v-else-if="data.friend_notes?.[kind]" class="quota">{{ data.friend_notes[kind] }}</p>

          <div
            v-if="ready && data.friend_quota?.[kind]"
            class="quota-status"
            :class="{ finished: data.friend_quota[kind].remaining === 0 }"
          >
            <div class="quota-top">
              <b>{{
                data.friend_quota[kind].remaining === 0
                  ? "今日已停止"
                  : `预计可操作 ${data.friend_quota[kind].remaining} 次`
              }}</b>
              <span class="tabular">
                {{ data.friend_quota[kind].shared_used }} / {{ data.friend_quota[kind].shared_maximum }}
              </span>
            </div>
            <div class="mini-progress" aria-hidden="true">
              <div
                class="mini-progress-bar"
                :style="{ width: quotaPercent(data.friend_quota[kind]) + '%' }"
              ></div>
            </div>
            <span class="quota-sub">
              本助手确认 {{ data.friend_quota[kind].confirmed }} 块（放草/放虫共用）
              <template v-if="data.friend_quota[kind].game_limit_reached">
                · 游戏已限制，次日恢复
              </template>
            </span>
          </div>
          <p v-else-if="kind === 'insects' || kind === 'weeds'" class="quota">
            连接农场后显示今日共用额度
          </p>

          <div class="selected-friends">
            <div v-for="(id, i) in draft[kind + '_priority']" :key="id">
              <span class="tabular">{{ i + 1 }}. {{ friendName(id) }}</span>
              <button
                :disabled="busy || i === 0"
                :aria-label="friendName(id) + '在' + label + '名单中上移'"
                title="上移"
                @click="emit('reorder', draft[kind + '_priority'], i, -1)"
              >
                ↑
              </button>
              <button
                :disabled="busy || i === draft[kind + '_priority'].length - 1"
                :aria-label="friendName(id) + '在' + label + '名单中下移'"
                title="下移"
                @click="emit('reorder', draft[kind + '_priority'], i, 1)"
              >
                ↓
              </button>
              <button
                :disabled="busy"
                :aria-label="'从' + label + '名单移除' + friendName(id)"
                @click="emit('toggle-friend', kind, id)"
              >
                ×
              </button>
            </div>
            <p v-if="!draft[kind + '_priority'].length" class="empty-hint">
              从下方好友列表添加
            </p>
          </div>
        </article>
      </div>
    </section>

    <section class="panel">
      <div class="panel-heading">
        <div>
          <h2>选择好友 <span class="muted tabular">{{ data.friends.length }} 位</span></h2>
          <p>支持按备注或原昵称搜索（不区分大小写），也可一键批量加入名单。</p>
        </div>
        <div class="friend-tools">
          <div class="search-box">
            <AppIcon name="search" :size="15" class="search-icon" />
            <input
              :value="friendSearch"
              placeholder="搜索备注或昵称"
              aria-label="搜索好友"
              @input="emit('update:friendSearch', $event.target.value)"
            />
            <button
              v-if="friendSearch"
              type="button"
              class="clear-btn"
              aria-label="清空好友搜索"
              @click="emit('update:friendSearch', '')"
            >
              ×
            </button>
          </div>
          <select
            :value="friendFilter"
            aria-label="筛选好友"
            @change="emit('update:friendFilter', $event.target.value)"
          >
            <option value="all">全部好友</option>
            <option value="active">有动态提示</option>
            <option value="selected">已在名单内</option>
          </select>
        </div>
      </div>

      <div v-if="data.friends.length" class="batch-bar">
        <span class="muted">批量操作：</span>
        <select v-model="batchKind" aria-label="批量操作目标名单">
          <option v-for="[kind, label] in actions" :key="kind" :value="kind">
            {{ label }}名单
          </option>
        </select>
        <button
          :disabled="busy || !visibleFriends.length"
          @click="emit('batch-friends', batchKind, visibleFriends.map((f) => f.id), true)"
        >
          全部加入（{{ visibleFriends.length }}）
        </button>
        <button
          :disabled="busy || !draft[batchKind + '_priority']?.length"
          @click="emit('batch-friends', batchKind, [], false)"
        >
          清空该名单
        </button>
      </div>

      <div class="table-scroll">
        <table class="friend-table">
          <thead>
            <tr>
              <th>好友</th>
              <th>等级</th>
              <th>状态提示</th>
              <th v-for="[kind, label] in actions" :key="kind">
                {{ label }}名单
              </th>
              <th>手动</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="friend in visibleFriends" :key="friend.id">
              <td>
                <b>{{ friend.remark || friend.name }}</b>
                <small v-if="friend.remark && friend.name && friend.remark !== friend.name" class="sub-name">
                  {{ friend.name }}
                </small>
              </td>
              <td class="tabular">Lv.{{ friend.level }}</td>
              <td>
                <div class="hint-pills">
                  <span v-if="friend.stealable_plots" class="hint-pill steal">
                    可摘 {{ friend.stealable_plots }}
                  </span>
                  <span
                    v-if="(friend.dry_plots || 0) + (friend.weed_plots || 0) + (friend.bug_plots || 0)"
                    class="hint-pill care"
                  >
                    需照料 {{ (friend.dry_plots || 0) + (friend.weed_plots || 0) + (friend.bug_plots || 0) }}
                  </span>
                  <span v-if="friendTotalToday(friend)" class="hint-pill today tabular">
                    今日 {{ friendTotalToday(friend) }}
                  </span>
                  <span
                    v-if="!friend.stealable_plots && !((friend.dry_plots || 0) + (friend.weed_plots || 0) + (friend.bug_plots || 0)) && !friendTotalToday(friend)"
                    class="muted"
                  >
                    —
                  </span>
                </div>
              </td>
              <td v-for="[kind, label] in actions" :key="kind">
                <button
                  :disabled="busy"
                  :aria-label="(draft[kind + '_priority'].includes(friend.id) ? '从' + label + '名单移除：' : '加入' + label + '名单：') + (friend.remark || friend.name)"
                  :class="{
                    selected: draft[kind + '_priority'].includes(friend.id),
                  }"
                  @click="emit('toggle-friend', kind, friend.id)"
                >
                  {{ draft[kind + "_priority"].includes(friend.id) ? "已选" : "加入" }}
                </button>
              </td>
              <td class="manual-cell">
                <button
                  class="compact-btn"
                  :disabled="busy || !ready"
                  :aria-label="'手动帮助' + (friend.remark || friend.name)"
                  @click="emit('manual-action', 'help', friend)"
                >
                  帮助
                </button>
                <button
                  class="compact-btn"
                  :disabled="busy || !ready"
                  :aria-label="'手动采摘' + (friend.remark || friend.name)"
                  @click="emit('manual-action', 'steal', friend)"
                >
                  采摘
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <p v-if="!visibleFriends.length" class="compact-empty">
        {{
          data.friends.length
            ? "没有符合搜索或筛选条件的好友"
            : "连接农场并同步后显示好友"
        }}
      </p>
    </section>
  </template>

  <template v-else-if="tab === 'ranking'">
    <div class="mini-kpi-grid">
      <article v-for="[kind, label] in actions" :key="kind">
        <span>今日{{ label }}</span>
        <strong class="tabular">{{ todayTotals[kind]?.plots || 0 }}<em>块</em></strong>
      </article>
    </div>
    <section class="panel">
      <div class="panel-heading">
        <div>
          <h2>今日互动排行</h2>
          <p>
            {{ data.friend_stats?.day }} · 按本助手确认成功的地块互动次数累计，仅显示今日有记录的好友。
          </p>
        </div>
      </div>
      <div v-if="leaderboard.length" class="table-scroll">
        <table class="leaderboard">
          <thead>
            <tr>
              <th>排名</th>
              <th>好友</th>
              <th>帮助</th>
              <th>采摘</th>
              <th>放虫</th>
              <th>放草</th>
              <th>合计</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(friend, i) in leaderboard" :key="friend.id">
              <td>
                <span class="rank-badge tabular" :class="{ top: i < 3 }">{{ i + 1 }}</span>
              </td>
              <td><b>{{ friend.remark || friend.name }}</b></td>
              <td class="tabular">{{ friend.counts.help }}</td>
              <td class="tabular">{{ friend.counts.steal }}</td>
              <td class="tabular">{{ friend.counts.insects }}</td>
              <td class="tabular">{{ friend.counts.weeds }}</td>
              <td class="tabular"><b>{{ friend.total }}</b></td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-else class="empty">
        {{ ready ? "今天尚无成功互动记录" : "连接农场后显示本账号今日互动" }}
      </p>
    </section>
  </template>

  <section v-else class="panel">
    <div class="panel-heading">
      <div>
        <h2>巡查与等待参数</h2>
        <p>常规巡查会更新预计成熟时间；到时优先复查。发现可操作地块后随机等待，再读一次好友农场才提交操作。</p>
      </div>
    </div>
    <div class="settings-list">
      <div class="setting-row">
        <div>
          <b>巡查范围</b>
          <small>仅检查名单内好友，或名单优先后再轮询其他好友。</small>
        </div>
        <select v-model="draft.friends_scope" aria-label="巡查范围">
          <option value="selected">仅名单内好友</option>
          <option value="all">名单优先，再检查其他好友</option>
        </select>
      </div>
      <div class="setting-row">
        <div>
          <b>常规巡查间隔（秒）</b>
          <small>默认 360 秒（6 分钟），范围 60～3600 秒。</small>
        </div>
        <input
          v-model.number="draft.friend_interval"
          aria-label="常规巡查间隔秒"
          type="number"
          min="60"
          max="3600"
        />
      </div>
      <div class="setting-row">
        <div>
          <b>每类每轮最多好友数</b>
          <small>名单超过每轮数量时会轮换检查，范围 1～10 位。</small>
        </div>
        <input
          v-model.number="draft.friends_per_cycle"
          aria-label="每类每轮最多好友数"
          type="number"
          min="1"
          max="10"
        />
      </div>
      <div class="setting-row">
        <div>
          <b>采摘/帮助等待下限（秒）</b>
          <small>随机等待最小值，范围 1～30 秒。</small>
        </div>
        <input
          v-model.number="draft.friend_action_delay_min"
          aria-label="采摘帮助等待下限秒"
          type="number"
          min="1"
          max="30"
          step="1"
        />
      </div>
      <div class="setting-row">
        <div>
          <b>采摘/帮助等待上限（秒）</b>
          <small>随机等待最大值，范围 1～30 秒且不小于下限。</small>
        </div>
        <input
          v-model.number="draft.friend_action_delay_max"
          aria-label="采摘帮助等待上限秒"
          type="number"
          min="1"
          max="30"
          step="1"
        />
      </div>
    </div>
  </section>
</template>
