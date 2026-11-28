const baseUrl = import.meta.env.VITE_API_BASE_URL ?? ''
export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${baseUrl}${path}`, { ...init, headers: { 'Content-Type': 'application/json', ...init?.headers } })
  if (!response.ok) throw new Error(`Não foi possível concluir a solicitação (${response.status}).`)
  return response.json() as Promise<T>
}
