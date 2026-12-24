export type ApiResponse<T> = {
  data: T
  requestId?: string
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController()
  const timeoutId = window.setTimeout(() => controller.abort(), 8000)
  let response: Response
  try {
    response = await fetch(path, {
      headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
      ...init,
      signal: controller.signal,
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw new Error('API 请求超时，请检查本地运行时')
    throw error
  } finally {
    window.clearTimeout(timeoutId)
  }
  if (!response.ok) {
    const message = await response.text().catch(() => '')
    let errorValue = ''
    try {
      const payload = JSON.parse(message) as ApiResponse<{ error?: string }> | { error?: string }
      errorValue = 'data' in payload ? payload.data?.error || '' : payload.error || ''
    } catch { /* keep the raw response as a fallback */ }
    throw new Error(errorValue || message || `API ${response.status}`)
  }
  const payload = await response.json() as ApiResponse<T> | T
  return typeof payload === 'object' && payload !== null && 'data' in payload
    ? (payload as ApiResponse<T>).data
    : payload as T
}

export function apiGet<T>(path: string) {
  return request<T>(path)
}

export function apiPost<T>(path: string, body?: unknown) {
  return request<T>(path, {
    method: 'POST',
    body: body === undefined ? undefined : JSON.stringify(body),
  })
}

export function apiPut<T>(path: string, body?: unknown) {
  return request<T>(path, {
    method: 'PUT',
    body: body === undefined ? undefined : JSON.stringify(body),
  })
}

export async function apiDownload(path: string) {
  const controller = new AbortController()
  const timeoutId = window.setTimeout(() => controller.abort(), 8000)
  try {
    const response = await fetch(path, { signal: controller.signal })
    if (!response.ok) {
      const message = await response.text().catch(() => '')
      throw new Error(message || `API ${response.status}`)
    }
    const disposition = response.headers.get('Content-Disposition') || ''
    const filenameMatch = disposition.match(/filename="?([^";]+)"?/i)
    return { blob: await response.blob(), filename: filenameMatch?.[1] || 'download.pdf' }
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw new Error('文件下载超时，请检查本地运行时')
    throw error
  } finally {
    window.clearTimeout(timeoutId)
  }
}

export function formatApiError(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback
}
