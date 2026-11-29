import { useRef, useState } from "react"
import { motion } from "motion/react"
import {
  Bell,
  Bookmark,
  Calendar,
  Check,
  Heart,
  Layers,
  Palette,
  Play,
  RefreshCw,
  Send,
  Share2,
  SlidersHorizontal,
  Sparkles,
  Star,
  Vibrate,
  Zap,
} from "lucide-react"
import { toast } from "sonner"
import type { DerivedComponentProps, SlotComponent } from "@orahako/sdk"
import {
  CircularWavyProgress,
  ConnectedButtonGroup,
  ExpandableFabMenu,
  ExpressiveButton,
  ExpressiveLoadingIndicator,
  ExpressiveSearchBar,
  ExpressiveSegmentedList,
  FloatingToolbar,
  LinearWavyProgress,
  MaterialShapeMorph,
  SplitButton,
} from "./components/expressive-kit"
import type { ExpressiveDictionary } from "./dictionary"
import { useHapticCapabilities, type ExpressiveHapticsController, type NativeHapticEffect, type NativeHapticPreset } from "./haptics"
import {
  m3Spring,
  M3_MOTION_SCHEMES,
  type M3MotionTokenKey,
} from "./motion"
import { getMaterialShapePath, MATERIAL_SHAPE_NAMES, type MaterialShapeName } from "./shapes"
import type { ExpressiveStoreInstance } from "./store"

export interface ExpressiveLabInject {
  readonly haptics: ExpressiveHapticsController
}

export type ExpressiveLabProps = DerivedComponentProps<
  Record<string, never>,
  ExpressiveDictionary,
  undefined,
  ExpressiveStoreInstance,
  ExpressiveLabInject
>

type LabTab = "components" | "shapes" | "motion" | "haptics" | "tokens"

const SEMANTIC_HAPTIC_LIST: readonly {
  readonly effect: NativeHapticEffect
  readonly title: string
  readonly desc: string
}[] = [
  { effect: "tap", title: "VIRTUAL_KEY (tap)", desc: "主按钮 / FAB 按下轻触" },
  { effect: "toggleOn", title: "TOGGLE_ON (API 34+)", desc: "开关 / 收藏打开瞬间" },
  { effect: "toggleOff", title: "TOGGLE_OFF (API 34+)", desc: "开关 / 收藏关闭瞬间" },
  { effect: "segmentTick", title: "SEGMENT_TICK (API 34+)", desc: "切底栏 / 连通按钮组 / 切周次" },
  { effect: "segmentFrequentTick", title: "SEGMENT_FREQUENT_TICK", desc: "滑块连续滑动极轻刻度" },
  { effect: "thresholdActivate", title: "GESTURE_THRESHOLD_ACTIVATE", desc: "下拉刷新 / 抽屉越过触发阈值" },
  { effect: "thresholdDeactivate", title: "GESTURE_THRESHOLD_DEACTIVATE", desc: "拉回取消阈值" },
  { effect: "dragStart", title: "DRAG_START (API 34+)", desc: "长按提起总览挂件卡片" },
  { effect: "gestureEnd", title: "GESTURE_END (API 30+)", desc: "抽屉或拖拽落位" },
  { effect: "confirm", title: "CONFIRM (API 30+)", desc: "登录 / 同步 / 提交成功" },
  { effect: "reject", title: "REJECT (API 30+)", desc: "表单错误 / 请求失败" },
]

const COMPOSED_HAPTIC_LIST: readonly {
  readonly preset: NativeHapticPreset
  readonly title: string
  readonly desc: string
}[] = [
  { preset: "springBounce", title: "Spring Bounce", desc: "CLICK + LOW_TICK 双段弹簧回弹" },
  { preset: "expand", title: "Expand", desc: "QUICK_RISE → QUICK_FALL 展开舒张" },
  { preset: "resist", title: "Resist", desc: "LOW_TICK → TICK 阻尼拉满张力" },
  { preset: "wobble", title: "Wobble", desc: "SPIN 双重旋转摆动" },
  { preset: "thud", title: "Thud", desc: "THUD 面板落底沉稳撞击" },
  { preset: "celebration", title: "Celebration", desc: "成绩抽卡揭晓包络波形 / 三段爆发" },
]

const COLOR_ROLE_GROUPS: readonly {
  readonly group: string
  readonly roles: readonly { readonly name: string; readonly bg: string; readonly fg: string }[]
}[] = [
  {
    group: "Primary / Secondary / Tertiary",
    roles: [
      { name: "Primary", bg: "var(--md-sys-color-primary)", fg: "var(--md-sys-color-on-primary)" },
      { name: "Primary Container", bg: "var(--md-sys-color-primary-container)", fg: "var(--md-sys-color-on-primary-container)" },
      { name: "Secondary", bg: "var(--md-sys-color-secondary)", fg: "var(--md-sys-color-on-secondary)" },
      { name: "Secondary Container", bg: "var(--md-sys-color-secondary-container)", fg: "var(--md-sys-color-on-secondary-container)" },
      { name: "Tertiary", bg: "var(--md-sys-color-tertiary)", fg: "var(--md-sys-color-on-tertiary)" },
      { name: "Tertiary Container", bg: "var(--md-sys-color-tertiary-container)", fg: "var(--md-sys-color-on-tertiary-container)" },
      { name: "Error", bg: "var(--md-sys-color-error)", fg: "var(--md-sys-color-on-error)" },
      { name: "Error Container", bg: "var(--md-sys-color-error-container)", fg: "var(--md-sys-color-on-error-container)" },
    ],
  },
  {
    group: "5-Level Tone-Based Surface Containers",
    roles: [
      { name: "Surface", bg: "var(--md-sys-color-surface)", fg: "var(--md-sys-color-on-surface)" },
      { name: "Container Lowest", bg: "var(--md-sys-color-surface-container-lowest)", fg: "var(--md-sys-color-on-surface)" },
      { name: "Container Low", bg: "var(--md-sys-color-surface-container-low)", fg: "var(--md-sys-color-on-surface)" },
      { name: "Container", bg: "var(--md-sys-color-surface-container)", fg: "var(--md-sys-color-on-surface)" },
      { name: "Container High", bg: "var(--md-sys-color-surface-container-high)", fg: "var(--md-sys-color-on-surface)" },
      { name: "Container Highest", bg: "var(--md-sys-color-surface-container-highest)", fg: "var(--md-sys-color-on-surface)" },
      { name: "Inverse Surface", bg: "var(--md-sys-color-inverse-surface)", fg: "var(--md-sys-color-inverse-on-surface)" },
      { name: "Outline Variant", bg: "var(--md-sys-color-outline-variant)", fg: "var(--md-sys-color-on-surface)" },
    ],
  },
]

const SPRING_KEYS: readonly M3MotionTokenKey[] = [
  "fastSpatial",
  "defaultSpatial",
  "slowSpatial",
  "fastEffects",
  "defaultEffects",
  "slowEffects",
]

export const ExpressiveLabPage: SlotComponent<ExpressiveLabProps> = ({
  t,
  useStore,
  actions,
  haptics,
}: ExpressiveLabProps) => {
  const motionScheme = useStore((s) => s.motionScheme)
  const hapticsEnabled = useStore((s) => s.hapticsEnabled)
  const capabilities = useHapticCapabilities(haptics)
  const [tab, setTab] = useState<LabTab>("components")
  const [activeShape, setActiveShape] = useState<MaterialShapeName>("Cookie9Sided")
  const [shapeRotation, setShapeRotation] = useState(0)
  const [progress, setProgress] = useState(0.68)
  const [toggleSelected, setToggleSelected] = useState(false)
  const [toolbarActive, setToolbarActive] = useState("week")
  const [selectedListId, setSelectedListId] = useState("math")
  const [searchQuery, setSearchQuery] = useState("")
  const [springFlipped, setSpringFlipped] = useState(false)
  const [hapticResult, setHapticResult] = useState<string>()
  const hapticRequest = useRef(0)
  const canTestHaptics = hapticsEnabled && capabilities?.hasVibrator === true

  async function testHaptic(title: string, play: () => Promise<boolean>) {
    const request = ++hapticRequest.current
    const played = await play()
    if (request !== hapticRequest.current) return
    setHapticResult(
      played ? t("studio.hapticsAccepted", { effect: title }) : t("studio.hapticsUnavailable")
    )
  }

  const hapticHooks = {
    perform: (effect: NativeHapticEffect) => {
      void haptics.perform(effect)
    },
    compose: (preset: NativeHapticPreset) => {
      void haptics.compose(preset)
    },
  }

  return (
    <div data-m3e-palette="" style={{ display: "flex", flexDirection: "column", minWidth: 0, gap: 22, paddingBottom: 40 }}>
      {/* Hero Header */}
      <div
        style={{
          padding: "clamp(1rem, 5vw, 1.5rem)",
          borderRadius: 32,
          background: "var(--md-sys-color-surface-container)",
          color: "var(--md-sys-color-on-surface)",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 18,
        }}
      >
        <div style={{ maxWidth: 600 }}>
          <div style={{ fontSize: "clamp(1.25rem, 4.5vw, 1.5rem)", fontWeight: 800, letterSpacing: "-0.03em", lineHeight: 1.2 }}>
            {t("labTitle")}
          </div>
          <div style={{ fontSize: 13.5, color: "var(--md-sys-color-on-surface-variant)", marginTop: 8, lineHeight: 1.5 }}>
            {t("labSubtitle")}
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <ExpressiveLoadingIndicator size={58} contained />
          <CircularWavyProgress value={progress} size={58} thick />
        </div>
      </div>

      {/* Lab Section Switcher */}
      <ConnectedButtonGroup<LabTab>
        size="md"
        wrap
        value={tab}
        onChange={setTab}
        motionScheme={motionScheme}
        haptics={hapticHooks}
        options={[
          { value: "components", label: t("lab.tabComponents"), icon: <Layers size={15} /> },
          { value: "shapes", label: t("lab.tabShapes"), icon: <Sparkles size={15} /> },
          { value: "motion", label: t("lab.tabMotion"), icon: <Zap size={15} /> },
          { value: "haptics", label: t("lab.tabHaptics"), icon: <Vibrate size={15} /> },
          { value: "tokens", label: t("lab.tabTokens"), icon: <Palette size={15} /> },
        ]}
      />

      {/* TAB 1: Expressive Components Showcase */}
      {tab === "components" ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          {/* Buttons & Shape Morph */}
          <section
            style={{
              padding: 20,
              borderRadius: 28,
              background: "var(--md-sys-color-surface-container-low)",
              display: "flex",
              flexDirection: "column",
              gap: 14,
            }}
          >
            <div style={{ fontSize: 16, fontWeight: 700 }}>
              Expressive Buttons（5 样式 + 按压圆角形变 + Toggle 态切形）
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10 }}>
              <ExpressiveButton
                variant="filled"
                size="md"
                icon={<Send size={17} />}
                motionScheme={motionScheme}
                haptics={hapticHooks}
                onClick={() => toast.success("Filled Expressive Button 触发")}
              >
                发送教务同步
              </ExpressiveButton>
              <ExpressiveButton
                variant="tonal"
                size="md"
                selected={toggleSelected}
                icon={<Heart size={17} />}
                motionScheme={motionScheme}
                haptics={hapticHooks}
                hapticEffect={toggleSelected ? "toggleOff" : "toggleOn"}
                onClick={() => setToggleSelected((v) => !v)}
              >
                {toggleSelected ? "已收藏（Square 形变）" : "收藏（Round 胶囊）"}
              </ExpressiveButton>
              <ExpressiveButton
                variant="elevated"
                size="sm"
                icon={<Star size={15} />}
                motionScheme={motionScheme}
                haptics={hapticHooks}
              >
                Elevated
              </ExpressiveButton>
              <ExpressiveButton
                variant="outlined"
                size="sm"
                motionScheme={motionScheme}
                haptics={hapticHooks}
              >
                Outlined
              </ExpressiveButton>
              <SplitButton
                label="导出课表"
                icon={<Calendar size={16} />}
                motionScheme={motionScheme}
                haptics={hapticHooks}
                onPrimaryClick={() => {
                  void haptics.perform("confirm")
                  toast.success("已按默认格式导出 ICS 日历")
                }}
                menuActions={[
                  {
                    id: "ics",
                    label: "同步系统日历",
                    description: "写入 Android 系统日程",
                    icon: <Calendar size={16} />,
                    onSelect: () => toast.success("正在同步系统日历"),
                  },
                  {
                    id: "share",
                    label: "生成课表分享链接",
                    description: "好友扫码即可查看",
                    icon: <Share2 size={16} />,
                    onSelect: () => toast.success("已复制课表分享链接"),
                  },
                  {
                    id: "refresh",
                    label: "强制刷新教务数据",
                    description: "忽略本地缓存重新拉取",
                    icon: <RefreshCw size={16} />,
                    onSelect: () => toast.success("已发起强制刷新"),
                  },
                ]}
              />
            </div>
          </section>

          {/* Wavy Progress & Loading Indicator */}
          <section
            style={{
              padding: 20,
              borderRadius: 28,
              background: "var(--md-sys-color-surface-container-low)",
              display: "flex",
              flexDirection: "column",
              gap: 16,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
              <div style={{ fontSize: 16, fontWeight: 700 }}>
                WavyProgressIndicator（流动波浪）& LoadingIndicator（7 形状 650ms 循环形变）
              </div>
              <span style={{ fontWeight: 800, fontVariantNumeric: "tabular-nums" }}>
                {Math.round(progress * 100)}%
              </span>
            </div>
            <LinearWavyProgress value={progress} width={520} />
            <LinearWavyProgress value={progress} width={520} thick height={18} />
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 18 }}>
              <CircularWavyProgress value={progress} size={64} />
              <CircularWavyProgress value={progress} size={64} thick />
              <ExpressiveLoadingIndicator size={56} contained />
              <ExpressiveLoadingIndicator size={56} contained={false} />
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(progress * 100)}
                onChange={(e) => {
                  setProgress(Number(e.target.value) / 100)
                  void haptics.perform("segmentFrequentTick")
                }}
                style={{ flex: 1, minWidth: 160, accentColor: "var(--md-sys-color-primary)" }}
              />
            </div>
          </section>

          {/* Floating Toolbar & Expandable FAB Menu */}
          <section
            style={{
              padding: 20,
              borderRadius: 28,
              background: "var(--md-sys-color-surface-container-low)",
              display: "flex",
              flexWrap: "wrap",
              alignItems: "flex-end",
              justifyContent: "space-between",
              gap: 18,
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ fontSize: 16, fontWeight: 700 }}>
                FloatingToolbar（Standard & Vibrant 双色套）
              </div>
              <FloatingToolbar
                motionScheme={motionScheme}
                haptics={hapticHooks}
                actions={[
                  { id: "week", label: "周视图", icon: <Calendar size={18} />, active: toolbarActive === "week", onClick: () => setToolbarActive("week") },
                  { id: "filter", label: "筛选", icon: <SlidersHorizontal size={18} />, active: toolbarActive === "filter", onClick: () => setToolbarActive("filter") },
                  { id: "bookmark", label: "收藏", icon: <Bookmark size={18} />, active: toolbarActive === "bookmark", onClick: () => setToolbarActive("bookmark") },
                  { id: "notify", label: "提醒", icon: <Bell size={18} />, active: toolbarActive === "notify", onClick: () => setToolbarActive("notify") },
                ]}
              />
              <FloatingToolbar
                vibrant
                motionScheme={motionScheme}
                haptics={hapticHooks}
                actions={[
                  { id: "week", label: "本周课表", icon: <Calendar size={18} />, active: toolbarActive === "week", onClick: () => setToolbarActive("week") },
                  { id: "filter", label: "智能筛选", icon: <SlidersHorizontal size={18} />, active: toolbarActive === "filter", onClick: () => setToolbarActive("filter") },
                  { id: "bookmark", label: "重点标记", icon: <Bookmark size={18} />, active: toolbarActive === "bookmark", onClick: () => setToolbarActive("bookmark") },
                ]}
              />
            </div>

            <ExpandableFabMenu
              motionScheme={motionScheme}
              haptics={hapticHooks}
              items={[
                { id: "add-course", label: "添加自定义日程", icon: <Calendar size={17} />, onClick: () => toast.success("打开日程创建") },
                { id: "sync", label: "立即同步教务", icon: <RefreshCw size={17} />, onClick: () => toast.success("正在同步最新数据") },
                { id: "share", label: "分享本学期成绩单", icon: <Share2 size={17} />, onClick: () => toast.success("准备生成成绩海报") },
              ]}
            />
          </section>

          {/* Gmail / Pixel Segmented List + Search Bar */}
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <ExpressiveSearchBar
              value={searchQuery}
              onChange={setSearchQuery}
              placeholder="输入课程名筛选下方 Gmail 风格分组列表…"
              haptics={hapticHooks}
            />
            <ExpressiveSegmentedList
              header="M3 Expressive 分组列表 · 两像素接缝"
              motionScheme={motionScheme}
              haptics={hapticHooks}
              items={[
                {
                  id: "math",
                  overline: "必修 · 5.0 学分",
                  title: "高等数学（上）",
                  supporting: "东校区三教 204 · 满绩 4.0",
                  selected: selectedListId === "math",
                  leading: (
                    <MaterialShapeMorph shape="Cookie6Sided" size={38} fill="var(--md-sys-color-primary-container)">
                      <span style={{ fontSize: 13, fontWeight: 800, color: "var(--md-sys-color-on-primary-container)" }}>96</span>
                    </MaterialShapeMorph>
                  ),
                  trailing: selectedListId === "math" ? <Check size={18} /> : null,
                  onClick: () => setSelectedListId("math"),
                },
                {
                  id: "os",
                  overline: "专业核心 · 4.0 学分",
                  title: "操作系统原理",
                  supporting: "西校区信息馆 410 · 实验已完成",
                  selected: selectedListId === "os",
                  leading: (
                    <MaterialShapeMorph shape="SoftBurst" size={38} fill="var(--md-sys-color-tertiary-container)">
                      <span style={{ fontSize: 13, fontWeight: 800, color: "var(--md-sys-color-on-tertiary-container)" }}>93</span>
                    </MaterialShapeMorph>
                  ),
                  trailing: selectedListId === "os" ? <Check size={18} /> : null,
                  onClick: () => setSelectedListId("os"),
                },
                {
                  id: "net",
                  overline: "专业核心 · 3.5 学分",
                  title: "计算机网络",
                  supporting: "周五 3-4 节 · 提前 15 分钟原生闹钟提醒",
                  selected: selectedListId === "net",
                  leading: (
                    <MaterialShapeMorph shape="Clover4Leaf" size={38} fill="var(--md-sys-color-secondary-container)">
                      <span style={{ fontSize: 13, fontWeight: 800, color: "var(--md-sys-color-on-secondary-container)" }}>91</span>
                    </MaterialShapeMorph>
                  ),
                  trailing: selectedListId === "net" ? <Check size={18} /> : null,
                  onClick: () => setSelectedListId("net"),
                },
              ].filter(
                (row) =>
                  !searchQuery.trim() ||
                  row.title.includes(searchQuery.trim()) ||
                  (row.supporting?.includes(searchQuery.trim()) ?? false)
              )}
            />
          </div>
        </div>
      ) : null}

      {/* TAB 2: All 35 MaterialShapes Interactive Morph Stage */}
      {tab === "shapes" ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div
            style={{
              padding: 24,
              borderRadius: 32,
              background: "var(--md-sys-color-surface-container-low)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 14,
            }}
          >
            <MaterialShapeMorph
              shape={activeShape}
              size={180}
              rotateDeg={shapeRotation}
              fill="var(--md-sys-color-primary)"
              motionScheme={motionScheme}
            >
              <span
                style={{
                  fontSize: 14,
                  fontWeight: 800,
                  color: "var(--md-sys-color-on-primary)",
                  textAlign: "center",
                  paddingInline: 12,
                }}
              >
                {activeShape}
              </span>
            </MaterialShapeMorph>
            <div style={{ fontSize: 13, color: "var(--md-sys-color-on-surface-variant)" }}>
              点击下方形状，观察 SVG 轮廓的弹簧形变和触觉反馈。
            </div>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(104px, 1fr))",
              gap: 8,
            }}
          >
            {MATERIAL_SHAPE_NAMES.map((name) => {
              const selected = name === activeShape
              return (
                <motion.button
                  key={name}
                  type="button"
                  aria-pressed={selected}
                  data-m3e-ripple=""
                  whileTap={{ scale: 0.94 }}
                  transition={m3Spring(motionScheme, "fastSpatial")}
                  onClick={() => {
                    setActiveShape(name)
                    setShapeRotation((r) => r + 24)
                    void haptics.perform("segmentTick")
                  }}
                  style={{
                    position: "relative",
                    overflow: "hidden",
                    padding: "12px 8px",
                    borderRadius: selected ? 22 : 14,
                    border: selected
                      ? "2px solid var(--md-sys-color-primary)"
                      : "1px solid var(--md-sys-color-outline-variant)",
                    background: selected
                      ? "var(--md-sys-color-primary-container)"
                      : "var(--md-sys-color-surface-container-low)",
                    color: selected
                      ? "var(--md-sys-color-on-primary-container)"
                      : "var(--md-sys-color-on-surface)",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 6,
                    cursor: "pointer",
                  }}
                >
                  <svg width={42} height={42} viewBox="0 0 100 100" aria-hidden="true">
                    <path
                      d={getMaterialShapePath(name)}
                      fill={selected ? "var(--md-sys-color-primary)" : "var(--md-sys-color-secondary-container)"}
                    />
                  </svg>
                  <span style={{ fontSize: 11, fontWeight: 600, wordBreak: "break-word" }}>{name}</span>
                </motion.button>
              )
            })}
          </div>
        </div>
      ) : null}

      {/* TAB 3: 12 MotionScheme Springs Live Race */}
      {tab === "motion" ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10 }}>
            <ExpressiveButton
              variant="filled"
              size="md"
              icon={<Play size={16} />}
              motionScheme={motionScheme}
              haptics={hapticHooks}
              onClick={() => {
                setSpringFlipped((v) => !v)
                void haptics.compose("springBounce")
              }}
            >
              触发 6 组物理弹簧同台对比（快速连点可测中途可中断反向）
            </ExpressiveButton>
            <ConnectedButtonGroup
              options={[
                { value: "expressive", label: "Expressive" },
                { value: "standard", label: "Standard" },
              ]}
              value={motionScheme}
              onChange={(s) => actions.setMotionScheme(s)}
              motionScheme={motionScheme}
              haptics={hapticHooks}
            />
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {SPRING_KEYS.map((key) => {
              const spec = M3_MOTION_SCHEMES[motionScheme][key]
              const isSpatial = key.includes("Spatial")
              return (
                <div
                  key={key}
                  style={{
                    padding: "14px 16px",
                    borderRadius: 20,
                    background: "var(--md-sys-color-surface-container-low)",
                    display: "flex",
                    flexDirection: "column",
                    gap: 10,
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                    <strong>{key}</strong>
                    <span style={{ color: "var(--md-sys-color-on-surface-variant)", fontVariantNumeric: "tabular-nums" }}>
                      ζ={spec.dampingRatio} · k={spec.stiffness} · c={spec.damping}
                    </span>
                  </div>
                  <div
                    style={{
                      position: "relative",
                      height: 36,
                      borderRadius: 999,
                      background: "var(--md-sys-color-surface-container-highest)",
                      padding: 4,
                      display: "flex",
                      alignItems: "center",
                    }}
                  >
                    <motion.div
                      animate={{
                        x: springFlipped ? "calc(100% + 140px)" : 0,
                        scale: springFlipped && isSpatial ? 1.08 : 1,
                        borderRadius: springFlipped && isSpatial ? 10 : 999,
                      }}
                      transition={m3Spring(motionScheme, key)}
                      style={{
                        width: 68,
                        height: 28,
                        background: isSpatial
                          ? "var(--md-sys-color-primary)"
                          : "var(--md-sys-color-tertiary)",
                        color: isSpatial
                          ? "var(--md-sys-color-on-primary)"
                          : "var(--md-sys-color-on-tertiary)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: 11,
                        fontWeight: 700,
                      }}
                    >
                      {isSpatial ? "Spatial" : "Effects"}
                    </motion.div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      ) : null}

      {/* TAB 4: Android Native Haptics Playground */}
      {tab === "haptics" ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <p role="status" className="m-0 rounded-2xl bg-muted px-4 py-3 text-sm text-muted-foreground">
            {capabilities === undefined
              ? t("studio.hapticsLoading")
              : capabilities === null
                ? t("studio.hapticsHostMissing")
                : !capabilities.hasVibrator
                  ? t("studio.hapticsDeviceMissing")
                  : !hapticsEnabled
                    ? t("studio.hapticsDisabled")
                    : (hapticResult ?? t("studio.hapticsReady"))}
          </p>
          <ExpressiveSegmentedList
            header="第一层：Android HapticFeedbackConstants 语义触觉（免 VIBRATE 权限，严格跟随系统马达调校）"
            motionScheme={motionScheme}
            items={SEMANTIC_HAPTIC_LIST.map((item) => ({
              id: item.effect,
              title: item.title,
              supporting: item.desc,
              leading: <Vibrate size={18} />,
              trailing: canTestHaptics ? t("studio.hapticsTry") : undefined,
              onClick: canTestHaptics
                ? () => void testHaptic(item.title, () => haptics.perform(item.effect))
                : undefined,
            }))}
          />

          <ExpressiveSegmentedList
            header="第二/三层：Composition 原语编排 & Android 16 BasicEnvelope 连续包络"
            motionScheme={motionScheme}
            items={COMPOSED_HAPTIC_LIST.map((item) => ({
              id: item.preset,
              title: item.title,
              supporting: item.desc,
              leading: <Sparkles size={18} />,
              trailing: canTestHaptics ? t("studio.hapticsTry") : undefined,
              onClick: canTestHaptics
                ? () => void testHaptic(item.title, () => haptics.compose(item.preset))
                : undefined,
            }))}
          />
        </div>
      ) : null}

      {/* TAB 5: HCT 2025 Color Roles Inspector */}
      {tab === "tokens" ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {COLOR_ROLE_GROUPS.map((section) => (
            <div key={section.group} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div style={{ fontSize: 14, fontWeight: 700, color: "var(--md-sys-color-primary)" }}>
                {section.group}
              </div>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(175px, 1fr))",
                  gap: 10,
                }}
              >
                {section.roles.map((role) => (
                  <div
                    key={role.name}
                    style={{
                      padding: 16,
                      borderRadius: 20,
                      minHeight: 78,
                      background: role.bg,
                      color: role.fg,
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                      border: "1px solid color-mix(in srgb, var(--md-sys-color-outline-variant) 45%, transparent)",
                    }}
                  >
                    <span style={{ fontSize: 13.5, fontWeight: 700 }}>{role.name}</span>
                    <span style={{ fontSize: 11, opacity: 0.8 }}>{role.bg.replace("var(--md-sys-color-", "").replace(")", "")}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  )
}
