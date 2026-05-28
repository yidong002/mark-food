import { defineStore } from 'pinia';
import { ref } from 'vue';
import { tagApi } from '../services/api';

export interface TagItem {
  id: string;
  name: string;
  color: string;
  icon: string;
  isDefault: boolean;
  useCount: number;
}

export const useTagStore = defineStore('tag', () => {
  const tags = ref<TagItem[]>([]);
  const loading = ref(false);

  async function fetchTags() {
    loading.value = true;
    try {
      const res = await tagApi.getTags();
      tags.value = res.data;
    } catch (e) {
      console.error('获取标签失败:', e);
    } finally {
      loading.value = false;
    }
  }

  async function createTag(data: { name: string; color?: string; icon?: string }) {
    const res = await tagApi.createTag(data);
    tags.value.push(res.data as any);
    return res.data;
  }

  async function deleteTag(id: string) {
    await tagApi.deleteTag(id);
    tags.value = tags.value.filter((t) => t.id !== id);
  }

  return {
    tags,
    loading,
    fetchTags,
    createTag,
    deleteTag,
  };
});
