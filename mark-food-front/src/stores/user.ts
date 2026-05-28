import { defineStore } from 'pinia';
import { ref } from 'vue';
import { userApi, setUserInfo, clearUserInfo } from '../services/api';
import Taro from '@tarojs/taro';

export const useUserStore = defineStore('user', () => {
  const userId = ref('');
  const openid = ref('');
  const nickname = ref('');
  const avatarUrl = ref('');
  const markCount = ref(0);
  const isLogin = ref(false);

  /** 登录 */
  async function login() {
    try {
      // 尝试获取微信 code
      let code = '';
      try {
        const loginRes = await Taro.login();
        code = loginRes.code;
      } catch (_) {
        // 非微信环境，使用设备 ID
        code = `dev_${Date.now()}`;
      }

      const res = await userApi.login(code);
      const data = res.data;

      userId.value = data.userId;
      openid.value = data.openid;
      nickname.value = data.nickname;
      avatarUrl.value = data.avatarUrl;
      isLogin.value = true;

      setUserInfo({ userId: data.userId, openid: data.openid });

      return data;
    } catch (e) {
      console.error('登录失败:', e);
      throw e;
    }
  }

  /** 获取用户信息 */
  async function fetchProfile() {
    try {
      const res = await userApi.getProfile();
      const data = res.data;
      userId.value = data.userId;
      openid.value = data.openid;
      nickname.value = data.nickname;
      avatarUrl.value = data.avatarUrl;
      markCount.value = data.markCount;
      isLogin.value = true;
    } catch (_) {
      isLogin.value = false;
    }
  }

  /** 退出登录 */
  function logout() {
    userId.value = '';
    openid.value = '';
    nickname.value = '';
    avatarUrl.value = '';
    markCount.value = 0;
    isLogin.value = false;
    clearUserInfo();
  }

  return {
    userId,
    openid,
    nickname,
    avatarUrl,
    markCount,
    isLogin,
    login,
    fetchProfile,
    logout,
  };
});
