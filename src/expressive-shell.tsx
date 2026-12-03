import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent } from "react"
import { createPortal } from "react-dom"
import { AnimatePresence, MotionConfig, motion } from "motion/react"
import {
  ArrowLeft,
  Menu,
  Moon,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
  Search,
  Settings,
  Sparkles,
  Sun,
  Undo2,
  X,
} from "lucide-react"
import {
  BackLayerProvider,
  Toaster,
  TooltipProvider,
  type RegisterBackLayer,
} from "@orahako/ui-primitives"
import type {
  AppearanceColorMode,
  AppearanceSnapshot,
  DerivedComponentProps,
  ObservableSource,
  PluginIcon,
  PluginLocale,
  PluginPageContribution,
  PluginUIServiceSnapshot,
  RouteLocation,
  ShellOwnerProps,
  SlotComponent,
} from "@orahako/sdk"
import {
  ExpandableFabMenu,
  ExpressiveLoadingIndicator,
  ExpressiveSearchBar,
  MaterialShapeMorph,
} from "./components/expressive-kit"
import { YsuCampusCardSvg } from "./campus-card-svg"
import type { ExpressiveDictionary } from "./dictionary"
import type { ExpressiveHapticsController } from "./haptics"
import { m3Spring } from "./motion"
import type { ExpressiveStoreInstance } from "./store"
export const expressiveShellChildren = {
  "shell.gate": { kind: "chain" },
  "shell.banner": { kind: "list" },
  "shell.activity": { kind: "list" },
  "shell.header.actions": { kind: "list" },
  "shell.sidebar.footer": { kind: "list" },
  "shell.overlay": { kind: "list" },
} as const

export interface ExpressiveNavItem {
  readonly id: string
  readonly pluginId: string
  readonly pageId: string
  readonly title: string
  readonly href: string
  readonly icon: PluginIcon
  readonly group: string
  readonly primary: boolean
  readonly isActive: boolean
  readonly onNavigate: () => void
}

export interface ExpressiveShellChrome {
  readonly activePage: PluginPageContribution | undefined
  readonly pageTitle: string
  readonly showBack: boolean
  readonly fullscreen: boolean
  readonly routeKey: string
  readonly navItems: readonly ExpressiveNavItem[]
  readonly mobileTabs: readonly ExpressiveNavItem[]
}

export interface ExpressiveShellStudentProfile {
  readonly name?: string
  readonly studentId?: string
  readonly department?: string
}

export interface ExpressiveShellSessionSnapshot {
  readonly isAuthenticated?: boolean
  readonly username?: string | null
}

export interface ExpressiveShellInject {
  readonly hooks: {
    readonly location: ObservableSource<RouteLocation>
    readonly ui: ObservableSource<PluginUIServiceSnapshot>
    readonly navRevision: ObservableSource<number>
    readonly appearance: ObservableSource<AppearanceSnapshot | null>
    readonly avatarUrl: ObservableSource<string | null>
    readonly session: ObservableSource<ExpressiveShellSessionSnapshot | null>
    readonly studentProfile: ObservableSource<ExpressiveShellStudentProfile | null>
    readonly providerId: ObservableSource<string | null>
  }
  readonly haptics: ExpressiveHapticsController
  readonly resolveChrome: (
    location: RouteLocation,
    uiSnapshot: PluginUIServiceSnapshot,
    locale: PluginLocale
  ) => ExpressiveShellChrome
  readonly setColorMode: (mode: AppearanceColorMode) => void
  readonly openLab: () => void
  readonly openStudio: () => void
  readonly openAvatar?: () => void
  readonly handleBack: (activePage: PluginPageContribution | undefined) => void
  readonly registerBackHandler: RegisterBackLayer
}

export type ExpressiveShellProps = DerivedComponentProps<
  ShellOwnerProps,
  ExpressiveDictionary,
  typeof expressiveShellChildren,
  ExpressiveStoreInstance,
  ExpressiveShellInject
>

function PullRefreshMorphPortal({
  haptics,
  routeKey,
}: {
  readonly haptics: ExpressiveHapticsController
  readonly routeKey: string
}) {
  const [bubbleEl, setBubbleEl] = useState<HTMLElement | null>(null)
  const [ptrState, setPtrState] = useState<string>("idle")
  const prevStateRef = useRef<string>("idle")

  useEffect(() => {
    if (typeof document === "undefined") return
    let rootObserver: MutationObserver | null = null
    let observedRoot: HTMLElement | null = null
    let rafId = 0

    const readState = () => {
      const nextState = observedRoot?.getAttribute("data-ptr-state") ?? "idle"
      const prevState = prevStateRef.current
      if (nextState !== prevState) {
        prevStateRef.current = nextState
        setPtrState(nextState)
        // Stepped tactile detents across the 4 pull-to-refresh phases
        if (prevState === "idle" && nextState === "pulling") {
          void haptics.perform("segmentFrequentTick")
        } else if (nextState === "armed") {
          void haptics.perform("gestureThresholdActivate")
        } else if (prevState === "armed" && nextState === "pulling") {
          void haptics.perform("gestureThresholdDeactivate")
        } else if (nextState === "refreshing") {
          void haptics.perform("confirm")
        } else if (prevState === "refreshing" && nextState === "idle") {
          void haptics.perform("segmentTick")
        }
      }
    }

    const syncTargets = () => {
      const bubble = document.querySelector<HTMLElement>("[data-ptr-bubble]")
      setBubbleEl((prev) => (prev === bubble ? prev : bubble))
      const root = document.querySelector<HTMLElement>("[data-ptr-root]")
      if (root !== observedRoot) {
        rootObserver?.disconnect()
        observedRoot = root
        if (root) {
          rootObserver = new MutationObserver(readState)
          rootObserver.observe(root, { attributes: true, attributeFilter: ["data-ptr-state"] })
        }
      }
      readState()
    }

    const scheduleSync = () => {
      if (rafId) return
      rafId = window.requestAnimationFrame(() => {
        rafId = 0
        syncTargets()
      })
    }

    syncTargets()
    // Observe only direct children of document.body where [data-ptr-indicator] is portalled (zero subtree storm).
    const bodyObserver = new MutationObserver(scheduleSync)
    bodyObserver.observe(document.body, { childList: true })
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId)
      bodyObserver.disconnect()
      rootObserver?.disconnect()
    }
  }, [haptics, routeKey])

  if (!bubbleEl) return null
  const isActive = ptrState !== "idle"
  const isArmedOrRefreshing = ptrState === "armed" || ptrState === "refreshing"
  return createPortal(
    <div
      data-m3e-ptr-morph=""
      data-m3e-ptr-phase={ptrState}
      style={{
        width: 52,
        height: 52,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        transform: isArmedOrRefreshing ? "scale(1.06)" : "scale(0.94)",
        transition: "transform 240ms var(--md-sys-motion-spring-fast-spatial)",
      }}
    >
      {isActive ? (
        <ExpressiveLoadingIndicator size={36} contained={false} label="Refreshing" />
      ) : (
        <MaterialShapeMorph
          shape="SoftBurst"
          size={30}
          fill="currentColor"
          motionScheme="expressive"
        />
      )}
    </div>,
    bubbleEl
  )
}

const DRAWER_GROUP_LABELS_ZH: Record<string, string> = {
  academic: "学业",
  fees: "校园与缴费",
  platform: "平台服务",
  extras: "更多工具",
  plugins: "更多工具",
}

const DRAWER_GROUP_LABELS_EN: Record<string, string> = {
  academic: "Academic",
  fees: "Campus & Fees",
  platform: "Platforms",
  extras: "More Tools",
  plugins: "More Tools",
}

const TOPBAR_TITLE_VARIANTS = {
  enter: (dir: number) => ({
    opacity: 0,
    x: dir === 0 ? 0 : dir * 12,
  }),
  center: {
    opacity: 1,
    x: 0,
  },
  exit: (dir: number) => ({
    opacity: 0,
    x: dir === 0 ? 0 : -dir * 8,
    transition: { duration: 0.12, ease: [0.2, 0, 0, 1] as const },
  }),
}

function handleLinkClick(event: MouseEvent<HTMLAnchorElement>, navigate: () => void): void {
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  ) {
    return
  }
  event.preventDefault()
  navigate()
}

export const ExpressiveShell: SlotComponent<ExpressiveShellProps> = ({
  children,
  selectShell,
  t,
  locale,
  renderSlot,
  renderSlotChain,
  useStore,
  actions,
  useLocation,
  useUi,
  useNavRevision,
  useAppearance,
  useAvatarUrl,
  useSession,
  useStudentProfile,
  useProviderId,
  haptics,
  resolveChrome,
  setColorMode,
  openLab,
  openStudio,
  openAvatar,
  handleBack,
  registerBackHandler,
}: ExpressiveShellProps) => {
  const location = useLocation()
  const uiSnapshot = useUi()
  const navRevision = useNavRevision()
  const appearance = useAppearance()
  const avatarUrl = useAvatarUrl()
  const sessionSnapshot = useSession()
  const studentProfile = useStudentProfile()
  const providerId = useProviderId()
  useEffect(() => {
    if (typeof document === "undefined") return
    const root = document.documentElement
    if (avatarUrl) {
      root.dataset.m3eHasAvatar = "true"
      root.style.setProperty("--m3e-avatar-url", `url(${JSON.stringify(avatarUrl)})`)
    } else {
      delete root.dataset.m3eHasAvatar
      root.style.removeProperty("--m3e-avatar-url")
    }
    return () => {
      delete root.dataset.m3eHasAvatar
      root.style.removeProperty("--m3e-avatar-url")
    }
  }, [avatarUrl])
  const motionScheme = useStore((s) => s.motionScheme)
  const railExpanded = useStore((s) => s.railExpanded)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [portalMounted, setPortalMounted] = useState(false)

  useEffect(() => {
    setPortalMounted(true)
  }, [])

  const isDark = appearance?.isDark ?? false

  const chrome = useMemo(
    () => {
      void navRevision
      return resolveChrome(location, uiSnapshot, locale)
    },
    [location, uiSnapshot, locale, navRevision, resolveChrome]
  )

  const pagePullRefresh = (
    chrome.activePage as
      | (PluginPageContribution & {
          readonly pullRefresh?: {
            readonly onRefresh: () => Promise<void> | void
            readonly gesture?: boolean
          }
        })
      | undefined
  )?.pullRefresh
  const [refreshing, setRefreshing] = useState(false)
  const refreshingRef = useRef(false)
  const refreshTokenRef = useRef(0)

  useEffect(() => {
    refreshTokenRef.current += 1
    refreshingRef.current = false
    setRefreshing(false)
    if (typeof window !== "undefined") {
      window.scrollTo?.(0, 0)
    }
  }, [chrome.routeKey])

  useEffect(() => {
    return () => {
      refreshTokenRef.current += 1
      refreshingRef.current = false
    }
  }, [])

  const handlePageRefresh = useCallback(() => {
    if (!pagePullRefresh || refreshingRef.current) return
    void haptics.perform("tap")
    refreshingRef.current = true
    setRefreshing(true)
    const token = ++refreshTokenRef.current
    void (async () => {
      try {
        await pagePullRefresh.onRefresh()
      } catch {
        // The owning page reports refresh errors.
      } finally {
        if (refreshTokenRef.current === token) {
          refreshingRef.current = false
          setRefreshing(false)
        }
      }
    })()
  }, [haptics, pagePullRefresh])

  useEffect(() => {
    if (typeof document === "undefined" || !document.documentElement?.style) return
    const root = document.documentElement
    if (!chrome.fullscreen && chrome.mobileTabs.length > 0) {
      root.style.setProperty(
        "--mobile-bottom-nav-height",
        "calc(88px + var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px)))"
      )
    } else {
      root.style.removeProperty("--mobile-bottom-nav-height")
    }
    return () => {
      root.style.removeProperty("--mobile-bottom-nav-height")
    }
  }, [chrome.fullscreen, chrome.mobileTabs.length])
  const activeRailIndex = chrome.navItems.findIndex((item) => item.isActive)
  const activeMobileIndex = chrome.mobileTabs.findIndex((tab) => tab.isActive)
  const navTrackRef = useRef({
    routeKey: chrome.routeKey,
    mobileIdx: activeMobileIndex,
    railIdx: activeRailIndex,
    showBack: chrome.showBack,
    direction: 0,
  })
  if (navTrackRef.current.routeKey !== chrome.routeKey) {
    const prev = navTrackRef.current
    let nextDir = 0
    if (prev.mobileIdx >= 0 && activeMobileIndex >= 0 && activeMobileIndex !== prev.mobileIdx) {
      nextDir = activeMobileIndex > prev.mobileIdx ? 1 : -1
    } else if (prev.railIdx >= 0 && activeRailIndex >= 0 && activeRailIndex !== prev.railIdx) {
      nextDir = activeRailIndex > prev.railIdx ? 1 : -1
    } else if (prev.showBack !== chrome.showBack) {
      nextDir = chrome.showBack ? 1 : -1
    }
    navTrackRef.current = {
      routeKey: chrome.routeKey,
      mobileIdx: activeMobileIndex,
      railIdx: activeRailIndex,
      showBack: chrome.showBack,
      direction: nextDir,
    }
  }
  const navDirection = navTrackRef.current.direction

  const drawerSections = useMemo(() => {
    const primaryItems = chrome.navItems.filter((item) => item.primary)
    const otherItems = chrome.navItems.filter((item) => !item.primary)
    const grouped = new Map<string, ExpressiveNavItem[]>()
    const labels = locale === "en" ? DRAWER_GROUP_LABELS_EN : DRAWER_GROUP_LABELS_ZH
    for (const item of otherItems) {
      const key = item.group === "plugins" ? "extras" : item.group || "extras"
      const title = labels[key] ?? (locale === "en" ? "More" : "更多")
      const list = grouped.get(title)
      if (list) list.push(item)
      else grouped.set(title, [item])
    }
    return { primaryItems, groups: Array.from(grouped.entries()) }
  }, [chrome.navItems, locale])

  const filteredSearchItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return chrome.navItems
    return chrome.navItems.filter(
      (item) => item.title.toLowerCase().includes(q) || item.id.toLowerCase().includes(q)
    )
  }, [chrome.navItems, searchQuery])

  const bannerNode = renderSlot("shell.banner")
  const activityNode = renderSlot("shell.activity")
  const headerActionsNode = renderSlot("shell.header.actions")
  const sidebarFooterNode = renderSlot("shell.sidebar.footer")
  const overlayNode = renderSlot("shell.overlay")

  const hapticHooks = {
    perform: (effect: Parameters<ExpressiveHapticsController["perform"]>[0]) => {
      void haptics.perform(effect)
    },
  }

  const shellBody = (
    <div
      data-m3e-shell=""
      data-m3e-palette=""
      className="flex min-h-svh w-full"
      style={{
        background: "var(--md-sys-color-surface)",
        color: "var(--md-sys-color-on-surface)",
        overflowX: "clip",
      }}
    >
      {/* Desktop / Tablet: Material 3 Expressive Wide Navigation Rail */}
      {!chrome.fullscreen ? (
        <motion.aside
          aria-label={t("shell.primaryNav")}
          className="group hidden shrink-0 flex-col md:flex"
          data-collapsible={railExpanded ? "none" : "icon"}
          data-m3e-rail={railExpanded ? "expanded" : "collapsed"}
          animate={{ width: railExpanded ? 268 : 92 }}
          transition={m3Spring(motionScheme, "defaultSpatial")}
          style={{
            position: "sticky",
            top: 0,
            height: "100svh",
            padding: "16px 12px",
            background: "var(--md-sys-color-surface-container-low)",
            borderRight:
              "1px solid color-mix(in srgb, var(--md-sys-color-outline-variant) 42%, transparent)",
            overflowY: "auto",
            overflowX: "hidden",
            zIndex: 20,
          }}
        >
          {/* Rail Header: Toggle + Brand Shape */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: railExpanded ? "space-between" : "center",
              gap: 10,
              marginBottom: 14,
              paddingInline: railExpanded ? 6 : 0,
            }}
          >
            {railExpanded ? (
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <MaterialShapeMorph
                  shape="Cookie9Sided"
                  size={34}
                  fill="var(--md-sys-color-primary-container)"
                  motionScheme={motionScheme}
                >
                  <Sparkles size={16} color="var(--md-sys-color-on-primary-container)" />
                </MaterialShapeMorph>
                <span style={{ fontWeight: 800, fontSize: 15, letterSpacing: "-0.02em" }}>
                  Orahako M3E
                </span>
              </div>
            ) : null}
            <button
              type="button"
              data-m3e-ripple=""
              aria-label={t("shell.toggleRail")}
              onClick={() => {
                void haptics.perform(railExpanded ? "toggleOff" : "toggleOn")
                actions.setRailExpanded(!railExpanded)
              }}
              style={{
                width: 44,
                height: 44,
                borderRadius: 999,
                border: "none",
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                background: "var(--md-sys-color-surface-container-high)",
                color: "var(--md-sys-color-on-surface)",
              }}
            >
              {railExpanded ? <PanelLeftClose size={19} /> : <PanelLeftOpen size={19} />}
            </button>
          </div>

          {/* Rail Navigation Items */}
          <div
            style={{
              position: "relative",
              display: "flex",
              flexDirection: "column",
              gap: 4,
              flex: 1,
              isolation: "isolate",
            }}
          >
            {activeRailIndex >= 0 ? (
              <motion.span
                aria-hidden="true"
                data-m3e-rail-indicator=""
                initial={false}
                animate={{
                  x: railExpanded ? 0 : 6,
                  y: railExpanded ? activeRailIndex * 48 : activeRailIndex * 58 + 6,
                  width: railExpanded ? 244 : 56,
                  height: railExpanded ? 44 : 32,
                  borderRadius: railExpanded ? 22 : 16,
                }}
                transition={m3Spring(motionScheme, "defaultSpatial")}
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  maxWidth: "100%",
                  background: "var(--md-sys-color-secondary-container)",
                  pointerEvents: "none",
                  zIndex: 0,
                }}
              />
            ) : null}
            {chrome.navItems.map((item) => {
              const Icon = item.icon
              const isActive = item.isActive
              return (
                <a
                  key={`${item.pluginId}:${item.id}`}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  onClick={(e) => {
                    if (!isActive) void haptics.perform("segmentTick")
                    handleLinkClick(e, item.onNavigate)
                  }}
                  style={{
                    position: "relative",
                    zIndex: 1,
                    boxSizing: "border-box",
                    height: railExpanded ? 44 : 54,
                    display: "flex",
                    flexDirection: railExpanded ? "row" : "column",
                    alignItems: "center",
                    justifyContent: "flex-start",
                    gap: railExpanded ? 12 : 4,
                    padding: railExpanded ? "0 14px" : "6px 4px 0",
                    borderRadius: railExpanded ? 22 : 16,
                    textDecoration: "none",
                    color: isActive
                      ? "var(--md-sys-color-on-secondary-container)"
                      : "var(--md-sys-color-on-surface-variant)",
                    transition: "color 180ms var(--md-sys-motion-effects)",
                  }}
                >
                  <span
                    style={{
                      position: "relative",
                      zIndex: 1,
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      width: railExpanded ? 24 : 56,
                      height: railExpanded ? 24 : 32,
                      flexShrink: 0,
                    }}
                  >
                    <Icon className="relative z-10 size-5" />
                  </span>
                  <span
                    style={{
                      position: "relative",
                      zIndex: 1,
                      fontSize: railExpanded ? 14 : 11,
                      lineHeight: railExpanded ? "20px" : "12px",
                      fontWeight: isActive ? 700 : 500,
                      maxWidth: railExpanded ? 170 : 64,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {item.title}
                  </span>
                </a>
              )
            })}
          </div>

          {/* Rail Footer */}
          <div
            data-m3e-rail-footer=""
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: railExpanded ? "stretch" : "center",
              gap: 8,
              marginTop: 12,
            }}
          >
            {sidebarFooterNode}
            <button
              type="button"
              data-m3e-ripple=""
              onClick={() => {
                void haptics.perform("tap")
                selectShell()
              }}
              title={t("shell.restoreDefault")}
              style={{
                width: railExpanded ? "100%" : 44,
                height: railExpanded ? 40 : 44,
                paddingInline: railExpanded ? 14 : 0,
                borderRadius: 999,
                border: "1px solid var(--md-sys-color-outline-variant)",
                background: "transparent",
                color: "var(--md-sys-color-on-surface-variant)",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                cursor: "pointer",
                fontSize: 12.5,
                fontWeight: 600,
              }}
            >
              <Undo2 size={15} />
              {railExpanded ? <span>{t("shell.restoreDefault")}</span> : null}
            </button>
          </div>
        </motion.aside>
      ) : null}

      {/* Main Content Area */}
      <main
        className={
          chrome.fullscreen
            ? "flex min-w-0 flex-1 flex-col pb-[var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px))]"
            : "flex min-w-0 flex-1 flex-col pb-[calc(92px+var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px)))] md:pb-0"
        }
        style={{ overflowX: "clip" }}
      >
        {!chrome.fullscreen ? (
          <header
            data-m3e-topbar=""
            style={{
              position: "sticky",
              top: 0,
              zIndex: 25,
              paddingTop: "calc(10px + var(--safe-area-inset-top, env(safe-area-inset-top, 0px)))",
              paddingBottom: 10,
              background: "color-mix(in srgb, var(--md-sys-color-surface) 92%, transparent)",
              backdropFilter: "blur(14px)",
            }}
          >
            <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 md:px-7">
            <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
              {chrome.showBack ? (
                <button
                  type="button"
                  data-m3e-ripple=""
                  aria-label={t("shell.back")}
                  onClick={() => {
                    void haptics.perform("tap")
                    handleBack(chrome.activePage)
                  }}
                  style={{
                    width: 40,
                    height: 40,
                    border: "none",
                    background: "var(--md-sys-color-surface-container-high)",
                    color: "var(--md-sys-color-on-surface)",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                    flexShrink: 0,
                  }}
                >
                  <ArrowLeft size={19} />
                </button>
              ) : (
                <button
                  type="button"
                  className="inline-flex md:hidden"
                  data-m3e-ripple=""
                  aria-label={t("shell.more")}
                  onClick={() => {
                    void haptics.perform("toggleOn")
                    setDrawerOpen(true)
                  }}
                  style={{
                    width: 40,
                    height: 40,
                    border: "none",
                    background: "var(--md-sys-color-surface-container-high)",
                    color: "var(--md-sys-color-on-surface)",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                    flexShrink: 0,
                  }}
                >
                  <Menu size={19} />
                </button>
              )}
              <span
                data-m3e-title-stage=""
                style={{
                  position: "relative",
                  display: "inline-grid",
                  alignItems: "center",
                  minWidth: 0,
                  overflow: "hidden",
                  paddingInline: 3,
                  marginInline: -3,
                  WebkitMaskImage:
                    "linear-gradient(90deg, transparent 0%, #000 3px, #000 calc(100% - 3px), transparent 100%)",
                  maskImage:
                    "linear-gradient(90deg, transparent 0%, #000 3px, #000 calc(100% - 3px), transparent 100%)",
                }}
              >
                <AnimatePresence mode="popLayout" initial={false} custom={navDirection}>
                  <motion.h1
                    key={chrome.pageTitle}
                    custom={navDirection}
                    variants={TOPBAR_TITLE_VARIANTS}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
                    className="text-[18px] md:text-[20px]"
                    style={{
                      gridArea: "1 / 1",
                      fontWeight: 800,
                      letterSpacing: "-0.025em",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                      margin: 0,
                      willChange: "transform, opacity",
                    }}
                  >
                    {chrome.pageTitle}
                  </motion.h1>
                </AnimatePresence>
              </span>
              {activityNode}
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
              {headerActionsNode}
              {pagePullRefresh ? (
                <button
                  type="button"
                  data-shell-refresh=""
                  data-shell-refreshing={refreshing ? "" : undefined}
                  data-shell-refresh-slot={pagePullRefresh.gesture === false ? "all" : "desktop"}
                  data-m3e-ripple=""
                  disabled={refreshing}
                  aria-label={t("shell.refresh")}
                  title={t("shell.refresh")}
                  onClick={handlePageRefresh}
                  className={
                    pagePullRefresh.gesture === false
                      ? "inline-flex"
                      : "hidden md:inline-flex"
                  }
                  style={{
                    width: 40,
                    height: 40,
                    border: "none",
                    borderRadius: 999,
                    background: "var(--md-sys-color-surface-container-high)",
                    color: "var(--md-sys-color-on-surface)",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: refreshing ? "default" : "pointer",
                    opacity: refreshing ? 0.72 : 1,
                  }}
                >
                  <RefreshCw size={18} className={refreshing ? "animate-spin" : undefined} />
                </button>
              ) : null}
              <button
                type="button"
                className="hidden md:inline-flex"
                data-m3e-ripple=""
                aria-label={t("shell.searchPlaceholder")}
                onClick={() => {
                  void haptics.perform("tap")
                  setSearchOpen(true)
                }}
                style={{
                  width: 40,
                  height: 40,
                  border: "none",
                  background: "var(--md-sys-color-surface-container-high)",
                  color: "var(--md-sys-color-on-surface)",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                }}
              >
                <Search size={18} />
              </button>
              <button
                type="button"
                className="hidden md:inline-flex"
                data-m3e-ripple=""
                aria-label={t("shell.openStudio")}
                onClick={() => {
                  void haptics.perform("tap")
                  openStudio()
                }}
                style={{
                  width: 40,
                  height: 40,
                  border: "none",
                  background: "var(--md-sys-color-tertiary-container)",
                  color: "var(--md-sys-color-on-tertiary-container)",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                }}
              >
                <Palette size={18} />
              </button>
              <button
                type="button"
                className="hidden md:inline-flex"
                data-m3e-ripple=""
                aria-label={t("shell.toggleTheme")}
                onClick={() => {
                  void haptics.perform(isDark ? "toggleOff" : "toggleOn")
                  setColorMode(isDark ? "light" : "dark")
                }}
                style={{
                  width: 40,
                  height: 40,
                  border: "none",
                  background: "var(--md-sys-color-secondary-container)",
                  color: "var(--md-sys-color-on-secondary-container)",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                }}
              >
                {isDark ? <Moon size={18} /> : <Sun size={18} />}
              </button>
            </div>
            </div>
          </header>
        ) : null}

        {bannerNode ? (
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-2.5 px-4 pt-2 md:px-7">
            {bannerNode}
          </div>
        ) : null}
        {/* Animated Page Outlet */}
        <motion.div
          key={chrome.routeKey}
          initial={navDirection === 0 ? { opacity: 0 } : { opacity: 0, x: navDirection * 14 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.18, ease: [0.2, 0, 0, 1] }}
          style={{ willChange: "transform, opacity" }}
          className={chrome.fullscreen ? "flex min-h-0 flex-1 flex-col" : "mx-auto w-full max-w-6xl flex-1 p-4 md:p-7"}
        >
          {providerId === "ysu" &&
          (chrome.activePage?.route === "ecard" || chrome.activePage?.pluginId === "orahako.ecard") ? (
            <div data-m3e-ecard-wrap="" className="mx-auto flex w-full max-w-xl flex-col gap-5">
              <div data-m3e-ecard-hero="" className="mx-auto w-full max-w-[440px]">
                <div className="overflow-hidden rounded-[18px] shadow-[0_18px_40px_-14px_rgba(24,86,153,0.32),0_3px_10px_rgba(15,23,42,0.08)] ring-1 ring-black/8 transition-transform duration-300 hover:-translate-y-0.5 dark:shadow-[0_18px_44px_-12px_rgba(0,0,0,0.65)] dark:ring-white/15">
                  <YsuCampusCardSvg
                    name={studentProfile?.name}
                    studentId={studentProfile?.studentId ?? sessionSnapshot?.username ?? undefined}
                    department={studentProfile?.department}
                    avatarUrl={avatarUrl}
                    onAvatarClick={
                      openAvatar
                        ? () => {
                            void haptics.perform("tap")
                            openAvatar()
                          }
                        : undefined
                    }
                  />
                </div>
              </div>
              {children ?? <p>{t("shell.empty")}</p>}
            </div>
          ) : (
            children ?? <p>{t("shell.empty")}</p>
          )}
        </motion.div>
      </main>

      {/* Desktop Quick Expandable FAB Menu */}
      {!chrome.fullscreen ? (
        <div
          className="hidden md:block"
          style={{ position: "fixed", right: 24, bottom: 24, zIndex: 35 }}
        >
          <ExpandableFabMenu
            label={t("shell.quickActions")}
            motionScheme={motionScheme}
            haptics={hapticHooks}
            items={[
              {
                id: "lab",
                label: t("shell.openLab"),
                icon: <Sparkles size={17} />,
                onClick: openLab,
              },
              {
                id: "studio",
                label: t("shell.openStudio"),
                icon: <Settings size={17} />,
                onClick: openStudio,
              },
              {
                id: "restore",
                label: t("shell.restoreDefault"),
                icon: <Undo2 size={17} />,
                onClick: () => selectShell(),
              },
            ]}
          />
        </div>
      ) : null}

      {/* Mobile: Floating Pill Bar + Detached Search Orb portalled directly to document.body */}
      {portalMounted && !chrome.fullscreen && chrome.mobileTabs.length > 0 && typeof document !== "undefined"
        ? createPortal(
            <div
              data-m3e-floating-dock=""
              data-m3e-palette=""
              className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex items-center justify-center gap-2.5 px-4 md:hidden"
              style={{
                paddingBottom:
                  "calc(12px + var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px)))",
                transform: "translate3d(0, 0, 0)",
                contain: "layout style",
              }}
            >
              <nav
                data-m3e-floating-nav=""
                aria-label={t("shell.primaryNav")}
                className="pointer-events-auto relative flex h-16 min-w-0 flex-1 items-center rounded-full p-1.5"
                style={{
                  maxWidth: 368,
                  background: drawerOpen
                    ? "color-mix(in srgb, var(--md-sys-color-surface-container) 82%, transparent)"
                    : "var(--md-sys-color-surface-container)",
                  backdropFilter: drawerOpen ? "blur(24px) saturate(1.5)" : "none",
                  WebkitBackdropFilter: drawerOpen ? "blur(24px) saturate(1.5)" : "none",
                  border:
                    "1px solid color-mix(in srgb, var(--md-sys-color-outline-variant) 46%, transparent)",
                  boxShadow: "0 8px 24px rgba(0, 0, 0, 0.1)",
                  isolation: "isolate",
                }}
              >
                {activeMobileIndex >= 0 ? (
                  <span
                    data-m3e-dock-pill=""
                    aria-hidden="true"
                    style={{
                      position: "absolute",
                      top: 6,
                      bottom: 6,
                      left: 6,
                      width: `calc((100% - 12px) / ${chrome.mobileTabs.length})`,
                      borderRadius: 999,
                      background: "var(--md-sys-color-primary-container)",
                      transform: `translate3d(${activeMobileIndex * 100}%, 0, 0)`,
                      transition: "transform 260ms var(--md-sys-motion-spring-fast-spatial)",
                      willChange: "transform",
                      pointerEvents: "none",
                      zIndex: 0,
                    }}
                  />
                ) : null}
                {chrome.mobileTabs.map((tab) => {
                  const Icon = tab.icon
                  return (
                    <a
                      key={`${tab.pluginId}:${tab.id}`}
                      href={tab.href}
                      aria-current={tab.isActive ? "page" : undefined}
                      aria-label={tab.title}
                      title={tab.title}
                      onClick={(e) => {
                        setDrawerOpen(false)
                        if (!tab.isActive) void haptics.perform("segmentTick")
                        handleLinkClick(e, tab.onNavigate)
                      }}
                      className="active:scale-95"
                      style={{
                        position: "relative",
                        zIndex: 1,
                        flex: "1 1 0%",
                        minWidth: 0,
                        height: "100%",
                        borderRadius: 999,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 5,
                        paddingInline: 6,
                        textDecoration: "none",
                        color: tab.isActive
                          ? "var(--md-sys-color-on-primary-container)"
                          : "var(--md-sys-color-on-surface-variant)",
                        transition: "color 150ms var(--md-sys-motion-effects), transform 140ms ease",
                        WebkitTapHighlightColor: "transparent",
                      }}
                    >
                      <Icon className="size-[19px] shrink-0" />
                      <span
                        style={{
                          fontSize: 12,
                          fontWeight: tab.isActive ? 700 : 500,
                          lineHeight: 1,
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {tab.title}
                      </span>
                    </a>
                  )
                })}
              </nav>
              <button
                type="button"
                data-m3e-floating-search=""
                data-m3e-ripple=""
                aria-label={t("shell.searchPlaceholder")}
                onClick={() => {
                  setDrawerOpen(false)
                  void haptics.perform("tap")
                  setSearchOpen(true)
                }}
                className="pointer-events-auto inline-flex size-14 shrink-0 items-center justify-center rounded-full active:scale-92"
                style={{
                  border: "none",
                  cursor: "pointer",
                  background: "var(--md-sys-color-primary)",
                  color: "var(--md-sys-color-on-primary)",
                  boxShadow:
                    "0 4px 16px color-mix(in srgb, var(--md-sys-color-primary) 28%, transparent)",
                  transition: "transform 160ms var(--md-sys-motion-spring-fast-spatial)",
                }}
              >
                <Search size={20} />
              </button>
            </div>,
            document.body
          )
        : null}

      {/* Mobile Navigation Drawer: Diffuse Frosted Glass + Ambient Lime Aura (Floating Dock stays above) */}
      <AnimatePresence>
        {drawerOpen ? (
          <motion.div
            data-m3e-mobile-drawer=""
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={m3Spring(motionScheme, "fastEffects")}
            onClick={() => {
              void haptics.perform("toggleOff")
              setDrawerOpen(false)
            }}
            className="fixed inset-0 md:hidden"
            style={{ zIndex: 35, overflow: "hidden" }}
          >
            {/* Translucent frosted glass letting underlying page cards and colors clearly bloom through */}
            <div
              aria-hidden="true"
              style={{
                position: "absolute",
                inset: 0,
                backdropFilter: "blur(26px) saturate(1.75)",
                WebkitBackdropFilter: "blur(26px) saturate(1.75)",
                background: isDark
                  ? "linear-gradient(90deg, color-mix(in srgb, var(--md-sys-color-surface) 72%, transparent) 0%, color-mix(in srgb, var(--md-sys-color-surface) 40%, transparent) 52%, color-mix(in srgb, var(--md-sys-color-surface) 10%, transparent) 100%)"
                  : "linear-gradient(90deg, color-mix(in srgb, var(--md-sys-color-surface) 70%, transparent) 0%, color-mix(in srgb, var(--md-sys-color-surface) 38%, transparent) 52%, color-mix(in srgb, var(--md-sys-color-surface) 8%, transparent) 100%)",
                pointerEvents: "none",
              }}
            />

            <motion.nav
              aria-label={t("shell.primaryNav")}
              initial={{ x: -32, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: -24, opacity: 0 }}
              transition={m3Spring(motionScheme, "fastSpatial")}
              onClick={(e) => e.stopPropagation()}
              style={{
                position: "relative",
                zIndex: 1,
                width: "82vw",
                maxWidth: 332,
                height: "100%",
                paddingInline: 24,
                paddingTop: "calc(28px + var(--safe-area-inset-top, env(safe-area-inset-top, 0px)))",
                paddingBottom: "calc(120px + var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px)))",
                display: "flex",
                flexDirection: "column",
                gap: 26,
                overflowY: "auto",
                overscrollBehavior: "contain",
                color: "var(--md-sys-color-on-surface)",
              }}
            >
              {/* Quick theme & studio pills moved from mobile topbar so page titles & filters stay spacious */}
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <button
                  type="button"
                  data-m3e-ripple=""
                  aria-label={t("shell.openStudio")}
                  onClick={() => {
                    void haptics.perform("tap")
                    setDrawerOpen(false)
                    openStudio()
                  }}
                  style={{
                    flex: 1,
                    height: 40,
                    paddingInline: 14,
                    border: "none",
                    borderRadius: 999,
                    background: "var(--md-sys-color-tertiary-container)",
                    color: "var(--md-sys-color-on-tertiary-container)",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 8,
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  <Palette size={16} />
                  <span className="truncate">{t("shell.openStudio")}</span>
                </button>
                <button
                  type="button"
                  data-m3e-ripple=""
                  aria-label={t("shell.toggleTheme")}
                  onClick={() => {
                    void haptics.perform(isDark ? "toggleOff" : "toggleOn")
                    setColorMode(isDark ? "light" : "dark")
                  }}
                  style={{
                    width: 40,
                    height: 40,
                    flexShrink: 0,
                    border: "none",
                    borderRadius: 999,
                    background: "var(--md-sys-color-secondary-container)",
                    color: "var(--md-sys-color-on-secondary-container)",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                  }}
                >
                  {isDark ? <Moon size={17} /> : <Sun size={17} />}
                </button>
              </div>
              {/* Primary shortcuts: clean editorial hierarchy without heavy boxes */}
              {drawerSections.primaryItems.length > 0 ? (
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  {drawerSections.primaryItems.map((item) => {
                    const Icon = item.icon
                    return (
                      <a
                        key={`drawer-main:${item.pluginId}:${item.id}`}
                        href={item.href}
                        onClick={(e) => {
                          if (!item.isActive) void haptics.perform("segmentTick")
                          setDrawerOpen(false)
                          handleLinkClick(e, item.onNavigate)
                        }}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 16,
                          padding: "10px 4px",
                          borderRadius: 14,
                          textDecoration: "none",
                          color: item.isActive
                            ? "var(--md-sys-color-primary)"
                            : "var(--md-sys-color-on-surface)",
                          fontWeight: item.isActive ? 800 : 600,
                          fontSize: 19,
                          letterSpacing: "-0.02em",
                        }}
                      >
                        <Icon className="size-[22px] shrink-0" />
                        <span className="truncate">{item.title}</span>
                      </a>
                    )
                  })}
                </div>
              ) : null}

              {/* Grouped feature lists: airy, borderless, quiet section headers */}
              {drawerSections.groups.map(([groupTitle, items]) => (
                <div key={`drawer-group:${groupTitle}`} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  <div
                    style={{
                      paddingInline: 4,
                      fontSize: 13,
                      fontWeight: 600,
                      color: "var(--md-sys-color-on-surface-variant)",
                      opacity: 0.72,
                    }}
                  >
                    {groupTitle}
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                    {items.map((item) => {
                      const Icon = item.icon
                      return (
                        <a
                          key={`drawer:${item.pluginId}:${item.id}`}
                          href={item.href}
                          onClick={(e) => {
                            if (!item.isActive) void haptics.perform("segmentTick")
                            setDrawerOpen(false)
                            handleLinkClick(e, item.onNavigate)
                          }}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 13,
                            padding: "10px 4px",
                            borderRadius: 12,
                            textDecoration: "none",
                            color: item.isActive
                              ? "var(--md-sys-color-primary)"
                              : "var(--md-sys-color-on-surface)",
                            fontWeight: item.isActive ? 700 : 500,
                            fontSize: 15.5,
                            opacity: item.isActive ? 1 : 0.92,
                          }}
                        >
                          <Icon className="size-[18px] shrink-0 opacity-75" />
                          <span className="truncate">{item.title}</span>
                        </a>
                      )
                    })}
                  </div>
                </div>
              ))}

              {/* Quiet footer tools */}
              <div style={{ display: "flex", flexDirection: "column", gap: 4, paddingTop: 2 }}>
                <button
                  type="button"
                  data-m3e-ripple=""
                  onClick={() => {
                    void haptics.perform("tap")
                    setDrawerOpen(false)
                    openLab()
                  }}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 13,
                    padding: "10px 4px",
                    borderRadius: 12,
                    border: "none",
                    background: "transparent",
                    color: "var(--md-sys-color-primary)",
                    fontWeight: 600,
                    fontSize: 15,
                    textAlign: "left",
                    cursor: "pointer",
                  }}
                >
                  <Sparkles size={18} />
                  <span>{t("shell.openLab")}</span>
                </button>
                <button
                  type="button"
                  data-m3e-ripple=""
                  onClick={() => {
                    void haptics.perform("tap")
                    setDrawerOpen(false)
                    selectShell()
                  }}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 13,
                    padding: "9px 4px",
                    borderRadius: 12,
                    border: "none",
                    background: "transparent",
                    color: "var(--md-sys-color-on-surface-variant)",
                    fontWeight: 500,
                    fontSize: 14,
                    textAlign: "left",
                    cursor: "pointer",
                    opacity: 0.78,
                  }}
                >
                  <Undo2 size={17} />
                  <span>{t("shell.restoreDefault")}</span>
                </button>
              </div>
            </motion.nav>

            {/* Soft bottom fade so scrolled rows melt behind the floating glass dock */}
            <div
              aria-hidden="true"
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                bottom: 0,
                height: "calc(114px + var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px)))",
                background:
                  "linear-gradient(180deg, transparent 0%, color-mix(in srgb, var(--md-sys-color-surface) 78%, transparent) 68%, color-mix(in srgb, var(--md-sys-color-surface) 94%, transparent) 100%)",
                pointerEvents: "none",
                zIndex: 2,
              }}
            />
          </motion.div>
        ) : null}
      </AnimatePresence>

      <PullRefreshMorphPortal haptics={haptics} routeKey={chrome.routeKey} />

      {/* Expressive Search Modal */}
      <AnimatePresence>
        {searchOpen ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={m3Spring(motionScheme, "fastEffects")}
            onClick={() => setSearchOpen(false)}
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 70,
              background: "rgba(0, 0, 0, 0.42)",
              backdropFilter: "blur(6px)",
              WebkitBackdropFilter: "blur(6px)",
              display: "flex",
              alignItems: "flex-start",
              justifyContent: "center",
              padding: 16,
              paddingTop: "calc(56px + var(--safe-area-inset-top, env(safe-area-inset-top, 0px)))",
              paddingBottom: "calc(24px + var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px)))",
            }}
          >
            <motion.div
              data-m3e-search-dialog=""
              initial={{ opacity: 0, scale: 0.94, y: -12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: -10 }}
              transition={m3Spring(motionScheme, "fastSpatial")}
              onClick={(e) => e.stopPropagation()}
              style={{
                width: "100%",
                maxWidth: 540,
                maxHeight: "min(68dvh, 520px)",
                borderRadius: 28,
                padding: 14,
                background: "var(--md-sys-color-surface-container-high)",
                color: "var(--md-sys-color-on-surface)",
                boxShadow: "0 18px 44px rgba(0, 0, 0, 0.28)",
                display: "flex",
                flexDirection: "column",
                gap: 10,
                overflow: "hidden",
              }}
            >
              <ExpressiveSearchBar
                value={searchQuery}
                onChange={setSearchQuery}
                placeholder={t("shell.searchPlaceholder")}
                haptics={hapticHooks}
                trailing={
                  <button
                    type="button"
                    data-m3e-ripple=""
                    onClick={() => setSearchOpen(false)}
                    style={{
                      border: "none",
                      background: "transparent",
                      color: "var(--md-sys-color-on-surface-variant)",
                      cursor: "pointer",
                    }}
                  >
                    <X size={18} />
                  </button>
                }
              />
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 4,
                  flex: 1,
                  minHeight: 0,
                  paddingBottom: 6,
                  overflowY: "auto",
                  overscrollBehavior: "contain",
                }}
              >
                {filteredSearchItems.length === 0 ? (
                  <div style={{ padding: 20, textAlign: "center", fontSize: 13.5, color: "var(--md-sys-color-on-surface-variant)" }}>
                    {t("shell.searchEmpty")}
                  </div>
                ) : (
                  filteredSearchItems.map((item) => {
                    const Icon = item.icon
                    return (
                      <button
                        key={`search:${item.pluginId}:${item.id}`}
                        type="button"
                        data-m3e-ripple=""
                        onClick={() => {
                          if (!item.isActive) void haptics.perform("segmentTick")
                          setSearchOpen(false)
                          setSearchQuery("")
                          item.onNavigate()
                        }}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 12,
                          minHeight: 44,
                          padding: "10px 14px",
                          borderRadius: 16,
                          border: "none",
                          background: item.isActive
                            ? "var(--md-sys-color-secondary-container)"
                            : "transparent",
                          color: item.isActive
                            ? "var(--md-sys-color-on-secondary-container)"
                            : "inherit",
                          cursor: "pointer",
                          textAlign: "left",
                          fontSize: 14,
                          fontWeight: 600,
                          flexShrink: 0,
                        }}
                      >
                        <Icon className="size-4 shrink-0" />
                        <span>{item.title}</span>
                      </button>
                    )
                  })
                )}
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  )

  return (
    <MotionConfig reducedMotion="user">
      <BackLayerProvider registerBackHandler={registerBackHandler}>
        <TooltipProvider>
          {renderSlotChain("shell.gate", shellBody)}
          {overlayNode}
          <Toaster theme={isDark ? "dark" : "light"} />
        </TooltipProvider>
      </BackLayerProvider>
    </MotionConfig>
  )
}
