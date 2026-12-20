const plotList = (plots) => {
  if (!Array.isArray(plots) || !plots.length) return "";
  return plots.length <= 6 ? `${plots.join("、")} 号地` : `${plots.length} 块地`;
};

const careText = (care) => {
  if (!care) return "";
  const parts = [];
  if (care.water) parts.push(`浇水 ${care.water}`);
  if (care.weeds) parts.push(`除草 ${care.weeds}`);
  if (care.insects) parts.push(`除虫 ${care.insects}`);
  return parts.length ? `（${parts.join("、")}）` : "";
};

export function summarizeLog(log, helpers = {}) {
  const details = log?.details || {};
  const seedName = helpers.seedName || ((id) => `种子 ${id}`);
  const op = log?.operation || "";
  const state = log?.state || "";

  if (details.reason && typeof details.reason === "string") {
    const reasonMap = {
      daily_limit: "游戏判定今日次数已达上限，次日自动恢复",
      writes_paused: "写入已暂停，本次操作未发送",
      local_stop: "服务停止，未发送新操作",
      fresh_sync_required: "等待新的好友同步数据",
      no_eligible_goods_or_budget: "没有符合条件或预算的商品",
      invalid_local_cache: "本地布局缓存格式异常，已忽略",
      cache_write_failed: "本地布局缓存写入失败",
      server_kickout: "游戏要求下线",
      heartbeat_failed: "心跳超时或失败",
      receive_error: "消息接收异常",
      remote_closed: "服务器断开连接",
    };
    const text = reasonMap[details.reason] || details.reason;
    return details.code ? `${text}（错误码 ${details.code}）` : text;
  }

  switch (op) {
    case "plant":
      if (details.seed && details.land) {
        const sizeNote = details.plot_size === 2 ? "（四格）" : "";
        return `${details.land} 号地播种 ${seedName(details.seed)}${sizeNote}`;
      }
      break;
    case "harvest":
      return details.land ? `收获 ${details.land} 号地` : "收获作物";
    case "harvest_batch":
      return details.plots?.length ? `批量收获 ${plotList(details.plots)}` : "批量收获";
    case "cleanup":
      return details.land ? `清理 ${details.land} 号地残株` : "清理土地";
    case "purchase":
      if (details.seed && details.obtained) {
        const cost = details.price && details.purchases ? `，花费 ${details.price * details.purchases} 金币` : "";
        return `购买 ${seedName(details.seed)} ×${details.obtained}${cost}`;
      }
      break;
    case "sell":
      return details.count ? `出售 ${details.count} 个果实（${details.items || 1} 种记录）` : "出售果实";
    case "claim_task": {
      const shareTag = details.shared ? "（分享翻倍）" : "";
      return details.task
        ? `领取任务 #${details.task} 奖励${shareTag}`
        : `领取任务奖励${shareTag}`;
    }
    case "rare_buy":
      if (details.seed && details.count) {
        const cost = details.cost ? `，花费 ${details.cost} 金币` : "";
        return `购买稀有种子 ${seedName(details.seed)} ×${details.count}${cost}`;
      }
      return "购买稀有种子";
    case "daily_share":
      if (state === "confirmed") {
        return details.rewards?.length
          ? `每日分享领取奖励（${details.rewards.map(([, c]) => `×${c}`).join("、")}）`
          : "每日分享领取化肥礼包";
      }
      break;
    case "rare_shop":
      if (details.event === "RefreshShopNotify") return "游戏通知稀有商店已刷新";
      break;
    case "fertilize":
      if (details.land) {
        const kind = details.fertilizer === 1012 ? "有机化肥" : "普通化肥";
        return state === "skipped"
          ? `${details.land} 号地跳过施肥${details.code ? `（错误码 ${details.code}）` : ""}`
          : `${details.land} 号地施用${kind}`;
      }
      break;
    case "care":
      return details.plots?.length ? `照料自家 ${plotList(details.plots)}` : "照料自家农场";
    case "friend_help":
    case "friend_steal":
    case "friend_insects":
    case "friend_weeds": {
      const label = {
        friend_help: "帮助好友",
        friend_steal: "采摘好友",
        friend_insects: "放虫",
        friend_weeds: "放草",
      }[op];
      const count = details.plots?.length ? ` ${plotList(details.plots)}` : "";
      const tag = details.friend ? ` [${details.friend.slice(0, 6)}]` : "";
      return `${label}${tag}${count}${careText(details.care_counts)}`;
    }
    case "login":
      return details.version
        ? `登录成功 · Lv.${details.level ?? "-"} · 金币 ${details.gold ?? 0}（${details.version}）`
        : "登录农场";
    case "heartbeat":
      return details.rtt_ms !== undefined ? `心跳回应 ${details.rtt_ms} ms` : "心跳事件";
    case "scheduler":
      if (details.seconds) return `等待 ${details.seconds} 秒后复查`;
      if (details.error) return `调度异常停止（${details.error}）`;
      break;
    case "connection":
      if (details.error) return `连接异常（${details.error}）`;
      break;
    default:
      break;
  }

  if (details.message) {
    return details.code ? `${details.message}（错误码 ${details.code}）` : details.message;
  }
  if (details.code) return `游戏返回错误码 ${details.code}`;
  if (details.error) return `异常：${details.error}`;
  if (details.plots?.length) return `涉及 ${plotList(details.plots)}`;
  return "—";
}
