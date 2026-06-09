import { clientFetch } from '@/utils/clientFetch';
import OSS from 'ali-oss';
import { sanitizeFilename } from '@/components/common/upload/imageToOss';
import {
  IndicativePriceResponse,
  TranslateResponse,
  CreateTaskResponse,
  PlaygroundTaskDetail,
  TaskHistoryRequest,
} from '@/components/playground/types/api';
import { PlaygroundPayload } from '@/components/playground/types';

export interface UploadMaterialResponse {
  url: string;
}

export const playgroundService = {
  /**
   * 上传 Playground 物料（图片/视频/音频）到 OSS
   * @param file 选中的文件
   * @param fileType img | video | audio
   * @param onProgress 进度回调 (0-1)
   */
  uploadMaterial: async (
    file: File,
    fileType: 'img' | 'video' | 'audio' | 'inputs',
    onProgress?: (progress: number) => void
  ): Promise<UploadMaterialResponse> => {
    const sanitizedFilename = sanitizeFilename(file.name);
    // 获取上传 Token
    const data = await clientFetch(
      `/x/v1/upload/token?file_name=${encodeURIComponent(sanitizedFilename)}&file_type=inputs`
    );

    const client = new OSS({
      accessKeyId: data.data.file.access_key_id,
      accessKeySecret: data.data.file.access_key_secret,
      stsToken: data.data.file.security_token,
      bucket: data.data.storage.bucket,
      region: data.data.storage.region,
      secure: true,
    });

    // 采用分片上传以支持进度条以及大文件
    const res = await client.multipartUpload(data.data.file.object_key, file, {
      progress: (p: number) => {
        if (onProgress) {
          onProgress(p);
        }
      },
    });

    const url = (res.res as any).requestUrls[0].split('?')[0];
    return { url };
  },

  /**
   * 提交 Playground 生成任务
   */
  submitTask: async (
    payload: Partial<PlaygroundPayload> & Record<string, any>
  ): Promise<CreateTaskResponse> => {
    const response = await clientFetch('/w/v1/playground/task/create', {
      method: 'POST',
      body: payload,
    });
    return response?.data;
  },

  /**
   * 获取下次运行参考价格
   */
  getIndicativePrice: async (
    payload: Partial<PlaygroundPayload> & Record<string, any>
  ): Promise<IndicativePriceResponse> => {
    const response = await clientFetch('/w/v1/playground/indicative_price', {
      method: 'POST',
      body: payload,
    });
    return response?.data;
  },

  /**
   * 获取任务状态
   */
  getTaskStatus: async (taskId: number | string): Promise<PlaygroundTaskDetail> => {
    const response = await clientFetch(`/w/v1/playground/task/${taskId}`);
    return response?.data;
  },

  /**
   * 获取任务历史
   */
  getTaskHistory: async (params: TaskHistoryRequest): Promise<PlaygroundTaskDetail[]> => {
    const response = await clientFetch('/w/v1/playground/task_history', {
      method: 'POST',
      body: params,
    });
    return response?.data || [];
  },

  /**
   * 取消任务
   */
  cancelTask: async (taskId: number | string): Promise<void> => {
    await clientFetch(`/w/v1/playground/task/${taskId}/cancel`, { method: 'PUT' });
  },

  /**
   * 中断任务
   */
  interruptTask: async (taskId: number | string): Promise<void> => {
    await clientFetch(`/w/v1/playground/task/${taskId}/interrupt`, { method: 'PUT' });
  },

  /**
   * 删除任务
   */
  deleteTask: async (taskId: number | string): Promise<void> => {
    await clientFetch(`/w/v1/playground/task/${taskId}`, { method: 'DELETE' });
  },

  /**
   * 删除生成的特定输出（图片/视频）
   */
  deleteTaskOutput: async (outputId: number | string): Promise<void> => {
    await clientFetch(`/w/v1/playground/task/output/${outputId}`, { method: 'DELETE' });
  },

  /**
   * 获取 Playground 生成模型列表
   */
  getModels: async (mediaType: 'IMAGE' | 'VIDEO') => {
    const response = await clientFetch(`/w/v1/playgrounds?media_type=${mediaType}`);
    // 后端返回的对象在 data 中，doc 显示 data 是数组，或者是包含 playgrounds 的对象
    // 做一个兼容性处理
    const data = response?.data;
    if (Array.isArray(data)) return data;
    return data?.playgrounds || [];
  },

  /**
   * 翻译 Prompt
   */
  translate: async (trans_type: string, content: string): Promise<TranslateResponse> => {
    const response = await clientFetch('/x/v1/translate', {
      method: 'POST',
      body: { trans_type, content },
    });
    return response?.data;
  },
};
