import { beforeEach, describe, expect, it, vi } from 'vitest'

const { fetchWithRetry } = vi.hoisted(() => ({
  fetchWithRetry: vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(),
}))

vi.mock('../lib/http.js', () => ({ fetchWithRetry }))
vi.mock('../config/env.js', () => ({
  getEnv: () => ({
    CONTRAKTOR_API_URL: 'https://contraktor.test',
    CONTRAKTOR_API_TOKEN: 'token',
  }),
}))

import { addPartyToContraktor } from './contraktor.service.js'

const EMAIL = 'FULANO@EXEMPLO.COM'

function jsonResponse(body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  })
}

function existingParty(document: string | null) {
  return { id: 42, person_type: 'pf', name: 'Fulano de Tal', email: EMAIL, document }
}

function partyPayload(document?: string) {
  return {
    party: { person_type: 'pf' as const, name: 'Fulano de Tal', email: EMAIL, document },
  }
}

function methods(): string[] {
  return fetchWithRetry.mock.calls.map(([, init]) => init?.method ?? 'GET')
}

describe('addPartyToContraktor — party already registered under the same e-mail', () => {
  beforeEach(() => {
    fetchWithRetry.mockReset()
  })

  it('updates the party when only the CPF changed', async () => {
    fetchWithRetry
      .mockResolvedValueOnce(jsonResponse({ data: [existingParty('111.111.111-11')] }))
      .mockResolvedValueOnce(jsonResponse({ data: existingParty('22222222222') }))

    const result = await addPartyToContraktor(partyPayload('22222222222'))

    expect(methods()).toEqual(['GET', 'PATCH'])
    const [url, init] = fetchWithRetry.mock.calls[1]
    expect(url).toBe('https://contraktor.test/parties/42')
    expect(JSON.parse(String(init?.body))).toEqual(partyPayload('22222222222'))
    expect(result.data.id).toBe(42)
  })

  it('reuses the party when the CPF only differs in formatting', async () => {
    fetchWithRetry.mockResolvedValueOnce(
      jsonResponse({ data: [existingParty('222.222.222-22')] })
    )

    const result = await addPartyToContraktor(partyPayload('22222222222'))

    expect(methods()).toEqual(['GET'])
    expect(result.data.id).toBe(42)
  })

  it('reuses the party when the request carries no CPF, keeping the registered one', async () => {
    fetchWithRetry.mockResolvedValueOnce(
      jsonResponse({ data: [existingParty('222.222.222-22')] })
    )

    await addPartyToContraktor(partyPayload(''))

    expect(methods()).toEqual(['GET'])
  })

  it('updates the party when the name changed', async () => {
    fetchWithRetry
      .mockResolvedValueOnce(
        jsonResponse({ data: [{ ...existingParty('22222222222'), name: 'Fulano' }] })
      )
      .mockResolvedValueOnce(jsonResponse({ data: existingParty('22222222222') }))

    await addPartyToContraktor(partyPayload('22222222222'))

    expect(methods()).toEqual(['GET', 'PATCH'])
  })
})
