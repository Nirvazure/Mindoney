<template>
  <view class="create-page">
    <scroll-view scroll-y class="create-scroll" :show-scrollbar="false">
      <view class="form-group form-group-tight form-group-cover">
        <text class="label label-inline">封面</text>
        <view
          class="cover-slot"
          :class="{ 'has-cover': !!form.coverImage }"
          @click="onPickCover"
        >
          <view class="cover-ratio">
            <image
              v-if="form.coverImage"
              :key="form.coverImage"
              class="cover-preview"
              :src="form.coverImage"
              mode="aspectFill"
              @error="onCoverImageError"
            />
            <view v-else class="cover-placeholder">
              <text class="cover-plus">+</text>
              <text class="cover-ph-text">添加</text>
              <text class="cover-ph-hint">16:9 · 自动适配</text>
            </view>
          </view>
        </view>
      </view>

      <view class="form-group form-group-tight">
        <text class="label">名称</text>
        <input
          class="input"
          v-model="form.title"
          placeholder="例如：MacBook Pro"
          placeholder-class="placeholder"
          @input="errors.title = ''"
        />
        <text v-if="errors.title" class="field-err">{{ errors.title }}</text>
      </view>

      <view class="form-group form-group-tight">
        <text class="label">目标金额</text>
        <view class="input input-tap" @click="openPriceKeypad">
          <text :class="form.totalPrice != null && form.totalPrice > 0 ? 'tap-val' : 'placeholder'">
            {{
              form.totalPrice != null && form.totalPrice > 0
                ? (form.totalPrice % 1 === 0 ? String(form.totalPrice) : form.totalPrice.toFixed(2))
                : '点击输入金额'
            }}
          </text>
        </view>
        <text v-if="errors.price" class="field-err">{{ errors.price }}</text>
      </view>

      <view class="form-group form-group-tight">
        <text class="label">模式</text>
        <view class="mode-selector flex-between">
          <view
            class="mode-opt"
            :class="{ active: form.mode === 'sacrifice' }"
            @click="form.mode = 'sacrifice'"
          >
            <view class="mode-opt-head">
              <image class="mode-icon" :src="lucideIconUrl(LUCIDE.coins)" mode="aspectFit" />
              <text class="opt-title">代价</text>
            </view>
            <text class="opt-desc">实钱+心力 ≥ 目标</text>
          </view>
          <view
            class="mode-opt"
            :class="{ active: form.mode === 'strict' }"
            @click="form.mode = 'strict'"
          >
            <view class="mode-opt-head">
              <image class="mode-icon" :src="lucideIconUrl(LUCIDE.brain)" mode="aspectFit" />
              <text class="opt-title">严格</text>
            </view>
            <text class="opt-desc">实钱与心力均达标</text>
          </view>
        </view>
      </view>

      <GlassButton class="submit-btn" @click="submit">进入旅程</GlassButton>
    </scroll-view>

    <NumericKeypad
      variant="amountOnly"
      :show="showPriceKeypad"
      :initial-amount="form.totalPrice"
      @close="showPriceKeypad = false"
      @confirm="onPriceKeypadConfirm"
    />
  </view>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import { useDreamStore } from '@/stores/dream';
import { useAuthStore } from '@/stores/auth';
import { getApiBase } from '@/api/http';
import { uploadDreamCoverIfNeeded, isLocalCoverPath } from '@/utils/uploadCover';
import GlassButton from '@/components/GlassButton.vue';
import NumericKeypad from '@/components/NumericKeypad.vue';
import { lucideIconUrl, LUCIDE } from '@/utils/iconifyLucide';
import {
  assertOriginalSizeOk,
  getLocalFileSize,
  maybeCompressBeforeCrop,
  normalizeCoverDisplayPath
} from '@/utils/coverImage';
import { COVER_RESULT_STORAGE_KEY, COVER_CROP_SRC_STORAGE_KEY } from '@/constants/dreamCover';

const dreamStore = useDreamStore();
const authStore = useAuthStore();
const form = reactive({
  title: '',
  totalPrice: null as number | null,
  mode: 'sacrifice' as 'sacrifice' | 'strict',
  coverImage: '' as string
});

const errors = reactive({ title: '', price: '' });
const showPriceKeypad = ref(false);
const latestRawCoverPath = ref('');

onShow(() => {
  try {
    const p = uni.getStorageSync(COVER_RESULT_STORAGE_KEY) as string;
    if (p && typeof p === 'string') {
      uni.removeStorageSync(COVER_RESULT_STORAGE_KEY);
      const norm = normalizeCoverDisplayPath(p);
      latestRawCoverPath.value = norm;
      form.coverImage = norm;
    }
  } catch {
    /* ignore */
  }
});

const openPriceKeypad = () => {
  errors.price = '';
  showPriceKeypad.value = true;
};

const onPriceKeypadConfirm = (payload: { type: 'real' | 'mind'; amount: number; note: string }) => {
  form.totalPrice = payload.amount;
  showPriceKeypad.value = false;
};

const onCoverImageError = () => {
  if (latestRawCoverPath.value && latestRawCoverPath.value !== form.coverImage) {
    form.coverImage = latestRawCoverPath.value;
    return;
  }
  uni.showToast({ title: '封面未显示，请重新选择', icon: 'none' });
};

const onPickCover = () => {
  uni.chooseImage({
    count: 1,
    sizeType: ['compressed', 'original'],
    sourceType: ['album', 'camera'],
    success: async (res) => {
      const path = res.tempFilePaths[0];
      const size = await getLocalFileSize(path);
      if (!assertOriginalSizeOk(size)) return;
      const src = await maybeCompressBeforeCrop(path);
      uni.setStorageSync(COVER_CROP_SRC_STORAGE_KEY, normalizeCoverDisplayPath(src));
      uni.navigateTo({ url: '/pages/crop-cover/crop-cover' });
    }
  });
};

const submit = async () => {
  errors.title = '';
  errors.price = '';

  const title = form.title.trim();
  if (!title) {
    errors.title = '请填写名称';
    uni.showToast({ title: errors.title, icon: 'none' });
    return;
  }

  const price = form.totalPrice;
  if (price == null || typeof price !== 'number' || !Number.isFinite(price) || price <= 0) {
    errors.price = '请填写大于 0 的目标金额';
    uni.showToast({ title: errors.price, icon: 'none' });
    return;
  }

  let cover = form.coverImage;
  if (
    cover &&
    authStore.isLoggedIn &&
    getApiBase() &&
    isLocalCoverPath(cover)
  ) {
    try {
      uni.showLoading({ title: '上传封面…', mask: true });
      cover = await uploadDreamCoverIfNeeded(cover);
      uni.hideLoading();
    } catch {
      uni.hideLoading();
      uni.showToast({ title: '封面上传失败', icon: 'none' });
      return;
    }
  }

  try {
    await dreamStore.addDream({
      title,
      totalPrice: price,
      mode: form.mode,
      walletScope: 'main',
      ...(cover ? { coverImage: cover } : {})
    });
    uni.navigateBack();
  } catch {
    uni.showToast({ title: '创建失败', icon: 'none' });
  }
};
</script>

<style scoped>
.create-page {
  min-height: 100vh;
  background: var(--color-bg);
  box-sizing: border-box;
}

/* 高度占满视口；内容在文档流中连续排布，避免 flex 把 scroll 撑高造成「模式」与按钮间大块空白 */
.create-scroll {
  height: 100vh;
  box-sizing: border-box;
  padding: 8px 16px calc(8px + env(safe-area-inset-bottom));
}

.form-group-cover {
  margin-top: 0;
}

.cover-slot {
  width: 100%;
  border-radius: var(--radius-md);
  overflow: hidden;
  border: 1.5px dashed rgba(26, 28, 30, 0.18);
  background: rgba(246, 246, 246, 0.95);
  box-sizing: border-box;
}

.cover-slot.has-cover {
  border-style: solid;
  border-color: rgba(26, 28, 30, 0.08);
}

/* uni-app 部分端不支持 aspect-ratio，用 padding 固定 16:9 */
.cover-ratio {
  width: 100%;
  height: 0;
  padding-bottom: 56.25%;
  position: relative;
}

.cover-preview {
  position: absolute;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
  display: block;
}

.cover-placeholder {
  position: absolute;
  left: 0;
  top: 0;
  right: 0;
  bottom: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
}

.cover-plus {
  font-size: 24px;
  font-weight: 300;
  color: var(--color-text-sub);
  line-height: 1;
}

.cover-ph-text {
  font-size: 13px;
  font-weight: 600;
  color: var(--color-text-main);
}

.cover-ph-hint {
  font-size: 10px;
  color: var(--color-text-sub);
}

.form-group {
  margin-bottom: 14px;
}

.form-group-tight {
  margin-bottom: 10px;
}

.label {
  display: block;
  color: var(--color-text-sub);
  margin-bottom: 4px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.06em;
}

.label-inline {
  margin-bottom: 5px;
}

.input {
  background: #fff;
  border: 1px solid rgba(26, 28, 30, 0.1);
  padding: 9px 12px;
  border-radius: var(--radius-md, 16px);
  color: var(--color-text-main);
  font-size: 15px;
}

.placeholder {
  color: rgba(0,0,0,0.3);
}

.input-tap {
  display: flex;
  align-items: center;
  min-height: 42px;
  cursor: pointer;
}

.tap-val {
  color: var(--color-text-main);
  font-size: 16px;
  font-variant-numeric: tabular-nums;
}

.field-err {
  display: block;
  font-size: 12px;
  color: #c62828;
  margin-top: 6px;
}

.mode-selector {
  gap: 8px;
}

.mode-opt {
  flex: 1;
  background: #fff;
  padding: 7px 8px 8px;
  border-radius: var(--radius-md, 14px);
  border: 1px solid transparent;
  transition: all 0.2s;
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.mode-opt.active {
  background: rgba(176, 242, 71, 0.16);
  border-color: var(--color-accent);
}

.mode-opt-head {
  display: flex;
  align-items: center;
  gap: 4px;
}

.mode-icon {
  width: 13px;
  height: 13px;
  flex-shrink: 0;
}

.opt-title {
  display: block;
  font-weight: 700;
  font-size: 13px;
  color: var(--color-text-main);
}

.mode-opt.active .opt-title {
  color: var(--color-ink);
}

.opt-desc {
  font-size: 9px;
  line-height: 1.32;
  color: var(--color-text-sub);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.submit-btn {
  margin-top: 12px;
  margin-bottom: 12px;
  animation: glowPulse 2.4s ease-in-out infinite;
}

.submit-btn :deep(.glass-btn) {
  font-size: 16px;
}

@keyframes glowPulse {
  0% { box-shadow: 0 0 10px rgba(0, 0, 0, 0.04); transform: scale(1); }
  50% { box-shadow: 0 0 22px rgba(176, 242, 71, 0.38); transform: scale(1.006); }
  100% { box-shadow: 0 0 10px rgba(0, 0, 0, 0.04); transform: scale(1); }
}
</style>
