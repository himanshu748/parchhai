// Offline and recording builds carry base64. Hosted versions carry a content-addressed URL.
export function external(source) {
  return source.startsWith('./assets/')
}

export async function bytes(source) {
  if (external(source)) {
    const response = await fetch(source)
    if (!response.ok) throw new Error('Asset request failed: ' + response.status)
    return response.arrayBuffer()
  }
  if (Uint8Array.fromBase64) return Uint8Array.fromBase64(source).buffer
  const raw = atob(source)
  const data = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i++) data[i] = raw.charCodeAt(i)
  return data.buffer
}
