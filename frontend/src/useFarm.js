import { computed, onMounted, onUnmounted, reactive, ref } from "vue";
import { requestApi } from "./lib/api";
import {
  copy,
  finishSave,
  mergePolicy,
  policyPatch,
  replaceObject,
  sellQuantity,
  validatePolicy,
} from "./lib/policy";
import { duration, maturity } from "./lib/format";
import { filterFriends, todayLeaderboard } from "./lib/friends";
import { sortPlants } from "./lib/plants";
import { summarizeLog } from "./lib/logs";

const manualPaths = new Set([
  "/sell",
  "/tasks/claim",
  "/friends/action",
  "/care",
  "/shop/rare/buy",
  "/share/daily",
]);

const NAV_ITEMS = [
  ["overview", "农场概览", "farm"],
  ["plants", "种植计划", "sprout"],
  ["friends", "好友互动", "users"],
  ["warehouse", "仓库出售", "box"],
  ["tasks", "任务奖励", "gift"],
  ["settings", "挂机设置", "settings"],
  ["logs", "操作日志", "list"],
];

const VALID_PAGES = new Set(NAV_ITEMS.map((item) => item[0]));

const operationNames = {
  plant: "播种",
  harvest: "收获",
  harvest_batch: "批量收获",
  cleanup: "清理土地",
  purchase: "购买种子",
  purchase_cost: "金币变动",
  sell: "出售",
  claim_task: "领取任务",
  claim_verification: "领奖复查",
  rare_buy: "购买稀有种子",
  rare_shop: "稀有商店",
  daily_share: "每日分享领奖",
  care: "照料农场",
  fertilize: "施肥",
  scheduler: "自动调度",
  heartbeat: "心跳",
  login: "农场登录",
  connection: "连接状态",
  transport: "传输连接",
  friend_help: "帮助好友",
  friend_steal: "好友采摘",
  friend_insects: "放虫",
  friend_weeds: "放草",
  friend_action: "好友互动",
  friend_visit: "访问好友",
  friend_quota: "好友额度",
  friend_summary: "好友概要",
  friend_list: "好友列表",
  task_status: "任务状态",
  seed_layout: "作物布局",
  item_change: "物品变动",
  care_verification: "照料结果复查",
  harvest_verification: "收获结果复查",
  interaction_verification: "互动结果复查",
  friend_visit_leave: "离开好友农场",
  action_delay: "操作等待",
};

const stateNames = {
  confirmed: "已确认",
  success: "成功",
  started: "执行中",
  waiting: "等待中",
  planned: "已安排",
  skipped: "已跳过",
  cancelled: "已取消",
  rejected: "接口拒绝",
  unknown: "结果未确认",
  unconfirmed: "未确认",
  failed: "失败",
  stopped: "已停止",
  acknowledged: "已回应",
  closed: "已断开",
  received: "已更新",
  unavailable: "暂不可用",
  reported: "已报告",
};

function readPageFromHash() {
  const hash = window.location.hash.replace(/^#/, "");
  return VALID_PAGES.has(hash) ? hash : "overview";
}

export function useFarm() {
  const pausing = ref(false);
  const authed = ref(false);
  const password = ref("");
  const showPassword = ref(false);
  const busy = ref(false);
  const page = ref(readPageFromHash());
  const notice = ref("");
  const error = ref(false);
  const connectionError = ref("");
  const clock = ref(Date.now() / 1000);
  const data = ref(null);
  const draft = reactive({});
  const basePolicy = ref({});
  const logs = ref([]);
  const logScope = ref("business");
  const search = ref("");
  const showLocked = ref(false);
  const plantFilter = ref("all");
  const plantSort = ref("default");
  const authFile = ref(null);
  const friendSearch = ref("");
  const friendFilter = ref("all");
  const sellCounts = reactive({});
  const operationId = ref("");
  const busyLabel = ref("正在处理…");
  const confirmDialog = reactive({
    open: false,
    title: "",
    message: "",
    confirmText: "确认",
    danger: false,
    onConfirm: null,
  });

  const nav = NAV_ITEMS;
  const names = {
    empty: "空地",
    growing: "生长中",
    mature: "可收获",
    residue: "待清理",
    skip: "未操作",
    unknown: "待确认",
    occupied: "关联占用",
  };
  const actions = [
    ["help", "帮助好友", "浇水、除草、除虫"],
    ["steal", "采摘", "采摘允许采摘的成熟作物"],
    ["insects", "放虫", "对生长中的无虫地块放虫"],
    ["weeds", "放草", "对生长中的无草地块放草"],
  ];

  let ticker,
    poller,
    noticeTimer,
    statusRequest = null,
    serverOffset = 0,
    epoch = 0,
    pollGeneration = 0,
    disposed = false;

  const ready = computed(
    () =>
      ["connected", "running"].includes(data.value?.mode) &&
      data.value?.snapshot_fresh !== false,
  );
  const snapshotFresh = computed(() =>
    data.value?.snapshot_fresh === undefined
      ? ready.value
      : data.value.snapshot_fresh,
  );
  const changed = computed(
    () => Object.keys(policyPatch(draft, basePolicy.value)).length > 0,
  );
  const unlocked = computed(
    () => data.value?.seeds.filter((p) => p.unlocked).length || 0,
  );
  const visiblePlants = computed(() => {
    const filtered = (data.value?.seeds || []).filter(
      (p) =>
        (showLocked.value || p.unlocked) &&
        p.name.toLowerCase().includes(search.value.trim().toLowerCase()) &&
        (plantFilter.value !== "stock" || p.inventory > 0) &&
        (plantFilter.value !== "selected" ||
          draft.seed_priority?.includes(p.seed_id)),
    );
    return sortPlants(filtered, plantSort.value, draft.seed_priority || []);
  });
  const ripe = computed(
    () => data.value?.lands.filter((l) => l.status === "mature").length || 0,
  );
  const needCare = computed(
    () =>
      data.value?.lands.filter(
        (l) =>
          (l.status === "growing" || l.status === "mature") &&
          (l.dry || l.weeds > 0 || l.insects > 0),
      ).length || 0,
  );
  const fruit = computed(
    () => data.value?.inventory.filter((v) => v.sellable && v.count > 0) || [],
  );
  const claimableDailyCount = computed(
    () =>
      data.value?.tasks.filter((t) => t.claimable && t.type === 2).length || 0,
  );
  const anyClaimableCount = computed(
    () => data.value?.tasks.filter((t) => t.claimable).length || 0,
  );
  const leaderboard = computed(() => todayLeaderboard(data.value?.friends));
  const selectedFriendIds = computed(() => {
    const ids = new Set();
    for (const [kind] of actions) {
      for (const id of draft[kind + "_priority"] || []) ids.add(id);
    }
    return ids;
  });
  const visibleFriends = computed(() =>
    filterFriends(
      data.value?.friends || [],
      friendSearch.value,
      friendFilter.value,
      selectedFriendIds.value,
    ),
  );
  const taskIntervalHours = computed({
    get: () => draft.reward_check_interval / 3600,
    set: (value) => {
      draft.reward_check_interval =
        value === "" ? "" : Math.round(Number(value) * 3600);
    },
  });
  const operations = computed(() => data.value?.operations || []);
  const progress = computed(
    () =>
      operations.value.find((o) => o.id === operationId.value) ||
      operations.value[0],
  );
  const num = (value) => new Intl.NumberFormat("zh-CN").format(value || 0);
  const inventoryKey = (item) => item.id + ":" + item.uid;
  const seedName = (id) =>
    data.value?.seeds.find((s) => s.seed_id === id)?.name || `种子 ${id}`;
  const friendName = (id) => {
    const f = data.value?.friends.find((x) => x.id === id);
    return f ? f.remark || f.name : "列表外好友";
  };
  const logOperation = (value) =>
    operationNames[value] ||
    (value.startsWith("rpc_") ? `游戏请求 ${value.slice(4)}` : value);
  const logState = (value) => stateNames[value] || value;
  const logSummary = (log) => summarizeLog(log, { seedName, friendName });

  function tell(message, failed = false) {
    clearTimeout(noticeTimer);
    notice.value = message;
    error.value = failed;
    if (message && !failed) {
      noticeTimer = setTimeout(() => {
        if (!error.value && notice.value === message) notice.value = "";
      }, 4500);
    }
  }

  function askConfirm({ title, message, confirmText = "确认", danger = false, onConfirm }) {
    confirmDialog.title = title;
    confirmDialog.message = message;
    confirmDialog.confirmText = confirmText;
    confirmDialog.danger = danger;
    confirmDialog.onConfirm = onConfirm;
    confirmDialog.open = true;
  }

  function closeConfirm() {
    confirmDialog.open = false;
    confirmDialog.onConfirm = null;
  }

  async function acceptConfirm() {
    const callback = confirmDialog.onConfirm;
    closeConfirm();
    if (callback) await callback();
  }

  function setPage(next) {
    if (!VALID_PAGES.has(next)) return;
    page.value = next;
    const targetHash = `#${next}`;
    if (window.location.hash !== targetHash) {
      window.history.replaceState(null, "", targetHash);
    }
    if (next === "logs") loadLogs();
  }

  function onHashChange() {
    const next = readPageFromHash();
    if (next !== page.value) {
      page.value = next;
      if (next === "logs" && authed.value) loadLogs();
    }
  }

  async function api(path, method = "GET", body) {
    try {
      return await requestApi(path, method, body, {
        timeout: [
          "/policy",
          "/login",
          "/logout",
          "/password",
          "/friends/resume",
        ].includes(path)
          ? 15000
          : undefined,
        onKey: (key) => {
          if (manualPaths.has(path)) operationId.value = key;
        },
      });
    } catch (e) {
      if (e.status === 401 && path !== "/password" && path !== "/login") {
        authed.value = false;
        epoch++;
      }
      throw e;
    }
  }

  async function loadLogs(scope = logScope.value) {
    const requestEpoch = epoch;
    try {
      const entries = await api(
        `/logs?scope=${encodeURIComponent(scope)}&limit=100`,
      );
      if (!disposed && requestEpoch === epoch && scope === logScope.value) {
        logs.value = entries;
      }
    } catch (e) {
      tell(e.message, true);
    }
  }

  async function setLogScope(scope) {
    logScope.value = scope;
    await loadLogs(scope);
  }

  async function load(options = {}) {
    if (disposed) return false;
    if (statusRequest) {
      if (!options.fresh) return statusRequest;
      const pending = statusRequest;
      await pending;
      if (statusRequest === pending) statusRequest = null;
      return load();
    }
    const requestEpoch = epoch;
    const request = (async () => {
      try {
        const status = await api("/status");
        if (disposed || requestEpoch !== epoch) return false;
        if (
          JSON.stringify(status.policy) !== JSON.stringify(basePolicy.value)
        ) {
          replaceObject(
            draft,
            mergePolicy(draft, basePolicy.value, status.policy),
          );
          basePolicy.value = copy(status.policy);
        }
        data.value = status;
        serverOffset = status.server_now - Date.now() / 1000;
        clock.value = Date.now() / 1000 + serverOffset;
        authed.value = true;
        connectionError.value = "";
        if (page.value === "logs") {
          await loadLogs(logScope.value);
        }
        return true;
      } catch (e) {
        if (!disposed && e.status !== 401 && requestEpoch === epoch)
          connectionError.value = e.message;
        return false;
      }
    })();
    statusRequest = request;
    try {
      return await request;
    } finally {
      if (statusRequest === request) statusRequest = null;
    }
  }

  async function run(fn, message, label = "正在处理…") {
    if (busy.value) return false;
    busy.value = true;
    busyLabel.value = label;
    operationId.value = "";
    tell("");
    try {
      const result = await fn();
      epoch++;
      if (!(await load({ fresh: true }))) {
        tell(
          "操作已提交，但页面状态尚未更新。请点击“重试读取状态”核对结果。",
          true,
        );
        return true;
      }
      if (message) tell(typeof message === "function" ? message(result) : message);
      return true;
    } catch (e) {
      tell(e.message, true);
      return false;
    } finally {
      busy.value = false;
      operationId.value = "";
    }
  }

  async function persistDraft() {
    const submitted = copy(draft);
    validatePolicy(submitted);
    const patch = policyPatch(submitted, basePolicy.value);
    if (!Object.keys(patch).length) return;
    const partial = data.value?.capabilities?.includes("policy_patch");
    const saved = await api(
      "/policy",
      partial ? "PATCH" : "PUT",
      partial ? patch : submitted,
    );
    epoch++;
    replaceObject(draft, finishSave(draft, submitted, saved));
    basePolicy.value = copy(saved);
    if (data.value) data.value.policy = copy(saved);
  }

  const save = () =>
    run(
      persistDraft,
      () =>
        changed.value
          ? "本次提交已保存；刚刚的新修改仍待保存"
          : "设置已保存，下个操作周期生效",
      "正在保存设置…",
    );

  function discardChanges() {
    replaceObject(draft, copy(basePolicy.value));
    tell("已撤销未保存的修改");
  }

  const start = () =>
    run(
      async () => {
        await persistDraft();
        if (changed.value)
          throw new Error("保存期间又有新修改，请保存后再开始挂机");
        await api("/start", "POST");
      },
      "挂机已启动，使用已保存的设置",
      "正在保存设置并启动挂机…",
    );

  const login = () =>
    run(
      async () => {
        await api("/login", "POST", { password: password.value });
        password.value = "";
      },
      "",
      "正在登录…",
    );

  async function changePassword(currentPassword, newPassword) {
    return run(
      () =>
        api("/password", "POST", {
          current_password: currentPassword,
          new_password: newPassword,
        }),
      "管理密码已更新，其他登录会话已失效",
      "正在修改管理密码…",
    );
  }

  async function pause() {
    if (pausing.value) return;
    pausing.value = true;
    try {
      await api("/pause", "POST");
      epoch++;
      await load({ fresh: true });
      tell("已暂停后续操作；已发送的请求会继续核对结果，心跳继续维护");
    } catch (e) {
      tell(e.message, true);
    } finally {
      pausing.value = false;
    }
  }

  function requestDisconnect() {
    askConfirm({
      title: "断开农场连接",
      message: "断开后会停止所有自动操作和心跳，重新挂机需要重新抓取并导入 SAZ。确定断开吗？",
      confirmText: "确定断开",
      danger: true,
      onConfirm: () => run(() => api("/disconnect", "POST"), "农场连接已断开"),
    });
  }

  async function logout() {
    if (busy.value) return;
    busy.value = true;
    try {
      await api("/logout", "POST");
      epoch++;
      authed.value = false;
      data.value = null;
      basePolicy.value = {};
      replaceObject(draft, {});
      replaceObject(sellCounts, {});
      logs.value = [];
      notice.value = connectionError.value = "";
    } catch (e) {
      tell(e.message, true);
    } finally {
      busy.value = false;
    }
  }

  function toggleSeed(id) {
    const list = draft.seed_priority;
    if (list.includes(id)) {
      if (
        list.length === 1 &&
        !data.value?.capabilities?.includes("empty_seed_priority")
      ) {
        tell("至少需要保留一种优先植物", true);
        return;
      }
      list.splice(list.indexOf(id), 1);
    } else if (list.length < 20) list.push(id);
    else tell("最多可设置 20 种优先植物，请先移除一种", true);
  }

  function reorder(list, index, step) {
    const next = index + step;
    if (next >= 0 && next < list.length)
      [list[index], list[next]] = [list[next], list[index]];
  }

  function moveItem(list, fromIndex, toIndex) {
    if (
      fromIndex === toIndex ||
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= list.length ||
      toIndex >= list.length
    ) {
      return;
    }
    const [item] = list.splice(fromIndex, 1);
    list.splice(toIndex, 0, item);
  }

  function pinSeedTop(id) {
    const index = draft.seed_priority.indexOf(id);
    if (index > 0) moveItem(draft.seed_priority, index, 0);
  }

  function toggleFriend(kind, id) {
    const ids = draft[kind + "_priority"];
    if (ids.includes(id)) ids.splice(ids.indexOf(id), 1);
    else ids.push(id);
  }

  function batchFriends(kind, targetIds, add) {
    const list = draft[kind + "_priority"];
    if (!list) return;
    if (!add) {
      list.splice(0, list.length);
      tell("已清空该名单，保存后生效");
      return;
    }
    let added = 0;
    for (const id of targetIds) {
      if (!list.includes(id)) {
        if (list.length >= 200) {
          tell("名单最多保留 200 位好友，剩余未添加", true);
          return;
        }
        list.push(id);
        added++;
      }
    }
    tell(added ? `已添加 ${added} 位好友到名单，保存后生效` : "当前好友已在名单中");
  }

  function manualFriendAction(kind, friend) {
    const label = actions.find((a) => a[0] === kind)?.[1] || kind;
    const display = friend.remark || friend.name;
    askConfirm({
      title: `手动${label}`,
      message: `确定立即对好友「${display}」执行一次${label}吗？`,
      confirmText: `立即${label}`,
      onConfirm: () =>
        run(
          () =>
            api("/friends/action", "POST", { kind, friend_id: friend.id }),
          `已完成对「${display}」的${label}检查`,
          `正在对「${display}」执行${label}…`,
        ),
    });
  }

  async function importSazFile(file) {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".saz")) {
      tell("请选择 Fiddler 导出的 .saz 文件", true);
      return;
    }
    if (file.size > 40 * 1024 * 1024) {
      tell("SAZ 超过 40 MiB，请缩短捕获时间后重新导出", true);
      return;
    }
    await run(
      () => {
        const form = new FormData();
        form.append("file", file, file.name);
        return api("/authorization/saz", "POST", form);
      },
      "农场登录和心跳验证通过，可以开始挂机",
      "正在上传 SAZ 并验证农场心跳，通常需要几十秒…",
    );
  }

  async function importSaz(event) {
    const file = event.target.files?.[0];
    try {
      await importSazFile(file);
    } finally {
      event.target.value = "";
    }
  }

  function sell(item) {
    let count;
    try {
      count = sellQuantity(sellCounts[inventoryKey(item)], item.count);
    } catch (e) {
      tell(e.message, true);
      return;
    }
    askConfirm({
      title: "确认出售",
      message: `确认出售 ${num(count)} 个「${item.name}」？`,
      confirmText: "出售",
      onConfirm: async () => {
        const succeeded = await run(
          () =>
            api("/sell", "POST", {
              items: [{ id: item.id, uid: item.uid, count }],
            }),
          "出售回包已确认",
          "正在核对库存并出售…",
        );
        if (succeeded) delete sellCounts[inventoryKey(item)];
      },
    });
  }

  function sellAll() {
    const items = fruit.value;
    if (!items.length) return;
    const totalCount = items.reduce((sum, item) => sum + item.count, 0);
    const estimate = items.reduce(
      (sum, item) => sum + item.count * (item.base_sell_price || 0),
      0,
    );
    const estimateText = estimate > 0 ? `，参考总价约 ${num(estimate)} 金币` : "";
    askConfirm({
      title: "一键出售全部收获物",
      message: `将出售当前 ${items.length} 条记录、共 ${num(totalCount)} 个收获物${estimateText}（保留种子和肥料）。确定继续吗？`,
      confirmText: "全部出售",
      onConfirm: async () => {
        const succeeded = await run(
          () =>
            api("/sell", "POST", {
              items: items.map((item) => ({
                id: item.id,
                uid: item.uid,
                count: item.count,
              })),
            }),
          "已出售全部可售收获物",
          "正在核对库存并批量出售…",
        );
        if (succeeded) replaceObject(sellCounts, {});
      },
    });
  }

  function claimAll() {
    if (!claimableDailyCount.value) return;
    run(
      () => api("/tasks/claim", "POST", { task_id: null }),
      "已领取可领取的每日任务奖励",
      "正在核对并领取每日任务奖励…",
    );
  }

  function claimTask(task, useShare = false) {
    if (useShare) {
      const mult = task.share_multiple > 1 ? task.share_multiple : 3;
      askConfirm({
        title: `分享领取 ${mult} 倍奖励`,
        message: `将先向游戏上报任务分享（不调用 QQ），再领取任务「${task.description || task.id}」的 ${mult} 倍奖励。确定继续吗？`,
        confirmText: `分享领 ${mult} 倍`,
        onConfirm: () =>
          run(
            () =>
              api("/tasks/claim", "POST", {
                task_id: task.id,
                use_share: true,
              }),
            `已按 ${mult} 倍领取任务奖励`,
            "正在上报分享并领取任务奖励…",
          ),
      });
      return;
    }
    run(
      () =>
        api("/tasks/claim", "POST", { task_id: task.id, use_share: false }),
      "任务奖励已确认",
      "正在核对并领取任务奖励…",
    );
  }

  function triggerDailyShare() {
    askConfirm({
      title: "每日分享领奖",
      message: "将向游戏上报每日分享并领取化肥礼包 ×5（不调用 QQ）。确定继续吗？",
      confirmText: "立即领取",
      onConfirm: () =>
        run(
          () => api("/share/daily", "POST"),
          "每日分享奖励已确认领取",
          "正在上报分享并领取奖励…",
        ),
    });
  }

  function buyRare(slot = null) {
    if (slot) {
      if (!slot.is_gold || slot.remaining <= 0) return;
      const total = slot.remaining * slot.price;
      askConfirm({
        title: "购买稀有种子（仅金币）",
        message: `确认花费 ${num(total)} 金币购买 ${slot.remaining} 个「${slot.name}」种子？`,
        confirmText: "金币购买",
        onConfirm: () =>
          run(
            () =>
              api("/shop/rare/buy", "POST", {
                slot_id: slot.slot_id,
                count: slot.remaining,
              }),
            `已购买「${slot.name}」×${slot.remaining}`,
            "正在核对稀有货架并购买…",
          ),
      });
      return;
    }
    const goldSlots = (data.value?.rare_shop?.items || []).filter(
      (item) => item.is_gold && item.remaining > 0 && item.price > 0,
    );
    if (!goldSlots.length) {
      tell("当前没有可购买的金币稀有种子");
      return;
    }
    const total = goldSlots.reduce(
      (sum, item) => sum + item.remaining * item.price,
      0,
    );
    askConfirm({
      title: "一键买空金币稀有种子",
      message: `将购买当前货架上 ${goldSlots.length} 种金币稀有种子（自动跳过钻石商品），预计共花费约 ${num(total)} 金币。确定继续吗？`,
      confirmText: "全部购买",
      onConfirm: () =>
        run(
          () => api("/shop/rare/buy", "POST", {}),
          "已购买可负担的金币稀有种子，并同步到种植计划",
          "正在核对稀有货架并购买金币种子…",
        ),
    });
  }

  function beforeUnload(event) {
    if (changed.value) {
      event.preventDefault();
      event.returnValue = "";
    }
  }

  async function poll(generation = pollGeneration) {
    if (disposed) return;
    if (authed.value) await load();
    if (!disposed && generation === pollGeneration)
      poller = setTimeout(
        () => poll(generation),
        busy.value || operations.value.length
          ? 2000
          : document.hidden
            ? 20000
            : 5000,
      );
  }

  function visible() {
    if (!document.hidden && authed.value) {
      pollGeneration++;
      clearTimeout(poller);
      poll();
    }
  }

  onMounted(() => {
    load();
    ticker = setInterval(() => {
      clock.value = Date.now() / 1000 + serverOffset;
    }, 1000);
    poller = setTimeout(poll, 5000);
    window.addEventListener("beforeunload", beforeUnload);
    window.addEventListener("hashchange", onHashChange);
    document.addEventListener("visibilitychange", visible);
  });

  onUnmounted(() => {
    disposed = true;
    epoch++;
    clearInterval(ticker);
    clearTimeout(poller);
    clearTimeout(noticeTimer);
    window.removeEventListener("beforeunload", beforeUnload);
    window.removeEventListener("hashchange", onHashChange);
    document.removeEventListener("visibilitychange", visible);
  });

  return {
    pausing,
    pause,
    requestDisconnect,
    authed,
    password,
    showPassword,
    busy,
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
    tell,
    api,
    load,
    run,
    login,
    changePassword,
    logout,
    save,
    start,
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
  };
}
