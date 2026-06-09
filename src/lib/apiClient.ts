// src/lib/apiClient.ts
import axios, { AxiosResponse, AxiosError } from 'axios';
import qs from 'qs';
import { ErrorNo, ErrorNoSmg, errnos, ErrorHandler } from '@/lib/errorHandler';
import { decrypt } from '../lib/decode';
import { whiteUrls } from './whiteList';
// 环境变量配置
const BIZYAIR_Y_SERVER_ADDRESS =
  `${process.env.NEXT_PUBLIC_API_URL}/y/v1` || 'http://localhost:3000/api';
const BIZYAIR_W_SERVER_ADDRESS =
  `${process.env.NEXT_PUBLIC_API_URL}/w/v1` || 'http://localhost:3000/api';
const BIZYAIR_SERVER_ADDRESS =
  `${process.env.NEXT_PUBLIC_API_URL}/x/v1` || 'http://localhost:3000/api';

const BIZYAIR_PRODUCTION_TEST = process.env.NEXT_PUBLIC_BIZYAIR_PRODUCTION_TEST;
const CLIENT_VERSION = process.env.NEXT_PUBLIC_CLIENT_VERSION || '1.0.0';

// 定义通用的 API 响应结构
interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: ErrorNo | ErrorNoSmg;
}

class APIClient {
  getBizyModels(): { data: any; error: any } | PromiseLike<{ data: any; error: any }> {
    throw new Error('Method not implemented.');
  }
  getModelVersions(versionIds: string[]): { data: any } | PromiseLike<{ data: any }> {
    throw new Error(`Method not implemented.${versionIds}`);
  }
  private errorHandler: ErrorHandler;

  constructor() {
    this.errorHandler = new ErrorHandler();
  }
  private ClientApiKey = '';
  // 添加白名单配置
  private readonly whiteList = whiteUrls;

  // 检查是否在白名单中的辅助方法
  private isInWhiteList(url: string): boolean {
    return this.whiteList.some(pattern => {
      // 将模式中的 {id} 等占位符转换为正则表达式
      const regexPattern = pattern.replace(/{[^/]+}/g, '[^/]+');
      const regex = new RegExp(regexPattern);

      const isMatch = regex.test(url) || url.includes(pattern);
      return isMatch;
    });
  }

  // 获取认证头
  private authHeader(url: string): { headers: Record<string, string> } | { error: ErrorNoSmg } {
    try {
      const headers: Record<string, string> = {
        'content-type': 'application/json',
        'x-bizyair-client-version': CLIENT_VERSION,
        'X-Client-Type': 'website',
        lang: 'zh',
      };
      if (this.ClientApiKey.startsWith('v4.public')) {
        headers.authorization = `Bearer ${this.ClientApiKey as string}`;
        return { headers };
      }
      // 先获取token
      const decryptedToken = this.ClientApiKey ? decrypt(this.ClientApiKey) : '';

      // 有token则正常授权
      if (decryptedToken) {
        headers.authorization = `Bearer ${decryptedToken as string}`;
        if (BIZYAIR_PRODUCTION_TEST) {
          headers['x-bizyair-production-test'] = BIZYAIR_PRODUCTION_TEST;
        }
        return { headers };
      }

      // 没有token则判断是否在白名单中
      if (this.isInWhiteList(url)) {
        return { headers }; // 在白名单中直接返回基础headers
      }

      // 没有token且不在白名单，返回401错误
      return { error: new ErrorNoSmg(401, 'UNAUTHORIZED', null, '无效token') };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Invalid API key';
      return { error: new ErrorNoSmg(401, 'UNAUTHORIZED', null, errorMessage) };
    }
  }

  // 通用 GET 请求
  private async doGet<T>(url: string, params?: Record<string, any>): Promise<ApiResponse<T>> {
    try {
      const auth = this.authHeader(url);
      if ('error' in auth) {
        return { success: false, ...auth.error };
      }
      const response: AxiosResponse<T> = await axios.get(url, {
        params,
        paramsSerializer: params => qs.stringify(params, { arrayFormat: 'repeat' }),
        headers: auth.headers,
      });
      return { success: true, data: response.data };
    } catch (error) {
      return this.handleError(error);
    }
  }

  // 通用 POST 请求
  private async doPost<T>(url: string, data?: any): Promise<ApiResponse<T>> {
    try {
      const auth = this.authHeader(url);
      if ('error' in auth) {
        return { success: false, ...auth.error };
      }

      const response: AxiosResponse<T> = await axios.post(url, data, {
        headers: auth.headers,
      });

      return { success: true, data: response.data };
    } catch (error) {
      return this.handleError(error);
    }
  }

  // 通用 PUT 请求
  private async doPut<T>(url: string, data?: any): Promise<ApiResponse<T>> {
    try {
      const auth = this.authHeader(url);
      if ('error' in auth) {
        return { success: false, ...auth.error };
      }

      const response: AxiosResponse<T> = await axios.put(url, data, {
        headers: auth.headers,
      });

      return { success: true, data: response.data };
    } catch (error) {
      return this.handleError(error);
    }
  }

  // 通用 DELETE 请求
  private async doDelete<T>(url: string): Promise<ApiResponse<T>> {
    try {
      const auth = this.authHeader(url);
      if ('error' in auth) {
        return { success: false, ...auth.error };
      }

      const response: AxiosResponse<T> = await axios.delete(url, {
        headers: auth.headers,
      });

      return { success: true, data: response.data };
    } catch (error) {
      return this.handleError(error);
    }
  }

  // 错误处理
  private handleError(error: unknown): ApiResponse {
    if (axios.isAxiosError(error)) {
      const err = error as AxiosError;
      return {
        success: false,
        error: new ErrorNoSmg(
          err.response?.status || 500,
          ((err.response?.data as any) && (err.response?.data as any).code) || 'UNKNOWN_ERROR',
          null,
          ((err.response?.data as any) && (err.response?.data as any).message) || err.message
        ),
      };
    } else if (error instanceof Error) {
      return { success: false, error: new ErrorNoSmg(500, 'UNKNOWN_ERROR', null, error.message) };
    } else {
      return {
        success: false,
        error: new ErrorNoSmg(500, 'UNKNOWN_ERROR', null, 'An unknown error occurred'),
      };
    }
  }

  setApiKey(apiKey: string | null): void {
    if (apiKey) {
      this.ClientApiKey = apiKey.replace('Bearer ', '');
    } else {
      this.ClientApiKey = '';
    }
  }

  // 用户信息
  async userInfo(): Promise<ApiResponse<{ data: any }>> {
    const url = `${BIZYAIR_SERVER_ADDRESS}/user/info`;
    return this.doGet(url);
  }

  // 获取用户元数据
  async getUserMetadata(): Promise<ApiResponse<{ data: any }>> {
    const url = `${BIZYAIR_SERVER_ADDRESS}/user/metadata`;
    return this.doGet(url);
  }
  async updateUserMetadata(params: any) {
    const url = `${BIZYAIR_SERVER_ADDRESS}/user/metadata`;
    return this.doPut(url, params);
  }
  // 获取钱包信息
  async getWallet(): Promise<ApiResponse<{ data: any }>> {
    const url = `${BIZYAIR_Y_SERVER_ADDRESS}/wallet`;
    return this.doGet(url);
  }

  // 获取BZ币列表
  async getCoins(params: any): Promise<ApiResponse<{ data: any }>> {
    const url = `${BIZYAIR_Y_SERVER_ADDRESS}/coins`;
    return this.doGet(url, params);
  }
  //--------------------------------充值相关
  // 获取充值产品列表
  async getProducts(): Promise<ApiResponse<{ data: any }>> {
    const url = `${BIZYAIR_Y_SERVER_ADDRESS}/products`;

    return this.doGet(url);
  }

  // 支付产品
  async payProduct(
    productId: string,
    paymentMethod: string
  ): Promise<
    ApiResponse<{
      code_url: string;
      expire_at: string;
      order_no: string;
    }>
  > {
    const url = `${BIZYAIR_Y_SERVER_ADDRESS}/pay/product/${productId}`;
    const payload = { product_id: productId, platform: paymentMethod };
    return this.doPost(url, payload);
  }

  // 检查订单状态
  async checkOrderStatus(orderNo: string): Promise<
    ApiResponse<{
      status: string;
      order_no: string;
    }>
  > {
    const url = `${BIZYAIR_Y_SERVER_ADDRESS}/pay/orders/${orderNo}`;
    return this.doGet(url);
  }

  // 获取支付订单列表
  async listPayOrders(
    current: number = 1,
    pageSize: number = 10,
    status?: string
  ): Promise<
    ApiResponse<{
      total: number;
      list: any[];
    }>
  > {
    let url = `${BIZYAIR_Y_SERVER_ADDRESS}/pay/page?current=${current}&page_size=${pageSize}`;
    if (status) {
      url += `&status=${status}`;
    }
    return this.doGet(url);
  }
  async cancelOrder(orderNo: string): Promise<ApiResponse<{ data: any }>> {
    const url = `${BIZYAIR_Y_SERVER_ADDRESS}/pay/orders/${orderNo}`;
    return this.doDelete(url);
  }

  // 登出
  async logout(): Promise<ApiResponse<{ data: any }>> {
    const url = `${BIZYAIR_SERVER_ADDRESS}/user/logout`;
    return this.doPost(url);
  }

  // 获取API密钥列表
  async getApiKeys(
    current: number = 1,
    pageSize: number = 10
  ): Promise<
    ApiResponse<{
      total: number;
      list: any[];
    }>
  > {
    const url = `${BIZYAIR_SERVER_ADDRESS}/api_key`;
    const params = { current, page_size: pageSize };
    return this.doGet(url, params);
  }

  // 创建新的API密钥
  async createApiKey(description: string): Promise<
    ApiResponse<{
      key: string;
      id: string;
    }>
  > {
    const url = `${BIZYAIR_SERVER_ADDRESS}/api_key`;
    const payload = { description };
    return this.doPost(url, payload);
  }

  // 删除API密钥
  async deleteApiKey(id: string): Promise<ApiResponse<{ success: boolean }>> {
    const url = `${BIZYAIR_SERVER_ADDRESS}/api_key/${id}`;
    return this.doDelete(url);
  }

  // 设置API Key
  // async setApiKeyToServer(apiKey: string): Promise<Response> {
  //   const url = `${BIZYAIR_X_SERVER_ADDRESS}/set_api_key`;
  //   const formData = `api_key=${encodeURIComponent(apiKey)}`;
  //   return fetch(url, {
  //     method: 'POST',
  //     headers: {
  //       'Content-Type': 'application/x-www-form-urlencoded',
  //       'Authorization': `Bearer ${this.ClientApiKey}`
  //     },
  //     body: formData
  //   });
  // }

  // 签名
  async sign(signature: string, type: string): Promise<ApiResponse<{ data: any }>> {
    const url = `${BIZYAIR_SERVER_ADDRESS}/files/${signature}`;
    console.log(type);
    // const params = isStringValid(type) ? { type } : undefined;
    // console.log(url, params);
    return this.doGet(url, { type });
  }

  // 提交文件
  async commitFile(payload: any): Promise<ApiResponse<{ data: any }>> {
    const url = `${BIZYAIR_SERVER_ADDRESS}/files`;
    console.log(payload);
    return this.doPost(url, payload);
  }
  // 提交文件(loadImage节点上传用的)
  async commitInputResource(payload: any): Promise<ApiResponse<{ data: any }>> {
    const url = `${BIZYAIR_SERVER_ADDRESS}/input_resource/commit`;
    return this.doPost(url, payload);
  }

  // 获取输入资源
  async getInputResource(
    urlArg: string,
    ext: string,
    current: number,
    pageSize: number
  ): Promise<ApiResponse<{ data: any }>> {
    const url = `${BIZYAIR_SERVER_ADDRESS}/input_resource?url=${urlArg}&ext=${ext}&current=${current}&page_size=${pageSize}`;
    return this.doGet(url);
  }

  // 提交模型
  async commitBizyModel(payload: any): Promise<
    ApiResponse<{
      id(id: any, version_ids: any, clientId: string): unknown;
      version_ids(id: any, version_ids: any, clientId: string): unknown;
      data: any;
    }>
  > {
    const url = `${BIZYAIR_SERVER_ADDRESS}/bizy_models`;
    return this.doPost(url, payload);
  }

  // 删除模型
  async deleteBizyModel(modelId: number): Promise<ApiResponse<{ data: any }>> {
    const url = `${BIZYAIR_SERVER_ADDRESS}/bizy_models/${modelId}`;
    return this.doDelete(url);
  }

  // 查询社区模型
  async queryCommunityModels(
    current: number,
    pageSize: number,
    keyword?: string,
    model_types?: string[],
    baseModels?: string[],
    sort?: string
  ): Promise<ApiResponse<{ data: any }>> {
    const url = `${BIZYAIR_SERVER_ADDRESS}/bizy_models/community`;
    const params = {
      current,
      page_size: pageSize,
      keyword,
      model_types,
      base_models: baseModels,
      sort,
    };
    return this.doGet(url, params);
  }

  // 查询官方模型
  async queryOfficialModels(
    current: number,
    pageSize: number,
    keyword?: string,
    modelTypes?: string[],
    baseModels?: string[],
    sort?: string
  ): Promise<ApiResponse<{ data: any }>> {
    const url = `${BIZYAIR_SERVER_ADDRESS}/bizy_models/official`;
    const params = {
      current,
      page_size: pageSize,
      keyword,
      model_types: modelTypes,
      base_models: baseModels,
      sort,
    };
    return this.doGet(url, params);
  }

  // 查询模型
  async queryModels(
    mode: string,
    current: number,
    pageSize: number,
    keyword?: string,
    modelTypes?: string[],
    baseModels?: string[],
    sort?: string
  ): Promise<ApiResponse<{ data: any }>> {
    const url = `${BIZYAIR_SERVER_ADDRESS}/bizy_models/${mode}`;
    const params = {
      current,
      page_size: pageSize,
      keyword,
      model_types: modelTypes,
      base_models: baseModels,
      sort,
    };
    return this.doGet(url, params);
  }

  // 获取模型详情
  async getModelDetail(modelId: string, source: string = ''): Promise<ApiResponse<{ data: any }>> {
    const url = `${BIZYAIR_SERVER_ADDRESS}/bizy_models/${modelId}/detail?source=${source}`;
    return this.doGet(url);
  }

  // 获取模型版本详情
  async getModelVersionDetail(versionId: number): Promise<ApiResponse<{ data: any }>> {
    const url = `${BIZYAIR_SERVER_ADDRESS}/bizy_models/versions/${versionId}`;
    return this.doGet(url);
  }

  // Fork 模型版本
  async forkModelVersion(versionId: number): Promise<ApiResponse<{ data: any }>> {
    const url = `${BIZYAIR_SERVER_ADDRESS}/bizy_models/versions/${versionId}/fork`;
    return this.doPost(url);
  }
  //删除模型版本
  async unforkModelVersion(versionId: number): Promise<ApiResponse<{ data: any }>> {
    const url = `${BIZYAIR_SERVER_ADDRESS}/bizy_models/versions/${versionId}/fork`;
    return this.doDelete(url);
  }

  // 更新模型
  async updateModel(
    modelId: number,
    name: string,
    type: string,
    versions: any[]
  ): Promise<ApiResponse<{ data: any }>> {
    const url = `${BIZYAIR_SERVER_ADDRESS}/bizy_models/${modelId}`;
    const payload = { name, type, versions };
    return this.doPut(url, payload);
  }

  // 获取上传凭证
  async getUploadToken(filename: string, fileType: string): Promise<ApiResponse<{ data: any }>> {
    const url = `${BIZYAIR_SERVER_ADDRESS}/upload/token?file_name=${encodeURIComponent(filename)}&file_type=${fileType}`;
    return this.doGet(url);
  }

  // 切换用户点赞
  async toggleUserLike(likeType: string, objectId: string): Promise<ApiResponse<{ data: any }>> {
    if (likeType !== 'model_version') {
      return { success: false, error: errnos.UNSUPPORT_LIKE_TYPE };
    }

    const url = `${BIZYAIR_SERVER_ADDRESS}/bizy_models/versions/${objectId}/like`;
    return this.doPost(url);
  }

  // 获取下载 URL
  async getDownloadUrl(
    sign: string,
    modelVersionId: number
  ): Promise<ApiResponse<{ data: { url: string } }>> {
    const url = `${BIZYAIR_SERVER_ADDRESS}/files/temp-download/${sign}?version_id=${modelVersionId}`;
    return this.doGet(url);
  }

  // 列出共享模型文件
  async getShareModelFiles(shareId: string, payload: any): Promise<ApiResponse<{ data: any }>> {
    const url = `${BIZYAIR_SERVER_ADDRESS}/${shareId}/models/files`;
    return this.doGet(url, payload);
  }

  // 提交数据集
  async commitDataset(payload: any): Promise<ApiResponse<{ data: any }>> {
    const url = `${BIZYAIR_SERVER_ADDRESS}/datasets`;
    return this.doPost(url, payload);
  }

  // 更新数据集
  async updateDataset(
    datasetId: number,
    name: string,
    versions: any[]
  ): Promise<ApiResponse<{ data: any }>> {
    const url = `${BIZYAIR_SERVER_ADDRESS}/datasets/${datasetId}`;
    const payload = { name, versions };
    return this.doPut(url, payload);
  }

  // 获取数据集版本详情
  async getDatasetVersionDetail(versionId: number): Promise<ApiResponse<{ data: any }>> {
    const url = `${BIZYAIR_SERVER_ADDRESS}/datasets/versions/${versionId}`;
    return this.doGet(url);
  }

  // 删除数据集
  async deleteDataset(datasetId: number): Promise<ApiResponse<{ data: any }>> {
    const url = `${BIZYAIR_SERVER_ADDRESS}/datasets/${datasetId}`;
    return this.doDelete(url);
  }

  // 查询数据集
  async queryDatasets(
    current: number,
    pageSize: number,
    keyword?: string,
    annotated?: string
  ): Promise<ApiResponse<{ data: any }>> {
    const url = `${BIZYAIR_SERVER_ADDRESS}/datasets`;
    const params = { current, page_size: pageSize, keyword, annotated };
    return this.doGet(url, params);
  }

  // 获取数据集详情
  async getDatasetDetail(datasetId: number): Promise<ApiResponse<{ data: any }>> {
    const url = `${BIZYAIR_SERVER_ADDRESS}/datasets/${datasetId}/detail`;
    return this.doGet(url);
  }

  // 创建分享
  async createShare(payload: any): Promise<ApiResponse<{ data: any }>> {
    const url = `${BIZYAIR_SERVER_ADDRESS}/share`;
    return this.doPost(url, payload);
  }

  // 获取分享详情
  async getShareDetail(code: string): Promise<ApiResponse<{ data: any }>> {
    const url = `${BIZYAIR_SERVER_ADDRESS}/share/${code}`;
    return this.doGet(url);
  }

  // 获取数据字典
  async getDataDict(): Promise<ApiResponse<{ data: any }>> {
    const url = `${BIZYAIR_SERVER_ADDRESS}/dict`;
    return this.doGet(url);
  }

  // 购买产品
  async getproduct(data: any): Promise<ApiResponse<{ data: any }>> {
    const url = `${BIZYAIR_SERVER_ADDRESS}/pay/product/`;
    return this.doPost(url, data);
  }

  // 获取年度消费账单
  async getYearCost(year: string, apiKey?: string): Promise<ApiResponse<{ data: any }>> {
    const url = `${BIZYAIR_Y_SERVER_ADDRESS}/invoices/year_cost`;
    const params: Record<string, any> = { year };
    if (apiKey) {
      params['api_key'] = apiKey;
    }

    return this.doGet(url, params);
  }

  // 获取月度消费账单
  async getMonthCost(month: string, apiKey?: any): Promise<ApiResponse<{ data: any }>> {
    const url = `${BIZYAIR_Y_SERVER_ADDRESS}/invoices/month_cost`;
    const params: Record<string, any> = { month };
    if (apiKey) {
      params['api_key'] = apiKey;
    }
    return this.doGet(url, params);
  }

  // 获取日度消费账单
  async getDayCost(date: string, apiKey?: string): Promise<ApiResponse<{ data: any }>> {
    const url = `${BIZYAIR_SERVER_ADDRESS}/invoices/day_cost`;
    const params: Record<string, any> = { date };
    if (apiKey) {
      params['api_key'] = apiKey;
    }
    return this.doGet(url, params);
  }

  // 获取最近消费记录
  async getRecentCost(apiKey?: string): Promise<ApiResponse<{ data: any }>> {
    const url = `${BIZYAIR_SERVER_ADDRESS}/invoices/recent_cost`;
    const params: Record<string, any> = {};
    if (apiKey) {
      params['api_key'] = apiKey;
    }
    return this.doGet(url, params);
  }

  // 我的画布
  async getComfyDraft(
    name: string,
    current: string,
    page_size: string
  ): Promise<ApiResponse<{ data: any }>> {
    const url = `${BIZYAIR_SERVER_ADDRESS}/comfy/draft?name=${encodeURIComponent(name)}&current=${current}&page_size=${page_size}`;
    console.log(url);
    return this.doGet(url);
  }
  // 创建画布
  async createComfyDraft(
    name: string,
    create_mode = 'LOCAL',
    content_key: string,
    bizy_model_version_id: string
  ): Promise<ApiResponse<{ data: any }>> {
    const url = `${BIZYAIR_SERVER_ADDRESS}/comfy/draft?name=${encodeURIComponent(name)}`;
    const payload = {
      name,
      create_mode,
      content_key,
      bizy_model_version_id,
    };
    return this.doPost(url, payload);
  }
  // 保存画布
  async saveComfyDraft(
    draft_id: number,
    content_key: string,
    checksum: string,
    node_num: number
  ): Promise<ApiResponse<{ data: any }>> {
    const url = `${BIZYAIR_SERVER_ADDRESS}/comfy/draft/${draft_id}/save`;
    const payload = {
      content_key,
      checksum,
      node_num,
    };
    console.log(payload);
    return this.doPut(url, payload);
  }

  // 重命名画布
  async renameComfyDraft(draft_id: number, name: string): Promise<ApiResponse<{ data: any }>> {
    const url = `${BIZYAIR_SERVER_ADDRESS}/comfy/draft/${draft_id}/rename`;
    console.log(url);
    const payload = {
      name,
    };
    return this.doPut(url, payload);
  }
  // 删除画布
  async deleteComfyDraft(draft_id: number): Promise<ApiResponse<{ data: any }>> {
    const url = `${BIZYAIR_SERVER_ADDRESS}/comfy/draft/${draft_id}`;
    return this.doDelete(url);
  }
  // 复制画布
  async copyComfyDraft(draft_id: number): Promise<ApiResponse<{ data: any }>> {
    const url = `${BIZYAIR_SERVER_ADDRESS}/comfy/draft/${draft_id}/copy`;
    return this.doPost(url);
  }
  // 获取画布详情
  async getComfyDraftDetail(draft_id: number): Promise<ApiResponse<{ data: any }>> {
    const url = `${BIZYAIR_SERVER_ADDRESS}/comfy/draft/${draft_id}/detail`;
    return this.doGet(url);
  }
  // 创建任务
  async createComfyTask(payload: any): Promise<ApiResponse<{ data: any }>> {
    const url = `${BIZYAIR_W_SERVER_ADDRESS}/comfy/task/create`;
    return this.doPost(url, payload);
  }
  // 任务列表
  async taskList(payload: any): Promise<ApiResponse<{ data: any }>> {
    const url = `${BIZYAIR_W_SERVER_ADDRESS}/comfy/task/list`;
    return this.doPost(url, payload);
  }
  // 取消任务
  async cancelTask(payload: any): Promise<ApiResponse<{ data: any }>> {
    const url = `${BIZYAIR_W_SERVER_ADDRESS}/comfy/task/${payload.task_id}/cancel`;
    return this.doPut(url);
  }
  // 中断任务
  async interruptTask(payload: any): Promise<ApiResponse<{ data: any }>> {
    const url = `${BIZYAIR_W_SERVER_ADDRESS}/comfy/task/${payload.task_id}/interrupt`;
    return this.doPut(url);
  }
  // 删除任务
  async removeTask(payload: any): Promise<ApiResponse<{ data: any }>> {
    const url = `${BIZYAIR_W_SERVER_ADDRESS}/comfy/task/${payload.task_id}`;
    return this.doDelete(url);
  }
  // 删除任务输出
  async removeOutputTask(payload: any): Promise<ApiResponse<{ data: any }>> {
    const url = `${BIZYAIR_W_SERVER_ADDRESS}/comfy/task/output/${payload.ouput_id}`;
    return this.doDelete(url);
  }
}

// 导出APIClient实例
export const apiClient = new APIClient();
