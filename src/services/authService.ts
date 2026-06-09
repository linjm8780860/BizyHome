import { clientFetch } from '@/utils/clientFetch';
import type {
  IndividualAuthInfo,
  SaveIndividualAuthRequest,
  SaveIndividualAuthResponse,
  FaceAuthUrlResponse,
  OrgAuthInfo,
  RequireFaceRecognitionRequest,
  RequireFaceRecognitionResponse,
  SaveOrgInfoRequest,
  SaveOrgInfoResponse,
  RequireTransformAmountRequest,
  CheckTransformAmountRequest,
  BankSearchResult,
  OcrLicenseResult,
} from '@/types/auth';

// ============================================================
// 个人认证
// ============================================================

export async function getIndividualAuthInfo(): Promise<IndividualAuthInfo> {
  const res = await clientFetch('/x/v1/user/individual_auth/info');
  return res.data;
}

export async function saveIndividualAuth(
  data: Partial<SaveIndividualAuthRequest>
): Promise<SaveIndividualAuthResponse> {
  const res = await clientFetch('/x/v1/user/individual_auth/save', {
    method: 'POST',
    body: data,
  });
  return res.data;
}

export async function getFaceAuthUrl(authId: number): Promise<FaceAuthUrlResponse> {
  const res = await clientFetch('/x/v1/user/individual_auth/face_auth_url', {
    method: 'PUT',
    body: { auth_id: authId },
  });
  return res.data;
}

export async function abandonIndividualAuth(): Promise<void> {
  await clientFetch('/x/v1/user/individual_auth/abandon', { method: 'DELETE' });
}

// ============================================================
// 企业认证
// ============================================================

export async function getOrgAuthInfo(): Promise<OrgAuthInfo> {
  const res = await clientFetch('/x/v1/user/org_auth/info');
  return res.data;
}

export async function requireFaceRecognition(
  data: RequireFaceRecognitionRequest
): Promise<RequireFaceRecognitionResponse> {
  const res = await clientFetch('/x/v1/user/org_auth/require_face_recognition', {
    method: 'POST',
    body: data,
  });
  return res.data;
}

export async function saveOrgInfo(data: Partial<SaveOrgInfoRequest>): Promise<SaveOrgInfoResponse> {
  const res = await clientFetch('/x/v1/user/org_auth/save_org_info', {
    method: 'POST',
    body: data,
  });
  return res.data;
}

export async function requireTransformAmount(
  data: RequireTransformAmountRequest
): Promise<{ auth_id: number; auth_flow_id: string }> {
  const res = await clientFetch('/x/v1/user/org_auth/require_transform_amount', {
    method: 'PUT',
    body: data,
  });
  return res.data;
}

export async function checkTransformAmount(
  data: CheckTransformAmountRequest
): Promise<{ auth_id: number; auth_flow_id: string }> {
  const res = await clientFetch('/x/v1/user/org_auth/check_transform_amount', {
    method: 'PUT',
    body: data,
  });
  return res.data;
}

export async function abandonOrgAuth(): Promise<void> {
  await clientFetch('/x/v1/user/org_auth/abandon', { method: 'DELETE' });
}

// ============================================================
// 辅助
// ============================================================

export async function ocrLicense(base64: string): Promise<OcrLicenseResult> {
  const res = await clientFetch('/x/v1/user/org_auth/ocr_license', {
    method: 'POST',
    body: { license_image: base64 },
  });
  return res.data;
}

export async function searchBank(keyword: string): Promise<BankSearchResult[]> {
  const res = await clientFetch('/x/v1/user/org_auth/search_bank', {
    method: 'POST',
    body: { keyword },
  });
  return res.data.banks;
}
