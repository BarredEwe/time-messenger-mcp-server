import type { FileInfo, Post } from '../types/time-api.js';

export function formatFile(file: FileInfo): string {
  return `${JSON.stringify(file.name)} (${file.mime_type}, ${file.size} bytes) | File ID: ${file.id}`;
}

export function formatPostBody(post: Post, previewLength?: number): string {
  const caption = previewLength && post.message?.length > previewLength
    ? post.message.slice(0, previewLength) + '...'
    : post.message;
  const lines = [caption];
  const files = new Map((post.metadata?.files ?? []).map(file => [file.id, file]));
  const ids = new Set([...(post.file_ids ?? []), ...files.keys()]);
  if (ids.size) {
    lines.push('Files (read_file):');
    for (const id of ids) {
      const file = files.get(id);
      lines.push(`- ${file ? formatFile(file) : 'File ID: ' + id}`);
    }
  }

  const cards = post.props?.attachments;
  if (Array.isArray(cards)) {
    for (const card of cards) {
      if (!card || typeof card !== 'object') continue;
      const parts = [card.pretext, card.author_name, card.title, card.title_link, card.text];
      if (Array.isArray(card.fields)) {
        for (const field of card.fields) {
          if (field) parts.push([field.title, field.value].filter(v => v != null).join(': '));
        }
      }
      parts.push(card.image_url, card.thumb_url, card.footer);
      const body = parts.filter(v => typeof v === 'string' && v).join('\n');
      if (body) lines.push('Attachment: ' + body);
    }
  }
  return lines.filter(Boolean).join('\n');
}
