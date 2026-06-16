import { ref } from 'vue';

export function useStatusBar() {
  const statusBarHeight = ref(20); // default fallback
  const customBarHeight = ref(60); // nav bar height + status bar

  try {
    const info = uni.getSystemInfoSync();
    if (info.statusBarHeight) {
      statusBarHeight.value = info.statusBarHeight;
      // In Wechat, we usually want extra space for the capsule button
      customBarHeight.value = info.statusBarHeight + 44; 
    }
  } catch (e) {
    console.warn('Failed to get system info');
  }

  return {
    statusBarHeight,
    customBarHeight
  };
}
