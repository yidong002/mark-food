// API 基础配置
const BASE_URL = 'http://localhost:3000';

// 存储用户信息
let userInfo: { userId: string; openid: string } | null = null;

try {
  const stored = Taro.getStorageSync('userInfo');
  if (stored) {
    userInfo = JSON.parse(stored);
  }
} catch (_) {}

/** 设置用户信息 */
export function setUserInfo(info: { userId: string; openid: string }) {
  userInfo = info;
  Taro.setStorageSync('userInfo', JSON.stringify(info));
}

/** 获取用户信息 */
export function getUserInfo() {
  return userInfo;
}

/** 清除用户信息 */
export function clearUserInfo() {
  userInfo = null;
  Taro.removeStorageSync('userInfo');
}

/** 通用请求方法 */
async function request<T = any>(
  url: string,
  options: {
    method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
    data?: any;
    header?: Record<string, string>;
  } = {},
): Promise<{ code: number; data: T; message: string }> {
  const { method = 'GET', data } = options;

  const header: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (userInfo) {
    header['x-user-id'] = userInfo.userId;
    header['x-openid'] = userInfo.openid;
  }

  const res = await Taro.request({
    url: `${BASE_URL}${url}`,
    method,
    data,
    header,
  });

  if (res.statusCode >= 200 && res.statusCode < 300) {
    return res.data as any;
  }

  throw new Error((res.data as any)?.message || '请求失败');
}

// ========== 用户 API ==========

export const userApi = {
  login: (code: string, nickname?: string, avatarUrl?: string) =>
    request<{
      userId: string;
      openid: string;
      nickname: string;
      avatarUrl: string;
    }>('/api/user/login', {
      method: 'POST',
      data: { code, nickname, avatarUrl },
    }),

  getProfile: () =>
    request<{
      userId: string;
      openid: string;
      nickname: string;
      avatarUrl: string;
      markCount: number;
    }>('/api/user/profile'),

  updateProfile: (data: { nickname?: string; avatarUrl?: string }) =>
    request('/api/user/profile', { method: 'PUT', data }),
};

// ========== 标签 API ==========

export const tagApi = {
  getTags: () =>
    request<
      Array<{
        id: string;
        name: string;
        color: string;
        icon: string;
        isDefault: boolean;
        useCount: number;
      }>
    >('/api/tags'),

  createTag: (data: { name: string; color?: string; icon?: string }) =>
    request('/api/tags', { method: 'POST', data }),

  deleteTag: (id: string) =>
    request(`/api/tags/${id}`, { method: 'DELETE' }),
};

// ========== 标记 API ==========

export const markApi = {
  /** 附近发现 */
  getNearby: (params: {
    latitude: number;
    longitude: number;
    radius?: number;
    tagName?: string;
    page?: number;
    pageSize?: number;
  }) => {
    const query = Object.entries(params)
      .map(([k, v]) => `${k}=${encodeURIComponent(v ?? '')}`)
      .join('&');
    return request<{
      items: Array<{
        id: string;
        userId: string;
        userNickname: string;
        userAvatar: string;
        tagId: string;
        tagName: string;
        tagColor: string;
        location: { latitude: number; longitude: number; address: string; name: string };
        comment: string;
        rating: number;
        pricePerPerson: number;
        photos: string[];
        distance: number;
        createdAt: string;
      }>;
      total: number;
    }>(`/api/marks/nearby?${query}`);
  },

  /** 获取标记详情 */
  getDetail: (id: string) =>
    request<{
      id: string;
      userId: string;
      userNickname: string;
      userAvatar: string;
      tagId: string;
      tagName: string;
      tagColor: string;
      location: { latitude: number; longitude: number; address: string; name: string };
      comment: string;
      rating: number;
      pricePerPerson: number;
      photos: string[];
      isPublic: boolean;
      createdAt: string;
      updatedAt: string;
    }>(`/api/marks/${id}`),

  /** 创建标记 */
  create: (data: {
    tagId: string;
    location: { latitude: number; longitude: number; address: string; name?: string };
    comment?: string;
    rating?: number;
    pricePerPerson?: number;
    photos?: string[];
    isPublic?: boolean;
  }) => request('/api/marks', { method: 'POST', data }),

  /** 获取我的标记 */
  getMyMarks: (params: {
    tagName?: string;
    keyword?: string;
    page?: number;
    pageSize?: number;
  }) => {
    const query = Object.entries(params)
      .filter(([_, v]) => v !== undefined && v !== '')
      .map(([k, v]) => `${k}=${encodeURIComponent(v ?? '')}`)
      .join('&');
    return request<{
      items: Array<{
        id: string;
        tagId: string;
        tagName: string;
        tagColor: string;
        location: { latitude: number; longitude: number; address: string; name: string };
        comment: string;
        rating: number;
        pricePerPerson: number;
        photos: string[];
        isPublic: boolean;
        createdAt: string;
      }>;
      total: number;
    }>(`/api/marks/user/mine?${query}`);
  },

  /** 更新标记 */
  update: (id: string, data: {
    tagId?: string;
    comment?: string;
    rating?: number;
    pricePerPerson?: number;
    photos?: string[];
    isPublic?: boolean;
  }) => request(`/api/marks/${id}`, { method: 'PUT', data }),

  /** 删除标记 */
  delete: (id: string) =>
    request(`/api/marks/${id}`, { method: 'DELETE' }),
};

// ========== 文件上传 API ==========

export const uploadApi = {
  uploadFiles: (files: string[]) => {
    return new Promise<{ urls: string[] }>((resolve, reject) => {
      Taro.uploadFile({
        url: `${BASE_URL}/api/upload`,
        filePath: files[0],
        name: 'files',
        header: {
          'x-user-id': userInfo?.userId || '',
          'x-openid': userInfo?.openid || '',
        },
        success: (res) => {
          try {
            const data = JSON.parse(res.data);
            resolve(data.data);
          } catch (_) {
            reject(new Error('上传失败'));
          }
        },
        fail: reject,
      });
    });
  },
};

import Taro from '@tarojs/taro';
