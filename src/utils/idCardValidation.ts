/**
 * 实名认证证件校验工具
 * 大陆身份证遵循 GB 11643-1999 标准；港澳台通行证使用轻量校验
 */

import type { IndividualIDType } from '@/types/auth';
import { isMainlandIdType } from '@/constants/individualIdTypes';

const NON_MAINLAND_CERT_REGEX = /^[A-Za-z0-9]{6,20}$/;

const AREA_CODES: Record<string, string> = {
  '11': '北京',
  '12': '天津',
  '13': '河北',
  '14': '山西',
  '15': '内蒙古',
  '21': '辽宁',
  '22': '吉林',
  '23': '黑龙江',
  '31': '上海',
  '32': '江苏',
  '33': '浙江',
  '34': '安徽',
  '35': '福建',
  '36': '江西',
  '37': '山东',
  '41': '河南',
  '42': '湖北',
  '43': '湖南',
  '44': '广东',
  '45': '广西',
  '46': '海南',
  '50': '重庆',
  '51': '四川',
  '52': '贵州',
  '53': '云南',
  '54': '西藏',
  '61': '陕西',
  '62': '甘肃',
  '63': '青海',
  '64': '宁夏',
  '65': '新疆',
  '71': '台湾',
  '81': '香港',
  '82': '澳门',
  '91': '国外',
};

/**
 * 校验 18 位身份证号
 * @param id 身份证号
 * @returns { isValid: boolean; message?: string }
 */
export function validateIdCard(id: string): { isValid: boolean; message?: string } {
  // 1. 基础格式校验 (18位，前17位数字，末位数字或X)
  const regex =
    /^[1-9]\d{5}(18|19|20)\d{2}((0[1-9])|(1[0-2]))(([0-2][1-9])|10|20|30|31)\d{3}[0-9Xx]$/;
  if (!regex.test(id)) {
    return { isValid: false, message: '身份证号格式不正确' };
  }

  // 2. 校验地区码
  const provinceCode = id.substring(0, 2);
  if (!AREA_CODES[provinceCode]) {
    return { isValid: false, message: '身份证地区编码不合法' };
  }

  // 3. 校验出生日期
  const birthStr = id.substring(6, 14);
  const year = parseInt(birthStr.substring(0, 4), 10);
  const month = parseInt(birthStr.substring(4, 6), 10);
  const day = parseInt(birthStr.substring(6, 8), 10);
  const birthDate = new Date(year, month - 1, day);

  // 检查日期是否合法（例如避免 2月30日）
  if (
    birthDate.getFullYear() !== year ||
    birthDate.getMonth() + 1 !== month ||
    birthDate.getDate() !== day
  ) {
    return { isValid: false, message: '身份证出生日期不合法' };
  }

  // 不能是未来的日期
  if (birthDate > new Date()) {
    return { isValid: false, message: '身份证出生日期不能晚于当前时间' };
  }

  // 4. 校验和验证 (ISO 7064:1983.MOD 11-2)
  const idArray = id.split('');
  const weights = [7, 9, 10, 5, 8, 4, 2, 1, 6, 3, 7, 9, 10, 5, 8, 4, 2];
  const checkDigits = ['1', '0', 'X', '9', '8', '7', '6', '5', '4', '3', '2'];

  let sum = 0;
  for (let i = 0; i < 17; i++) {
    sum += parseInt(idArray[i], 10) * weights[i];
  }

  const checkDigit = checkDigits[sum % 11];
  if (checkDigit !== idArray[17].toUpperCase()) {
    return { isValid: false, message: '身份证校验码不正确' };
  }

  return { isValid: true };
}

/**
 * 根据证件类型校验证件号码
 * - 大陆身份证：严格按 GB 11643 校验
 * - 港澳台通行证：轻量校验（6-20 位字母数字），由后端做最终校验
 */
export function validateCertNumber(
  value: string,
  type: IndividualIDType
): { isValid: boolean; message?: string } {
  if (!value) {
    return { isValid: false, message: '请输入证件号码' };
  }
  if (isMainlandIdType(type)) {
    return validateIdCard(value);
  }
  if (!NON_MAINLAND_CERT_REGEX.test(value)) {
    return {
      isValid: false,
      message: '证件号码格式不正确，请输入 6-20 位字母或数字',
    };
  }
  return { isValid: true };
}
