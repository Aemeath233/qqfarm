import test from "node:test";
import assert from "node:assert/strict";
import { filterFriends } from "../src/lib/friends.js";
import { sortPlants } from "../src/lib/plants.js";
import { summarizeLog } from "../src/lib/logs.js";

test("friend search matches remark and original name case-insensitively", () => {
  const friends = [
    { id: 1, name: "Alice", remark: "农场大佬", stealable_plots: 2 },
    { id: 2, name: "Bob", remark: "", dry_plots: 0 },
    { id: 3, name: "Carol", remark: "", bug_plots: 1 },
  ];
  assert.deepEqual(
    filterFriends(friends, "alice").map((f) => f.id),
    [1],
  );
  assert.deepEqual(
    filterFriends(friends, "大佬").map((f) => f.id),
    [1],
  );
  assert.deepEqual(
    filterFriends(friends, "", "active").map((f) => f.id),
    [1, 3],
  );
  assert.deepEqual(
    filterFriends(friends, "", "selected", new Set([2])).map((f) => f.id),
    [2],
  );
});

test("plants sort by grow time, price, stock, and priority", () => {
  const plants = [
    { seed_id: 1, base_grow_seconds: 300, price: 20, inventory: 1, required_level: 3 },
    { seed_id: 2, base_grow_seconds: 60, price: 5, inventory: 8, required_level: 1 },
    { seed_id: 3, base_grow_seconds: 0, price: 50, inventory: 0, required_level: 5 },
  ];
  assert.deepEqual(
    sortPlants(plants, "grow_asc").map((p) => p.seed_id),
    [2, 1, 3],
  );
  assert.deepEqual(
    sortPlants(plants, "price_asc").map((p) => p.seed_id),
    [2, 1, 3],
  );
  assert.deepEqual(
    sortPlants(plants, "price_desc").map((p) => p.seed_id),
    [3, 1, 2],
  );
  assert.deepEqual(
    sortPlants(plants, "stock_desc").map((p) => p.seed_id),
    [2, 1, 3],
  );
  assert.deepEqual(
    sortPlants(plants, "selected_first", [3, 1]).map((p) => p.seed_id),
    [3, 1, 2],
  );
});

test("summarizeLog formats readable Chinese summaries", () => {
  const seedName = (id) => (id === 20002 ? "白萝卜" : `种子 ${id}`);
  assert.equal(
    summarizeLog(
      { operation: "plant", state: "confirmed", details: { land: 4, seed: 20002, plot_size: 2 } },
      { seedName },
    ),
    "4 号地播种 白萝卜（四格）",
  );
  assert.equal(
    summarizeLog(
      { operation: "purchase", state: "confirmed", details: { seed: 20002, obtained: 3, price: 10, purchases: 3 } },
      { seedName },
    ),
    "购买 白萝卜 ×3，花费 30 金币",
  );
  assert.equal(
    summarizeLog(
      { operation: "sell", state: "confirmed", details: { count: 12, items: 2 } },
      { seedName },
    ),
    "出售 12 个果实（2 种记录）",
  );
  assert.equal(
    summarizeLog(
      { operation: "friend_help", state: "confirmed", details: { friend: "abcdef1234", plots: [1, 2], care_counts: { water: 2, weeds: 1, insects: 0 } } },
      { seedName },
    ),
    "帮助好友 [abcdef] 1、2 号地（浇水 2、除草 1）",
  );
  assert.equal(
    summarizeLog(
      { operation: "rpc_Plant", state: "rejected", details: { code: 1001, message: "金币不足" } },
      { seedName },
    ),
    "金币不足（错误码 1001）",
  );
  assert.equal(
    summarizeLog(
      { operation: "rare_buy", state: "confirmed", details: { seed: 20002, count: 6, cost: 240000 } },
      { seedName },
    ),
    "购买稀有种子 白萝卜 ×6，花费 240000 金币",
  );
  assert.equal(
    summarizeLog(
      { operation: "daily_share", state: "confirmed", details: { rewards: [[100003, 5]] } },
      { seedName },
    ),
    "每日分享领取奖励（×5）",
  );
  assert.equal(
    summarizeLog(
      { operation: "claim_task", state: "confirmed", details: { task: 101034, shared: true } },
      { seedName },
    ),
    "领取任务 #101034 奖励（分享翻倍）",
  );
});
