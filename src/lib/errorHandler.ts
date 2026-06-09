import { NextResponse } from 'next/server';
import axios, { AxiosError } from 'axios';

export class AppError extends Error {
  constructor(
    public code: string,
    public statusCode: number,
    message: string,
    public details?: any
  ) {
    super(message);
  }
}

export enum ErrorNo {
  NETWORK_ERROR = 'NETWORK_ERROR', // 网络错误
  INVALID_REQUEST = 'INVALID_REQUEST', // 无效请求
  UNAUTHORIZED = 'UNAUTHORIZED', // 未授权
  FORBIDDEN = 'FORBIDDEN', // 禁止访问
  NOT_FOUND = 'NOT_FOUND', // 资源未找到
  INTERNAL_SERVER_ERROR = 'INTERNAL_SERVER_ERROR', // 服务器内部错误
  UNKNOWN_ERROR = 'UNKNOWN_ERROR', // 未知错误
  PARSE_ERROR = 'PARSE_ERROR', // 解析错误
  TIMEOUT_ERROR = 'TIMEOUT_ERROR', // 请求超时
}

export interface ErrorResponse {
  code: string; // 错误代码，可能来自 ErrorNo
  message: string; // 错误信息
  details?: any; // 可选的错误详情
  status: number; // HTTP 状态码
}

export const errorResponses = {
  INVALID_CLIENT_ID: new AppError('INVALID_CLIENT_ID', 400, 'Invalid client identifier'),
  NETWORK_ERROR: new AppError('NETWORK_ERROR', 503, 'Service unavailable'),
};

export function handleError(error: unknown) {
  if (error instanceof AppError) {
    return NextResponse.json(
      {
        code: error.code,
        message: error.message,
        details: error.details,
      },
      { status: error.statusCode }
    );
  }

  // 未知错误处理
  return NextResponse.json(
    {
      code: 'INTERNAL_ERROR',
      message: 'An unexpected error occurred',
    },
    { status: 500 }
  );
}

export class ErrorNoSmg {
  constructor(
    public code: number,
    public message: string,
    public data?: any,
    public any?: any
  ) {}
}

// 定义错误码
export const errnos = {
  OK: new ErrorNoSmg(0, 'Success'),
  UNSUPPORT_LIKE_TYPE: new ErrorNoSmg(1, 'Unsupported like type'),
  INVALID_API_KEY: new ErrorNoSmg(1001, 'Invalid API key'),
  INVALID_QUERY_MODE: new ErrorNoSmg(1002, 'Invalid query mode'),
  INVALID_MODEL_ID: new ErrorNoSmg(1003, 'Invalid model ID'),
  INVALID_MODEL_VERSION_ID: new ErrorNoSmg(1004, 'Invalid model version ID'),
  INVALID_NAME: new ErrorNoSmg(1005, 'Invalid name'),
  INVALID_VERSION_NAME: new ErrorNoSmg(1006, 'Invalid version name'),
  INVALID_VERSION_FIELD: (field: string) => new ErrorNoSmg(1007, `Invalid version field: ${field}`),
  DUPLICATE_VERSION: new ErrorNoSmg(1008, 'Duplicate version'),
  INVALID_VERSIONS: new ErrorNoSmg(1009, 'Invalid versions'),
  INVALID_TYPE: new ErrorNoSmg(1010, 'Invalid type'),
  INVALID_SIGN: new ErrorNoSmg(1011, 'Invalid sign'),
  INVALID_CLIENT_ID: new ErrorNoSmg(1012, 'Invalid client ID'),
  INVALID_SHARE_ID: new ErrorNoSmg(1013, 'Invalid share ID'),
  INVALID_SHARE_CODE: new ErrorNoSmg(1014, 'Invalid share code'),
  INVALID_SHARE_TYPE: new ErrorNoSmg(1015, 'Invalid share type'),
  INVALID_SHARE_BIZ_ID: new ErrorNoSmg(1016, 'Invalid share business ID'),
  INVALID_DATASET_NAME: new ErrorNoSmg(1017, 'Invalid dataset name'),
  INVALID_DATASET_VERSION: new ErrorNoSmg(1018, 'Invalid dataset version'),
  INVALID_DATASET_ID: new ErrorNoSmg(1019, 'Invalid dataset ID'),
  INVALID_FILENAME: new ErrorNoSmg(1020, 'Invalid filename'),
  INVALID_OBJECT_KEY: new ErrorNoSmg(1021, 'Invalid object key'),
  INVALID_SHA256SUM: new ErrorNoSmg(1022, 'Invalid SHA256 checksum'),
  INVALID_MD5_HASH: new ErrorNoSmg(1023, 'Invalid MD5 hash'),
  INVALID_QUERY_PARAM: new ErrorNoSmg(1024, 'Invalid query parameter'),
  INVALID_SORT: new ErrorNoSmg(1025, 'Invalid sort parameter'),
  INVALID_ANNOTATED: new ErrorNoSmg(1026, 'Invalid annotated parameter'),
  INVALID_KEYWORD: new ErrorNoSmg(1027, 'Invalid keyword'),
  INVALID_MODEL_TYPES: new ErrorNoSmg(1028, 'Invalid model types'),
  INVALID_BASE_MODELS: new ErrorNoSmg(1029, 'Invalid base models'),
  INVALID_SOURCE: new ErrorNoSmg(1030, 'Invalid source'),
  INVALID_PAYLOAD: new ErrorNoSmg(1031, 'Invalid payload'),
  INVALID_RESPONSE: new ErrorNoSmg(1032, 'Invalid response'),
  INVALID_REQUEST: new ErrorNoSmg(1033, 'Invalid request'),
  INVALID_CONFIG: new ErrorNoSmg(1034, 'Invalid configuration'),
  INVALID_ENV: new ErrorNoSmg(1035, 'Invalid environment variable'),
  INVALID_TOKEN: new ErrorNoSmg(1036, 'Invalid token'),
  INVALID_AUTH: new ErrorNoSmg(1037, 'Invalid authentication'),
  INVALID_PERMISSION: new ErrorNoSmg(1038, 'Invalid permission'),
  INVALID_ROLE: new ErrorNoSmg(1039, 'Invalid role'),
  INVALID_USER: new ErrorNoSmg(1040, 'Invalid user'),
  INVALID_EMAIL: new ErrorNoSmg(1041, 'Invalid email'),
  INVALID_PASSWORD: new ErrorNoSmg(1042, 'Invalid password'),
  INVALID_PHONE: new ErrorNoSmg(1043, 'Invalid phone number'),
  INVALID_ADDRESS: new ErrorNoSmg(1044, 'Invalid address'),
  INVALID_COUNTRY: new ErrorNoSmg(1045, 'Invalid country'),
  INVALID_CITY: new ErrorNoSmg(1046, 'Invalid city'),
  INVALID_ZIP: new ErrorNoSmg(1047, 'Invalid ZIP code'),
  INVALID_STATE: new ErrorNoSmg(1048, 'Invalid state'),
  INVALID_DATE: new ErrorNoSmg(1049, 'Invalid date'),
  INVALID_TIME: new ErrorNoSmg(1050, 'Invalid time'),
  INVALID_DATETIME: new ErrorNoSmg(1051, 'Invalid datetime'),
  INVALID_TIMESTAMP: new ErrorNoSmg(1052, 'Invalid timestamp'),
  INVALID_TIMEZONE: new ErrorNoSmg(1053, 'Invalid timezone'),
  INVALID_CURRENCY: new ErrorNoSmg(1054, 'Invalid currency'),
  INVALID_AMOUNT: new ErrorNoSmg(1055, 'Invalid amount'),
  INVALID_PAYMENT_METHOD: new ErrorNoSmg(1056, 'Invalid payment method'),
  INVALID_TRANSACTION: new ErrorNoSmg(1057, 'Invalid transaction'),
  INVALID_ORDER: new ErrorNoSmg(1058, 'Invalid order'),
  INVALID_PRODUCT: new ErrorNoSmg(1059, 'Invalid product'),
  INVALID_SKU: new ErrorNoSmg(1060, 'Invalid SKU'),
  INVALID_CATEGORY: new ErrorNoSmg(1061, 'Invalid category'),
  INVALID_TAG: new ErrorNoSmg(1062, 'Invalid tag'),
  INVALID_BRAND: new ErrorNoSmg(1063, 'Invalid brand'),
  INVALID_IMAGE: new ErrorNoSmg(1064, 'Invalid image'),
  INVALID_VIDEO: new ErrorNoSmg(1065, 'Invalid video'),
  INVALID_AUDIO: new ErrorNoSmg(1066, 'Invalid audio'),
  INVALID_DOCUMENT: new ErrorNoSmg(1067, 'Invalid document'),
  INVALID_FILE: new ErrorNoSmg(1068, 'Invalid file'),
  INVALID_URL: new ErrorNoSmg(1069, 'Invalid URL'),
  INVALID_IP: new ErrorNoSmg(1070, 'Invalid IP address'),
  INVALID_MAC: new ErrorNoSmg(1071, 'Invalid MAC address'),
  INVALID_UUID: new ErrorNoSmg(1072, 'Invalid UUID'),
  INVALID_HASH: new ErrorNoSmg(1073, 'Invalid hash'),
  INVALID_SIGNATURE: new ErrorNoSmg(1074, 'Invalid signature'),
  INVALID_ENCRYPTION: new ErrorNoSmg(1075, 'Invalid encryption'),
  INVALID_DECRYPTION: new ErrorNoSmg(1076, 'Invalid decryption'),
  INVALID_COMPRESSION: new ErrorNoSmg(1077, 'Invalid compression'),
  INVALID_DECOMPRESSION: new ErrorNoSmg(1078, 'Invalid decompression'),
  INVALID_ENCODING: new ErrorNoSmg(1079, 'Invalid encoding'),
  INVALID_DECODING: new ErrorNoSmg(1080, 'Invalid decoding'),
  INVALID_FORMAT: new ErrorNoSmg(1081, 'Invalid format'),
  INVALID_CONTENT: new ErrorNoSmg(1082, 'Invalid content'),
  INVALID_MIME_TYPE: new ErrorNoSmg(1083, 'Invalid MIME type'),
  INVALID_CHARSET: new ErrorNoSmg(1084, 'Invalid charset'),
  INVALID_LOCALE: new ErrorNoSmg(1085, 'Invalid locale'),
  INVALID_LANGUAGE: new ErrorNoSmg(1086, 'Invalid language'),
  INVALID_COUNTRY_CODE: new ErrorNoSmg(1087, 'Invalid country code'),
  INVALID_CURRENCY_CODE: new ErrorNoSmg(1088, 'Invalid currency code'),
  INVALID_TIMEZONE_CODE: new ErrorNoSmg(1089, 'Invalid timezone code'),
  INVALID_REGION: new ErrorNoSmg(1090, 'Invalid region'),
  INVALID_LOCATION: new ErrorNoSmg(1091, 'Invalid location'),
  INVALID_COORDINATES: new ErrorNoSmg(1092, 'Invalid coordinates'),
  INVALID_GEOJSON: new ErrorNoSmg(1093, 'Invalid GeoJSON'),
  INVALID_GEOMETRY: new ErrorNoSmg(1094, 'Invalid geometry'),
  INVALID_TOPOLOGY: new ErrorNoSmg(1095, 'Invalid topology'),
  INVALID_PROJECTION: new ErrorNoSmg(1096, 'Invalid projection'),
  INVALID_CRS: new ErrorNoSmg(1097, 'Invalid CRS'),
  INVALID_SRS: new ErrorNoSmg(1098, 'Invalid SRS'),
  INVALID_EPSG: new ErrorNoSmg(1099, 'Invalid EPSG code'),
  INVALID_WKT: new ErrorNoSmg(1100, 'Invalid WKT'),
  INVALID_WKB: new ErrorNoSmg(1101, 'Invalid WKB'),
  INVALID_GEOHASH: new ErrorNoSmg(1102, 'Invalid geohash'),
  INVALID_GEOTIFF: new ErrorNoSmg(1103, 'Invalid GeoTIFF'),
  INVALID_SHAPEFILE: new ErrorNoSmg(1104, 'Invalid shapefile'),
  INVALID_KML: new ErrorNoSmg(1105, 'Invalid KML'),
  INVALID_KMZ: new ErrorNoSmg(1106, 'Invalid KMZ'),
  INVALID_GPX: new ErrorNoSmg(1107, 'Invalid GPX'),
  INVALID_GML: new ErrorNoSmg(1108, 'Invalid GML'),
  INVALID_SVG: new ErrorNoSmg(1109, 'Invalid SVG'),
  INVALID_PNG: new ErrorNoSmg(1110, 'Invalid PNG'),
  INVALID_JPEG: new ErrorNoSmg(1111, 'Invalid JPEG'),
  INVALID_GIF: new ErrorNoSmg(1112, 'Invalid GIF'),
  INVALID_WEBP: new ErrorNoSmg(1113, 'Invalid WebP'),
  INVALID_BMP: new ErrorNoSmg(1114, 'Invalid BMP'),
  INVALID_TIFF: new ErrorNoSmg(1115, 'Invalid TIFF'),
  INVALID_PDF: new ErrorNoSmg(1116, 'Invalid PDF'),
  INVALID_DOC: new ErrorNoSmg(1117, 'Invalid DOC'),
  INVALID_DOCX: new ErrorNoSmg(1118, 'Invalid DOCX'),
  INVALID_XLS: new ErrorNoSmg(1119, 'Invalid XLS'),
  INVALID_XLSX: new ErrorNoSmg(1120, 'Invalid XLSX'),
  INVALID_PPT: new ErrorNoSmg(1121, 'Invalid PPT'),
  INVALID_PPTX: new ErrorNoSmg(1122, 'Invalid PPTX'),
  INVALID_TXT: new ErrorNoSmg(1123, 'Invalid TXT'),
  INVALID_CSV: new ErrorNoSmg(1124, 'Invalid CSV'),
  INVALID_JSON: new ErrorNoSmg(1125, 'Invalid JSON'),
  INVALID_XML: new ErrorNoSmg(1126, 'Invalid XML'),
  INVALID_YAML: new ErrorNoSmg(1127, 'Invalid YAML'),
  INVALID_TOML: new ErrorNoSmg(1128, 'Invalid TOML'),
  INVALID_INI: new ErrorNoSmg(1129, 'Invalid INI'),
  INVALID_MARKDOWN: new ErrorNoSmg(1130, 'Invalid Markdown'),
};

// 错误处理器
export class ErrorHandler {
  // 处理错误的方法
  handle(error: unknown): ErrorNoSmg {
    if (axios.isAxiosError(error)) {
      interface AxiosErrorResponseData {
        code?: string;
        [key: string]: any;
      }
      const err = error as AxiosError<AxiosErrorResponseData>;
      return new ErrorNoSmg(
        err.response?.status || 500,
        err.response?.data?.code || 'UNKNOWN_ERROR',
        err.response?.data || null,
        err.response?.data?.message || err.message
      );
    } else if (error instanceof Error) {
      return new ErrorNoSmg(500, 'UNKNOWN_ERROR', null, error.message);
    } else {
      return new ErrorNoSmg(500, 'UNKNOWN_ERROR', null, 'An unknown error occurred');
    }
  }
}
