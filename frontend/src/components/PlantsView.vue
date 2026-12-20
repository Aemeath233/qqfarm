<script setup>
import { computed, ref } from "vue";
import AppIcon from "./AppIcon.vue";
import ToggleSwitch from "./ToggleSwitch.vue";

const props = defineProps({
  data: Object,
  draft: Object,
  visiblePlants: Array,
  search: String,
  showLocked: Boolean,
  plantFilter: String,
  plantSort: String,
  ready: Boolean,
  busy: Boolean,
  num: Function,
  duration: Function,
  seedName: Function,
});

const emit = defineEmits([
  "update:search",
  "update:showLocked",
  "update:plantFilter",
  "update:plantSort",
  "toggle-seed",
  "reorder",
  "move-item",
  "pin-top",
  "buy-rare",
]);

const rareItems = computed(() => props.data?.rare_shop?.items || []);
const goldRareAvailable = computed(() =>
  rareItems.value.some((item) => item.is_gold && item.remaining > 0),
);

const dragIndex = ref(-1);

function onDragStart(index, event) {
  if (props.busy) return;
  dragIndex.value = index;
  event.dataTransfer.effectAllowed = "move";
}

function onDrop(index) {
  if (dragIndex.value !== -1 && dragIndex.value !== index) {
    emit("move-item", props.draft.seed_priority, dragIndex.value, index);
  }
  dragIndex.value = -1;
}
</script>

<template>
  <section v-if="ready || rareItems.length" class="panel">
    <div v-if="data.rare_shop_note" class="snapshot-warning" role="status">
      <AppIcon name="alert" :size="16" />
      <span>{{ data.rare_shop_note }}</span>
    </div>
    <div class="panel-heading">
      <div>
        <h2>
          <AppIcon name="gift" :size="17" />
          稀有商店（仅金币）
        </h2>
        <p>
          只买金币商品，自动跳过钻石商品和付费刷新。
          <span v-if="data.rare_shop?.next_refresh_at" class="tabular">
            下次刷新：{{
              new Date(data.rare_shop.next_refresh_at * 1000).toLocaleString("zh-CN", {
                hour12: false,
              })
            }}
          </span>
        </p>
      </div>
      <div class="warehouse-actions">
        <label class="switch-inline">
          <ToggleSwitch
            :model-value="Boolean(draft.auto_buy_rare_seeds)"
            label="自动买金币稀有种子"
            @update:model-value="draft.auto_buy_rare_seeds = $event"
          />
          <span>自动买金币稀有种子</span>
        </label>
        <button
          v-if="goldRareAvailable"
          class="primary"
          :disabled="busy || !ready"
          @click="emit('buy-rare', null)"
        >
          <AppIcon name="coin" :size="15" />
          一键买空金币种子
        </button>
      </div>
    </div>

    <div v-if="rareItems.length" class="rare-grid">
      <article
        v-for="item in rareItems"
        :key="item.slot_id"
        class="rare-card"
        :class="{ 'non-gold': !item.is_gold, soldout: item.remaining === 0 }"
      >
        <div class="rare-head">
          <b>{{ item.name }}</b>
          <span v-if="item.discount" class="tag warn">{{ item.discount }} 折</span>
          <span v-else-if="item.recommended" class="tag accent">推荐</span>
        </div>
        <div class="rare-meta tabular">
          <span>单价 {{ num(item.price) }} {{ item.currency_name }}</span>
          <span>剩余 {{ item.remaining }}/{{ item.limit }}</span>
        </div>
        <small class="tabular">当前库存 {{ num(item.inventory) }}</small>
        <div class="rare-action">
          <button
            v-if="item.is_gold && item.remaining > 0"
            class="block"
            :disabled="busy || !ready"
            @click="emit('buy-rare', item)"
          >
            金币购买（{{ num(item.remaining * item.price) }}）
          </button>
          <span v-else-if="item.is_gold" class="tag">已售罄</span>
          <span v-else class="tag warn">{{ item.currency_name }}商品 · 自动跳过</span>
        </div>
      </article>
    </div>
    <p v-else class="compact-empty">暂无稀有商店货架数据，点击右上角“刷新数据”获取。</p>
  </section>

  <section class="panel">
    <div class="panel-heading">
      <div>
        <h2>种植计划</h2>
        <p>
          按顺序选择可种植物；库存优先使用，购买遵循挂机设置中的购种方式。支持拖拽调整顺序。
        </p>
      </div>
    </div>

    <div v-if="data.seeds.length" class="priority-strip">
      <span class="priority-label">种植顺序（{{ draft.seed_priority.length }}/20）</span>
      <div
        v-for="(id, i) in draft.seed_priority"
        :key="id"
        class="priority-chip"
        :class="{ dragging: dragIndex === i }"
        draggable="true"
        @dragstart="onDragStart(i, $event)"
        @dragover.prevent
        @drop.prevent="onDrop(i)"
        @dragend="dragIndex = -1"
      >
        <AppIcon name="grip" :size="13" class="drag-handle" />
        <span class="chip-name tabular">{{ i + 1 }}. {{ seedName(id) }}</span>
        <button
          v-if="i > 0"
          :disabled="busy"
          :aria-label="seedName(id) + '置顶'"
          title="置顶"
          @click="emit('pin-top', id)"
        >
          <AppIcon name="pin" :size="12" />
        </button>
        <button
          :disabled="busy || i === 0"
          :aria-label="seedName(id) + '上移'"
          title="上移"
          @click="emit('reorder', draft.seed_priority, i, -1)"
        >
          ↑
        </button>
        <button
          :disabled="busy || i === draft.seed_priority.length - 1"
          :aria-label="seedName(id) + '下移'"
          title="下移"
          @click="emit('reorder', draft.seed_priority, i, 1)"
        >
          ↓
        </button>
        <button
          :disabled="busy"
          class="remove-priority"
          :aria-label="'移除' + seedName(id)"
          title="从优先级移除"
          @click="emit('toggle-seed', id)"
        >
          ×
        </button>
      </div>
      <span v-if="!draft.seed_priority?.length" class="muted">
        {{
          draft.fallback_radish
            ? "未选择优先植物，将使用白萝卜回退。"
            : "未选择植物：收获已有作物，保留空地。"
        }}
      </span>
    </div>

    <div v-if="data.seeds.length" class="plant-filters">
      <div class="search-box">
        <AppIcon name="search" :size="15" class="search-icon" />
        <input
          :value="search"
          placeholder="搜索植物名称"
          aria-label="搜索植物"
          @input="emit('update:search', $event.target.value)"
        />
        <button
          v-if="search"
          type="button"
          class="clear-btn"
          aria-label="清空搜索"
          @click="emit('update:search', '')"
        >
          ×
        </button>
      </div>
      <select
        :value="plantFilter"
        aria-label="筛选植物"
        @change="emit('update:plantFilter', $event.target.value)"
      >
        <option value="all">全部植物</option>
        <option value="stock">有库存</option>
        <option value="selected">已选优先植物</option>
      </select>
      <select
        :value="plantSort"
        aria-label="排序方式"
        @change="emit('update:plantSort', $event.target.value)"
      >
        <option value="default">默认顺序</option>
        <option value="selected_first">已选优先</option>
        <option value="grow_asc">成熟最快</option>
        <option value="price_asc">价格最低</option>
        <option value="price_desc">价格最高</option>
        <option value="level_asc">等级升序</option>
        <option value="stock_desc">库存最多</option>
      </select>
      <label class="switch-inline">
        <ToggleSwitch
          :model-value="showLocked"
          label="显示未解锁"
          @update:model-value="emit('update:showLocked', $event)"
        />
        <span>显示未解锁</span>
      </label>
      <span class="muted count-pill tabular">{{ visiblePlants.length }} 种</span>
    </div>

    <div v-if="data.seeds.length" class="plant-grid">
      <button
        v-for="plant in visiblePlants"
        :key="plant.seed_id + ':' + plant.goods_id"
        class="plant-tile"
        :class="{
          selected: draft.seed_priority.includes(plant.seed_id),
          locked: !plant.unlocked && !draft.seed_priority.includes(plant.seed_id),
        }"
        :disabled="
          busy ||
          (!plant.unlocked && !draft.seed_priority.includes(plant.seed_id))
        "
        :aria-pressed="draft.seed_priority.includes(plant.seed_id)"
        @click="emit('toggle-seed', plant.seed_id)"
      >
        <span class="plant-tile-head">
          <b>{{ plant.name }}</b>
          <em v-if="draft.seed_priority.includes(plant.seed_id)" class="tabular">
            #{{ draft.seed_priority.indexOf(plant.seed_id) + 1 }}
          </em>
        </span>
        <span class="plant-tile-meta tabular">
          {{ plant.inventory_only ? "库存种子" : `Lv.${plant.required_level}` }}
          · {{ plant.base_grow_seconds ? duration(plant.base_grow_seconds) : "时间未知" }}
        </span>
        <span class="plant-tile-meta tabular">
          {{
            plant.inventory_only
              ? "仅用库存"
              : plant.price > 0
                ? `${num(plant.price)} 金币`
                : "价格未知"
          }}
          · 库存 {{ num(plant.inventory) }}
        </span>
        <span
          v-if="plant.layout_inferred || plant.plot_size === 2"
          class="plant-tile-tag"
        >
          {{ plant.layout_inferred ? "占地待核实" : "四格作物" }}
        </span>
        <span class="plant-tile-action">
          {{
            draft.seed_priority.includes(plant.seed_id)
              ? "已加入 · 点击移除"
              : plant.unlocked
                ? "点击加入优先级"
                : "未解锁"
          }}
        </span>
      </button>
    </div>

    <p v-if="!data.seeds.length" class="empty">连接农场后显示可用植物和当前种植顺序</p>
    <p v-else-if="!visiblePlants.length" class="empty">没有符合筛选条件的植物</p>
    <p v-if="data.seeds.length" class="footnote">
      加入优先级仅修改计划，点击底部保存栏后生效，不会立即购买或播种。实际成熟时间以农场状态为准。
    </p>
  </section>
</template>
