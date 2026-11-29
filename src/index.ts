import {
  createObservableSource,
  definePlugin,
  isAppNavigation,
  resolveContributionText,
  validatePluginManifest,
  type AppearanceColorMode,
  type AppearanceSnapshot,
  type ObservableSource,
  type PluginAppNavigationDefinition,
  type PluginLocale,
  type PluginNavigationContribution,
  type PluginPageContribution,
  type PluginUIServiceSnapshot,
  type RouteLocation,
  type SlotName,
} from "@orahako/sdk"
import manifestJson from "../manifest.json"
import { applyExpressiveAppearanceDefaults } from "./appearance-defaults"
import { buildM3DynamicPaletteCss, DEFAULT_M3_THEME } from "./color-engine"
import { expressiveDictionary } from "./dictionary"
import {
  ExpressiveShell,
  expressiveShellChildren,
  type ExpressiveNavItem,
  type ExpressiveShellChrome,
  type ExpressiveShellInject,
} from "./expressive-shell"
import { createExpressiveHapticsController, getNativeDynamicColors, type NativeDynamicColors } from "./haptics"
import { ExpressiveLabPage } from "./lab-page"
import { ExpressiveRuntimeOverlay } from "./overlay"
import { ExpressivePluginIcon } from "./plugin-icon"
import { expressiveStore } from "./store"
import { ExpressiveStudioSettings } from "./studio-settings"
import themeCss from "./theme.css" with { type: "text" }
import "./components.css"

declare module "@orahako/sdk" {
  interface SlotMap {
    "shell.gate": { kind: "chain"; owner: Record<string, never> }
    "shell.banner": { kind: "list"; owner: Record<string, never> }
    "shell.activity": { kind: "list"; owner: Record<string, never> }
    "shell.header.actions": { kind: "list"; owner: Record<string, never> }
    "shell.sidebar.footer": { kind: "list"; owner: Record<string, never> }
    "shell.overlay": { kind: "list"; owner: Record<string, never> }
  }
}

export const MATERIAL_EXPRESSIVE_PLUGIN_ID = "orahako.material-expressive"
export const MATERIAL_EXPRESSIVE_SHELL_ID = "expressive"
export const MATERIAL_EXPRESSIVE_THEME_ID = "expressive"

const SHELL_KEY = `${MATERIAL_EXPRESSIVE_PLUGIN_ID}:${MATERIAL_EXPRESSIVE_SHELL_ID}`
const THEME_KEY = `${MATERIAL_EXPRESSIVE_PLUGIN_ID}:${MATERIAL_EXPRESSIVE_THEME_ID}`

const STATIC_NULL_APPEARANCE_SOURCE: ObservableSource<AppearanceSnapshot | null> = {
  getSnapshot: () => null,
  subscribe: () => () => undefined,
}

type AppNavContribution = PluginNavigationContribution & PluginAppNavigationDefinition

function resolveActivePage(
  location: RouteLocation,
  pages: readonly PluginPageContribution[],
  resolve: (id: string) => { readonly pluginId: string; readonly pageId: string } | undefined,
  primary: () => { readonly pluginId: string; readonly pageId: string } | undefined
): PluginPageContribution | undefined {
  const findPage = (pluginId: string, pageId: string) =>
    pages.find((p) => p.pluginId === pluginId && p.id === pageId)
  if (location.route) {
    const target = resolve(location.route)
    return target ? findPage(target.pluginId, target.pageId) : undefined
  }
  if (location.pluginId) {
    return findPage(location.pluginId, location.pageId ?? "index")
  }
  const fallback = primary()
  return fallback ? findPage(fallback.pluginId, fallback.pageId) : pages[0]
}

export const materialExpressivePlugin = definePlugin({
  manifest: validatePluginManifest(manifestJson),
  inject: [
    "ui",
    "slots",
    "router",
    "navigation",
    "i18n",
    "settings",
    "storage",
    "native",
    "packageRuntime",
  ] as const,
  optionalInject: ["appearance"] as const,
  async apply(ctx) {
    const store = expressiveStore.create(ctx.storage)
    ctx.effect(() => () => store.dispose())
    const haptics = createExpressiveHapticsController(ctx.native, () => {
      const state = store.source.getSnapshot()
      return {
        hapticsEnabled: state.hapticsEnabled,
        hapticIntensity: state.hapticIntensity,
      }
    })

    const wallpaperSource = createObservableSource<NativeDynamicColors | null>(null)
    void getNativeDynamicColors(ctx.native).then((colors) => {
      if (colors) wallpaperSource.set(colors)
    })

    const appearanceSource: ObservableSource<AppearanceSnapshot | null> = ctx.appearance
      ? {
          getSnapshot: () => ctx.appearance?.getSnapshot() ?? null,
          subscribe: (listener) => ctx.appearance?.subscribe(listener) ?? (() => undefined),
        }
      : STATIC_NULL_APPEARANCE_SOURCE

    const setColorMode = (mode: AppearanceColorMode) => {
      ctx.appearance?.setColorMode(mode)
    }

    const openLab = () => {
      ctx.router.push({ pluginId: MATERIAL_EXPRESSIVE_PLUGIN_ID, pageId: "lab" })
    }

    const openStudio = () => {
      ctx.router.push({
        route: "settings-category",
        params: { category: MATERIAL_EXPRESSIVE_PLUGIN_ID },
      })
    }

    const baselinePaletteCss = buildM3DynamicPaletteCss(DEFAULT_M3_THEME)
    ctx.ui.registerTheme({
      id: MATERIAL_EXPRESSIVE_THEME_ID,
      name: "Material 3 Expressive",
      css: `${baselinePaletteCss}\n\n${themeCss}`,
    })

    ctx.slots.inject("shell.overlay", (slotCtx) =>
      slotCtx.slots.register(
        {
          id: "expressive-runtime",
          slot: "shell.overlay",
          store,
          inject: () => ({
            hooks: { wallpaperColors: wallpaperSource },
            activeThemeId: THEME_KEY,
            haptics,
          }),
        },
        ExpressiveRuntimeOverlay
      )
    )

    ctx.settings.registerCategory(
      {
        id: MATERIAL_EXPRESSIVE_PLUGIN_ID,
        title: "Material 3 Expressive",
        titleKey: "settingsTitle",
        description: "动态 HCT 配色、壁纸取色、12 组弹簧与原生触觉",
        descriptionKey: "settingsDesc",
        icon: ExpressivePluginIcon,
        dictionary: expressiveDictionary,
        store,
        inject: () => ({
          hooks: { wallpaperColors: wallpaperSource },
          haptics,
          openLab,
          selectExpressiveShell: () => ctx.packageRuntime.setActiveShell?.(SHELL_KEY),
          selectExpressiveTheme: () => ctx.packageRuntime.setActiveTheme?.(THEME_KEY),
        }),
      },
      ExpressiveStudioSettings
    )

    ctx.ui.registerPage(
      {
        id: "lab",
        route: "expressive-lab",
        title: "Material 3 Expressive 实验室",
        titleKey: "labTitle",
        requiresProvider: false,
        dictionary: expressiveDictionary,
        store,
        inject: () => ({ haptics }),
      },
      ExpressiveLabPage
    )

    ctx.ui.registerNavigation({
      id: "expressive-lab",
      scope: "app",
      group: "extras",
      page: "lab",
      title: "Expressive 实验室",
      titleKey: "labNav",
      icon: ExpressivePluginIcon,
      order: 95,
    })

    for (const [name, spec] of Object.entries(expressiveShellChildren)) {
      ctx.slots.declare({ name: name as SlotName, kind: spec.kind })
    }

    const resolveChrome = (
      location: RouteLocation,
      uiSnapshot: PluginUIServiceSnapshot,
      locale: PluginLocale
    ): ExpressiveShellChrome => {
      const activePage = resolveActivePage(
        location,
        uiSnapshot.pages,
        (id) => ctx.navigation.resolve(id),
        () => ctx.navigation.primary()
      )
      const appNav = ctx.navigation.forScope<AppNavContribution>("app")
      const sortedNav = [...appNav].sort((a, b) => (a.order ?? 100) - (b.order ?? 100))

      const navItems: ExpressiveNavItem[] = sortedNav.map((item) => {
        const title = resolveContributionText({
          key: item.titleKey,
          literal: item.title,
          fallback: item.id,
          locale,
          pluginId: item.pluginId,
          i18n: ctx.i18n,
        })
        const href = ctx.router.href({
          pluginId: item.pluginId,
          pageId: item.page,
          params: item.params,
        })
        const isActive =
          activePage?.pluginId === item.pluginId && activePage?.id === item.page
        return {
          id: item.id,
          pluginId: item.pluginId,
          pageId: item.page,
          title,
          href,
          icon: item.icon,
          group: item.group,
          primary: item.primary === true,
          isActive,
          onNavigate: () =>
            ctx.router.push({
              pluginId: item.pluginId,
              pageId: item.page,
              params: item.params,
            }),
        }
      })

      const primaryTabs = navItems.filter((item) => item.primary).slice(0, 5)
      const mobileTabs = primaryTabs.length > 0 ? primaryTabs : navItems.slice(0, 5)

      const pageTitle = activePage
        ? resolveContributionText({
            dictionary: activePage.dictionary,
            key: activePage.titleKey,
            literal: activePage.title,
            fallback: activePage.id,
            locale,
            pluginId: activePage.pluginId,
            i18n: ctx.i18n,
          })
        : "Orahako"

      const isPrimaryPage =
        activePage !== undefined &&
        (activePage.primary === true ||
          uiSnapshot.navigation.some(
            (n) =>
              isAppNavigation(n) &&
              n.pluginId === activePage.pluginId &&
              n.page === activePage.id &&
              n.primary === true
          ))

      return {
        activePage,
        pageTitle,
        showBack: activePage !== undefined && !isPrimaryPage,
        fullscreen: activePage?.fullscreen === true,
        routeKey: activePage
          ? `${activePage.pluginId}:${activePage.id}:${JSON.stringify(location.params)}`
          : "empty",
        navItems,
        mobileTabs,
      }
    }

    ctx.ui.registerShell(
      {
        id: MATERIAL_EXPRESSIVE_SHELL_ID,
        name: "Material 3 Expressive",
        supportsThemes: true,
        dictionary: expressiveDictionary,
        children: expressiveShellChildren,
        declareChildren: false,
        store,
        inject: (): ExpressiveShellInject => ({
          hooks: {
            location: ctx.router.current,
            ui: ctx.ui.state,
            navRevision: ctx.navigation.state,
            appearance: appearanceSource,
          },
          haptics,
          resolveChrome,
          setColorMode,
          openLab,
          openStudio,
          handleBack: (activePage) => {
            if (activePage?.parent) {
              ctx.router.push({ pluginId: activePage.pluginId, pageId: activePage.parent })
              return
            }
            ctx.router.back()
          },
          registerBackHandler: (onBack, priority) =>
            ctx.router.registerBackGuard(() => {
              onBack()
              return false
            }, priority),
        }),
      },
      ExpressiveShell
    )

    await applyExpressiveAppearanceDefaults(ctx.storage.local, ctx.packageRuntime, SHELL_KEY, THEME_KEY)
  },
})

export default materialExpressivePlugin
export {
  buildM3DynamicPaletteCss,
  generateM3Scheme,
  M3_SEED_PRESETS,
  type M3ColorVariant,
  type M3ContrastLevel,
} from "./color-engine"
export { M3_MOTION_SCHEMES, m3Spring, M3_SHAPE_CORNERS, M3_STATE_OPACITIES } from "./motion"
export {
  MATERIAL_SHAPE_NAMES,
  getMaterialShapePath,
  morphMaterialShapes,
  type MaterialShapeName,
} from "./shapes"
