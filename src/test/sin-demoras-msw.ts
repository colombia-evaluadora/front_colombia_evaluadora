import { vi } from "vitest"

// Setup del proyecto `unit` (vite.config.ts). Los handlers de MSW llevan `delay(80…850)` para simular la red en
// el navegador; en los tests de contrato solo sumaban tiempo (valoracion-api.test.ts: 20,8 s → 2,3 s) y, como
// `vitest related` arrastra esos tests en muchos PR, alargaban el CI. Se anulan las demoras finitas; `"infinite"`
// se conserva porque prueba timeouts (api-client.test.ts). Un test que necesite la demora real:
// `vi.unmock("msw")` al principio del fichero.
vi.mock("msw", async (original) => {
  const msw = await original<typeof import("msw")>()
  return {
    ...msw,
    delay: (duracion?: Parameters<typeof msw.delay>[0]) => (duracion === "infinite" ? msw.delay("infinite") : Promise.resolve()),
  }
})
