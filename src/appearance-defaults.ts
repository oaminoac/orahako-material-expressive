import type { PluginKeyValueStorage, PluginPackageRuntime } from "@orahako/sdk"

const APPEARANCE_DEFAULTS_KEY = "appearance-defaults-applied"

export async function applyExpressiveAppearanceDefaults(
  storage: Pick<PluginKeyValueStorage, "getItem" | "setItem">,
  host: Pick<
    PluginPackageRuntime,
    "defaultShell" | "getActiveShell" | "setActiveShell" | "getActiveTheme" | "setActiveTheme" | "safeMode"
  >,
  shellId: string,
  themeId: string
): Promise<void> {
  if (
    host.safeMode?.() ||
    !host.getActiveShell ||
    !host.setActiveShell ||
    !host.getActiveTheme ||
    !host.setActiveTheme
  ) return

  try {
    if ((await storage.getItem(APPEARANCE_DEFAULTS_KEY)) !== null) return
    // Remember even when both existing selections are kept. Switching back to
    // the default later must not trigger activation on the next launch.
    await storage.setItem(APPEARANCE_DEFAULTS_KEY, "1")
  } catch {
    return
  }

  const shell = host.getActiveShell()
  const theme = host.getActiveTheme()
  if (!shell || shell === "default" || shell === host.defaultShell?.()) host.setActiveShell(shellId)
  if (!theme || theme === "default" || theme === "orahako.theme.default:default") {
    host.setActiveTheme(themeId)
  }
}
