// The production build uses ES modules, so file:// cannot run the browser checks.
export async function previewUrl(preview) {
  if (process.env.DEMO) return process.env.DEMO
  const server = await preview({ preview: { host: '127.0.0.1', port: 0, open: false } })
  server.httpServer.unref()
  return 'http://127.0.0.1:' + server.httpServer.address().port + '/'
}
