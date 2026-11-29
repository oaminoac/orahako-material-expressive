import { useMemo, useState, type MouseEvent } from "react"
import { AnimatePresence, MotionConfig, motion } from "motion/react"
import {
  ArrowLeft,
  Menu,
  Moon,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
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
  ExpressiveSearchBar,
  MaterialShapeMorph,
} from "./components/expressive-kit"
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

export interface ExpressiveShellInject {
  readonly hooks: {
    readonly location: ObservableSource<RouteLocation>
    readonly ui: ObservableSource<PluginUIServiceSnapshot>
    readonly navRevision: ObservableSource<number>
    readonly appearance: ObservableSource<AppearanceSnapshot | null>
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
  haptics,
  resolveChrome,
  setColorMode,
  openLab,
  openStudio,
  handleBack,
  registerBackHandler,
}: ExpressiveShellProps) => {
  const location = useLocation()
  const uiSnapshot = useUi()
  const navRevision = useNavRevision()
  const appearance = useAppearance()
  const motionScheme = useStore((s) => s.motionScheme)
  const railExpanded = useStore((s) => s.railExpanded)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [drawerOpen, setDrawerOpen] = useState(false)

  const isDark = appearance?.isDark ?? false

  const chrome = useMemo(
    () => {
      void navRevision
      return resolveChrome(location, uiSnapshot, locale)
    },
    [location, uiSnapshot, locale, navRevision, resolveChrome]
  )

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
    compose: (preset: Parameters<ExpressiveHapticsController["compose"]>[0]) => {
      void haptics.compose(preset)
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
      }}
    >
      {/* Desktop / Tablet: Material 3 Expressive Wide Navigation Rail */}
      {!chrome.fullscreen ? (
        <motion.aside
          aria-label={t("shell.primaryNav")}
          className="hidden shrink-0 flex-col md:flex"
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
                position: "relative",
                overflow: "hidden",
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
          <div style={{ display: "flex", flexDirection: "column", gap: 4, flex: 1 }}>
            {chrome.navItems.map((item) => {
              const Icon = item.icon
              return (
                <a
                  key={`${item.pluginId}:${item.id}`}
                  href={item.href}
                  aria-current={item.isActive ? "page" : undefined}
                  onClick={(e) => {
                    if (!item.isActive) void haptics.perform("segmentTick")
                    handleLinkClick(e, item.onNavigate)
                  }}
                  style={{
                    position: "relative",
                    display: "flex",
                    flexDirection: railExpanded ? "row" : "column",
                    alignItems: "center",
                    justifyContent: railExpanded ? "flex-start" : "center",
                    gap: railExpanded ? 12 : 4,
                    padding: railExpanded ? "10px 14px" : "6px 4px",
                    borderRadius: railExpanded ? 999 : 16,
                    textDecoration: "none",
                    color: item.isActive
                      ? "var(--md-sys-color-on-secondary-container)"
                      : "var(--md-sys-color-on-surface-variant)",
                    background:
                      railExpanded && item.isActive
                        ? "var(--md-sys-color-secondary-container)"
                        : "transparent",
                  }}
                >
                  <span
                    style={{
                      position: "relative",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      width: railExpanded ? 24 : 56,
                      height: railExpanded ? 24 : 32,
                      borderRadius: 999,
                    }}
                  >
                    {!railExpanded ? (
                      <motion.span
                        aria-hidden="true"
                        initial={false}
                        animate={{
                          scaleX: item.isActive ? 1 : 0.45,
                          opacity: item.isActive ? 1 : 0,
                        }}
                        transition={{
                          scaleX: m3Spring(motionScheme, "defaultSpatial"),
                          opacity: m3Spring(motionScheme, "fastEffects"),
                        }}
                        style={{
                          position: "absolute",
                          inset: 0,
                          borderRadius: 999,
                          background: "var(--md-sys-color-secondary-container)",
                        }}
                      />
                    ) : null}
                    <Icon className="relative z-10 size-5" />
                  </span>
                  <span
                    style={{
                      fontSize: railExpanded ? 14 : 11,
                      fontWeight: item.isActive ? 700 : 500,
                      maxWidth: railExpanded ? 170 : 72,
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
          <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 12 }}>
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
                position: "relative",
                overflow: "hidden",
                height: 40,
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
        className="flex min-w-0 flex-1 flex-col"
        style={{
          paddingBottom: chrome.fullscreen
            ? "var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px))"
            : "calc(82px + var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px)))",
        }}
      >
        {/* Expressive Flexible Top App Bar */}
        {!chrome.fullscreen ? (
          <header
            style={{
              position: "sticky",
              top: 0,
              zIndex: 25,
              paddingTop: "calc(10px + var(--safe-area-inset-top, env(safe-area-inset-top, 0px)))",
              paddingBottom: 10,
              paddingInline: 16,
              background: "color-mix(in srgb, var(--md-sys-color-surface) 92%, transparent)",
              backdropFilter: "blur(14px)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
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
                    position: "relative",
                    overflow: "hidden",
                    width: 40,
                    height: 40,
                    borderRadius: 999,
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
                  className="md:hidden"
                  data-m3e-ripple=""
                  aria-label={t("shell.more")}
                  onClick={() => {
                    void haptics.perform("tap")
                    setDrawerOpen(true)
                  }}
                  style={{
                    position: "relative",
                    overflow: "hidden",
                    width: 40,
                    height: 40,
                    borderRadius: 999,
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
                  <Menu size={19} />
                </button>
              )}
              <motion.h1
                key={chrome.pageTitle}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={m3Spring(motionScheme, "fastSpatial")}
                style={{
                  fontSize: 20,
                  fontWeight: 800,
                  letterSpacing: "-0.025em",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                  margin: 0,
                }}
              >
                {chrome.pageTitle}
              </motion.h1>
              {activityNode}
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
              {headerActionsNode}
              <button
                type="button"
                data-m3e-ripple=""
                aria-label={t("shell.searchPlaceholder")}
                onClick={() => {
                  void haptics.perform("tap")
                  setSearchOpen(true)
                }}
                style={{
                  position: "relative",
                  overflow: "hidden",
                  width: 40,
                  height: 40,
                  borderRadius: 999,
                  border: "none",
                  background: "var(--md-sys-color-surface-container-high)",
                  color: "var(--md-sys-color-on-surface)",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                }}
              >
                <Search size={18} />
              </button>
              <button
                type="button"
                data-m3e-ripple=""
                aria-label={t("shell.openStudio")}
                onClick={() => {
                  void haptics.perform("tap")
                  openStudio()
                }}
                style={{
                  position: "relative",
                  overflow: "hidden",
                  width: 40,
                  height: 40,
                  borderRadius: 999,
                  border: "none",
                  background: "var(--md-sys-color-tertiary-container)",
                  color: "var(--md-sys-color-on-tertiary-container)",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                }}
              >
                <Palette size={18} />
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
                  position: "relative",
                  overflow: "hidden",
                  width: 40,
                  height: 40,
                  borderRadius: 999,
                  border: "none",
                  background: "var(--md-sys-color-secondary-container)",
                  color: "var(--md-sys-color-on-secondary-container)",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                }}
              >
                {isDark ? <Moon size={18} /> : <Sun size={18} />}
              </button>
            </div>
          </header>
        ) : null}

        {bannerNode ? (
          <div style={{ paddingInline: 16, paddingTop: 8, display: "flex", flexDirection: "column", gap: 10 }}>
            {bannerNode}
          </div>
        ) : null}

        {/* Animated Page Outlet */}
        <motion.div
          key={chrome.routeKey}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={m3Spring(motionScheme, "defaultSpatial")}
          className={chrome.fullscreen ? "flex min-h-0 flex-1 flex-col" : "mx-auto w-full max-w-6xl flex-1 p-4 md:p-7"}
        >
          {children ?? <p>{t("shell.empty")}</p>}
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

      {/* Mobile: Material 3 Expressive Short Navigation Bar with Spring Pill Indicators */}
      {!chrome.fullscreen && chrome.mobileTabs.length > 0 ? (
        <nav
          aria-label={t("shell.primaryNav")}
          className="fixed inset-x-0 bottom-0 z-40 grid md:hidden"
          style={{
            gridTemplateColumns: `repeat(${chrome.mobileTabs.length}, minmax(0, 1fr))`,
            background: "var(--md-sys-color-surface-container)",
            paddingTop: 8,
            paddingBottom: "calc(8px + var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px)))",
            paddingInline: 8,
            boxShadow: "0 -2px 16px rgba(0, 0, 0, 0.08)",
          }}
        >
          {chrome.mobileTabs.map((tab) => {
            const Icon = tab.icon
            return (
              <a
                key={`${tab.pluginId}:${tab.id}`}
                href={tab.href}
                aria-current={tab.isActive ? "page" : undefined}
                onClick={(e) => {
                  if (!tab.isActive) void haptics.perform("segmentTick")
                  handleLinkClick(e, tab.onNavigate)
                }}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 4,
                  textDecoration: "none",
                  color: tab.isActive
                    ? "var(--md-sys-color-on-surface)"
                    : "var(--md-sys-color-on-surface-variant)",
                  minHeight: 48,
                }}
              >
                <span
                  style={{
                    position: "relative",
                    width: 60,
                    height: 32,
                    borderRadius: 999,
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <motion.span
                    aria-hidden="true"
                    initial={false}
                    animate={{
                      scaleX: tab.isActive ? 1 : 0.45,
                      opacity: tab.isActive ? 1 : 0,
                    }}
                    transition={{
                      scaleX: m3Spring(motionScheme, "defaultSpatial"),
                      opacity: m3Spring(motionScheme, "fastEffects"),
                    }}
                    style={{
                      position: "absolute",
                      inset: 0,
                      borderRadius: 999,
                      background: "var(--md-sys-color-secondary-container)",
                    }}
                  />
                  <motion.span
                    animate={{ scale: tab.isActive ? 1.06 : 1 }}
                    transition={m3Spring(motionScheme, "fastSpatial")}
                    style={{
                      position: "relative",
                      zIndex: 1,
                      display: "inline-flex",
                      color: tab.isActive
                        ? "var(--md-sys-color-on-secondary-container)"
                        : "var(--md-sys-color-on-surface-variant)",
                    }}
                  >
                    <Icon className="size-5" />
                  </motion.span>
                </span>
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: tab.isActive ? 700 : 500,
                    lineHeight: 1,
                    maxWidth: 68,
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
      ) : null}

      {/* Mobile Navigation Drawer Overlay */}
      <AnimatePresence>
        {drawerOpen ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={m3Spring(motionScheme, "fastEffects")}
            onClick={() => setDrawerOpen(false)}
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 60,
              background: "rgba(0, 0, 0, 0.36)",
              display: "flex",
            }}
          >
            <motion.div
              initial={{ x: -300 }}
              animate={{ x: 0 }}
              exit={{ x: -300 }}
              transition={m3Spring(motionScheme, "defaultSpatial")}
              onClick={(e) => e.stopPropagation()}
              style={{
                width: 296,
                maxWidth: "84vw",
                height: "100%",
                background: "var(--md-sys-color-surface-container-low)",
                borderTopRightRadius: 28,
                borderBottomRightRadius: 28,
                padding: 16,
                paddingTop: "calc(16px + var(--safe-area-inset-top, env(safe-area-inset-top, 0px)))",
                display: "flex",
                flexDirection: "column",
                gap: 8,
                overflowY: "auto",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "6px 8px" }}>
                <strong style={{ fontSize: 16 }}>Material 3 Expressive</strong>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  style={{
                    border: "none",
                    background: "transparent",
                    color: "var(--md-sys-color-on-surface-variant)",
                    cursor: "pointer",
                  }}
                >
                  <X size={20} />
                </button>
              </div>
              {chrome.navItems.map((item) => {
                const Icon = item.icon
                return (
                  <a
                    key={`drawer:${item.pluginId}:${item.id}`}
                    href={item.href}
                    onClick={(e) => {
                      void haptics.perform("segmentTick")
                      setDrawerOpen(false)
                      handleLinkClick(e, item.onNavigate)
                    }}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 12,
                      padding: "12px 16px",
                      borderRadius: 999,
                      textDecoration: "none",
                      background: item.isActive
                        ? "var(--md-sys-color-secondary-container)"
                        : "transparent",
                      color: item.isActive
                        ? "var(--md-sys-color-on-secondary-container)"
                        : "var(--md-sys-color-on-surface)",
                      fontWeight: item.isActive ? 700 : 500,
                      fontSize: 14,
                    }}
                  >
                    <Icon className="size-5" />
                    <span>{item.title}</span>
                  </a>
                )
              })}
              <div style={{ marginTop: "auto", paddingTop: 12, display: "flex", flexDirection: "column", gap: 8 }}>
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false)
                    openLab()
                  }}
                  style={{
                    height: 44,
                    borderRadius: 999,
                    border: "none",
                    background: "var(--md-sys-color-primary-container)",
                    color: "var(--md-sys-color-on-primary-container)",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  {t("shell.openLab")}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false)
                    selectShell()
                  }}
                  style={{
                    height: 42,
                    borderRadius: 999,
                    border: "1px solid var(--md-sys-color-outline-variant)",
                    background: "transparent",
                    color: "var(--md-sys-color-on-surface)",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  {t("shell.restoreDefault")}
                </button>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>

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
              background: "rgba(0, 0, 0, 0.36)",
              display: "flex",
              alignItems: "flex-start",
              justifyContent: "center",
              padding: 16,
              paddingTop: "calc(24px + var(--safe-area-inset-top, env(safe-area-inset-top, 0px)))",
            }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: -12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: -10 }}
              transition={m3Spring(motionScheme, "fastSpatial")}
              onClick={(e) => e.stopPropagation()}
              style={{
                width: "100%",
                maxWidth: 540,
                borderRadius: 28,
                padding: 14,
                background: "var(--md-sys-color-surface-container-high)",
                color: "var(--md-sys-color-on-surface)",
                boxShadow: "0 18px 44px rgba(0, 0, 0, 0.28)",
                display: "flex",
                flexDirection: "column",
                gap: 10,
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
              <div style={{ display: "flex", flexDirection: "column", gap: 4, maxHeight: 320, overflowY: "auto" }}>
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
                        onClick={() => {
                          void haptics.perform("segmentTick")
                          setSearchOpen(false)
                          setSearchQuery("")
                          item.onNavigate()
                        }}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 12,
                          padding: "11px 14px",
                          borderRadius: 14,
                          border: "none",
                          background: item.isActive
                            ? "var(--md-sys-color-secondary-container)"
                            : "transparent",
                          color: "inherit",
                          cursor: "pointer",
                          textAlign: "left",
                          fontSize: 14,
                          fontWeight: 600,
                        }}
                      >
                        <Icon className="size-4" />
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
