<template>
  <view class="detail-page">
    <!-- 加载中 -->
    <view v-if="loading" class="loading-state">
      <text>加载中...</text>
    </view>

    <!-- 详情内容 -->
    <view v-else-if="mark" class="detail-content">
      <!-- 照片轮播 -->
      <view v-if="mark.photos && mark.photos.length > 0" class="photo-swiper">
        <swiper class="swiper" indicator-dots indicator-color="#ccc" indicator-active-color="#FF6B6B">
          <swiper-item v-for="(photo, index) in mark.photos" :key="index">
            <image :src="photo" class="swiper-img" mode="aspectFill" />
          </swiper-item>
        </swiper>
      </view>

      <!-- 标签和评分 -->
      <view class="detail-header">
        <view class="header-top">
          <view class="detail-tag" :style="{ backgroundColor: mark.tagColor }">
            <text>{{ mark.tagName }}</text>
          </view>
          <view class="detail-rating" v-if="mark.rating > 0">
            <text v-for="i in 5" :key="i">{{ i <= mark.rating ? '⭐' : '☆' }}</text>
          </view>
        </view>
        <text class="detail-name">{{ mark.location.name || mark.location.address }}</text>
        <text class="detail-address">📍 {{ mark.location.address }}</text>
        <view class="detail-meta">
          <text v-if="mark.pricePerPerson > 0" class="meta-item">💰 人均 ¥{{ mark.pricePerPerson }}</text>
          <text class="meta-item">📅 {{ formatTime(mark.createdAt) }}</text>
        </view>
      </view>

      <!-- 点评 -->
      <view v-if="mark.comment" class="detail-section">
        <text class="detail-comment">{{ mark.comment }}</text>
      </view>

      <!-- 标记人信息 -->
      <view class="detail-user">
        <text class="user-avatar">{{ mark.userNickname?.[0] || '匿' }}</text>
        <text class="user-name">{{ mark.userNickname }}</text>
      </view>

      <!-- 操作按钮 -->
      <view class="action-buttons">
        <view class="action-btn navigate-btn" @tap="navigateToMark">
          <text class="action-icon">🧭</text>
          <text class="action-text">导航</text>
        </view>
        <view class="action-btn share-btn" @tap="shareMark">
          <text class="action-icon">📤</text>
          <text class="action-text">分享</text>
        </view>
        <view
          v-if="isOwner"
          class="action-btn edit-btn"
          @tap="editMark"
        >
          <text class="action-icon">✏️</text>
          <text class="action-text">编辑</text>
        </view>
        <view
          v-if="isOwner"
          class="action-btn delete-btn"
          @tap="confirmDelete"
        >
          <text class="action-icon">🗑️</text>
          <text class="action-text">删除</text>
        </view>
      </view>
    </view>

    <!-- 未找到 -->
    <view v-else class="not-found">
      <text class="not-found-icon">🔍</text>
      <text class="not-found-text">标记不存在或已被删除</text>
    </view>

    <!-- 导航选择弹窗 -->
    <view v-if="showNavPicker" class="nav-picker-mask" @tap="showNavPicker = false">
      <view class="nav-picker" @tap.stop>
        <view class="nav-picker-title">选择导航方式</view>
        <view class="nav-item" @tap="openMap('amap')">
          <text>🗺️ 高德地图</text>
        </view>
        <view class="nav-item" @tap="openMap('baidu')">
          <text>🗺️ 百度地图</text>
        </view>
        <view class="nav-item" @tap="openMap('apple')">
          <text>🗺️ Apple 地图</text>
        </view>
        <view class="nav-item" @tap="copyAddress">
          <text>📋 复制地址</text>
        </view>
        <view class="nav-cancel" @tap="showNavPicker = false">
          <text>取消</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import Taro, { useRouter, useShareAppMessage } from '@tarojs/taro';
import { markApi } from '../../services/api';
import { useUserStore } from '../../stores/user';

const router = useRouter();
const userStore = useUserStore();

const loading = ref(true);
const mark = ref<any>(null);
const showNavPicker = ref(false);

const isOwner = computed(() => {
  return mark.value?.userId === userStore.userId;
});

async function loadMark() {
  const id = router.params.id as string;
  if (!id) {
    loading.value = false;
    return;
  }

  try {
    const res = await markApi.getDetail(id);
    mark.value = res.data;
  } catch (e) {
    console.error('获取标记详情失败:', e);
  } finally {
    loading.value = false;
  }
}

function navigateToMark() {
  if (!mark.value) return;
  showNavPicker.value = true;
}

function openMap(type: string) {
  if (!mark.value) return;
  const { latitude, longitude, name, address } = mark.value.location;
  const destName = name || address;

  if (type === 'amap' || type === 'baidu') {
    Taro.openLocation({
      latitude,
      longitude,
      name: destName,
      address,
      scale: 16,
    });
  } else {
    copyAddress();
  }
  showNavPicker.value = false;
}

function copyAddress() {
  if (!mark.value) return;
  const address = mark.value.location.address;
  Taro.setClipboardData({
    data: address,
    success: () => {
      Taro.showToast({ title: '地址已复制', icon: 'success' });
    },
  });
  showNavPicker.value = false;
}

function shareMark() {
  // 微信小程序分享通过 useShareAppMessage 实现
  Taro.showToast({ title: '点击右上角分享', icon: 'none' });
}

function editMark() {
  if (!mark.value) return;
  Taro.navigateTo({
    url: `/pages/create/index?editId=${mark.value.id}`,
  });
}

async function confirmDelete() {
  const res = await Taro.showModal({
    title: '确认删除',
    content: '删除后无法恢复，确定要删除这个标记吗？',
    confirmColor: '#FF6B6B',
  });

  if (res.confirm) {
    try {
      await markApi.delete(mark.value.id);
      Taro.showToast({ title: '已删除', icon: 'success' });
      setTimeout(() => {
        Taro.navigateBack();
      }, 1500);
    } catch (e) {
      Taro.showToast({ title: '删除失败', icon: 'none' });
    }
  }
}

function formatTime(time: string): string {
  if (!time) return '';
  const d = new Date(time);
  return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

// 微信分享
useShareAppMessage(() => {
  if (!mark.value) return {};
  return {
    title: `${mark.value.tagName} - ${mark.value.location.name || mark.value.location.address}`,
    path: `/pages/detail/index?id=${mark.value.id}`,
    imageUrl: mark.value.photos?.[0] || '',
  };
});

onMounted(() => {
  loadMark();
});
</script>

<style lang="scss">
.detail-page {
  min-height: 100vh;
  background: #f8f8f8;
  padding-bottom: 200px;
}

.loading-state {
  display: flex;
  justify-content: center;
  padding: 200px;
  font-size: 28px;
  color: #999;
}

// 照片轮播
.photo-swiper {
  width: 100%;
  height: 500px;
}

.swiper {
  width: 100%;
  height: 100%;
}

.swiper-img {
  width: 100%;
  height: 100%;
}

// 详情头部
.detail-header {
  background: #fff;
  padding: 32px 28px;
  margin-bottom: 20px;
}

.header-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20px;
}

.detail-tag {
  padding: 6px 20px;
  border-radius: 8px;
  font-size: 26px;
  color: #fff;
}

.detail-rating {
  font-size: 28px;
}

.detail-name {
  font-size: 38px;
  font-weight: 700;
  color: #333;
  display: block;
  margin-bottom: 12px;
}

.detail-address {
  font-size: 26px;
  color: #666;
  display: block;
  margin-bottom: 16px;
}

.detail-meta {
  display: flex;
  gap: 24px;
}

.meta-item {
  font-size: 24px;
  color: #999;
}

// 点评
.detail-section {
  background: #fff;
  padding: 28px;
  margin-bottom: 20px;
}

.detail-comment {
  font-size: 30px;
  color: #333;
  line-height: 1.6;
}

// 用户信息
.detail-user {
  background: #fff;
  padding: 28px;
  display: flex;
  align-items: center;
  margin-bottom: 20px;
}

.user-avatar {
  width: 60px;
  height: 60px;
  border-radius: 50%;
  background: #f0f0f0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28px;
  color: #999;
  margin-right: 16px;
}

.user-name {
  font-size: 28px;
  color: #333;
}

// 操作按钮
.action-buttons {
  display: flex;
  gap: 16px;
  padding: 0 28px;
}

.action-btn {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 24px 16px;
  border-radius: 16px;
  background: #fff;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
}

.action-icon {
  font-size: 40px;
  margin-bottom: 8px;
}

.action-text {
  font-size: 24px;
  color: #666;
}

.navigate-btn .action-text { color: #FF6B6B; }
.share-btn .action-text { color: #42A5F5; }
.edit-btn .action-text { color: #FFA726; }
.delete-btn .action-text { color: #9E9E9E; }

// 未找到
.not-found {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 200px 40px;
}

.not-found-icon {
  font-size: 80px;
  margin-bottom: 24px;
}

.not-found-text {
  font-size: 28px;
  color: #999;
}

// 导航选择弹窗
.nav-picker-mask {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.4);
  z-index: 200;
  display: flex;
  align-items: flex-end;
  justify-content: center;
}

.nav-picker {
  width: 100%;
  background: #fff;
  border-radius: 24px 24px 0 0;
  padding: 40px 32px;
  padding-bottom: calc(env(safe-area-inset-bottom) + 40px);
}

.nav-picker-title {
  font-size: 32px;
  font-weight: 600;
  color: #333;
  margin-bottom: 24px;
}

.nav-item {
  padding: 28px 0;
  font-size: 30px;
  color: #333;
  border-bottom: 1px solid #f0f0f0;

  &:last-of-type {
    border-bottom: none;
  }
}

.nav-cancel {
  margin-top: 24px;
  padding: 24px;
  text-align: center;
  font-size: 30px;
  color: #999;
  background: #f5f5f5;
  border-radius: 16px;
}
</style>
