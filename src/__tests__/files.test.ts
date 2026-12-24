import { afterEach, expect, it, vi } from 'vitest';
import { TimeClient } from '../client/time-client.js';
import { readFileTool } from '../tools/files.js';

const client = new TimeClient('https://time.example', 'test-token');
const read = (metadata_only = false) => readFileTool.handler(client, { file_id: 'abc', metadata_only });
function mockFile(mime_type: string, size = 3) {
  const fetch = vi.fn().mockResolvedValueOnce(Response.json({ id: 'abc', name: 'demo', mime_type, size }));
  vi.stubGlobal('fetch', fetch);
  return fetch;
}
afterEach(() => vi.unstubAllGlobals());

it('requests only metadata when asked, even for large files', async () => {
  const fetch = mockFile('text/plain', 6000000);
  expect((await read(true)).content).toHaveLength(1);
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(fetch).toHaveBeenCalledWith('https://time.example/api/v4/files/abc/info',
    expect.objectContaining({ headers: expect.objectContaining({ Authorization: 'Bearer test-token' }) }));
});

it.each([
  ['text/plain; charset=utf-8', { type: 'text', text: 'abc' }],
  ['image/png', { type: 'image', data: 'YWJj', mimeType: 'image/png' }],
  ['application/pdf', { type: 'resource', resource: { blob: 'YWJj', mimeType: 'application/pdf', uri: 'time:///files/abc' } }],
])('reads %s on demand', async (mime, expected) => {
  const fetch = mockFile(mime).mockResolvedValueOnce(new Response('abc'));
  expect((await read()).content[1]).toEqual(expected);
  expect(fetch.mock.calls[1][0]).toBe('https://time.example/api/v4/files/abc');
});

it('rejects large files before downloading', async () => {
  const fetch = mockFile('text/plain', 6000000);
  await expect(read()).rejects.toThrow('5 MiB');
  expect(fetch).toHaveBeenCalledTimes(1);
});

it('enforces the actual byte limit independently of metadata', async () => {
  mockFile('text/plain').mockResolvedValueOnce(new Response(new Uint8Array(5242881)));
  await expect(read()).rejects.toThrow('exceeds');
});
