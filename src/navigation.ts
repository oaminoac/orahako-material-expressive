import {
  resolveContributionText,
  type PluginAppNavigationDefinition,
  type PluginI18nService,
  type PluginLocale,
  type PluginNavigationContribution,
  type PluginPageContribution,
  type PluginRouterService,
} from "@orahako/sdk"
import type { ExpressiveNavItem } from "./expressive-shell"

export type AppNavContribution = PluginNavigationContribution & PluginAppNavigationDefinition

export function buildShellNavigation(
  appNav: readonly AppNavContribution[],
  pages: readonly PluginPageContribution[],
  activePage: PluginPageContribution | undefined,
  locale: PluginLocale,
  ctx: {
    router: Pick<PluginRouterService, "href" | "push" | "replace">
    i18n: Pick<PluginI18nService, "translate">
  }
) {
  const sortedNav = [...appNav].sort((a, b) => (a.order ?? 100) - (b.order ?? 100))
  const hasPrimary = sortedNav.some((item) => item.primary === true)
  const navItems: ExpressiveNavItem[] = []
  const mobileTabs: ExpressiveNavItem[] = []

  for (const item of sortedNav) {
    const targetPage = pages.find(
      (page) => page.pluginId === item.pluginId && page.id === item.page
    )
    const title = resolveContributionText({
      dictionary: targetPage?.dictionary,
      key: item.titleKey,
      literal: item.title,
      fallback: item.id,
      locale,
      pluginId: item.pluginId,
      i18n: ctx.i18n,
    })
    const target = { pluginId: item.pluginId, pageId: item.page, params: item.params }
    const link = {
      id: item.id,
      pluginId: item.pluginId,
      pageId: item.page,
      title,
      href: ctx.router.href(target),
      icon: item.icon,
      group: item.group,
      primary: item.primary === true,
      isActive: activePage?.pluginId === item.pluginId && activePage?.id === item.page,
    }

    if (item.sidebar !== false) {
      navItems.push({ ...link, onNavigate: () => ctx.router.push(target) })
    }
    if (mobileTabs.length < 5 && (!hasPrimary || link.primary)) {
      mobileTabs.push({ ...link, onNavigate: () => ctx.router.replace(target) })
    }
  }
  return { navItems, mobileTabs }
}
