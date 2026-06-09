import { ModelDetail, TrdApiInputParam } from '@/services/modelzooService';

const CUSTOM_TEXT_FIELD_TYPE = 'customtext';

export const API_DOC_ENUM_JSON_START = '\u27e8bz_enum_json\u27e9';
export const API_DOC_ENUM_JSON_END = '\u27e8/bz_enum_json\u27e9';

function escapeMarkdownTableCell(text: string): string {
  return text.replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
}

function formatFileSizeByte(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return String(n);
  if (n >= 1048576) return `${(n / 1048576).toFixed(1)} MB（${n} byte）`;
  if (n >= 1024) return `${Math.round(n / 1024)} KB（${n} byte）`;
  return `${n} byte`;
}

function buildRangeHintLines(opts: Record<string, unknown>): string[] {
  const lines: string[] = [];
  const hasMin = opts.min !== undefined && opts.min !== null && opts.min !== '';
  const hasMax = opts.max !== undefined && opts.max !== null && opts.max !== '';
  if (hasMin && hasMax) {
    lines.push(`取值范围：${opts.min} ~ ${opts.max}`);
  } else {
    if (hasMin) lines.push(`最小值：${opts.min}`);
    if (hasMax) lines.push(`最大值：${opts.max}`);
  }
  return lines.map(escapeMarkdownTableCell);
}

function buildUploadHintLines(opts: Record<string, unknown>): string[] {
  const lines: string[] = [];
  const exts = opts.supported_exts;
  if (Array.isArray(exts) && exts.length > 0) {
    lines.push(`支持格式：${exts.map(String).join('、')}`);
  }
  const maxSize = opts.supported_max_file_size;
  if (typeof maxSize === 'number' && maxSize > 0) {
    lines.push(`单文件大小上限：${formatFileSizeByte(maxSize)}`);
  }
  if (opts.supported_min_width != null && opts.supported_min_width !== '') {
    lines.push(`图片最小幅宽：${opts.supported_min_width}px`);
  }
  if (opts.supported_max_width != null && opts.supported_max_width !== '') {
    lines.push(`图片最大幅宽：${opts.supported_max_width}px`);
  }
  if (opts.supported_min_height != null && opts.supported_min_height !== '') {
    lines.push(`图片最小高度：${opts.supported_min_height}px`);
  }
  if (opts.supported_max_height != null && opts.supported_max_height !== '') {
    lines.push(`图片最大高度：${opts.supported_max_height}px`);
  }
  if (opts.supported_max_pixel_num != null && opts.supported_max_pixel_num !== '') {
    lines.push(`图片最大总像素：${opts.supported_max_pixel_num}`);
  }
  if (opts.supported_min_duration != null && opts.supported_min_duration !== '') {
    lines.push(`视频最小时长：${opts.supported_min_duration}（单位与配置一致，一般为秒）`);
  }
  if (opts.supported_max_duration != null && opts.supported_max_duration !== '') {
    lines.push(`视频最大时长：${opts.supported_max_duration}（单位与配置一致，一般为秒）`);
  }
  if (opts.supported_min_pic_ratio != null && String(opts.supported_min_pic_ratio).trim() !== '') {
    lines.push(`图片最小宽高比：${String(opts.supported_min_pic_ratio).trim()}`);
  }
  if (opts.supported_max_pic_ratio != null && String(opts.supported_max_pic_ratio).trim() !== '') {
    lines.push(`图片最大宽高比：${String(opts.supported_max_pic_ratio).trim()}`);
  }
  const minUp = opts.supported_min_upload_num ?? opts.min_upload_num;
  const maxUp = opts.supported_max_upload_num ?? opts.max_upload_num;
  if (minUp != null && minUp !== '') {
    lines.push(`最少上传数量：${minUp}`);
  }
  if (maxUp != null && maxUp !== '') {
    lines.push(`最多上传数量：${maxUp}`);
  }
  return lines.map(escapeMarkdownTableCell);
}

function buildInputParamDescription(p: TrdApiInputParam): string {
  const labelRaw = p.field_tooltip || p.field_label || '';
  const label = labelRaw ? escapeMarkdownTableCell(labelRaw) : '';
  const opts = (p.field_options || {}) as Record<string, unknown>;
  const rawValues = opts.values;
  const enumValues = Array.isArray(rawValues)
    ? rawValues.map(v => String(v)).filter(s => s.length > 0)
    : [];

  const pieces: string[] = [];

  if (enumValues.length > 0) {
    pieces.push(`${API_DOC_ENUM_JSON_START}${JSON.stringify(enumValues)}${API_DOC_ENUM_JSON_END}`);
  } else if (p.field_type === CUSTOM_TEXT_FIELD_TYPE) {
    const maxLen = opts.max_length;
    if (maxLen != null && maxLen !== '') {
      pieces.push(escapeMarkdownTableCell(`文本长度限制：1 - ${maxLen}`));
    }
  } else if (p.field_type === 'slider' || p.field_type === 'slides') {
    pieces.push(...buildRangeHintLines(opts));
    if (opts.step != null && opts.step !== '' && Number(opts.step) !== 1) {
      pieces.push(escapeMarkdownTableCell(`步进：${opts.step}`));
    }
  } else if (p.field_type === 'number') {
    pieces.push(...buildRangeHintLines(opts));
    if (opts.step != null && opts.step !== '' && Number(opts.step) !== 1) {
      pieces.push(escapeMarkdownTableCell(`步进：${opts.step}`));
    }
  } else if (p.field_type === 'seed') {
    pieces.push(...buildRangeHintLines(opts));
  } else {
    const isMediaField =
      p.field_type === 'images' || p.field_type === 'videos' || p.field_type === 'audios';
    const hasUploadOpts =
      Array.isArray(opts.supported_exts) ||
      (typeof opts.supported_max_file_size === 'number' && opts.supported_max_file_size > 0) ||
      opts.supported_min_upload_num != null ||
      opts.supported_max_upload_num != null ||
      opts.min_upload_num != null ||
      opts.max_upload_num != null ||
      opts.supported_min_width != null ||
      opts.supported_max_width != null ||
      opts.supported_min_height != null ||
      opts.supported_max_height != null ||
      opts.supported_max_pixel_num != null ||
      opts.supported_min_duration != null ||
      opts.supported_max_duration != null ||
      opts.supported_min_pic_ratio != null ||
      opts.supported_max_pic_ratio != null;

    if (isMediaField || (p.variable_type === 'array' && hasUploadOpts)) {
      pieces.push(...buildUploadHintLines(opts));
    }
  }

  if (
    !p.required &&
    p.auto_fill_on_missing &&
    p.auto_fill_value !== undefined &&
    p.auto_fill_value !== null &&
    p.auto_fill_value !== ''
  ) {
    const fillText = escapeMarkdownTableCell(`缺失时将自动填充默认值：${p.auto_fill_value}`);
    pieces.push(fillText);
  }

  if (label) {
    pieces.push(label);
  }

  return pieces.join('<br/>');
}

function buildQueryOutputsFromExample(
  example: Record<string, string[]> | undefined
): Record<string, string[]> {
  if (!example || typeof example !== 'object') {
    return {};
  }

  const out: Record<string, string[]> = {};

  const toCanonical = (key: string): 'texts' | 'images' | 'videos' | 'audios' | null => {
    const lk = key.toLowerCase();
    if (lk === 'texts' || lk === 'text') return 'texts';
    if (lk === 'images' || lk === 'image') return 'images';
    if (lk === 'videos' || lk === 'video') return 'videos';
    if (lk === 'audios' || lk === 'audio') return 'audios';
    return null;
  };

  for (const [rawKey, val] of Object.entries(example)) {
    if (!Array.isArray(val)) continue;
    const canon = toCanonical(rawKey);
    if (!canon) continue;
    const mapped = val.map(x => String(x));
    out[canon] = out[canon] ? [...out[canon], ...mapped] : [...mapped];
  }

  return out;
}

/** 文档内 JSON 示例用的 request_id，与真实任务单号格式一致 */
const API_DOC_EXAMPLE_REQUEST_ID = '4569bb94-1d30-417a-a987-9715de1e2633';

const SUBMIT_ASYNC_RESPONSE_FIELDS_TABLE = `| 参数名 | 类型 | 说明 |
| :--- | :--- | :--- |
| request_id | string | 请求ID，用于后续查询任务状态。 |`;

/** 二、4 与 三、3【响应字段说明】小节引导句（格式与【请求参数说明】一致） */
const RESPONSE_FIELDS_SECTION_INTRO =
  '您可以阅读下方的【**响应字段说明**】，了解各字段含义与取值说明。';

/** 响应示例处指向对应【响应字段说明】小节的交叉引用 */
const responseExampleCrossRef = (subsectionNo: '3' | '4') =>
  `如果您收到了其他的信息反馈，可以结合下文【**${subsectionNo}. 响应字段说明**】进一步了解详情。`;

const ASYNC_SUBMIT_RESPONSE_EXAMPLE_CROSSREF = responseExampleCrossRef('4');
const QUERY_TASK_RESPONSE_EXAMPLE_CROSSREF = responseExampleCrossRef('3');

const QUERY_RESPONSE_FIELDS_TABLE_HEAD = `| 参数名 | 类型 | 说明 |
| :--- | :--- | :--- |
| request_id | string | 请求ID，用于后续查询任务状态。 |
| status | string | 任务状态，可能的值为：Pending（排队中）、Running（运行中）、Saving（转存中）、Success（完成）、Failed（失败）。 |
| message | string | 任务状态为 Failed 时，错误的具体信息。 |
| executed_at | string | 任务开始运行的时间。 |
| ended_at | string | 当任务成功或失败时，任务结束的时间。 |
| outputs | array | 生成结果（非“完成”状态时，为null或[]）。 |`;

const OUTPUT_SUBFIELD_DESC: Record<'texts' | 'images' | 'videos' | 'audios', string> = {
  texts: '文本类输出结果',
  images: '图片类输出结果，URL 实际上是文件的下载链接（CDN 地址）',
  videos: '视频类输出结果，URL 实际上是文件的下载链接（CDN 地址）',
  audios: '音频类输出结果，URL 实际上是文件的下载链接（CDN 地址）',
};

function buildQueryResponseOutputsFieldRows(exampleOut: Record<string, string[]>): string {
  const order: Array<'texts' | 'images' | 'videos' | 'audios'> = [
    'texts',
    'images',
    'videos',
    'audios',
  ];
  const lines = order
    .filter(k => Object.prototype.hasOwnProperty.call(exampleOut, k))
    .map(k => `| outputs.${k} | array | ${OUTPUT_SUBFIELD_DESC[k]}。 |`);
  return lines.join('\n');
}

/** combo：文档示例取枚举第一项 */
function getFirstComboOptionValue(p: TrdApiInputParam): string | null {
  if (p.field_type !== 'combo') return null;
  const opts = (p.field_options || {}) as Record<string, unknown>;
  const rawValues = opts.values;
  if (!Array.isArray(rawValues) || rawValues.length === 0) return null;
  const first = rawValues[0];
  if (first === null || first === undefined) return null;
  const s = String(first);
  return s.length > 0 ? s : null;
}

/** API 文档请求体示例：缺失或非 string 的空串时，按 variable_type 给出合法 JSON 占位 */
function defaultExampleValueForVariableType(variableType: string): unknown {
  const t = String(variableType || 'string').toLowerCase();
  switch (t) {
    case 'array':
      return [];
    case 'boolean':
      return false;
    case 'number':
    case 'integer':
    case 'int':
    case 'float':
    case 'double':
      return 0;
    case 'object':
      return {};
    case 'string':
    default:
      return '';
  }
}

function resolveRequestBodyExampleValue(p: TrdApiInputParam): unknown {
  const firstCombo = getFirstComboOptionValue(p);
  const raw = p.field_value;
  const t = String(p.variable_type || 'string').toLowerCase();

  if (firstCombo != null && (raw === null || raw === undefined || raw === '')) {
    return firstCombo;
  }

  if (raw !== null && raw !== undefined) {
    if (t !== 'string' && raw === '') {
      return defaultExampleValueForVariableType(p.variable_type);
    }
    return raw;
  }
  return defaultExampleValueForVariableType(p.variable_type);
}

export function generateApiMarkdown(detail: ModelDetail): string {
  const { endpoint, input_params, outputs_example } = detail;

  const requestBody: Record<string, any> = {};
  input_params?.forEach(p => {
    requestBody[p.variable_name] = resolveRequestBodyExampleValue(p);
  });

  const requestBodyJsonForJs = JSON.stringify(requestBody, null, 2)
    .split('\n')
    .map((line, i) => (i === 0 ? line : `  ${line}`))
    .join('\n');

  const queryOutputsExample = buildQueryOutputsFromExample(outputs_example);
  const outputChildRows = buildQueryResponseOutputsFieldRows(queryOutputsExample);
  const queryResponseFieldsMd = outputChildRows
    ? `${QUERY_RESPONSE_FIELDS_TABLE_HEAD}\n${outputChildRows}`
    : QUERY_RESPONSE_FIELDS_TABLE_HEAD;

  const queryOutputsJsonInDoc = JSON.stringify(queryOutputsExample, null, 2)
    .split('\n')
    .map((line, i) => (i === 0 ? line : `  ${line}`))
    .join('\n');

  const apiBase = process.env.NEXT_PUBLIC_API_URL ?? 'https://api.bizyair.cn';

  return `
## 一. 开始使用

欢迎使用 Bizyair API，基于这份说明，您可以轻松调用 Bizyair 标准模型API。

### 1. 注册用户

请登陆或注册您的bizyair账号，并确保拥有一定的金币，以免运行扣费失败。

请注意，**标准模型API只能使用金币。**

### 2. 获取您的 API Key

每位用户都拥有Bizyair所提供的一个独特的 48 位 **API Key**，

您可以将光标移动至右上角用户头像处，点击【API密钥】获取您的专属密钥，

**请妥善保存您的 API Key**，它将参与接下来的每一步操作。

## 二. 提交请求

您现在可以提交 API 请求了。

### 1. 请求示例

请您复制代码块中的代码，

并将 \`\${BIZYAIR_API_KEY}\` **替换为您自己的** **API Key** 后运行。

在这之前，您可以对代码块中的参数部分进行调整，以精准生成您所需要的内容。

注意：参数设置的格式与要求，请严格参考 **【2. 请求参数说明】**。

\`\`\`python
import requests

url = "${apiBase}/x/v1/modelzoo/tasks/openapi/${endpoint}"
headers = {
    "Content-Type": "application/json",
    "Authorization": "Bearer \${BIZYAIR_API_KEY}"
}
payload = ${JSON.stringify(requestBody, null, 2)}

response = requests.post(url, json=payload, headers=headers)
response.raise_for_status()
print(response.json())
\`\`\`

\`\`\`javascript
async function submitTask() {
  const url = '${apiBase}/x/v1/modelzoo/tasks/openapi/${endpoint}';
  const payload = ${requestBodyJsonForJs};

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer \${BIZYAIR_API_KEY}'
      },
      body: JSON.stringify(payload)
    });

    const result = await response.json();
    console.log('Success:', result);
  } catch (error) {
    console.error('Error:', error);
  }
}

submitTask();
\`\`\`

\`\`\`curl
curl --location --request POST '${apiBase}/x/v1/modelzoo/tasks/openapi/${endpoint}' \\
  --header "Content-Type: application/json" \\
  --header "Authorization: Bearer \${BIZYAIR_API_KEY}" \\
  --data-binary @- <<'BZ_API_DOC_JSON'
${JSON.stringify(requestBody, null, 2)}
BZ_API_DOC_JSON
\`\`\`

如果您在提交时为请求添加了header "X-Bizyair-Task-WebHook-Url": \`https://your-website/webhook\`，那么此任务将采用异步回调模式。当任务结束时，BizyAir 会主动向您的 URL 发送 POST 请求，给出任务结果。例如：

\`\`\`python
import requests

url = "${apiBase}/x/v1/modelzoo/tasks/openapi/${endpoint}"
headers = {
    "Content-Type": "application/json",
    "Authorization": "Bearer \${BIZYAIR_API_KEY}",
    "X-Bizyair-Task-WebHook-Url": "\${YOUR_WEBHOOK_URL}",
    "X-Bizyair-Task-Authorization": "\${YOUR_WEBHOOK_AUTHORIZATION}",
    "X-Bizyair-Task-Test": "\${YOUR_WEBHOOK_REQUIRED_HEADER}"
}
payload = ${JSON.stringify(requestBody, null, 2)}

response = requests.post(url, json=payload, headers=headers)
response.raise_for_status()
print(response.json())
\`\`\`

\`\`\`javascript
async function submitTask() {
  const url = '${apiBase}/x/v1/modelzoo/tasks/openapi/${endpoint}';
  const payload = ${requestBodyJsonForJs};

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer \${BIZYAIR_API_KEY}',
        'X-Bizyair-Task-WebHook-Url': '\${YOUR_WEBHOOK_URL}',
        'X-Bizyair-Task-Authorization': '\${YOUR_WEBHOOK_AUTHORIZATION}',
        'X-Bizyair-Task-Test': '\${YOUR_WEBHOOK_REQUIRED_HEADER}'
      },
      body: JSON.stringify(payload)
    });

    const result = await response.json();
    console.log('Success:', result);
  } catch (error) {
    console.error('Error:', error);
  }
}

submitTask();
\`\`\`

\`\`\`curl
curl --location --request POST '${apiBase}/x/v1/modelzoo/tasks/openapi/${endpoint}' \\
  --header "Content-Type: application/json" \\
  --header "Authorization: Bearer \${BIZYAIR_API_KEY}" \\
  --header "X-Bizyair-Task-WebHook-Url: \${YOUR_WEBHOOK_URL}" \\
  --header "X-Bizyair-Task-Authorization: \${YOUR_WEBHOOK_AUTHORIZATION}" \\
  --header "X-Bizyair-Task-Test: \${YOUR_WEBHOOK_REQUIRED_HEADER}" \\
  --data-binary @- <<'BZ_API_DOC_JSON'
${JSON.stringify(requestBody, null, 2)}
BZ_API_DOC_JSON
\`\`\`

异步回调模式下，请求体的参数与同步模式没有区别。需要注意的是请求头：

| 参数名 | 类型 | 必填 | 说明 |
| :--- | :--- | :--- | :--- |
| X-Bizyair-Task-WebHook-Url | string | 是 | 为任务结束后的回调接口地址，如果不设置则采用同步模式，需要https或http，接口应为POST请求。若回调地址在海外，BizyAir 不保证回调成功，请悉知。 |
| X-Bizyair-Task-Authorization | string | 否 | 如回调接口带有授权，请将授权凭据写在这里，回调时会附带在请求头中，如：Authorization：\${YOUR_WEBHOOK_AUTHORIZATION}。 |
| X-Bizyair-Task-\${HEADER_NAME} | string | 否 | 所有以X-Bizyair-Task-开头的请求头，会在回调时原样不动包含在请求头中 |

### 2. 请求参数说明

您可以阅读以下的【**请求参数说明**】，进一步完善您提交的请求。这会使您最终的运行成功更加准确，但请严格遵守参数内容要求，以免运行失败。

| 参数名 | 类型 | 必填 | 说明 |
| :--- | :--- | :--- | :--- |
${
  input_params
    ?.map(
      p =>
        `| ${p.variable_name} | ${p.variable_type || 'String'} | ${p.required ? '是' : '否'} | ${buildInputParamDescription(p)} |`
    )
    .join('\n') || '| - | - | - | - |'
}

> 为保护您的业务敏感信息（如 prompt 设计等），我们支持对 API 调用记录中的指定字段进行脱敏处理。脱敏后的字段在查询调用记录时将显示为 \`[调用方要求隐藏]\`，但不影响实际请求的执行和计费准确性。
>
> **使用方法**：在请求头中携带 \`X-BizyAir-Log-Mask-Fields\`，指定需要脱敏的字段，多个字段用英文逗号分隔。
>
> \`\`\`http
> Content-Type: application/json
> Authorization: Bearer \${BIZYAIR_API_KEY}
> X-BizyAir-Log-Mask-Fields: prompt, image_urls
> \`\`\`

### 3. 响应示例

在成功提交请求后，您会收到类似的信息反馈。

这是一个**异步任务提交的成功回执**，作用是告诉你：“请求已接收，任务正在排队执行中”。

${ASYNC_SUBMIT_RESPONSE_EXAMPLE_CROSSREF}

\`\`\`json
{
  "request_id": "${API_DOC_EXAMPLE_REQUEST_ID}"
}
\`\`\`

### 4. 响应字段说明

${RESPONSE_FIELDS_SECTION_INTRO}

${SUBMIT_ASYNC_RESPONSE_FIELDS_TABLE}

## 三. 查询结果

在这个阶段，您可以通过刚才产生的**任务单号（request_id）**，去主动查询任务是否完成，以及获取最终结果。

### 1. 请求示例

请您分别将下方的 \`\${BIZYAIR_API_KEY}\`、\`\${REQUEST_ID}\`，

更换成您的 **API Key** 以及您的**任务单号（request_id）**，

这样可以为您提供任务最新状态，包括是否成功以及结果资源地址。

\`\`\`python
import requests

url = f"${apiBase}/x/v1/modelzoo/tasks/openapi/\${REQUEST_ID}"
headers = {
    "Authorization": "Bearer \${BIZYAIR_API_KEY}"
}

response = requests.get(url, headers=headers)
response.raise_for_status()
print(response.json())
\`\`\`

\`\`\`javascript
async function queryTaskStatus(requestId) {
  const url = \`${apiBase}/x/v1/modelzoo/tasks/openapi/\${requestId}\`;

  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Authorization': 'Bearer \${BIZYAIR_API_KEY}'
      }
    });

    const result = await response.json();
    console.log('Task Status:', result);
  } catch (error) {
    console.error('Error:', error);
  }
}

queryTaskStatus('\${REQUEST_ID}');
\`\`\`

\`\`\`curl
curl --location --request GET '${apiBase}/x/v1/modelzoo/tasks/openapi/\${REQUEST_ID}' \\
  --header "Authorization: Bearer \${BIZYAIR_API_KEY}"
\`\`\`

### 2. 响应示例

这是一个通过调用 **BizyAir 查询接口**，在任务生成完成、成功生成内容之后，服务器最终返回的结果回执。

也是整个 AI 生图流程的【**最终结果**】。通过浏览这段信息，您可以了解到上述所有操作的最终结果。

${QUERY_TASK_RESPONSE_EXAMPLE_CROSSREF}

\`\`\`json
{
  "request_id": "${API_DOC_EXAMPLE_REQUEST_ID}",
  "status": "Success",
  "message": null,
  "executed_at": "2026-04-15 13:32:32",
  "ended_at": "2026-04-15 13:42:32",
  "outputs": ${queryOutputsJsonInDoc}
}
\`\`\`

### 3. 响应字段说明

${RESPONSE_FIELDS_SECTION_INTRO}

${queryResponseFieldsMd}

### 4. Webhook 回调说明

如果您在创建任务时通过\`X-BizyAir-Webhook-URL\`请求头指定了 Webhook 回调地址，BizyAir 会在任务结束后，向该地址发送回调通知。

当任务成功时：

\`\`\`json
{
  "request_id": "6b88a97e-76e8-480a-bae7-a6f7f37b4e97",
  "status": "Success",
  "created_at": "2026-05-22 17:14:07",
  "executed_at": "2026-05-22 17:14:07",
  "ended_at": "2026-05-22 17:14:44",
  "outputs": ${queryOutputsJsonInDoc},
  "cost_times": {
    "total_cost_time": 36815,
    "inference_duration": 36090
  }
}
\`\`\`

当任务失败时：

\`\`\`json
{
  "request_id": "ee8f5246-77ff-4df7-af62-7c55f311bcb2",
  "status": "Failed",
  "message": "Third-party api response error. No image generated.",
  "created_at": "2026-05-25 13:13:04",
  "executed_at": "2026-05-25 13:13:04",
  "ended_at": "2026-05-25 13:13:06",
  "outputs": {
    "texts": [
      "对不起，我不能提供生成此类内容的图像。"
    ]
  },
  "cost_times": {
    "total_cost_time": 1930
  }
}
\`\`\`

您可以阅读上方的【**响应字段说明**】，了解各字段含义与取值说明。

## 四. 文件上传

这项操作用于资源上传，支持上传图片、音频、视频等资源至 BizyAir 服务器。

上传后的文件将可以作为输入资源使用到您运行的任务当中。

### 1. 获取上传凭证与参数
调用获取上传凭证接口，服务端会返回本次上传所需的 OSS 信息与临时 STS 凭证。

\`\`\`python
import requests

url = "${apiBase}/x/v1/upload/token"
params = {
    "file_name": "example.webp",
    "file_type": "inputs"
}
headers = {
    "Authorization": "Bearer \${BIZYAIR_API_KEY}"
}

response = requests.get(url, params=params, headers=headers)
response.raise_for_status()
print(response.json())
\`\`\`

\`\`\`javascript
async function getUploadToken() {
  const params = new URLSearchParams({
    file_name: 'example.webp',
    file_type: 'inputs'
  });
  const url = \`${apiBase}/x/v1/upload/token?\${params}\`;

  try {
    const response = await fetch(url, {
      headers: {
        'Authorization': 'Bearer \${BIZYAIR_API_KEY}'
      }
    });
    const result = await response.json();
    console.log('Upload Token:', result);
  } catch (error) {
    console.error('Error:', error);
  }
}

getUploadToken();
\`\`\`

\`\`\`curl
curl -G \\
  -H "Authorization: Bearer \${BIZYAIR_API_KEY}" \\
  --data-urlencode "file_name=example.webp" \\
  --data-urlencode "file_type=inputs" \\
  ${apiBase}/x/v1/upload/token
\`\`\`

### 2. 使用 阿里云 OSS 简单上传

使用上一步返回的 \`endpoint\`、\`bucket\`、\`region\`、\`object_key\` 与 STS 凭证将本地文件上传到 OSS。更详细信息参考：[阿里云 OSS 简单上传](https://help.aliyun.com/zh/oss/user-guide/simple-upload)、[BizyAir 上传教程](https://docs.bizyair.cn/api/upload-tutorial.html#oss)。

\`\`\`python
import os
import alibabacloud_oss_v2 as oss

def upload_to_oss(region, endpoint, bucket, object_key, file_path, access_key_id, access_key_secret, security_token):
    os.environ["ALIBABA_CLOUD_ACCESS_KEY_ID"] = access_key_id
    os.environ["ALIBABA_CLOUD_ACCESS_KEY_SECRET"] = access_key_secret
    os.environ["ALIBABA_CLOUD_SECURITY_TOKEN"] = security_token

    cfg = oss.config.load_default()
    cfg.credentials_provider = oss.credentials.EnvironmentVariableCredentialsProvider()
    cfg.region = region[4:] if region.startswith("oss-") else region
    cfg.endpoint = endpoint

    client = oss.Client(cfg)
    return client.put_object_from_file(
        oss.PutObjectRequest(bucket=bucket, key=object_key),
        file_path,
    )
\`\`\`

\`\`\`javascript
const OSS = require('ali-oss');

async function uploadToOSS(region, bucket, accessKeyId, accessKeySecret, securityToken, objectKey, filePath) {
  const client = new OSS({
    region: region,
    accessKeyId: accessKeyId,
    accessKeySecret: accessKeySecret,
    stsToken: securityToken,
    bucket: bucket
  });
  return await client.put(objectKey, filePath);
}
\`\`\`

注意：

- 有些 SDK 需要去掉 \`region\` 的 \`oss-\` 前缀，如 \`oss-cn-shanghai\` → \`cn-shanghai\`。
- 建议同时设置 \`region\` 与 \`endpoint\`，以返回的 \`endpoint\` 为准。

### 3. 提交输入资源
当 OSS 上传成功后，提交本次输入资源，便于后续任务直接引用。

\`\`\`python
import requests

url = "${apiBase}/x/v1/input_resource/commit"
payload = {
    "name": "example.webp",
    "object_key": "inputs/20250911/abc123.webp"
}
headers = {
    "Authorization": "Bearer \${BIZYAIR_API_KEY}",
    "Content-Type": "application/json"
}

response = requests.post(url, json=payload, headers=headers)
response.raise_for_status()
print(response.json())
\`\`\`

\`\`\`javascript
async function commitResource() {
  const url = '${apiBase}/x/v1/input_resource/commit';
  const payload = {
    name: 'example.webp',
    object_key: 'inputs/20250911/abc123.webp'
  };

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer \${BIZYAIR_API_KEY}'
      },
      body: JSON.stringify(payload)
    });
    const result = await response.json();
    console.log('Commit Result:', result);
  } catch (error) {
    console.error('Error:', error);
  }
}

commitResource();
\`\`\`

\`\`\`curl
curl -X POST \\
  -H "Authorization: Bearer \${BIZYAIR_API_KEY}" \\
  -H "Content-Type: application/json" \\
  -d '{"name":"example.webp","object_key":"inputs/20250911/abc123.webp"}' \\
  ${apiBase}/x/v1/input_resource/commit
\`\`\`

### 4. 查询 inputs 列表（可选）

这项操作可以查询您的查询 inputs 列表，

您可以这样校验上传的内容。

\`\`\`python
import requests

url = "${apiBase}/x/v1/input_resource"
params = {
    "current": 1,
    "page_size": 20
}
headers = {
    "Authorization": "Bearer \${BIZYAIR_API_KEY}"
}

response = requests.get(url, params=params, headers=headers)
response.raise_for_status()
print(response.json())
\`\`\`

\`\`\`javascript
async function listInputs() {
  const params = new URLSearchParams({ current: '1', page_size: '20' });
  const url = \`${apiBase}/x/v1/input_resource?\${params}\`;

  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Authorization': 'Bearer \${BIZYAIR_API_KEY}'
      }
    });
    const result = await response.json();
    console.log('Inputs List:', result);
  } catch (error) {
    console.error('Error:', error);
  }
}

listInputs();
\`\`\`

\`\`\`curl
curl -G \\
  -H "Authorization: Bearer \${BIZYAIR_API_KEY}" \\
  --data-urlencode "current=1" \\
  --data-urlencode "page_size=20" \\
  ${apiBase}/x/v1/input_resource
\`\`\`
`;
}
