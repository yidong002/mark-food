<template>
  <view class="my-marks-page">
    <!-- 搜索栏 -->
    <view class="search-bar">
      <view class="search-input-wrapper">
        <text class="search-icon">🔍</text>
        <input
          class="search-input"
          placeholder="搜索我的标记..."
          :value="keyword"
          @input="onKeywordInput"
          @confirm="onSearch"
        />
      </view>
    </view>

    <!-- 标签筛选 -->
    <view class="tag-filter-bar">
      <view class="tag-filter-scroll">
        <view
          class="tag-filter-item"
          :class="{ active: !currentTag }"
          @tap="filterByTag('')"
        >
          <text>全部</text>
        </view>
        <view
          v-for="tag in tagStore.tags"
          :key="tag.id"
          class="tag-filter-item"
          :class="{ active: currentTag === tag.name }"
          :style="currentTag === tag.name ? { borderColor: tag.color, color: tag.color } : {}"
          @tap="filterByTag(tag.name)"
        >
          <text>{{ tag.icon }} {{ tag.name }}</text>
        </view>
      </view>
    </view>

    <!-- 标记列表 -->
    <view class="marks-list">
      <!-- 空状态 -->
      <view v-if="marks.length === 0 && !loading" class="empty-state">
        <text class="empty-icon">🍽️</text>
        <text class="empty-text">还没有标记</text>
        <text class="empty-sub">去发现美食并标记吧！</text>
      </view>

      <!-- 标记卡片 -->
      <view
        v-for="item in marks"
        :key="item.id"
        class="mark-card"
        @tap="goToDetail(item.id)"
      >
        <view class="card-top">
          <view class="card-tag" :style="{ backgroundColor: item.tagColor }">
            <text>{{ item.tagName }}</text>
          </view>
          <view class="card-actions">
            <text class="card-action" @tap.stop="editMark(item.id)">编辑</text>
            <text class="card-action delete" @tap.stop="confirmDelete(item.id)">删除</text>
          </view>
        </view>
        <text class="card-name">{{ item.location.name || item.location.address }}</text>
        <text class="card-address">📍 {{ item.location.address }}</text>
        <text class="card-comment" v-if="item.comment">{{ item.comment }}</text>
        <view class="card-footer">
          <view class="card-meta">
            <text v-if="item.rating > 0" class="meta-rating">
              <text v-for="i in 5" :key="i">{{ i <= item.rating ? '⭐' : '☆' }}</text>
            </text>
            <text v-if="item.pricePerPerson > 0" class="meta-price">💰 ¥{{ item.pricePerPerson }}/人</text>
          </view>
          <text class="card-time">{{ formatTime(item.createdAt) }}</text>
        </view>
        <!-- 可见性标签 -->
        <view class="card-visibility" v-if="!item.isPublic">
          <text>🔒 仅自己可见</text>
        </view>
      </view>

      <!-- 加载更多 -->
      <view v-if="hasMore && marks.length > 0" class="load-more" @tap="loadMore">
        <text>加载更多</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import Taro from '@tarojs/taro';
import { markApi } from '../../services/api';
import { useTagStore } from '../../stores/tag';

const tagStore = useTagStore();

const marks = ref<any[]>([]);
const loading = ref(false);
const keyword = ref('');
const currentTag = ref('');
const page = ref(1);
const hasMore = ref(false);

async function loadMarks(pageNum = 1) {
  if (loading.value) return;
  loading.value = true;

  try {
    const res = await markApi.getMyMarks({
      tagName: currentTag.value || undefined,
      keyword: keyword.value || undefined,
      page: pageNum,
      pageSize: 20,
    });

    const data = res.data;
    if (pageNum === 1) {
      marks.value = data.items;
    } else {
      marks.value = [...marks.value, ...data.items];
    }
    hasMore.value = data.items.length >= 20;
    page.value = pageNum;
  } catch (e) {
    console.error('获取我的标记失败:', e);
  } finally {
    loading.value = false;
  }
}

function loadMore() {
  if (hasMore.value) {
    loadMarks(page.value + 1);
  }
}

function filterByTag(tagName: string) {
  currentTag.value = tagName;
  loadMarks(1);
}

function onKeywordInput(e: any) {
  keyword.value = e.detail.value;
}

function onSearch() {
  loadMarks(1);
}

function goToDetail(id: string) {
  Taro.navigateTo({ url: `/pages/detail/index?id=${id}` });
}

function editMark(id: string) {
  Taro.navigateTo({ url: `/pages/create/index?editId=${id}` });
}

async function confirmDelete(id: string) {
  const res = await Taro.showModal({
    title: '确认删除',
    content: '删除后无法恢复',
    confirmColor: '#FF6B6B',
  });

  if (res.confirm) {
    try {
      await markApi.delete(id);
      marks.value = marks.value.filter((m) => m.id !== id);
      Taro.showToast({ title: '已删除', icon: 'success' });
    } catch (e) {
      Taro.showToast({ title: '删除失败', icon: 'none' });
    }
  }
}

function formatTime(time: string): string {
  if (!time) return '';
  const d = new Date(time);
  return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

onMounted(() => {
  tagStore.fetchTags();
  loadMarks();
});
</script>

<style lang="scss">
.my-marks-page {
  min-height: 100vh;
  background: #f8f8f8;
  padding-bottom: 40px;
}

// 搜索栏
.search-bar {
  padding: 20px 24px;
  background: #fff;
}

.search-input-wrapper {
  display: flex;
  align-items: center;
  background: #f5f5f5;
  border-radius: 40px;
  padding: 12px 24px;
}

.search-icon {
  font-size: 28px;
  margin-right: 12px;
}

.search-input {
  flex: 1;
  font-size: 28px;
}

// 标签筛选
.tag-filter-bar {
  background: #fff;
  padding: 0 0 16px;
  border-bottom: 1px solid #f0f0f0;
}

.tag-filter-scroll {
  display: flex;
  padding: 0 24px;
  gap: 12px;
}

.tag-filter-item {
  padding: 8px 20px;
  border-radius: 40px;
  font-size: 24px;
  color: #666;
  background: #f5f5f5;
  white-space: nowrap;

  &.active {
    background: #fff;
    border: 2px solid #FF6B6B;
    color: #FF6B6B;
  }
}

// 标记列表
.marks-list {
  padding: 16px 24px;
}

.mark-card {
  background: #fff;
  border-radius: 16px;
  padding: 24px;
  margin-bottom: 16px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
  position: relative;
}

.card-top {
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

.card-actions {
  display: flex;
  gap: 16px;
}

.card-action {
  font-size: 24px;
  color: #42A5F5;

  &.delete {
    color: #9E9E9E;
  }
}

.card-name {
  font-size: 30px;
  font-weight: 600;
  color: #333;
  display: block;
  margin-bottom: 6px;
}

.card-address {
  font-size: 24px;
  color: #999;
  display: block;
  margin-bottom: 8px;
}

.card-comment {
  font-size: 26px;
  color: #666;
  display: block;
  margin-bottom: 12px;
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

.card-meta {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 22px;
}

.meta-rating {
  font-size: 22px;
}

.meta-price {
  color: #999;
}

.card-time {
  font-size: 22px;
  color: #ccc;
}

.card-visibility {
  position: absolute;
  top: 12px;
  right: 12px;
  font-size: 20px;
  color: #ccc;
}

// 空状态
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 160px 40px;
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

.load-more {
  text-align: center;
  padding: 24px;
  font-size: 26px;
  color: #999;
}
</style>
