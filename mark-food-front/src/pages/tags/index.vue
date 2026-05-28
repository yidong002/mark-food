<template>
  <view class="tags-page">
    <!-- 默认标签 -->
    <view class="section">
      <view class="section-title">默认标签</view>
      <view class="tags-grid">
        <view
          v-for="tag in defaultTags"
          :key="tag.id"
          class="tag-card"
          :style="{ borderColor: tag.color + '40' }"
        >
          <view class="tag-card-icon" :style="{ backgroundColor: tag.color + '20' }">
            <text class="tag-emoji">{{ tag.icon }}</text>
          </view>
          <text class="tag-card-name">{{ tag.name }}</text>
          <text class="tag-card-count">使用 {{ tag.useCount }} 次</text>
        </view>
      </view>
    </view>

    <!-- 自定义标签 -->
    <view class="section">
      <view class="section-title">
        <text>我的标签</text>
        <text class="add-btn" @tap="showAddDialog = true">+ 新建</text>
      </view>
      <view class="tags-grid" v-if="customTags.length > 0">
        <view
          v-for="tag in customTags"
          :key="tag.id"
          class="tag-card"
          :style="{ borderColor: tag.color + '40' }"
        >
          <view class="tag-card-icon" :style="{ backgroundColor: tag.color + '20' }">
            <text class="tag-emoji">{{ tag.icon }}</text>
          </view>
          <text class="tag-card-name">{{ tag.name }}</text>
          <text class="tag-card-count">使用 {{ tag.useCount }} 次</text>
          <view class="tag-delete" @tap="onDeleteTag(tag.id)">
            <text>删除</text>
          </view>
        </view>
      </view>
      <view v-else class="empty-custom">
        <text>暂无自定义标签</text>
      </view>
    </view>

    <!-- 新建标签弹窗 -->
    <view v-if="showAddDialog" class="dialog-mask" @tap="showAddDialog = false">
      <view class="dialog" @tap.stop>
        <view class="dialog-title">新建标签</view>
        <view class="dialog-input-row">
          <text class="dialog-label">标签名</text>
          <input
            class="dialog-input"
            v-model="newTagName"
            placeholder="输入标签名"
            maxlength="10"
          />
        </view>
        <view class="dialog-input-row">
          <text class="dialog-label">图标</text>
          <input
            class="dialog-input"
            v-model="newTagIcon"
            placeholder="输入 emoji 图标"
            maxlength="2"
          />
        </view>
        <view class="dialog-input-row">
          <text class="dialog-label">颜色</text>
          <view class="color-options">
            <view
              v-for="color in colorOptions"
              :key="color"
              class="color-item"
              :class="{ selected: newTagColor === color }"
              :style="{ backgroundColor: color }"
              @tap="newTagColor = color"
            >
              <text v-if="newTagColor === color" class="color-check">✓</text>
            </view>
          </view>
        </view>
        <view class="dialog-buttons">
          <view class="dialog-btn cancel" @tap="showAddDialog = false">
            <text>取消</text>
          </view>
          <view class="dialog-btn confirm" @tap="onCreateTag">
            <text>确定</text>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import Taro from '@tarojs/taro';
import { useTagStore } from '../../stores/tag';

const tagStore = useTagStore();

const showAddDialog = ref(false);
const newTagName = ref('');
const newTagIcon = ref('📍');
const newTagColor = ref('#FF6B6B');

const colorOptions = [
  '#FF6B6B', '#FFA726', '#42A5F5', '#66BB6A',
  '#AB47BC', '#26C6DA', '#EF5350', '#8D6E63',
  '#78909C', '#FF7043',
];

const defaultTags = computed(() =>
  tagStore.tags.filter((t) => t.isDefault),
);

const customTags = computed(() =>
  tagStore.tags.filter((t) => !t.isDefault),
);

async function onCreateTag() {
  if (!newTagName.value.trim()) {
    Taro.showToast({ title: '请输入标签名', icon: 'none' });
    return;
  }

  try {
    await tagStore.createTag({
      name: newTagName.value.trim(),
      color: newTagColor.value,
      icon: newTagIcon.value || '📍',
    });
    showAddDialog.value = false;
    newTagName.value = '';
    newTagIcon.value = '📍';
    newTagColor.value = '#FF6B6B';
    Taro.showToast({ title: '创建成功', icon: 'success' });
  } catch (e) {
    Taro.showToast({ title: '创建失败', icon: 'none' });
  }
}

async function onDeleteTag(id: string) {
  const res = await Taro.showModal({
    title: '确认删除',
    content: '删除后已有标记的标签不会变化',
    confirmColor: '#FF6B6B',
  });

  if (res.confirm) {
    try {
      await tagStore.deleteTag(id);
      Taro.showToast({ title: '已删除', icon: 'success' });
    } catch (e) {
      Taro.showToast({ title: '删除失败', icon: 'none' });
    }
  }
}

onMounted(() => {
  tagStore.fetchTags();
});
</script>

<style lang="scss">
.tags-page {
  padding: 24px;
  min-height: 100vh;
  background: #f8f8f8;
}

.section {
  margin-bottom: 40px;
}

.section-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 30px;
  font-weight: 600;
  color: #333;
  margin-bottom: 20px;
}

.add-btn {
  font-size: 26px;
  color: #FF6B6B;
  font-weight: 500;
}

.tags-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
}

.tag-card {
  width: calc(50% - 8px);
  background: #fff;
  border-radius: 16px;
  padding: 28px 20px;
  border: 2px solid #f0f0f0;
  display: flex;
  flex-direction: column;
  align-items: center;
  position: relative;
}

.tag-card-icon {
  width: 72px;
  height: 72px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 16px;
}

.tag-emoji {
  font-size: 36px;
}

.tag-card-name {
  font-size: 28px;
  font-weight: 600;
  color: #333;
  margin-bottom: 8px;
}

.tag-card-count {
  font-size: 22px;
  color: #ccc;
}

.tag-delete {
  position: absolute;
  top: 12px;
  right: 16px;
  font-size: 22px;
  color: #9E9E9E;
}

.empty-custom {
  text-align: center;
  padding: 60px;
  font-size: 28px;
  color: #ccc;
}

// 弹窗
.dialog-mask {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.4);
  z-index: 200;
  display: flex;
  align-items: center;
  justify-content: center;
}

.dialog {
  width: 600px;
  background: #fff;
  border-radius: 24px;
  padding: 40px 32px;
}

.dialog-title {
  font-size: 34px;
  font-weight: 600;
  color: #333;
  text-align: center;
  margin-bottom: 32px;
}

.dialog-input-row {
  margin-bottom: 24px;
}

.dialog-label {
  font-size: 26px;
  color: #666;
  margin-bottom: 12px;
  display: block;
}

.dialog-input {
  width: 100%;
  height: 80px;
  background: #f5f5f5;
  border-radius: 12px;
  padding: 0 24px;
  font-size: 28px;
  box-sizing: border-box;
}

.color-options {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
}

.color-item {
  width: 56px;
  height: 56px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;

  &.selected {
    border: 4px solid #333;
  }
}

.color-check {
  color: #fff;
  font-size: 28px;
  font-weight: bold;
}

.dialog-buttons {
  display: flex;
  gap: 20px;
  margin-top: 32px;
}

.dialog-btn {
  flex: 1;
  text-align: center;
  padding: 20px;
  border-radius: 48px;
  font-size: 30px;

  &.cancel {
    background: #f5f5f5;
    color: #666;
  }

  &.confirm {
    background: #FF6B6B;
    color: #fff;
  }
}
</style>
