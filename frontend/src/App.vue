<script setup>
import { ref } from "vue";
import { useFarm } from "./useFarm";
import AppIcon from "./components/AppIcon.vue";
import ConfirmModal from "./components/ConfirmModal.vue";
import LoginView from "./components/LoginView.vue";
import OverviewView from "./components/OverviewView.vue";
import PlantsView from "./components/PlantsView.vue";
import FriendsView from "./components/FriendsView.vue";
import WarehouseView from "./components/WarehouseView.vue";
import TasksView from "./components/TasksView.vue";
import SettingsView from "./components/SettingsView.vue";
import LogsView from "./components/LogsView.vue";

const farm = useFarm();
const {
  authed,
  password,
  showPassword,
  busy,
  pausing,
  page,
  setPage,
  notice,
  error,
  connectionError,
  clock,
  data,
  draft,
  logs,
  logScope,
  setLogScope,
  loadLogs,
  search,
  showLocked,
  plantFilter,
  plantSort,
  authFile,
  friendSearch,
  friendFilter,
  sellCounts,
  confirmDialog,
  closeConfirm,
  acceptConfirm,
  nav,
  names,
  actions,
  ready,
  snapshotFresh,
  changed,
  unlocked,
  visiblePlants,
  visibleFriends,
  ripe,
  needCare,
  fruit,
  claimableDailyCount,
  anyClaimableCount,
  leaderboard,
  taskIntervalHours,
  operations,
  progress,
  busyLabel,
  inventoryKey,
  num,
  duration,
  maturity,
  api,
  load,
  run,
  login,
  changePassword,
  logout,
  save,
  start,
  pause,
  requestDisconnect,
  discardChanges,
  toggleSeed,
  reorder,
  moveItem,
  pinSeedTop,
  seedName,
  friendName,
  toggleFriend,
  batchFriends,
  manualFriendAction,
  importSaz,
  importSazFile,
  sell,
  sellAll,
  claimAll,
  claimTask,
  triggerDailyShare,
  buyRare,
  logOperation,
  logState,
  logSummary,
} = farm;

const isDraggingSaz = ref(false);
let dragCounter = 0;

function onDragEnter(event) {
  if (!event.dataTransfer?.types?.includes("Files")) return;
  dragCounter++;
  isDraggingSaz.value = true;
}

function onDragLeave() {
  dragCounter = Math.max(0, dragCounter - 1);
  if (dragCounter === 0) isDraggingSaz.value = false;
}

async function onDropFile(event) {
  dragCounter = 0;
  isDraggingSaz.value = false;
  const file = event.dataTransfer?.files?.[0];
  if (file && !busy.value) await importSazFile(file);
}

async function handlePasswordChange({ currentPassword, newPassword, done }) {
  const ok = await changePassword(currentPassword, newPassword);
  if (ok) done?.();
}
</script>

<template>
  <LoginView
    v-if="!authed"
    :password="password"
    :show-password="showPassword"
    :busy="busy"
    :notice="notice"
    :connection-error="connectionError"
    @update:password="password = $event"
    @toggle-password="showPassword = !showPassword"
    @submit="login"
    @retry="load"
  />

  <div
    v-else-if="data"
    class="shell"
    @dragenter.prevent="onDragEnter"
    @dragover.prevent
    @dragleave="onDragLeave"
    @drop.prevent="onDropFile"
  >
    <div v-if="isDraggingSaz" class="drop-overlay" aria-hidden="true">
      <div class="drop-card">
        <AppIcon name="upload" :size="36" />
        <b>松开即可导入 Fiddler SAZ</b>
        <small>仅接受 5 分钟内成功登录、不超过 40 MiB 的 .saz 文件</small>
      </div>
    </div>

    <aside class="sidebar">
      <div class="brand">
        <span class="brand-mark">农</span>
        <div>
          农场管家
          <small>网页挂机助手</small>
        </div>
      </div>

      <nav aria-label="主导航">
        <button
          v-for="[key, label, icon] in nav"
          :key="key"
          type="button"
          :class="{ active: page === key }"
          :aria-current="page === key ? 'page' : undefined"
          @click="setPage(key)"
        >
          <AppIcon :name="icon" :size="17" class="nav-icon" />
          <span class="nav-label">{{ label }}</span>
          <i
            v-if="key === 'tasks' && anyClaimableCount > 0"
            class="nav-dot"
            aria-label="有可领取奖励"
          ></i>
        </button>
      </nav>

      <div class="side-bottom">
        <div class="side-status">
          <span class="status-dot" :class="{ live: ready }" aria-hidden="true"></span>
          <span>{{ ready ? "农场连接正常" : "等待农场授权" }}</span>
        </div>
        <small>
          {{
            data.running
              ? "关闭网页不影响运行，请保持程序运行"
              : ready
                ? "当前未挂机，等待开始"
                : "农场连接已断开，请重新授权"
          }}
        </small>
        <button class="text-button logout-side" @click="logout">
          <AppIcon name="logout" :size="15" />
          退出面板
        </button>
      </div>
    </aside>

    <section class="main">
      <header class="page-header">
        <div>
          <h1>{{ nav.find((n) => n[0] === page)?.[1] }}</h1>
        </div>
        <div class="toolbar">
          <input
            ref="authFile"
            type="file"
            accept=".saz,application/zip"
            hidden
            @change="importSaz"
          />
          <button
            :disabled="busy || !ready"
            @click="
              run(
                () => api('/refresh', 'POST'),
                (result) =>
                  result?.refreshed === false
                    ? '最近 10 秒内已同步，显示最近一次同步数据'
                    : '已刷新游戏数据',
              )
            "
          >
            <AppIcon name="refresh" :size="15" />
            刷新数据
          </button>
          <button class="toolbar-logout" :disabled="busy" @click="logout">
            <AppIcon name="logout" :size="15" />
            退出
          </button>
        </div>
      </header>

      <section
        class="farm-status"
        :class="{ disconnected: !ready, compact: page !== 'overview' }"
      >
        <span class="farm-status-marker" aria-hidden="true"></span>
        <div class="farm-status-copy">
          <h2 aria-live="polite">
            {{
              !ready
                ? "需要重新授权"
                : data.running
                  ? "农场正在自动运行"
                  : "农场已连接"
            }}
          </h2>
          <p>
            {{
              !ready
                ? "上传最近 5 分钟内成功登录的 Fiddler .saz 文件，或直接拖入本窗口。"
                : data.running
                  ? "按成熟时间自动检查。关闭网页后，后台程序仍需保持运行。"
                  : "连接正常，点击“开始挂机”后才会自动种收。"
            }}
          </p>
          <small v-if="data.note">{{ data.note }}</small>
          <details v-if="!ready && page === 'overview'" class="saz-guide">
            <summary>如何获取 SAZ（3 步速查）</summary>
            <ol>
              <li>打开 Fiddler Classic（开启 HTTPS 解密），清空旧会话。</li>
              <li>打开 QQ 农场小程序，等待进入农场并出现 <code>gate-obt.nqf.qq.com</code>。</li>
              <li>关闭小程序，执行 <strong>File → Save → All Sessions</strong> 保存为 <code>.saz</code> 并拖入此处。</li>
            </ol>
          </details>
        </div>
        <div class="farm-status-actions">
          <span v-if="data.heartbeat?.acknowledged && ready" class="heartbeat-label">
            心跳正常
          </span>
          <button :disabled="busy" @click="authFile.click()">
            <AppIcon name="upload" :size="15" />
            导入 SAZ
          </button>
          <button
            v-if="!data.running && ready"
            class="primary"
            :disabled="busy"
            @click="start"
          >
            <AppIcon name="play" :size="14" />
            {{ changed ? "保存并开始" : "开始挂机" }}
          </button>
          <button
            v-if="data.running || operations.length"
            class="status-pause"
            :disabled="pausing || !ready"
            @click="pause"
          >
            <AppIcon name="pause" :size="14" />
            {{ pausing ? "正在暂停…" : "暂停操作" }}
          </button>
        </div>
      </section>

      <div v-if="connectionError" class="notice error" role="alert">
        <span>{{ connectionError }}</span>
        <button :disabled="busy" @click="load">重试读取</button>
      </div>

      <div
        v-if="busy || operations.length"
        class="operation-progress"
        role="status"
        aria-live="polite"
      >
        <span class="progress-text">
          <span class="spinner" aria-hidden="true"></span>
          {{ progress?.stage || busyLabel }}
        </span>
        <small v-if="progress" class="tabular">
          已等待 {{ Math.max(0, Math.floor(clock - progress.started_at)) }} 秒
        </small>
      </div>

      <Transition name="toast">
        <div v-if="notice" class="notice" :class="{ error }" role="status">
          <span>{{ notice }}</span>
          <button type="button" class="close-notice" aria-label="关闭提示" @click="notice = ''">
            <AppIcon name="x" :size="15" />
          </button>
        </div>
      </Transition>

      <OverviewView
        v-if="page === 'overview'"
        :data="data"
        :draft="draft"
        :clock="clock"
        :ready="ready"
        :snapshot-fresh="snapshotFresh"
        :busy="busy"
        :ripe="ripe"
        :need-care="needCare"
        :unlocked="unlocked"
        :names="names"
        :num="num"
        :maturity="maturity"
        :seed-name="seedName"
        @care="run(() => api('/care', 'POST'), '照料操作已确认', '正在检查土地并照料…')"
        @reorder="reorder"
        @remove-seed="toggleSeed"
        @goto="setPage"
      />

      <PlantsView
        v-else-if="page === 'plants'"
        :data="data"
        :draft="draft"
        :visible-plants="visiblePlants"
        :search="search"
        :show-locked="showLocked"
        :plant-filter="plantFilter"
        :plant-sort="plantSort"
        :ready="ready"
        :busy="busy"
        :num="num"
        :duration="duration"
        :seed-name="seedName"
        @update:search="search = $event"
        @update:show-locked="showLocked = $event"
        @update:plant-filter="plantFilter = $event"
        @update:plant-sort="plantSort = $event"
        @toggle-seed="toggleSeed"
        @reorder="reorder"
        @move-item="moveItem"
        @pin-top="pinSeedTop"
        @buy-rare="buyRare"
      />

      <FriendsView
        v-else-if="page === 'friends'"
        :data="data"
        :draft="draft"
        :actions="actions"
        :ready="ready"
        :busy="busy"
        :visible-friends="visibleFriends"
        :leaderboard="leaderboard"
        :friend-search="friendSearch"
        :friend-filter="friendFilter"
        :friend-name="friendName"
        @update:friend-search="friendSearch = $event"
        @update:friend-filter="friendFilter = $event"
        @toggle-friend="toggleFriend"
        @reorder="reorder"
        @batch-friends="batchFriends"
        @manual-action="manualFriendAction"
        @resume="(kind) => run(() => api('/friends/resume', 'POST', { kind }), '已恢复此类好友操作')"
      />

      <WarehouseView
        v-else-if="page === 'warehouse'"
        :data="data"
        :draft="draft"
        :fruit="fruit"
        :sell-counts="sellCounts"
        :ready="ready"
        :busy="busy"
        :inventory-key="inventoryKey"
        :num="num"
        :duration="duration"
        @sell="sell"
        @sell-all="sellAll"
      />

      <TasksView
        v-else-if="page === 'tasks'"
        :data="data"
        :draft="draft"
        :ready="ready"
        :busy="busy"
        :claimable-daily-count="claimableDailyCount"
        :num="num"
        @claim="claimTask"
        @claim-all="claimAll"
        @daily-share="triggerDailyShare"
      />

      <SettingsView
        v-else-if="page === 'settings'"
        :draft="draft"
        :task-interval-hours="taskIntervalHours"
        :ready="ready"
        :busy="busy"
        @update:task-interval-hours="taskIntervalHours = $event"
        @disconnect="requestDisconnect"
        @change-password="handlePasswordChange"
      />

      <LogsView
        v-else-if="page === 'logs'"
        :logs="logs"
        :log-scope="logScope"
        :busy="busy"
        :log-operation="logOperation"
        :log-state="logState"
        :log-summary="logSummary"
        @update:scope="setLogScope"
        @refresh="loadLogs(logScope)"
      />

      <Transition name="toast">
        <div v-if="changed" class="save-bar" role="status">
          <span class="save-bar-copy">
            <AppIcon name="alert" :size="15" />
            有未保存的设置更改
          </span>
          <button :disabled="busy" @click="discardChanges">撤销修改</button>
          <button class="primary" :disabled="busy" @click="save">
            <AppIcon name="check" :size="15" />
            保存设置
          </button>
        </div>
      </Transition>

      <footer>
        <span>农场管家 v{{ data.version }}</span>
        <span class="tabular">
          最新数据
          {{
            data.updated_at
              ? new Date(data.updated_at * 1000).toLocaleTimeString("zh-CN", {
                  hour12: false,
                })
              : "待连接"
          }}
        </span>
      </footer>
    </section>

    <ConfirmModal
      :open="confirmDialog.open"
      :title="confirmDialog.title"
      :message="confirmDialog.message"
      :confirm-text="confirmDialog.confirmText"
      :danger="confirmDialog.danger"
      @confirm="acceptConfirm"
      @cancel="closeConfirm"
    />
  </div>
</template>
