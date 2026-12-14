import { afterEach, describe, expect, it, vi } from 'vitest'
import { fetchInventory, memory, serverName, serverStatus, type Server } from '../inventory'

const server = (online: boolean, reportedAt: string | null): Server => ({
  host: 'kamado',
  role: 'GPU server',
  online,
  reported_at: reportedAt,
  apps: [],
})

describe('the admin inventory', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('names a server by its label', () => {
    expect(serverName('kamado')).toBe('Kamado')
  })

  it('says whether a server is online, off since its last report or never reported', () => {
    expect(serverStatus(server(true, '2026-12-14T08:00:00Z'), 'Africa/Johannesburg')).toBe('Online')
    expect(serverStatus(server(false, '2026-12-14T08:00:00Z'), 'Africa/Johannesburg')).toBe('Off since 14 Dec 2026, 10:00')
    expect(serverStatus(server(false, null), 'Africa/Johannesburg')).toBe('No report yet')
  })

  it('shows container memory in MiB or GiB', () => {
    expect(memory(0)).toBe('0 MiB')
    expect(memory(52428800)).toBe('50 MiB')
    expect(memory(1610612736)).toBe('1.5 GiB')
  })

  it('fails when the API refuses, so the page shows why', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 401 })))
    await expect(fetchInventory()).rejects.toThrow('The inventory answered 401')
  })

  it('reads the servers from the same-origin API', async () => {
    const fetched = vi.fn().mockResolvedValue(Response.json([server(true, '2026-12-14T08:00:00Z')]))
    vi.stubGlobal('fetch', fetched)
    expect(await fetchInventory()).toEqual([server(true, '2026-12-14T08:00:00Z')])
    expect(fetched).toHaveBeenCalledWith('/admin/api/inventory', { credentials: 'same-origin', cache: 'no-store' })
  })
})
