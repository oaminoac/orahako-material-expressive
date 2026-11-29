import { describe, expect, it } from "vitest"
import manifest from "../manifest.json"
import { applyExpressiveAppearanceDefaults } from "../src/appearance-defaults"

const expressive = `${manifest.id}:expressive`

function fixture(shell?: string, theme?: string) {
  const data = new Map<string, string>()
  const storage = {
    getItem: async (key: string) => data.get(key) ?? null,
    setItem: async (key: string, value: string) => { data.set(key, value) },
  }
  const host = {
    defaultShell: () => "orahako.shell:default",
    getActiveShell: () => shell,
    getActiveTheme: () => theme,
    setActiveShell: (value: string | undefined) => { shell = value },
    setActiveTheme: (value: string | undefined) => { theme = value },
  }
  return { storage, host }
}

describe("Expressive appearance defaults", () => {
  it("activates stock appearance only once, even if the user later restores both defaults", async () => {
    const { storage, host } = fixture("orahako.shell:default", "orahako.theme.default:default")
    await applyExpressiveAppearanceDefaults(storage, host, expressive, expressive)
    expect(host.getActiveShell()).toBe(expressive)
    expect(host.getActiveTheme()).toBe(expressive)

    host.setActiveShell(undefined)
    host.setActiveTheme(undefined)
    await applyExpressiveAppearanceDefaults(storage, host, expressive, expressive)
    expect(host.getActiveShell()).toBeUndefined()
    expect(host.getActiveTheme()).toBeUndefined()
  })

  it("does not overwrite an existing custom shell or theme", async () => {
    const { storage, host } = fixture("community.shell:desktop", "community.theme:midnight")
    await applyExpressiveAppearanceDefaults(storage, host, expressive, expressive)
    expect(host.getActiveShell()).toBe("community.shell:desktop")
    expect(host.getActiveTheme()).toBe("community.theme:midnight")
  })
})
