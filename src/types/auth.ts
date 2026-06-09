// ============================================================
// 个人认证
// ============================================================

/** 个人认证证件类型 */
export type IndividualIDType =
  | 'CRED_PSN_CH_IDCARD' // 大陆身份证
  | 'CRED_PSN_CH_TWCARD' // 台湾来往大陆通行证
  | 'CRED_PSN_CH_MACAO' // 澳门来往大陆通行证
  | 'CRED_PSN_CH_HONGKONG' // 香港来往大陆通行证
  | 'CRED_PSN_PASSPORT'; // 护照

/** 个人用户类型 */
export type IndividualType = 1 | 2; // 1-中国大陆 2-其他地区

/** 个人认证操作类型 */
export type IndividualOperationType = 1 | 2 | 3;
// 1-首次认证 2-修改认证 3-企业转个人(暂不做)

/** 认证状态 (auth 字段) */
export type AuthStatus = 0 | 1 | 2; // 0-未认证 1-已认证 2-认证中

/** 认证类型 (auth_type 字段) */
export type AuthType = 0 | 1 | 2; // 0-未认证 1-个人 2-企业

/** 获取个人认证信息的响应 */
export interface IndividualAuthInfo {
  user_id: string;
  status: AuthStatus;
  individual_type?: IndividualType;
  auth_at?: string;
  real_name?: string;
  id_type?: IndividualIDType;
  id_card?: string;
  auth_id?: number;
}

/** 提交个人认证请求体 */
export interface SaveIndividualAuthRequest {
  auth_id?: number;
  individual_type: IndividualType;
  real_name: string;
  id_type: IndividualIDType;
  id_card: string;
  operation_type: IndividualOperationType;
}

/** 提交个人认证响应 */
export interface SaveIndividualAuthResponse {
  auth_type: 1;
  auth_id: number;
}

/** 获取人脸二维码响应 */
export interface FaceAuthUrlResponse {
  certify_id: string;
  auth_url: string;
  expire?: number;
}

// ============================================================
// 企业认证
// ============================================================

/** 企业认证状态 */
export type OrgAuthStatus =
  | 'Unauthed'
  | 'FaceRequired'
  | 'FacePassed'
  | 'OrgInfoSaved'
  | 'TransformRequired'
  | 'TransformFinished'
  | 'Passed'
  | 'Failed';

/** 企业类型 */
export type OrgType = 1 | 2 | 3; // 1-企业 2-其他组织 3-海外企业

/** 企业证件类型 */
export type OrgIdType = 'CRED_ORG_USCC'; // 目前固定

/** 企业认证方式 */
export type OrgAuthMethod = 'FACE_RECOGNITION' | 'TRANSFER_AMOUNT';

/** 企业认证操作类型 */
export type OrgOperationType = 4 | 5 | 6;
// 4-首次 5-修改 6-个人转企业

/** 法人人脸认证消息 */
export interface IndividualAuthMsg {
  flow_id: string;
  auth_url: string;
  original_url: string;
  face_token: string | null;
  expire: number;
}

/** 对公打款消息 */
export interface TransferAmountMsg {
  check_times: number;
  province: string;
  subbranch: string;
  bank_name: string;
  city: string;
  cnaps_code: string;
  card_no: string;
  context_id: string;
  notify_url: string;
}

/** 获取企业认证信息的响应 */
export interface OrgAuthInfo {
  user_id: string;
  status: OrgAuthStatus;
  auth_at?: string;
  auth_method?: OrgAuthMethod;
  org_type?: OrgType;
  org_name?: string;
  org_code?: string;
  legal_rep_name?: string;
  legal_rep_id_card?: string;
  auth_id?: number;
  auth_flow_id?: string;
  individual_auth_msg?: IndividualAuthMsg;
  transfer_amount_msg?: TransferAmountMsg;
  fail_reason?: string;
}

/** 企业人脸识别第一步请求 */
export interface RequireFaceRecognitionRequest {
  auth_id?: number;
  org_type: OrgType;
  org_name: string;
  org_id_type: OrgIdType;
  org_code: string;
  legal_rep_name: string;
  legal_rep_id_type: 'INDIVIDUAL_CH_IDCARD';
  legal_rep_id_number: string;
  auth_method: 'FACE_RECOGNITION';
  auth_operation_type: OrgOperationType;
}

/** 企业人脸识别第一步响应 */
export interface RequireFaceRecognitionResponse {
  auth_id: number;
  auth_url: string;
  original_url: string;
  face_token: string | null;
  expire: number;
}

/** 对公打款第一步请求 */
export interface SaveOrgInfoRequest {
  auth_id?: number;
  org_type: OrgType;
  org_name: string;
  org_id_type: OrgIdType;
  org_code: string;
  legal_rep_name: string;
  auth_method: 'TRANSFER_AMOUNT';
  auth_operation_type: OrgOperationType;
}

/** 对公打款第一步响应 */
export interface SaveOrgInfoResponse {
  auth_id: number;
  auth_flow_id: string;
}

/** 对公打款第二步请求 */
export interface RequireTransformAmountRequest {
  auth_id: number;
  province: string;
  subbranch: string;
  bank: string;
  city: string;
  cnaps_code: string;
  card_no: string;
}

/** 对公打款第三步请求 */
export interface CheckTransformAmountRequest {
  auth_id: number;
  amount: number;
}

/** 银行搜索结果 */
export interface BankSearchResult {
  bank: string;
  bank_name: string;
  cnaps_code: string;
  province: string;
  city: string;
}

/** OCR 识别结果 */
export interface OcrLicenseResult {
  org_name: string;
  org_code: string;
  legal_rep_name: string;
}
