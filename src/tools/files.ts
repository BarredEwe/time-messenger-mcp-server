import { z } from 'zod';
import type { TimeClient } from '../client/time-client.js';
import { formatFile } from './attachments.js';

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const params = z.object({
  file_id: z.string().regex(/^[a-zA-Z0-9_-]+$/),
  metadata_only: z.boolean().default(false),
});

export const readFileTool = {
  name: 'read_file',
  description: 'Read one Time attachment by File ID from messages or search. Returns UTF-8 text, an image or an embedded binary resource (max 5 MiB).',
  inputSchema: {
    type: 'object',
    properties: {
      file_id: { type: 'string', description: 'File ID shown in the message' },
      metadata_only: { type: 'boolean', description: 'Only get file details, without downloading content' },
    },
    required: ['file_id'],
  },
  async handler(client: TimeClient, args: unknown) {
    const { file_id, metadata_only } = params.parse(args);
    const file = await client.getFileInfo(file_id);
    const info = { type: 'text', text: formatFile(file) };
    if (metadata_only) return { content: [info] };
    if (file.size > MAX_FILE_BYTES) throw new Error(`${info.text} exceeds 5 MiB`);

    const bytes = await client.readFile(file_id, MAX_FILE_BYTES);
    if (bytes.length !== file.size) throw new Error('Downloaded size differs from file metadata');
    const mimeType = file.mime_type.split(';')[0].trim().toLowerCase();
    if (mimeType.startsWith('text/') || ['application/json', 'application/xml'].includes(mimeType)) {
      const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
      return { content: [info, { type: 'text', text }] };
    }
    const data = bytes.toString('base64');
    if (['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(mimeType)) {
      return { content: [info, { type: 'image', mimeType, data }] };
    }
    return { content: [info, {
      type: 'resource',
      resource: { uri: `time:///files/${file_id}`, mimeType, blob: data },
    }] };
  },
};
