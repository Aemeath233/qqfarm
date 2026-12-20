<script setup>
import { computed } from "vue";
import AppIcon from "./AppIcon.vue";
import ToggleSwitch from "./ToggleSwitch.vue";

const props = defineProps({
  data: Object,
  draft: Object,
  fruit: Array,
  sellCounts: Object,
  ready: Boolean,
  busy: Boolean,
  inventoryKey: Function,
  num: Function,
  duration: Function,
});

const emit = defineEmits(["sell", "sell-all"]);

const totalUnits = computed(() =>
  props.fruit.reduce((sum, item) => sum + item.count, 0),
);
const totalEstimate = computed(() =>
  props.fruit.reduce(
    (sum, item) => sum + item.count * (item.base_sell_price || 0),
    0,
  ),
);
</script>

<template>
  <div v-if="fruit.length" class="mini-kpi-grid three">
    <article>
      <span>可售记录</span>
      <strong class="tabular">{{ fruit.length }}<em>条</em></strong>
    </article>
    <article>
      <span>果实总数</span>
      <strong class="tabular">{{ num(totalUnits) }}<em>个</em></strong>
    </article>
    <article>
      <span>参考总价值</span>
      <strong class="tabular">{{ totalEstimate > 0 ? num(totalEstimate) : "—" }}<em>{{ totalEstimate > 0 ? "金币" : "" }}</em></strong>
    </article>
  </div>

  <section class="panel">
    <div class="panel-heading">
      <div>
        <h2>收获物仓库</h2>
        <p>
          每行对应游戏返回的一条背包记录；同名果实可能因品质或变异分开保存。参考单价不代替实际到账。
        </p>
      </div>
      <div class="warehouse-actions">
        <label class="switch-inline">
          <ToggleSwitch
            :model-value="Boolean(draft.auto_sell)"
            label="自动出售收获物"
            @update:model-value="draft.auto_sell = $event"
          />
          <span>自动出售</span>
        </label>
        <button
          class="primary"
          :disabled="busy || !ready || !fruit.length"
          @click="emit('sell-all')"
        >
          <AppIcon name="coin" :size="15" />
          一键出售全部
        </button>
      </div>
    </div>

    <div v-if="fruit.length" class="table-scroll">
      <table>
        <thead>
          <tr>
            <th>收获物</th>
            <th>库存</th>
            <th>参考单价</th>
            <th>出售数量</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in fruit" :key="item.id + ':' + item.uid">
            <td><b>{{ item.name }}</b></td>
            <td class="tabular">{{ num(item.count) }}</td>
            <td class="tabular">
              {{
                item.base_sell_price > 0
                  ? num(item.base_sell_price) + " 金币"
                  : "未提供"
              }}
            </td>
            <td>
              <input
                v-model.number="sellCounts[inventoryKey(item)]"
                :disabled="busy"
                :aria-label="item.name + '出售数量'"
                type="number"
                min="1"
                :max="item.count"
                :placeholder="String(item.count)"
              />
            </td>
            <td>
              <button
                :disabled="busy || !ready"
                :aria-label="'出售' + item.name"
                @click="emit('sell', item)"
              >
                出售
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <p v-else class="empty">当前没有可出售的收获物</p>

    <h3 class="subheading">
      <AppIcon name="flask" :size="16" />
      肥料余量
    </h3>
    <div class="fertilizer-stock">
      <article v-for="id in [1011, 1012]" :key="id">
        <span>{{ id === 1011 ? "普通化肥" : "有机化肥" }}</span>
        <b class="tabular">{{
          duration(
            data.inventory
              .filter((i) => i.id === id)
              .reduce((sum, i) => sum + i.count, 0),
          )
        }}</b>
        <small>按游戏返回的时间余量显示，不自动购买</small>
      </article>
    </div>
  </section>
</template>
