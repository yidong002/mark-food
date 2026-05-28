<template>
  <view class="home-page">
    <!-- 顶部搜索栏 -->
    <view class="search-bar">
      <view class="search-input-wrapper">
        <text class="search-icon">🔍</text>
        <input
          class="search-input"
          placeholder="搜索地区，发现附近美食"
          :value="searchKeyword"
          @input="onSearchInput"
          @confirm="onSearchConfirm"
          placeholder-style="color: #ccc;"
        />
        <text v-if="searchKeyword" class="clear-icon" @tap="clearSearch">✕</text>
      </view>
      <!-- 范围筛选器 -->
      <view class="range-filter" @tap="toggleRangePicker">
        <text class="range-text">{{ selectedRange }}</text>
        <text class="range-arrow">▼</text>
      </view>
    </view>

    <!-- 搜索结果列表 -->
    <view v-if="searchResults.length > 0" class="search-results">
      <view
        v-for="(item, index) in searchResults"
        :key="index"
        class="search-result-item"
        @tap="onSelectSearchResult(item)"
      >
        <text class="result-name">{{ item.name }}</text>
        <text class="result-address">{{ item.address }}</text>
      </view>
    </view>

    <!-- 范围选择弹窗 -->
    <view v-if="showRangePicker" class="range-picker-mask" @tap="toggleRangePicker">
      <view class="range-picker" @tap.stop>
        <view class="range-picker-title">选择搜索范围</view>
        <view
          v-for="range in rangeOptions"
          :key="range.value"
          class="range-picker-item"
          :class="{ active: selectedRange === range.label }"
          @tap="onSelectRange(range)"
        >
          <text>{{ range.label }}</text>
          <text v-if="selectedRange === range.label" class="check-icon">✓</text>
        </view>
      </view>
    </view>

    <!-- 标签筛选栏 -->
    <view class="tag-filter-bar">
      <view class="tag-filter-scroll">
        <view
          class="tag-filter-item"
          :class="{ active: currentTagFilter === '好吃' }"
          @tap="onTagFilterChange('好吃')"
        >
          <text>😋 好吃</text>
        </view>
        <view
          class="tag-filter-item"
          :class="{ active: currentTagFilter === '' }"
          @tap="onTagFilterChange('')"
        >
          <text>全部</text>
        </view>
        <view
          class="tag-filter-item"
          :class="{ active: currentTagFilter === '想去' }"
          @tap="onTagFilterChange('想去')"
        >
          <text>⭐ 想去</text>
        </view>
        <view
          class="tag-filter-item"
          :class="{ active: currentTagFilter === '去过' }"
          @tap="onTagFilterChange('去过')"
        >
          <text>✅ 去过</text>
        </view>
      </view>
    </view>

    <!-- 地图容器 -->
    <view class="map-container">
      <map
        id="markMap"
        class="map"
        :latitude="mapCenter.latitude"
        :longitude="mapCenter.longitude"
        :scale="mapScale"
        :markers="markers"
        :show-location="true"
        @markertap="onMarkerTap"
        @regionchange="onRegionChange"
      >
      </map>

      <!-- 范围圈指示 -->
      <view class="range-indicator">
        <text>当前范围: {{ selectedRange }}</text>
      </view>

      <!-- 定位按钮 -->
      <view class="locate-btn" @tap="moveToCurrentLocation">
        <text class="locate-icon">📍</text>
      </view>

      <!-- 视图切换按钮 -->
      <view class="view-toggle" @tap="toggleView">
        <text>{{ viewMode === 'map' ? '📋' : '🗺️' }}</text>
      </view>
    </view>

    <!-- 列表视图 -->
    <view v-if="viewMode === 'list'" class="list-container">
      <!-- 空状态 -->
      <view v-if="markList.length === 0 && !loadingMarks" class="empty-state">
        <text class="empty-icon">🍽️</text>
        <text class="empty-text">这个范围还没有人标记</text>
        <text class="empty-sub">去发现第一站吧！</text>
      </view>

      <view
        v-for="item in markList"
        :key="item.id"
        class="mark-card"
        @tap="goToDetail(item.id)"
      >
        <view class="card-header">
          <view class="card-tag" :style="{ backgroundColor: item.tagColor }">
            <text>{{ item.tagName }}</text>
          </view>
          <text class="card-distance">{{ formatDistance(item.distance) }}</text>
        </view>
        <text class="card-name">{{ item.location.name || item.location.address }}</text>
        <text class="card-comment" v-if="item.comment">{{ item.comment }}</text>
        <view class="card-footer">
          <view class="card-user">
            <text class="card-avatar">{{ item.userNickname?.[0] || '匿' }}</text>
            <text class="card-nickname">{{ item.userNickname }}</text>
          </view>
          <text class="card-time">{{ formatTime(item.createdAt) }}</text>
        </view>
      </view>

      <!-- 加载更多 -->
      <view v-if="hasMore && markList.length > 0" class="load-more" @tap="loadMoreMarks">
        <text>加载更多</text>
      </view>
    </view>

    <!-- 标记气泡卡片 -->
    <view v-if="showBubble" class="bubble-card" @tap="goToDetail(selectedMark?.id || '')">
      <view class="bubble-header">
        <view class="bubble-tag" :style="{ backgroundColor: selectedMark?.tagColor }">
          <text>{{ selectedMark?.tagName }}</text>
        </view>
        <text class="bubble-close" @tap.stop="closeBubble">✕</text>
      </view>
      <text class="bubble-name">{{ selectedMark?.location?.name || selectedMark?.location?.address }}</text>
      <text class="bubble-comment" v-if="selectedMark?.comment">{{ truncateText(selectedMark?.comment || '', 15) }}</text>
      <view class="bubble-distance">
        <text>{{ formatDistance(selectedMark?.distance || 0) }}</text>
      </view>
    </view>

    <!-- 底部创建按钮 -->
    <view class="create-btn-wrapper" v-if="viewMode === 'map'">
      <view class="create-btn" @tap="goToCreate">
        <text class="create-icon">+</text>
        <text class="create-text">标记</text>
      </view>
    </view>

    <!-- 列表模式下的创建按钮 -->
    <view v-if="viewMode === 'list'" class="list-create-btn" @tap="goToCreate">
      <text>+ 新增标记</text>
    </view>

    <!-- 定位提示 -->
    <view v-if="!hasLocation" class="location-tip">
      <text>开启定位可发现身边美食</text>
      <text class="location-tip-btn" @tap="requestLocation">去开启</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted, watch } from 'vue';
import Taro from '@tarojs/taro';
import { markApi } from '../../services/api';
import { useUserStore } from '../../stores/user';

const userStore = useUserStore();

// 地图状态
const mapCenter = ref({ latitude: 39.9042, longitude: 116.4074 }); // 默认北京
const mapScale = ref(14);
const hasLocation = ref(false);

// 搜索状态
const searchKeyword = ref('');
const searchResults = ref<Array<{ name: string; address: string; latitude: number; longitude: number }>>([]);

// 范围筛选
const selectedRange = ref('3km');
const showRangePicker = ref(false);
const rangeOptions = [
  { label: '500m', value: 500 },
  { label: '1km', value: 1000 },
  { label: '3km', value: 3000 },
  { label: '5km', value: 5000 },
  { label: '10km', value: 10000 },
];

// 标签筛选
const currentTagFilter = ref('好吃');

// 视图模式
const viewMode = ref<'map' | 'list'>('map');

// 标记数据
const markers = ref<any[]>([]);
const markList = ref<any[]>([]);
const loadingMarks = ref(false);
const currentPage = ref(1);
const hasMore = ref(false);

// 气泡卡片
const showBubble = ref(false);
const selectedMark = ref<any>(null);

// 定位
async function requestLocation() {
  try {
    const res = await Taro.getLocation({ type: 'gcj02' });
    mapCenter.value = {
      latitude: res.latitude,
      longitude: res.longitude,
    };
    hasLocation.value = true;
    loadNearbyMarks();
  } catch (_) {
    hasLocation.value = false;
  }
}

// 移动到当前位置
function moveToCurrentLocation() {
  requestLocation();
}

// 加载附近标记
async function loadNearbyMarks(page = 1) {
  if (loadingMarks.value) return;
  loadingMarks.value = true;

  try {
    const radius = rangeOptions.find((r) => r.label === selectedRange.value)?.value || 3000;
    const res = await markApi.getNearby({
      latitude: mapCenter.value.latitude,
      longitude: mapCenter.value.longitude,
      radius,
      tagName: currentTagFilter.value || undefined,
      page,
      pageSize: 20,
    });

    const data = res.data;
    if (page === 1) {
      markList.value = data.items;
    } else {
      markList.value = [...markList.value, ...data.items];
    }
    hasMore.value = data.items.length >= 20;
    currentPage.value = page;

    // 转换为地图 markers
    markers.value = data.items.map((item) => ({
      id: item.id,
      latitude: item.location.latitude,
      longitude: item.location.longitude,
      title: item.location.name || item.location.address,
      iconPath: getMarkerIcon(item.tagColor),
      width: 32,
      height: 32,
      callout: {
        content: item.tagName,
        color: '#333',
        fontSize: 12,
        borderRadius: 4,
        padding: 4,
        bgColor: item.tagColor + '20',
      },
    }));
  } catch (e) {
    console.error('加载附近标记失败:', e);
  } finally {
    loadingMarks.value = false;
  }
}

// 加载更多
function loadMoreMarks() {
  if (hasMore.value && !loadingMarks.value) {
    loadNearbyMarks(currentPage.value + 1);
  }
}

// 获取标记图标（用颜色生成 data URI 或使用文字标记）
function getMarkerIcon(color: string): string {
  // 返回不同颜色的标记点，这里用简单的内联样式模拟
  // 实际微信小程序需要用图片 URL，这里用透明占位
  return '';
}

// 点击标记
function onMarkerTap(e: any) {
  const markerId = e.detail?.markerId || e.markerId;
  const mark = markList.value.find((m) => m.id == markerId);
  if (mark) {
    selectedMark.value = mark;
    showBubble.value = true;
  }
}

// 关闭气泡
function closeBubble() {
  showBubble.value = false;
  selectedMark.value = null;
}

// 地图区域变化
let regionChangeTimer: any = null;
function onRegionChange(e: any) {
  if (e.type === 'end') {
    if (regionChangeTimer) clearTimeout(regionChangeTimer);
    regionChangeTimer = setTimeout(() => {
      if (e.detail?.centerLocation) {
        mapCenter.value = {
          latitude: e.detail.centerLocation.latitude,
          longitude: e.detail.centerLocation.longitude,
        };
        loadNearbyMarks(1);
      }
    }, 500);
  }
}

// 搜索
function onSearchInput(e: any) {
  searchKeyword.value = e.detail.value;
}

function onSearchConfirm() {
  if (searchKeyword.value.trim()) {
    // 使用微信地点搜索或从已有标记中搜索
    searchFromMarks();
  }
}

function clearSearch() {
  searchKeyword.value = '';
  searchResults.value = [];
}

async function searchFromMarks() {
  try {
    const res = await markApi.getNearby({
      latitude: mapCenter.value.latitude,
      longitude: mapCenter.value.longitude,
      radius: 50000,
      pageSize: 10,
    });

    const keyword = searchKeyword.value.trim().toLowerCase();
    const uniqueLocations = new Map<string, any>();
    res.data.items.forEach((item) => {
      const name = item.location.name || item.location.address;
      if (
        name.toLowerCase().includes(keyword) ||
        item.location.address.toLowerCase().includes(keyword)
      ) {
        if (!uniqueLocations.has(item.location.address)) {
          uniqueLocations.set(item.location.address, {
            name,
            address: item.location.address,
            latitude: item.location.latitude,
            longitude: item.location.longitude,
          });
        }
      }
    });
    searchResults.value = Array.from(uniqueLocations.values()).slice(0, 5);
  } catch (_) {}
}

function onSelectSearchResult(item: any) {
  mapCenter.value = {
    latitude: item.latitude,
    longitude: item.longitude,
  };
  searchResults.value = [];
  searchKeyword.value = item.name;
  loadNearbyMarks(1);
}

// 范围选择
function toggleRangePicker() {
  showRangePicker.value = !showRangePicker.value;
}

function onSelectRange(range: { label: string; value: number }) {
  selectedRange.value = range.label;
  showRangePicker.value = false;
  loadNearbyMarks(1);
}

// 标签筛选
function onTagFilterChange(tag: string) {
  currentTagFilter.value = tag;
  loadNearbyMarks(1);
}

// 视图切换
function toggleView() {
  viewMode.value = viewMode.value === 'map' ? 'list' : 'map';
}

// 导航
function goToDetail(id: string) {
  closeBubble();
  Taro.navigateTo({ url: `/pages/detail/index?id=${id}` });
}

function goToCreate() {
  Taro.navigateTo({ url: '/pages/create/index' });
}

// 工具函数
function formatDistance(meters: number): string {
  if (meters < 1000) return `${meters}m`;
  return `${(meters / 1000).toFixed(1)}km`;
}

function formatTime(time: string): string {
  if (!time) return '';
  const d = new Date(time);
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  if (diff < 60000) return '刚刚';
  if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟前`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}小时前`;
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

function truncateText(text: string, maxLen: number): string {
  return text.length > maxLen ? text.slice(0, maxLen) + '...' : text;
}

// 生命周期
onMounted(async () => {
  // 先尝试登录
  try {
    await userStore.login();
  } catch (_) {}

  // 获取定位
  await requestLocation();

  // 如果没获取到定位，加载默认位置的标记
  if (!hasLocation.value) {
    loadNearbyMarks();
  }
});
</script>

<style lang="scss">
.home-page {
  width: 100%;
  min-height: 100vh;
  background: #f8f8f8;
  position: relative;
}

// 搜索栏
.search-bar {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 100;
  display: flex;
  align-items: center;
  padding: 20px 24px;
  padding-top: calc(env(safe-area-inset-top) + 20px);
  background: #fff;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

.search-input-wrapper {
  flex: 1;
  display: flex;
  align-items: center;
  background: #f5f5f5;
  border-radius: 40px;
  padding: 12px 24px;
  height: 72px;
}

.search-icon {
  font-size: 28px;
  margin-right: 12px;
}

.search-input {
  flex: 1;
  font-size: 28px;
  color: #333;
}

.clear-icon {
  font-size: 28px;
  color: #ccc;
  padding: 0 8px;
}

.range-filter {
  display: flex;
  align-items: center;
  margin-left: 20px;
  padding: 12px 20px;
  background: #f5f5f5;
  border-radius: 40px;
  height: 72px;
}

.range-text {
  font-size: 26px;
  color: #333;
  font-weight: 500;
}

.range-arrow {
  font-size: 20px;
  color: #999;
  margin-left: 8px;
}

// 搜索结果
.search-results {
  position: fixed;
  top: 130px;
  left: 24px;
  right: 24px;
  z-index: 99;
  background: #fff;
  border-radius: 16px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
  overflow: hidden;
}

.search-result-item {
  padding: 24px 28px;
  border-bottom: 1px solid #f0f0f0;

  &:last-child {
    border-bottom: none;
  }
}

.result-name {
  font-size: 30px;
  color: #333;
  font-weight: 500;
  display: block;
  margin-bottom: 8px;
}

.result-address {
  font-size: 24px;
  color: #999;
}

// 范围选择弹窗
.range-picker-mask {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 200;
  background: rgba(0, 0, 0, 0.4);
  display: flex;
  align-items: flex-end;
  justify-content: center;
}

.range-picker {
  width: 100%;
  background: #fff;
  border-radius: 24px 24px 0 0;
  padding: 40px 32px;
  padding-bottom: calc(env(safe-area-inset-bottom) + 40px);
}

.range-picker-title {
  font-size: 32px;
  font-weight: 600;
  color: #333;
  margin-bottom: 24px;
}

.range-picker-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 28px 0;
  font-size: 30px;
  color: #333;
  border-bottom: 1px solid #f0f0f0;

  &.active {
    color: #FF6B6B;
    font-weight: 500;
  }

  &:last-child {
    border-bottom: none;
  }
}

.check-icon {
  color: #FF6B6B;
  font-weight: bold;
}

// 标签筛选
.tag-filter-bar {
  position: fixed;
  top: 130px;
  left: 0;
  right: 0;
  z-index: 99;
  background: #fff;
  padding: 16px 0;
  border-bottom: 1px solid #f0f0f0;
}

.tag-filter-scroll {
  display: flex;
  padding: 0 24px;
  gap: 16px;
}

.tag-filter-item {
  padding: 10px 24px;
  border-radius: 40px;
  font-size: 26px;
  color: #666;
  background: #f5f5f5;
  white-space: nowrap;

  &.active {
    background: #FF6B6B;
    color: #fff;
  }
}

// 地图容器
.map-container {
  position: fixed;
  top: 200px;
  left: 0;
  right: 0;
  bottom: 120px;
  z-index: 1;
}

.map {
  width: 100%;
  height: 100%;
}

.range-indicator {
  position: absolute;
  top: 20px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(0, 0, 0, 0.6);
  color: #fff;
  font-size: 22px;
  padding: 8px 20px;
  border-radius: 40px;
}

.locate-btn {
  position: absolute;
  bottom: 160px;
  right: 24px;
  width: 80px;
  height: 80px;
  background: #fff;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.locate-icon {
  font-size: 36px;
}

.view-toggle {
  position: absolute;
  bottom: 80px;
  right: 24px;
  width: 80px;
  height: 80px;
  background: #fff;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  font-size: 36px;
}

// 列表视图
.list-container {
  position: fixed;
  top: 200px;
  left: 0;
  right: 0;
  bottom: 120px;
  z-index: 2;
  background: #f8f8f8;
  overflow-y: auto;
  padding: 16px 24px;
}

.mark-card {
  background: #fff;
  border-radius: 16px;
  padding: 24px;
  margin-bottom: 16px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.card-tag {
  padding: 4px 16px;
  border-radius: 8px;
  font-size: 22px;
  color: #fff;
}

.card-distance {
  font-size: 24px;
  color: #999;
}

.card-name {
  font-size: 32px;
  font-weight: 600;
  color: #333;
  display: block;
  margin-bottom: 8px;
}

.card-comment {
  font-size: 26px;
  color: #666;
  display: block;
  margin-bottom: 16px;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
}

.card-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.card-user {
  display: flex;
  align-items: center;
}

.card-avatar {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: #f0f0f0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 22px;
  color: #999;
  margin-right: 12px;
}

.card-nickname {
  font-size: 24px;
  color: #666;
}

.card-time {
  font-size: 22px;
  color: #ccc;
}

.load-more {
  text-align: center;
  padding: 24px;
  font-size: 26px;
  color: #999;
}

// 气泡卡片
.bubble-card {
  position: fixed;
  bottom: 200px;
  left: 24px;
  right: 24px;
  z-index: 50;
  background: #fff;
  border-radius: 20px;
  padding: 28px;
  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.15);
}

.bubble-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}

.bubble-tag {
  padding: 4px 16px;
  border-radius: 8px;
  font-size: 24px;
  color: #fff;
}

.bubble-close {
  font-size: 28px;
  color: #ccc;
  padding: 4px;
}

.bubble-name {
  font-size: 32px;
  font-weight: 600;
  color: #333;
  display: block;
  margin-bottom: 8px;
}

.bubble-comment {
  font-size: 26px;
  color: #666;
  display: block;
  margin-bottom: 12px;
}

.bubble-distance {
  font-size: 24px;
  color: #FF6B6B;
}

// 创建按钮
.create-btn-wrapper {
  position: fixed;
  bottom: 40px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 60;
  padding-bottom: env(safe-area-inset-bottom);
}

.create-btn {
  display: flex;
  align-items: center;
  background: #FF6B6B;
  border-radius: 56px;
  padding: 20px 48px;
  box-shadow: 0 8px 24px rgba(255, 107, 107, 0.4);
}

.create-icon {
  font-size: 40px;
  color: #fff;
  margin-right: 12px;
  font-weight: 300;
}

.create-text {
  font-size: 30px;
  color: #fff;
  font-weight: 500;
}

.list-create-btn {
  position: fixed;
  bottom: 40px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 60;
  background: #FF6B6B;
  color: #fff;
  font-size: 30px;
  padding: 20px 48px;
  border-radius: 56px;
  box-shadow: 0 8px 24px rgba(255, 107, 107, 0.4);
  padding-bottom: calc(env(safe-area-inset-bottom) + 20px);
}

// 定位提示
.location-tip {
  position: fixed;
  top: 200px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 80;
  background: #fff;
  border-radius: 40px;
  padding: 16px 32px;
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 24px;
  color: #666;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.1);
}

.location-tip-btn {
  color: #FF6B6B;
  font-weight: 500;
}

// 空状态
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 120px 40px;
}

.empty-icon {
  font-size: 80px;
  margin-bottom: 24px;
}

.empty-text {
  font-size: 30px;
  color: #666;
  margin-bottom: 12px;
}

.empty-sub {
  font-size: 26px;
  color: #ccc;
}
</style>
