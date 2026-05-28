<template>
  <view class="create-page">
    <!-- 标签选择 -->
    <view class="section">
      <view class="section-title">选择标签 <text class="required">*</text></view>
      <view class="tag-grid">
        <view
          v-for="tag in tagStore.tags"
          :key="tag.id"
          class="tag-item"
          :class="{ selected: form.tagId === tag.id }"
          :style="form.tagId === tag.id ? { borderColor: tag.color, backgroundColor: tag.color + '15' } : {}"
          @tap="selectTag(tag)"
        >
          <text class="tag-icon">{{ tag.icon }}</text>
          <text class="tag-name" :style="form.tagId === tag.id ? { color: tag.color } : {}">{{ tag.name }}</text>
        </view>
      </view>
    </view>

    <!-- 位置选择 -->
    <view class="section">
      <view class="section-title">标记位置 <text class="required">*</text></view>
      <view class="location-box" @tap="chooseLocation">
        <text class="location-icon">📍</text>
        <view class="location-info">
          <text class="location-name" v-if="form.location.address">
            {{ form.location.name || form.location.address }}
          </text>
          <text class="location-hint" v-else>点击选择位置</text>
          <text class="location-address" v-if="form.location.address">{{ form.location.address }}</text>
        </view>
        <text class="location-arrow">›</text>
      </view>
    </view>

    <!-- 评分 -->
    <view class="section" v-if="showRating">
      <view class="section-title">评分</view>
      <view class="rating-row">
        <view
          v-for="i in 5"
          :key="i"
          class="star"
          :class="{ active: form.rating >= i }"
          @tap="form.rating = i"
        >
          <text>{{ form.rating >= i ? '⭐' : '☆' }}</text>
        </view>
      </view>
    </view>

    <!-- 人均消费 -->
    <view class="section">
      <view class="section-title">人均消费</view>
      <view class="price-input-row">
        <text class="price-symbol">¥</text>
        <input
          class="price-input"
          type="digit"
          placeholder="输入人均消费"
          :value="form.pricePerPerson ? String(form.pricePerPerson) : ''"
          @input="onPriceInput"
        />
        <text class="price-unit">/人</text>
      </view>
    </view>

    <!-- 点评 -->
    <view class="section">
      <view class="section-title">点评</view>
      <textarea
        class="comment-input"
        placeholder="写几句点评吧..."
        :value="form.comment"
        @input="onCommentInput"
        maxlength="500"
        auto-height
      />
      <text class="comment-count">{{ form.comment.length }}/500</text>
    </view>

    <!-- 照片 -->
    <view class="section">
      <view class="section-title">照片 (最多9张)</view>
      <view class="photo-grid">
        <view
          v-for="(photo, index) in form.photos"
          :key="index"
          class="photo-item"
        >
          <image :src="photo" class="photo-img" mode="aspectFill" />
          <view class="photo-delete" @tap="removePhoto(index)">
            <text>✕</text>
          </view>
        </view>
        <view
          v-if="form.photos.length < 9"
          class="photo-add"
          @tap="addPhoto"
        >
          <text class="photo-add-icon">+</text>
          <text class="photo-add-text">添加照片</text>
        </view>
      </view>
    </view>

    <!-- 可见性 -->
    <view class="section">
      <view class="section-title">标记可见性</view>
      <view class="visibility-row">
        <view
          class="visibility-item"
          :class="{ active: form.isPublic }"
          @tap="form.isPublic = true"
        >
          <text class="visibility-icon">🌍</text>
          <text>公开</text>
          <text v-if="form.isPublic" class="check-icon">✓</text>
        </view>
        <view
          class="visibility-item"
          :class="{ active: !form.isPublic }"
          @tap="form.isPublic = false"
        >
          <text class="visibility-icon">🔒</text>
          <text>仅自己</text>
          <text v-if="!form.isPublic" class="check-icon">✓</text>
        </view>
      </view>
    </view>

    <!-- 保存按钮 -->
    <view class="save-btn-wrapper">
      <view class="save-btn" :class="{ disabled: !canSave }" @tap="saveMark">
        <text>保存标记</text>
      </view>
    </view>

    <!-- 离线草稿提示 -->
    <view v-if="showDraftTip" class="draft-tip">
      <text>网络不可用，已保存为草稿，恢复网络后自动同步</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, reactive, onMounted } from 'vue';
import Taro from '@tarojs/taro';
import { markApi, uploadApi } from '../../services/api';
import { useTagStore } from '../../stores/tag';

const tagStore = useTagStore();

const form = reactive({
  tagId: '',
  location: {
    latitude: 0,
    longitude: 0,
    address: '',
    name: '',
  },
  comment: '',
  rating: 0,
  pricePerPerson: 0,
  photos: [] as string[],
  isPublic: true,
});

const showDraftTip = ref(false);

const showRating = computed(() => {
  const tag = tagStore.tags.find((t) => t.id === form.tagId);
  return !tag || tag.name === '好吃' || tag.name === '难吃';
});

const canSave = computed(() => {
  return form.tagId && form.location.address;
});

function selectTag(tag: any) {
  form.tagId = tag.id;
  if (tag.name === '想去' || tag.name === '去过') {
    form.rating = 0;
  }
}

async function chooseLocation() {
  try {
    const res = await Taro.chooseLocation();
    form.location = {
      latitude: res.latitude,
      longitude: res.longitude,
      address: res.address || '',
      name: res.name || '',
    };
  } catch (e) {
    // 用户取消选择
    console.log('取消选择位置:', e);
  }
}

function onPriceInput(e: any) {
  const val = parseFloat(e.detail.value);
  form.pricePerPerson = isNaN(val) ? 0 : val;
}

function onCommentInput(e: any) {
  form.comment = e.detail.value || '';
}

function addPhoto() {
  Taro.chooseImage({
    count: 9 - form.photos.length,
    sizeType: ['compressed'],
    sourceType: ['album', 'camera'],
    success: async (res) => {
      const tempFiles = res.tempFilePaths;
      // 开发阶段直接使用临时路径
      form.photos = [...form.photos, ...tempFiles];
    },
  });
}

function removePhoto(index: number) {
  form.photos.splice(index, 1);
}

async function saveMark() {
  if (!canSave.value) {
    Taro.showToast({ title: '请选择标签和位置', icon: 'none' });
    return;
  }

  Taro.showLoading({ title: '保存中...' });

  try {
    await markApi.create({
      tagId: form.tagId,
      location: form.location,
      comment: form.comment,
      rating: form.rating,
      pricePerPerson: form.pricePerPerson,
      photos: form.photos,
      isPublic: form.isPublic,
    });

    Taro.hideLoading();
    Taro.showToast({ title: '标记成功！', icon: 'success' });
    setTimeout(() => {
      Taro.navigateBack();
    }, 1500);
  } catch (e: any) {
    Taro.hideLoading();
    // 离线场景：保存到本地草稿
    if (e?.errMsg?.includes('fail') || e?.message?.includes('fail')) {
      saveDraft();
    } else {
      Taro.showToast({ title: '保存失败，请重试', icon: 'none' });
    }
  }
}

function saveDraft() {
  const drafts = Taro.getStorageSync('markDrafts') || [];
  drafts.push({ ...form, savedAt: new Date().toISOString() });
  Taro.setStorageSync('markDrafts', drafts);
  showDraftTip.value = true;
  setTimeout(() => {
    showDraftTip.value = false;
    Taro.navigateBack();
  }, 2000);
}

onMounted(() => {
  tagStore.fetchTags();
});
</script>

<style lang="scss">
.create-page {
  padding: 24px;
  padding-bottom: 160px;
  background: #f8f8f8;
  min-height: 100vh;
}

.section {
  margin-bottom: 32px;
}

.section-title {
  font-size: 28px;
  font-weight: 600;
  color: #333;
  margin-bottom: 20px;
}

.required {
  color: #FF6B6B;
}

// 标签选择
.tag-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
}

.tag-item {
  display: flex;
  align-items: center;
  padding: 16px 28px;
  border-radius: 40px;
  background: #fff;
  border: 2px solid #f0f0f0;
  transition: all 0.2s;

  &.selected {
    background: #fff;
  }
}

.tag-icon {
  font-size: 28px;
  margin-right: 8px;
}

.tag-name {
  font-size: 26px;
  color: #666;
}

// 位置
.location-box {
  display: flex;
  align-items: center;
  background: #fff;
  border-radius: 16px;
  padding: 28px 24px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
}

.location-icon {
  font-size: 36px;
  margin-right: 16px;
}

.location-info {
  flex: 1;
}

.location-name {
  font-size: 30px;
  color: #333;
  font-weight: 500;
  display: block;
}

.location-hint {
  font-size: 28px;
  color: #ccc;
}

.location-address {
  font-size: 24px;
  color: #999;
  margin-top: 6px;
  display: block;
}

.location-arrow {
  font-size: 36px;
  color: #ccc;
}

// 评分
.rating-row {
  display: flex;
  gap: 12px;
}

.star {
  font-size: 48px;
  opacity: 0.3;

  &.active {
    opacity: 1;
  }
}

// 人均消费
.price-input-row {
  display: flex;
  align-items: center;
  background: #fff;
  border-radius: 16px;
  padding: 24px 28px;
}

.price-symbol {
  font-size: 36px;
  color: #FF6B6B;
  font-weight: bold;
  margin-right: 12px;
}

.price-input {
  flex: 1;
  font-size: 30px;
  color: #333;
}

.price-unit {
  font-size: 26px;
  color: #999;
}

// 点评
.comment-input {
  width: 100%;
  background: #fff;
  border-radius: 16px;
  padding: 24px 28px;
  font-size: 28px;
  min-height: 180px;
  box-sizing: border-box;
}

.comment-count {
  display: block;
  text-align: right;
  font-size: 22px;
  color: #ccc;
  margin-top: 8px;
  padding-right: 8px;
}

// 照片
.photo-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
}

.photo-item {
  position: relative;
  width: 160px;
  height: 160px;
  border-radius: 12px;
  overflow: hidden;
}

.photo-img {
  width: 100%;
  height: 100%;
}

.photo-delete {
  position: absolute;
  top: 4px;
  right: 4px;
  width: 40px;
  height: 40px;
  background: rgba(0, 0, 0, 0.5);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 22px;
}

.photo-add {
  width: 160px;
  height: 160px;
  border: 2px dashed #ddd;
  border-radius: 12px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: #fff;
}

.photo-add-icon {
  font-size: 48px;
  color: #ccc;
}

.photo-add-text {
  font-size: 22px;
  color: #ccc;
  margin-top: 8px;
}

// 可见性
.visibility-row {
  display: flex;
  gap: 16px;
}

.visibility-item {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 24px;
  background: #fff;
  border-radius: 16px;
  border: 2px solid #f0f0f0;
  font-size: 26px;
  color: #666;
  position: relative;

  &.active {
    border-color: #FF6B6B;
    background: #FF6B6B08;
  }
}

.visibility-icon {
  font-size: 28px;
}

.check-icon {
  position: absolute;
  top: 8px;
  right: 12px;
  font-size: 22px;
  color: #FF6B6B;
  font-weight: bold;
}

// 保存按钮
.save-btn-wrapper {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  padding: 24px 32px;
  padding-bottom: calc(env(safe-area-inset-bottom) + 24px);
  background: #fff;
  box-shadow: 0 -2px 12px rgba(0, 0, 0, 0.06);
}

.save-btn {
  background: #FF6B6B;
  color: #fff;
  font-size: 32px;
  font-weight: 500;
  text-align: center;
  padding: 24px;
  border-radius: 48px;

  &.disabled {
    background: #ddd;
    color: #fff;
  }
}

// 草稿提示
.draft-tip {
  position: fixed;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  background: rgba(0, 0, 0, 0.8);
  color: #fff;
  padding: 24px 40px;
  border-radius: 16px;
  font-size: 26px;
}
</style>
