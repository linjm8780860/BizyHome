import { NextRequest, NextResponse } from 'next/server';
import { generateApiMarkdown } from '@/components/pc/modelzoo/detail/apidoc/utils/apiDocUtils';
import { ssrFetch } from '@/lib/ssrFetch';
import type { ModelDetail } from '@/services/modelzooService';

type DocsLang = 'python' | 'javascript' | 'curl';

export const dynamic = 'force-dynamic';

function resolveModelZooEndpoint(segments: string[] | undefined): string | null {
  if (!segments || segments.length === 0) return null;
  const decodedSegments = segments.map(decodeURIComponent);
  const isTraversal = decodedSegments.some(
    segment => segment === '..' || segment === '.' || segment.length === 0
  );
  if (isTraversal) return null;
  return decodedSegments.join('/');
}

function encodeModelZooEndpoint(endpoint: string): string {
  return endpoint
    .split('/')
    .filter(Boolean)
    .map(segment => encodeURIComponent(segment))
    .join('/');
}

function normalizeDocsLang(value: string | null): DocsLang {
  if (value === 'python') return 'python';
  if (value === 'javascript' || value === 'js') return 'javascript';
  if (value === 'curl' || value === 'cURL') return 'curl';
  return 'python';
}

function shouldKeepCodeBlock(lang: string | undefined, currentLang: DocsLang) {
  if (!lang) return true;
  const normalizedLang = lang.toLowerCase();
  if (normalizedLang === 'json') return true;
  if (currentLang === 'python') return normalizedLang === 'python';
  if (currentLang === 'javascript') {
    return ['js', 'javascript', 'ts', 'typescript'].includes(normalizedLang);
  }
  return ['curl', 'bash', 'shell'].includes(normalizedLang);
}

function filterMarkdownByLang(markdown: string, currentLang: DocsLang) {
  const lines = markdown.split('\n');
  const output: string[] = [];
  let insideCodeBlock = false;
  let includeCodeBlock = true;

  lines.forEach(line => {
    const trimmedLine = line.trimStart();
    const fenceMatch = /^```([\w-]+)?\s*$/.exec(trimmedLine);

    if (fenceMatch) {
      if (!insideCodeBlock) {
        insideCodeBlock = true;
        includeCodeBlock = shouldKeepCodeBlock(fenceMatch[1], currentLang);
        if (includeCodeBlock) output.push(line);
        return;
      }

      if (includeCodeBlock) output.push(line);
      insideCodeBlock = false;
      includeCodeBlock = true;
      return;
    }

    if (!insideCodeBlock || includeCodeBlock) {
      output.push(line);
    }
  });

  return output
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

async function getModelDetail(endpoint: string): Promise<ModelDetail | null> {
  const result = await ssrFetch<{ data?: ModelDetail }>(
    `/x/v1/modelzoo/detail/${encodeModelZooEndpoint(endpoint)}`,
    {
      scope: 'modelzoo llm docs',
      fallbackErrorMessage: '获取模型详情失败',
    }
  );

  return result.data?.data || null;
}

export async function GET(request: NextRequest, context: any) {
  const resolvedParams = await context.params;
  const endpoint = resolveModelZooEndpoint(resolvedParams?.endpoint);

  if (!endpoint) {
    return new NextResponse('Not Found', { status: 404 });
  }

  const detail = await getModelDetail(endpoint);
  if (!detail) {
    return new NextResponse('Not Found', { status: 404 });
  }

  const lang = normalizeDocsLang(request.nextUrl.searchParams.get('lang'));
  const markdown = filterMarkdownByLang(generateApiMarkdown(detail), lang);

  return new NextResponse(markdown, {
    status: 200,
    headers: {
      'content-type': 'text/markdown; charset=utf-8',
      'cache-control': 'no-store',
    },
  });
}
