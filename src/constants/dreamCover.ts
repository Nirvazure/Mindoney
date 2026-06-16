/** 梦想封面：固定 16:9 导出与压缩约定 */

/** 裁剪页写入、许愿页 `onShow` 读取（避免 eventChannel 随返回丢失） */
export const COVER_RESULT_STORAGE_KEY = '__mindoney_cover_result';

/** 进入裁剪页前暂存原图路径 */
export const COVER_CROP_SRC_STORAGE_KEY = '__mindoney_crop_src';

export const COVER_ASPECT = 16 / 9;

/** 导出像素（1280×720） */
export const COVER_EXPORT_WIDTH = 1280;
export const COVER_EXPORT_HEIGHT = 720;

/** canvas 逻辑尺寸（用于绘制，导出时 destWidth/Height 放大到 EXPORT） */
export const COVER_CANVAS_LOGICAL_W = 640;
export const COVER_CANVAS_LOGICAL_H = 360;

/** JPEG 质量 0–100（compressImage） */
export const COVER_COMPRESS_QUALITY = 80;

/** canvasToTempFilePath 的 quality（部分端有效） */
export const COVER_TEMP_JPEG_QUALITY = 0.82;

/** 原图超过此大小先提示或先压一遍（字节） */
export const COVER_MAX_ORIGINAL_BYTES = 8 * 1024 * 1024;

/** 成品软目标，超过则降低质量再压一次 */
export const COVER_TARGET_MAX_BYTES = 600 * 1024;

/** 二次压缩质量档位 */
export const COVER_COMPRESS_QUALITY_FALLBACK = 65;
