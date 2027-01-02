import "fake-indexeddb/auto"

import { OFFLINE_MAX_MS } from "@/lib/offline/limits"
import { QueryClient } from "@tanstack/react-query"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { __closeDbForTests, DB_NAME, getDb, setMeta } from "@/lib/offline/db"
import {
  __resetPersisterForTests,
  activatePersistUser,
  cambiarPerfilPersistido,
  clearUserData,
  flushPersistQueue,
  getDeviceMode,
  getLastUserSub,
  initOfflinePersistence,
  makeBuster,
  MAX_ENTRY_BYTES,
  OFFLINE_TTL,
  restoreUserQueries,
  setDeviceMode,
  startQueryPersister,
} from "@/lib/offline/query-persister"
import {
  getUsableOfflineSession,
  OFFLINE_SESSION_MAX_AGE_MS,
  MENU_QUERY_KEY,
  PERMISOS_QUERY_KEY,
  saveOnlineSession,
  startSessionSnapshotSync,
} from "@/lib/offline/session"

// `auth.ts` arrastra el cliente HTTP real; para `enterOfflineSession` alcanza
// con un doble sin red.
vi.mock("@/lib/api-client", () => ({
  api: { post: vi.fn() },
  isNetworkError: () => false,
  NetworkSessionError: class extends Error {},
  setAuthToken: vi.fn(),
}))

const { enterOfflineSession } = await import("@/lib/auth")

const A = "a@example.com"
const B = "b@example.com"

async function resetDb() {
  __resetPersisterForTests()
  await __closeDbForTests()
  await new Promise<void>((resolve) => {
    const req = indexedDB.deleteDatabase(DB_NAME)
    req.onsuccess = req.onerror = req.onblocked = () => resolve()
  })
}

async function rows(sub?: string) {
  const db = await getDb()
  return sub ? db.getAllFromIndex("queries", "byUser", sub) : db.getAll("queries")
}

function newClient() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  startQueryPersister(client)
  return client
}

async function fetchAndFlush(client: QueryClient, key: unknown[], data: unknown, meta?: object) {
  await client.fetchQuery({ queryKey: key, queryFn: () => data, meta: meta as never })
  await flushPersistQueue()
}

const offlineMeta = { offline: { ttl: OFFLINE_TTL.roster } }

beforeEach(async () => {
  await resetDb()
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe("persister selectivo", () => {
  it("solo persiste queries exitosas con meta.offline", async () => {
    await setDeviceMode("personal")
    const client = newClient()
    await activatePersistUser(client, A)
    await fetchAndFlush(client, ["planeador", "x"], { ok: 1 }, offlineMeta)
    await fetchAndFlush(client, ["funcionarios"], [{ documento: "123" }])
    await client
      .fetchQuery({
        queryKey: ["falla"],
        queryFn: () => Promise.reject(new Error("x")),
        meta: offlineMeta as never,
      })
      .catch(() => undefined)
    await flushPersistQueue()
    const stored = await rows(A)
    expect(stored.map((r) => r.queryKey)).toEqual([["planeador", "x"]])
    expect(stored[0].buster).toBe(makeBuster(A))
  })

  it("con varios perfiles solo restaura lo del perfil activo y conserva lo del otro", async () => {
    await setDeviceMode("personal")
    const client = newClient()
    await activatePersistUser(client, A, { perfil: "FUNCIONARIO" })
    await fetchAndFlush(client, ["roster"], ["Ana"], offlineMeta)
    // Queda en cola con el perfil anterior: no se guarda como del nuevo.
    await client.fetchQuery({ queryKey: ["chats"], queryFn: () => ["docentes"], meta: offlineMeta as never })
    await cambiarPerfilPersistido("ACUDIENTE")
    await flushPersistQueue()
    await fetchAndFlush(client, ["portal"], ["Luis"], offlineMeta)
    expect((await rows(A)).map((r) => [r.queryKey[0], r.perfil])).toEqual(
      expect.arrayContaining([["roster", "FUNCIONARIO"], ["portal", "ACUDIENTE"]]),
    )
    expect(await rows(A)).toHaveLength(2)

    // Recargar sin red: el perfil sale de lo guardado, no hay token.
    __resetPersisterForTests()
    await initOfflinePersistence()
    const fresh = new QueryClient()
    await activatePersistUser(fresh, A)
    expect(fresh.getQueryData(["portal"])).toEqual(["Luis"])
    expect(fresh.getQueryData(["roster"])).toBeUndefined()
    await cambiarPerfilPersistido("FUNCIONARIO")
    expect(await restoreUserQueries(fresh, A)).toBe(1)
    expect(fresh.getQueryData(["roster"])).toEqual(["Ana"])
  })

  it("aplica persistSelect antes de guardar", async () => {
    await setDeviceMode("personal")
    const client = newClient()
    await activatePersistUser(client, A)
    const roster = [{ pk: 1, nombre: "Ana", documento: "999", acudiente: "X" }]
    await fetchAndFlush(client, ["roster", 1], roster, {
      ...offlineMeta,
      persistSelect: (data: typeof roster) => data.map(({ pk, nombre }) => ({ pk, nombre })),
    })
    const [row] = await rows(A)
    expect(JSON.parse(row.data)).toEqual([{ pk: 1, nombre: "Ana" }])
  })

  it("no persiste entradas de más de 2 MB", async () => {
    await setDeviceMode("personal")
    const client = newClient()
    await activatePersistUser(client, A)
    vi.spyOn(console, "warn").mockImplementation(() => undefined)
    await fetchAndFlush(client, ["grande"], "x".repeat(MAX_ENTRY_BYTES + 10), offlineMeta)
    expect(await rows(A)).toHaveLength(0)
  })

  it("agrupa escrituras con throttle de 1 s", async () => {
    await setDeviceMode("personal")
    const client = newClient()
    await activatePersistUser(client, A)
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] })
    try {
      await client.fetchQuery({ queryKey: ["t"], queryFn: () => 1, meta: offlineMeta as never })
      vi.advanceTimersByTime(999)
      expect(await rows(A)).toHaveLength(0)
      vi.advanceTimersByTime(1)
    } finally {
      vi.useRealTimers()
    }
    await vi.waitFor(async () => expect(await rows(A)).toHaveLength(1))
  })

  it("en modo equipo compartido no persiste nada", async () => {
    await setDeviceMode("compartido")
    const client = newClient()
    await activatePersistUser(client, A)
    await fetchAndFlush(client, ["planeador", "x"], { ok: 1 }, offlineMeta)
    await saveOnlineSession({ sub: A, name: "Ana", roles: [], isSuperAdmin: false })
    expect(await rows()).toHaveLength(0)
    expect(await (await getDb()).getAll("session")).toHaveLength(0)
    expect(await getLastUserSub()).toBeUndefined()
  })

  it("pasar a compartido borra lo que hubiera", async () => {
    await setDeviceMode("personal")
    const client = newClient()
    await activatePersistUser(client, A)
    await fetchAndFlush(client, ["planeador", "x"], { ok: 1 }, offlineMeta)
    expect(await rows()).toHaveLength(1)
    await setDeviceMode("compartido")
    expect(await rows()).toHaveLength(0)
  })

  it("el modo por defecto del equipo es compartido", async () => {
    await initOfflinePersistence()
    const client = newClient()
    await activatePersistUser(client, A)
    await fetchAndFlush(client, ["planeador", "x"], { ok: 1 }, offlineMeta)
    expect(await rows()).toHaveLength(0)
  })
})

describe("restauración y buster", () => {
  it("restaura las filas vigentes del usuario", async () => {
    await setDeviceMode("personal")
    const client = newClient()
    await activatePersistUser(client, A)
    await fetchAndFlush(client, ["planeador", "x"], { ok: 1 }, offlineMeta)

    const fresh = new QueryClient()
    expect(await restoreUserQueries(fresh, A)).toBe(1)
    expect(fresh.getQueryData(["planeador", "x"])).toEqual({ ok: 1 })
  })

  it("restaura invalidada una query que una escritura invalidó sin volver a pedirla", async () => {
    await setDeviceMode("personal")
    const client = newClient()
    await activatePersistUser(client, A)
    const key = ["planeador", "actividades", "calendario", { mes: "2026-10" }]
    await fetchAndFlush(client, key, { unidad: "borrada" }, offlineMeta)
    // Borrar una unidad invalida el calendario aunque no esté montado.
    await client.invalidateQueries({ queryKey: ["planeador", "actividades"], refetchType: "none" })
    await flushPersistQueue()
    expect((await rows(A))[0].invalidated).toBe(true)

    const fresh = new QueryClient()
    expect(await restoreUserQueries(fresh, A)).toBe(1)
    expect(fresh.getQueryState(key)?.isInvalidated).toBe(true)

    // Al volver a pedirla bien, la marca se limpia aunque el dato no cambie.
    await client.refetchQueries({ queryKey: key })
    await flushPersistQueue()
    expect((await rows(A))[0].invalidated).toBeUndefined()
  })

  it("descarta filas con otro SCHEMA_VERSION (buster)", async () => {
    await setDeviceMode("personal")
    const client = newClient()
    await activatePersistUser(client, A)
    await fetchAndFlush(client, ["planeador", "x"], { ok: 1 }, offlineMeta)
    const db = await getDb()
    const [row] = await rows(A)
    await db.put("queries", { ...row, buster: `${A}:0` })

    const fresh = new QueryClient()
    expect(await restoreUserQueries(fresh, A)).toBe(0)
    expect(fresh.getQueryData(["planeador", "x"])).toBeUndefined()
    expect(await rows(A)).toHaveLength(0)
  })

  it("conserva filas pasado su TTL y las descarta pasada la duración máxima offline", async () => {
    await setDeviceMode("personal")
    const client = newClient()
    await activatePersistUser(client, A)
    await fetchAndFlush(client, ["planeador", "x"], { ok: 1 }, offlineMeta)
    expect(await restoreUserQueries(new QueryClient(), A, Date.now() + OFFLINE_TTL.roster + 1)).toBe(1)
    expect(await restoreUserQueries(new QueryClient(), A, Date.now() + OFFLINE_MAX_MS + 1)).toBe(0)
  })
})

describe("aislamiento y limpieza por usuario", () => {
  it("otro usuario nunca lee filas ajenas y el cambio vacía la memoria", async () => {
    await setDeviceMode("personal")
    const client = newClient()
    await activatePersistUser(client, A)
    await fetchAndFlush(client, ["planeador", "x"], { de: "A" }, offlineMeta)

    client.setQueryData(["auth-user"], { id: B })
    await activatePersistUser(client, B, { keep: [["auth-user"]] })
    expect(client.getQueryData(["planeador", "x"])).toBeUndefined()
    expect(client.getQueryData(["auth-user"])).toEqual({ id: B })

    await fetchAndFlush(client, ["planeador", "x"], { de: "B" }, offlineMeta)
    const fresh = new QueryClient()
    await restoreUserQueries(fresh, B)
    expect(fresh.getQueryData(["planeador", "x"])).toEqual({ de: "B" })
    expect(await rows(A)).toHaveLength(1)
    expect(await rows(B)).toHaveLength(1)
  })

  it("clearUserData borra queries y session solo de ese sub", async () => {
    await setDeviceMode("personal")
    const client = newClient()
    await activatePersistUser(client, B)
    await fetchAndFlush(client, ["k"], 1, offlineMeta)
    await saveOnlineSession({ sub: B, name: "Beto", roles: [], isSuperAdmin: false })
    await activatePersistUser(client, A)
    await fetchAndFlush(client, ["k"], 2, offlineMeta)
    await saveOnlineSession({ sub: A, name: "Ana", roles: [], isSuperAdmin: false })

    await clearUserData(A)
    expect(await rows(A)).toHaveLength(0)
    expect(await rows(B)).toHaveLength(1)
    const db = await getDb()
    expect(await db.get("session", A)).toBeUndefined()
    expect(await db.get("session", B)).toBeDefined()
    expect(await getLastUserSub()).toBeUndefined()
  })
})

describe("sesión offline", () => {
  it("nunca guarda el token", async () => {
    await setDeviceMode("personal")
    await activatePersistUser(new QueryClient(), A)
    await saveOnlineSession({
      sub: A,
      name: "Ana",
      roles: ["CEVAL-DOCENTE"],
      isSuperAdmin: false,
      token: "secreto",
    } as never)
    const stored = await (await getDb()).get("session", A)
    expect(JSON.stringify(stored)).not.toContain("secreto")
  })

  it("se acepta hasta 14 días desde la última autenticación online", async () => {
    await setDeviceMode("personal")
    await activatePersistUser(new QueryClient(), A)
    const t0 = Date.now()
    await saveOnlineSession({ sub: A, name: "Ana", roles: [], isSuperAdmin: false }, t0)
    expect((await getUsableOfflineSession(t0 + OFFLINE_SESSION_MAX_AGE_MS))?.name).toBe("Ana")
    expect(await getUsableOfflineSession(t0 + OFFLINE_SESSION_MAX_AGE_MS + 1)).toBeNull()
  })

  it("siembra usuario y menú (≤ 30 días) al entrar sin conexión", async () => {
    await setDeviceMode("personal")
    await activatePersistUser(new QueryClient(), A)
    await saveOnlineSession({ sub: A, name: "Ana Pérez", roles: [], isSuperAdmin: false })
    const db = await getDb()
    const session = await db.get("session", A)
    await db.put("session", {
      ...session!,
      menuSnapshot: [{ title: "Planeador", url: "/app/planeador", icon: null }],
      permisos: [],
      menuSavedAt: Date.now(),
    })
    // Recarga: el módulo arranca de cero y lee el modo desde IndexedDB.
    __resetPersisterForTests()
    await setMeta("deviceMode", "personal")

    const client = new QueryClient()
    const user = await enterOfflineSession(client)
    expect(user).toMatchObject({ id: A, name: "Ana Pérez", offline: true })
    expect(client.getQueryData(["navigation", "menu"])).toHaveLength(1)
  })

  it("guarda menú y permisos aunque lleguen a la vez", async () => {
    await setDeviceMode("personal")
    const client = new QueryClient()
    await activatePersistUser(client, A)
    await saveOnlineSession({ sub: A, name: "Ana", roles: [], isSuperAdmin: false })
    const parar = startSessionSnapshotSync(client, () => A)
    await Promise.all([
      client.fetchQuery({ queryKey: PERMISOS_QUERY_KEY, queryFn: () => ["ver"] }),
      client.fetchQuery({ queryKey: MENU_QUERY_KEY, queryFn: () => ["Inicio"] }),
    ])
    await vi.waitFor(async () => {
      expect(await (await getDb()).get("session", A)).toMatchObject({ menuSnapshot: ["Inicio"], permisos: ["ver"] })
    })
    parar()
  })

  it("en equipo compartido no hay sesión offline", async () => {
    await setDeviceMode("personal")
    await activatePersistUser(new QueryClient(), A)
    await saveOnlineSession({ sub: A, name: "Ana", roles: [], isSuperAdmin: false })
    await setDeviceMode("compartido")
    expect(await getUsableOfflineSession()).toBeNull()
  })
})

describe("cifrado en reposo con PIN (D-8)", () => {
  it("con PIN abierto guarda cifrado y restaura; cerrado no lee ni borra", async () => {
    const vault = await import("@/lib/offline/vault")
    vault.__resetVaultForTests()
    await setDeviceMode("personal")
    const client = newClient()
    await activatePersistUser(client, A)
    await vault.createVault(A, "123456")
    await fetchAndFlush(client, ["planeador", "x"], { nota: 4.5 }, offlineMeta)
    const [row] = await rows(A)
    expect(vault.isEncrypted(row.data)).toBe(true)
    expect(row.data).not.toContain("nota")

    vault.lockVault()
    expect(await restoreUserQueries(new QueryClient(), A)).toBe(0)
    expect(await rows(A)).toHaveLength(1)

    await vault.unlockVault(A, "123456", async () => undefined)
    const fresh = new QueryClient()
    expect(await restoreUserQueries(fresh, A)).toBe(1)
    expect(fresh.getQueryData(["planeador", "x"])).toEqual({ nota: 4.5 })
    vault.__resetVaultForTests()
  }, 30_000)
})

describe("app instalada y pestaña en el mismo navegador", () => {
  const instalada = (si: boolean) =>
    vi.stubGlobal("window", { matchMedia: (q: string) => ({ matches: si && q === "(display-mode: standalone)" }) })

  beforeEach(resetDb)
  afterEach(() => vi.unstubAllGlobals())

  async function modoGuardado() {
    return (await getDb()).get("meta", "device-mode-owner")
  }

  it("entrar por la pestaña no borra lo guardado por la app", async () => {
    instalada(true)
    await setDeviceMode("personal")
    await saveOnlineSession({ sub: A, name: "A", email: A, roles: [] } as never)
    expect(await modoGuardado()).toBeTruthy()

    instalada(false)
    __resetPersisterForTests()
    await initOfflinePersistence()
    expect(getDeviceMode()).toBe("compartido")
    await setDeviceMode("compartido")
    expect(await (await getDb()).count("session")).toBe(1)

    instalada(true)
    __resetPersisterForTests()
    await initOfflinePersistence()
    expect(getDeviceMode()).toBe("personal")
  })

  it("sin app instalada, entrar como compartido sigue borrando todo", async () => {
    instalada(false)
    await setDeviceMode("personal")
    await saveOnlineSession({ sub: A, name: "A", email: A, roles: [] } as never)
    await setDeviceMode("compartido")
    expect(await (await getDb()).count("session")).toBe(0)
  })
})
