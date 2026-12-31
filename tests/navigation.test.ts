import { formatRouteHref } from "@orahako/sdk"
import { describe, expect, it, vi } from "vitest"
import { buildShellNavigation } from "../src/navigation"

const profile = {
  pluginId: "orahako.profile",
  id: "profile-tab",
  page: "me",
  group: "main",
  icon: () => null,
  titleKey: "nav.me",
  title: "我的",
  params: { section: "info" },
  primary: true,
  sidebar: false,
  order: 20,
}
const page = {
  pluginId: profile.pluginId,
  id: profile.page,
  component: () => null,
  generation: 1,
  dictionary: { zh: { nav: { me: "我的" } }, en: { nav: { me: "Me" } } },
}

function context() {
  return {
    router: { href: formatRouteHref, push: vi.fn(), replace: vi.fn() },
    i18n: { translate: (_pluginId: string, key: string) => key },
  }
}

describe("shell navigation", () => {
  it("keeps a mobile-only primary tab out of the sidebar without losing its icon or route", () => {
    const ctx = context()
    const home = {
      pluginId: "dashboard",
      id: "home",
      page: "home",
      group: "main",
      icon: () => null,
      primary: true,
      order: 10,
    }
    const extra = { ...home, id: "more", page: "more", primary: false }
    const { navItems, mobileTabs } = buildShellNavigation(
      [profile, home, extra],
      [page],
      page,
      "en",
      ctx
    )

    expect(navItems.map((item) => item.id)).toEqual(["home", "more"])
    expect(mobileTabs.map((item) => item.id)).toEqual(["home", "profile-tab"])
    const target = { pluginId: profile.pluginId, pageId: profile.page, params: profile.params }
    expect(mobileTabs[1]).toMatchObject({
      title: "Me",
      icon: profile.icon,
      isActive: true,
      href: formatRouteHref(target),
    })
    navItems[0].onNavigate()
    mobileTabs[1].onNavigate()
    expect(ctx.router.push).toHaveBeenCalledWith({ pluginId: home.pluginId, pageId: home.page })
    expect(ctx.router.replace).toHaveBeenCalledWith(target)
  })

  it("uses the target plugin and page dictionary on both surfaces, falling back to literals", () => {
    const other = { ...page, pluginId: "other", dictionary: { nav: { me: "Other" } } }
    const visible = { ...profile, sidebar: true }
    const missing = { ...visible, id: "missing", page: "unknown" }
    const { navItems, mobileTabs } = buildShellNavigation(
      [visible, missing],
      [other, page],
      other,
      "en",
      context()
    )
    for (const items of [navItems, mobileTabs]) {
      expect(items.map((item) => item.title)).toEqual(["Me", "我的"])
    }
  })

  it("still falls back to the first five sorted entries when no primary tabs exist", () => {
    const items = [6, 3, 1, 4, 2, 5].map((order) => ({
      ...profile,
      id: String(order),
      order,
      primary: false,
    }))
    const { mobileTabs } = buildShellNavigation(items, [], undefined, "zh", context())
    expect(mobileTabs.map((item) => item.id)).toEqual(["1", "2", "3", "4", "5"])
  })
})
