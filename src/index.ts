import {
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
import { createExpressiveHapticsController } from "./haptics"
import { ExpressiveLabPage } from "./lab-page"
import { ExpressiveRuntimeOverlay } from "./overlay"
import { ExpressivePluginIcon } from "./plugin-icon"
import { expressiveStore } from "./store"
import { ExpressiveStudioSettings } from "./studio-settings"
import themeCss from "./theme.css" with { type: "text" }
import "./components.css"

interface OptionalStudentProfile {
  readonly name?: string
  readonly studentId?: string
  readonly department?: string
}

interface OptionalQuerySnapshot<T> {
  readonly data?: T | null
}

interface OptionalProfileService {
  readonly avatarUrl?: ObservableSource<string | null>
}

interface OptionalSessionSnapshot {
  readonly isAuthenticated?: boolean
  readonly username?: string | null
}

interface OptionalSessionService {
  readonly state?: ObservableSource<OptionalSessionSnapshot>
}

interface OptionalProviderLike {
  readonly id?: string
  readonly slices?: {
    readonly studentProfile?: {
      getStudentInfo(): Promise<OptionalStudentProfile>
    }
  }
}

interface OptionalProviderService {
  readonly getSnapshot?: () => { readonly provider?: OptionalProviderLike | null }
  readonly state?: ObservableSource<{ readonly provider?: OptionalProviderLike | null }>
}

interface OptionalQueryService {
  readonly source?: <T>(options: {
    readonly feature: string
    readonly slice: string
    readonly enabled: () => boolean
    readonly fetcher: (provider: OptionalProviderLike) => Promise<T>
  }) => ObservableSource<OptionalQuerySnapshot<T>>
}

declare module "@orahako/sdk" {
  interface OrahakoServiceMap {
    profile: OptionalProfileService
    session: OptionalSessionService
    provider: OptionalProviderService
    query: OptionalQueryService
  }
  interface SlotMap {
    "shell.gate": { kind: "chain"; owner: Record<string, never> }
    "shell.banner": { kind: "list"; owner: Record<string, never> }
    "shell.activity": { kind: "list"; owner: Record<string, never> }
    "shell.header.actions": { kind: "list"; owner: Record<string, never> }
    "shell.sidebar.footer": { kind: "list"; owner: Record<string, never> }
    "shell.overlay": { kind: "list"; owner: Record<string, never> }
  }
}
export const MATERIAL_EXPRESSIVE_PLUGIN_ID = manifestJson.id
export const MATERIAL_EXPRESSIVE_SHELL_ID = "expressive"
export const MATERIAL_EXPRESSIVE_THEME_ID = "expressive"

const SHELL_KEY = `${MATERIAL_EXPRESSIVE_PLUGIN_ID}:${MATERIAL_EXPRESSIVE_SHELL_ID}`
const THEME_KEY = `${MATERIAL_EXPRESSIVE_PLUGIN_ID}:${MATERIAL_EXPRESSIVE_THEME_ID}`

const STATIC_NULL_APPEARANCE_SOURCE: ObservableSource<AppearanceSnapshot | null> = {
  getSnapshot: () => null,
  subscribe: () => () => undefined,
}
const AVATAR_FILE_KEY = "avatar-image.jpg"

function probeImageLoads(url: string): Promise<boolean> {
  if (typeof Image === "undefined") return Promise.resolve(true)
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => resolve(true)
    img.onerror = () => resolve(false)
    img.src = url
  })
}

function createSdkAvatarSource(ctx: {
  readonly profile?: OptionalProfileService
  readonly router?: { readonly current?: ObservableSource<RouteLocation> }
  readonly storage?: {
    readonly mediaFs?: {
      getFileUrl(path: string): Promise<string | null>
    }
  }
  readonly on?: (event: string, listener: (...args: unknown[]) => void) => () => void
}): { readonly source: ObservableSource<string | null>; readonly dispose: () => void } {
  let currentUrl: string | null = null
  let unsubProfile: (() => void) | null = null
  let disposed = false
  let loadSeq = 0
  const listeners = new Set<() => void>()

  const emit = (next: string | null) => {
    if (disposed || next === currentUrl) return
    currentUrl = next
    for (const listener of listeners) listener()
  }

  const loadFallbackAvatar = async () => {
    const seq = ++loadSeq
    if (disposed || ctx.profile?.avatarUrl?.getSnapshot()) return
    try {
      const mediaUrl = await ctx.storage?.mediaFs?.getFileUrl(AVATAR_FILE_KEY)
      if (
        !disposed &&
        seq === loadSeq &&
        mediaUrl &&
        !ctx.profile?.avatarUrl?.getSnapshot() &&
        (await probeImageLoads(mediaUrl))
      ) {
        emit(mediaUrl)
        return
      }
    } catch {
      // Ignore unavailable SDK media storage.
    }
    if (!disposed && seq === loadSeq && !ctx.profile?.avatarUrl?.getSnapshot()) {
      emit(null)
    }
  }
  const bindProfile = () => {
    unsubProfile?.()
    unsubProfile = null
    const profileSource = ctx.profile?.avatarUrl
    if (profileSource) {
      const snap = profileSource.getSnapshot()
      if (snap) emit(snap)
      else void loadFallbackAvatar()
      unsubProfile = profileSource.subscribe(() => {
        const updated = profileSource.getSnapshot()
        if (updated) emit(updated)
        else void loadFallbackAvatar()
      })
    } else {
      void loadFallbackAvatar()
    }
  }

  bindProfile()
  const unsubService =
    ctx.on?.("internal/service", (name: unknown) => {
      if (name === "profile") bindProfile()
    }) ?? null
  const unsubRouter =
    ctx.router?.current?.subscribe(() => {
      if (!ctx.profile?.avatarUrl?.getSnapshot()) {
        void loadFallbackAvatar()
      }
    }) ?? null

  return {
    source: {
      getSnapshot: () => currentUrl,
      subscribe: (listener) => {
        listeners.add(listener)
        return () => {
          listeners.delete(listener)
        }
      },
    },
    dispose: () => {
      disposed = true
      unsubProfile?.()
      unsubService?.()
      unsubRouter?.()
      listeners.clear()
    },
  }
}

const STATIC_NULL_STUDENT_SOURCE: ObservableSource<OptionalStudentProfile | null> = {
  getSnapshot: () => null,
  subscribe: () => () => undefined,
}

const STATIC_NULL_SESSION_SOURCE: ObservableSource<OptionalSessionSnapshot | null> = {
  getSnapshot: () => null,
  subscribe: () => () => undefined,
}

const STATIC_NULL_PROVIDER_ID_SOURCE: ObservableSource<string | null> = {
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
  optionalInject: ["appearance", "haptics", "profile", "session", "provider", "query"] as const,
  async apply(ctx) {
    const store = expressiveStore.create(ctx.storage)
    let disposed = false
    ctx.effect(() => () => {
      disposed = true
      store.dispose()
    })
    const haptics = createExpressiveHapticsController(
      ctx.native,
      () => store.source.getSnapshot().hapticsEnabled,
      ctx.haptics
    )
    ctx.effect(() => () => haptics.dispose())

    const appearanceSource: ObservableSource<AppearanceSnapshot | null> = ctx.appearance
      ? {
          getSnapshot: () => ctx.appearance?.getSnapshot() ?? null,
          subscribe: (listener) => ctx.appearance?.subscribe(listener) ?? (() => undefined),
        }
      : STATIC_NULL_APPEARANCE_SOURCE

    const sdkAvatar = createSdkAvatarSource(
      ctx as unknown as Parameters<typeof createSdkAvatarSource>[0]
    )
    ctx.effect(() => () => sdkAvatar.dispose())
    const avatarUrlSource: ObservableSource<string | null> = sdkAvatar.source
    const sessionSource: ObservableSource<OptionalSessionSnapshot | null> =
      ctx.session?.state ?? STATIC_NULL_SESSION_SOURCE
    const providerIdSource: ObservableSource<string | null> = ctx.provider
      ? {
          getSnapshot: () =>
            ctx.provider?.state?.getSnapshot()?.provider?.id ??
            ctx.provider?.getSnapshot?.()?.provider?.id ??
            null,
          subscribe: (listener) => ctx.provider?.state?.subscribe(listener) ?? (() => undefined),
        }
      : STATIC_NULL_PROVIDER_ID_SOURCE
    let studentProfileSource: ObservableSource<OptionalStudentProfile | null> =
      STATIC_NULL_STUDENT_SOURCE
    if (ctx.query?.source && ctx.provider?.getSnapshot && ctx.session?.state) {
      const providerService = ctx.provider
      const sessionState = ctx.session.state
      const rawQuery = ctx.query.source<OptionalStudentProfile>({
        feature: "student-info",
        slice: "studentProfile",
        enabled: () =>
          !disposed &&
          sessionState.getSnapshot().isAuthenticated === true &&
          typeof providerService.getSnapshot?.()?.provider?.slices?.studentProfile?.getStudentInfo ===
            "function",
        fetcher: (activeProvider) => activeProvider.slices!.studentProfile!.getStudentInfo(),
      })
      studentProfileSource = {
        getSnapshot: () => rawQuery.getSnapshot().data ?? null,
        subscribe: (listener) => rawQuery.subscribe(listener),
      }
    }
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

    const openAvatar = () => {
      ctx.router.push({ route: "avatar" })
    }

    const baselinePaletteCss = buildM3DynamicPaletteCss(DEFAULT_M3_THEME)
    ctx.ui.registerTheme({
      id: MATERIAL_EXPRESSIVE_THEME_ID,
      name: "Material 3 Expressive",
      css: `${baselinePaletteCss}\n\n${themeCss}`,
    })

    ctx.slots.inject("shell.overlay", () =>
      ctx.slots.register(
        {
          id: "expressive-runtime",
          slot: "shell.overlay",
          store,
          inject: () => ({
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
        description: "动态 HCT 配色、12 组弹簧与 Android 系统触觉",
        descriptionKey: "settingsDesc",
        icon: ExpressivePluginIcon,
        dictionary: expressiveDictionary,
        store,
        inject: () => ({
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

      const primarySource = sortedNav.filter((item) => item.primary === true).slice(0, 5)
      const mobileSource = primarySource.length > 0 ? primarySource : sortedNav.slice(0, 5)
      const mobileTabs: ExpressiveNavItem[] = mobileSource.map((item) => {
        const existing = navItems.find(
          (nav) => nav.pluginId === item.pluginId && nav.id === item.id
        )!
        return {
          ...existing,
          onNavigate: () =>
            ctx.router.replace({
              pluginId: item.pluginId,
              pageId: item.page,
              params: item.params,
            }),
        }
      })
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
            avatarUrl: avatarUrlSource,
            session: sessionSource,
            studentProfile: studentProfileSource,
            providerId: providerIdSource,
          },
          haptics,
          resolveChrome,
          setColorMode,
          openLab,
          openStudio,
          openAvatar,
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
