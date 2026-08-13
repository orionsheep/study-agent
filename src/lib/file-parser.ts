/**
 * Universal File Parser — 覆盖所有主流文件格式
 * 支持：图片 / 音频 / PDF / Word / ZIP / SRT / TXT / CSV / JSON / HTML / 代码文件
 */

export type FileType =
  | 'image' | 'audio' | 'video'
  | 'pdf' | 'word' | 'excel' | 'powerpoint'
  | 'zip' | 'archive'
  | 'srt' | 'text' | 'markdown' | 'csv'
  | 'json' | 'html' | 'code'
  | 'unknown';

// ─────────────────────────────────────────────
// 类型检测
// ─────────────────────────────────────────────
export function detectFileType(filename: string, mimeType = ''): FileType {
  const name = filename.toLowerCase();
  const mime = mimeType.toLowerCase();

  if (mime.startsWith('image/') || /\.(png|jpe?g|gif|webp|bmp|svg|avif|tiff?)$/.test(name)) return 'image';
  if (mime.startsWith('audio/') || /\.(mp3|wav|m4a|ogg|flac|aac|opus)$/.test(name)) return 'audio';
  if (mime.startsWith('video/') || /\.(mp4|mov|avi|mkv|webm|flv)$/.test(name)) return 'video';
  if (mime === 'application/pdf' || name.endsWith('.pdf')) return 'pdf';
  if (/\.(docx?|odt)$/.test(name) || mime.includes('word') || mime.includes('opendocument.text')) return 'word';
  if (/\.(xlsx?|ods|numbers)$/.test(name) || mime.includes('sheet') || mime.includes('excel')) return 'excel';
  if (/\.(pptx?|odp|key)$/.test(name) || mime.includes('presentation') || mime.includes('powerpoint')) return 'powerpoint';
  if (/\.(zip|tar\.?gz?|tgz|rar|7z|bz2)$/.test(name) || mime.includes('zip') || mime.includes('compressed')) return 'zip';
  if (/\.srt$/.test(name)) return 'srt';
  if (/\.md$/.test(name) || mime === 'text/markdown') return 'markdown';
  if (/\.csv$/.test(name) || mime === 'text/csv') return 'csv';
  if (/\.json$/.test(name) || mime === 'application/json') return 'json';
  if (/\.html?$/.test(name) || mime === 'text/html') return 'html';
  if (/\.(ts|tsx|js|jsx|py|go|rs|java|c|cpp|h|cs|rb|php|swift|kt|sh|yml|yaml|toml|xml|sql)$/.test(name)) return 'code';
  if (mime.startsWith('text/') || /\.txt$/.test(name)) return 'text';
  return 'unknown';
}

// ─────────────────────────────────────────────
// 主入口：从 Buffer 提取文本
// ─────────────────────────────────────────────
export async function extractTextFromBuffer(
  buffer: Buffer,
  fileType: FileType,
  filename: string
): Promise<string | null> {
  try {
    switch (fileType) {
      case 'pdf':    return await extractPdf(buffer);
      case 'word':   return await extractWord(buffer);
      case 'zip':    return await extractZip(buffer, filename);
      case 'srt':    return parseSrt(buffer.toString('utf-8'));
      case 'csv':    return formatCsv(buffer.toString('utf-8'));
      case 'json':   return formatJson(buffer.toString('utf-8'));
      case 'html':   return extractHtml(buffer.toString('utf-8'));
      case 'code':
      case 'text':
      case 'markdown': return buffer.toString('utf-8').slice(0, 15000);
      case 'excel':  return `[Excel 文件: ${filename}，请转换为 CSV 后上传以获取最佳解析效果]`;
      case 'powerpoint': return `[PPT 文件: ${filename}，暂不支持直接解析，请导出为 PDF 后上传]`;
      default:       return null;
    }
  } catch (err) {
    console.error(`[extractText] ${filename}:`, err);
    return `[文件解析出错: ${filename} — ${err instanceof Error ? err.message : '未知错误'}]`;
  }
}

// ─────────────────────────────────────────────
// PDF
// ─────────────────────────────────────────────
async function extractPdf(buffer: Buffer): Promise<string> {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const pdfParse = require('pdf-parse') as (b: Buffer) => Promise<{ text: string; numpages: number }>;
  const data = await pdfParse(buffer);
  return `[PDF, ${data.numpages} 页]\n\n${data.text.slice(0, 15000)}`;
}

// ─────────────────────────────────────────────
// Word (.docx)
// ─────────────────────────────────────────────
async function extractWord(buffer: Buffer): Promise<string> {
  const mammoth = await import('mammoth');
  const result = await mammoth.extractRawText({ buffer });
  return result.value.slice(0, 15000);
}

// ─────────────────────────────────────────────
// ZIP — 递归解压，提取所有可读文件
// ─────────────────────────────────────────────
async function extractZip(buffer: Buffer, filename: string): Promise<string> {
  const JSZip = (await import('jszip')).default;
  const zip = await JSZip.loadAsync(buffer);
  const parts: string[] = [`[ZIP 压缩包: ${filename}]`];
  const fileList: string[] = [];

  // 先列出文件树
  zip.forEach((path) => fileList.push(path));
  parts.push(`\n文件列表（${fileList.length} 个）:\n${fileList.slice(0, 60).map(f => '  ' + f).join('\n')}`);

  // 提取文本文件内容（最多 5 个，每个最多 3000 字符）
  let extracted = 0;
  for (const [path, file] of Object.entries(zip.files)) {
    if (file.dir || extracted >= 5) continue;
    const innerType = detectFileType(path);
    if (!['text', 'markdown', 'code', 'json', 'csv', 'srt', 'html'].includes(innerType)) continue;

    try {
      const content = await file.async('string');
      parts.push(`\n\n--- ${path} ---\n${content.slice(0, 3000)}`);
      extracted++;
    } catch { /* skip binary */ }
  }

  return parts.join('').slice(0, 15000);
}

// ─────────────────────────────────────────────
// SRT 字幕 — 去掉时间码，只保留文字
// ─────────────────────────────────────────────
function parseSrt(raw: string): string {
  const lines = raw.split('\n');
  const textLines: string[] = [];
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (/^\d+$/.test(trimmed)) continue; // 序号
    if (/\d{2}:\d{2}:\d{2}[,\.]\d{3}/.test(trimmed)) continue; // 时间码
    textLines.push(trimmed);
  }
  const text = textLines.join(' ');
  return `[SRT 字幕，共 ${textLines.length} 行对白]\n\n${text.slice(0, 15000)}`;
}

// ─────────────────────────────────────────────
// CSV — 格式化为表格描述
// ─────────────────────────────────────────────
function formatCsv(raw: string): string {
  const lines = raw.split('\n').filter(Boolean);
  const header = lines[0] ?? '';
  const rowCount = lines.length - 1;
  const preview = lines.slice(0, 6).join('\n');
  return `[CSV 表格，共 ${rowCount} 行数据]\n列名: ${header}\n\n前 5 行预览:\n${preview}\n\n${raw.slice(0, 10000)}`;
}

// ─────────────────────────────────────────────
// JSON — 格式化
// ─────────────────────────────────────────────
function formatJson(raw: string): string {
  try {
    const parsed = JSON.parse(raw);
    const pretty = JSON.stringify(parsed, null, 2).slice(0, 12000);
    return `[JSON 数据]\n${pretty}`;
  } catch {
    return `[JSON 解析失败，原始内容]\n${raw.slice(0, 8000)}`;
  }
}

// ─────────────────────────────────────────────
// HTML — 提取可读文本
// ─────────────────────────────────────────────
function extractHtml(raw: string): string {
  const { parse } = require('node-html-parser') as typeof import('node-html-parser');
  const root = parse(raw);
  // 移除 script/style
  root.querySelectorAll('script, style').forEach((el) => el.remove());
  const text = root.structuredText.replace(/\s+/g, ' ').trim();
  return `[HTML 页面]\n${text.slice(0, 12000)}`;
}

// ─────────────────────────────────────────────
// 图片分析 (Vision LLM)
// ─────────────────────────────────────────────
export async function analyzeImageWithLLM(
  base64Image: string,
  mimeType: string,
  userPrompt: string
): Promise<string> {
  const apiKey = process.env.SILICONFLOW_API_KEY;
  const baseURL = process.env.SILICONFLOW_BASE_URL ?? 'https://api.deepseek.com/v1';
  if (!apiKey) throw new Error('Missing SILICONFLOW_API_KEY');

  // 优先尝试 Vision 模型，如不可用则 fallback 到纯文本提示
  const visionModels = [
    'Qwen/Qwen2.5-VL-7B-Instruct',
    'OpenGVLab/InternVL2_5-8B',
    'Qwen/Qwen2-VL-7B-Instruct',
  ];

  for (const model of visionModels) {
    try {
      const res = await fetch(`${baseURL}/chat/completions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
          model,
          messages: [{
            role: 'user',
            content: [
              { type: 'image_url', image_url: { url: `data:${mimeType};base64,${base64Image}` } },
              { type: 'text', text: userPrompt || '请详细描述这张图片的内容，提取其中的关键信息、数据、文字和知识点。' },
            ],
          }],
          max_tokens: 2000,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const content = data.choices?.[0]?.message?.content;
        if (content) return content;
      }
    } catch { /* try next model */ }
  }

  // 所有 Vision 模型不可用时：让文本 Agent 处理（用户需补充文字描述）
  return `[图片已上传，但当前 API 暂不支持图片识别]\n用户补充描述：${userPrompt || '（无文字描述）'}\n请根据用户的描述生成相关学习内容。`;
}

// ─────────────────────────────────────────────
// 音频转录 (Whisper)
// ─────────────────────────────────────────────
export async function transcribeAudio(buffer: Buffer, filename: string): Promise<string> {
  const apiKey = process.env.SILICONFLOW_API_KEY;
  const baseURL = process.env.SILICONFLOW_BASE_URL ?? 'https://api.deepseek.com/v1';
  if (!apiKey) throw new Error('Missing SILICONFLOW_API_KEY');

  const formData = new FormData();
  const blob = new Blob([new Uint8Array(buffer)], { type: 'audio/mpeg' });
  formData.append('file', blob, filename);
  formData.append('model', 'FunAudioLLM/SenseVoiceSmall');

  const res = await fetch(`${baseURL}/audio/transcriptions`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}` },
    body: formData,
  });
  if (!res.ok) return `[音频转录失败: ${await res.text()}]`;
  const data = await res.json();
  return `[音频转录]\n${data.text ?? '[转录结果为空]'}`;
}

// ─────────────────────────────────────────────
// 统一入口：文件 → 文本上下文
// ─────────────────────────────────────────────
export async function fileToContext(
  buffer: Buffer,
  filename: string,
  mimeType: string,
  userPrompt?: string
): Promise<{ text: string; fileType: FileType; label: string }> {
  const fileType = detectFileType(filename, mimeType);

  if (fileType === 'image') {
    const base64 = buffer.toString('base64');
    const text = await analyzeImageWithLLM(base64, mimeType || 'image/png', userPrompt ?? '');
    return { text: `[图片分析: ${filename}]\n${text}`, fileType, label: '图片' };
  }

  if (fileType === 'audio' || fileType === 'video') {
    const text = await transcribeAudio(buffer, filename);
    return { text, fileType, label: '音频/视频' };
  }

  const text = await extractTextFromBuffer(buffer, fileType, filename);
  const labelMap: Partial<Record<FileType, string>> = {
    pdf: 'PDF', word: 'Word文档', zip: 'ZIP压缩包', archive: '压缩包', srt: 'SRT字幕',
    csv: 'CSV表格', json: 'JSON数据', html: 'HTML', code: '代码文件',
    text: '文本', markdown: 'Markdown', excel: 'Excel', powerpoint: 'PPT',
    unknown: '文件',
  };
  const label = labelMap[fileType] ?? '文件';

  return {
    text: text ?? `[无法解析文件: ${filename}]`,
    fileType,
    label,
  };
}
