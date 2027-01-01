import { useState } from "react";
import {
  ArrowCounterClockwise, Buildings, CaretDown, DotsThree, Eye, Flower, Moon,
  Mountains, Question, Shuffle, Sun, TextAlignCenter, TextAlignLeft, TextAlignRight, Waves,
} from "@phosphor-icons/react";
import { useAppearanceTheme } from "../skills/sunny-ui-design/assets/appearance/AppearancePicker";
import { useStudioGlassControls } from "../skills/sunny-ui-design/assets/appearance/StudioControls";
import {
  Checkbox, RangeSlider, Switch, GlassActionButton, GlassBadge, GlassButton, GlassButtonGroup,
  GlassButtonGroupItem, GlassButtonGroupSeparator, GlassCard, GlassDateReel, GlassInput,
  GlassSearch, GlassSelect, GlassSlideToConfirm, GlassTabBar, GlassTabBarPanel, GlassTabs,
  GlassAccordion, GlassAccordionItem, GlassAccordionTrigger, GlassAccordionContent,
  GlassDialog, GlassDialogTrigger, GlassDialogContent, GlassDialogTitle, GlassDialogFooter, GlassDialogClose,
  GlassDropdownMenu, GlassDropdownMenuTrigger, GlassDropdownMenuContent, GlassDropdownMenuItem,
  GlassMenu, GlassMenuTrigger, GlassMenuContent, GlassMenuItem,
  GlassPopover, GlassPopoverTrigger, GlassPopoverContent, GlassPopoverTitle, GlassPopoverDescription, GlassPopoverClose,
  GlassToaster, toast, sweepFrom, sweepPage,
} from "../skills/sunny-ui-design/assets/appearance/GlassControls";
import { Print } from "./Print";
import "./glass-gallery.css";

const scenes = [
  { value: "mountains", label: "山间", icon: <Mountains/>, title: "山间手记", id: 0 },
  { value: "sea", label: "海岸", icon: <Waves/>, title: "潮汐图鉴", id: 1 },
  { value: "still", label: "静物", icon: <Flower/>, title: "色彩实验", id: 2 },
  { value: "city", label: "城市", icon: <Buildings/>, title: "晚霞归途", id: 3 },
];
const layers = [
  { value: "nature", label: "自然", icon: <Mountains/>, items: scenes.slice(0, 2) },
  { value: "life", label: "生活", icon: <Buildings/>, items: scenes.slice(2) },
].map(layer => ({
  ...layer, items: layer.items.map(({ value, icon, label, title }) => ({
    value, icon, label: title, description: label, keywords: [label],
  })),
}));
const alignment = [
  { value: "left", label: "居左", icon: <TextAlignLeft/> },
  { value: "center", label: "居中", icon: <TextAlignCenter/> },
  { value: "right", label: "居右", icon: <TextAlignRight/> },
];
const fonts = [
  { value: "serif", label: "宋体" }, { value: "sans", label: "黑体" }, { value: "kai", label: "楷体" },
];
function localDate(days = 0) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, "0")).join("-");
}
function initialCards() {
  return scenes.map(({ id, title }) => ({
    id, title, hue: 0, mirror: false, stamp: true, date: localDate(), align: "left", font: "serif",
  }));
}
type Postcard = ReturnType<typeof initialCards>[number];

function Artwork({ card }: { card: Postcard }) {
  return <div className="gallery-print" data-align={card.align} data-font={card.font}>
    <div className="gallery-pic" data-mirror={card.mirror}><Print {...card}/></div>
    <div className="gallery-caption">
      <strong>{card.title}</strong>
      {card.stamp && <time dateTime={card.date}>{card.date.replaceAll("-", " . ")}</time>}
    </div>
  </div>;
}

export default function GlassGallery() {
  const [theme, setTheme] = useAppearanceTheme();
  const { color, slider, field } = useStudioGlassControls();
  const [selected, select] = useState(scenes[0].value);
  const [cards, setCards] = useState(initialCards);
  const [saved, setSaved] = useState<Postcard>();
  const index = scenes.findIndex(item => item.value === selected);
  const card = cards[index];
  const edit = (patch: Partial<Postcard>) => setCards(all => all.map(c => c.id === card.id ? { ...c, ...patch } : c));
  const save = () => {
    setSaved(card);
    toast.success("已保存快照", { description: "刷新页面后，快照和本次编辑将清除。" });
  };
  const restore = () => {
    if (!saved) return;
    setCards(all => all.map(c => c.id === saved.id ? saved : c));
    select(scenes[saved.id].value);
    toast("已还原快照");
  };
  const date = (days: number) => edit({ date: localDate(days), stamp: true });

  return <div className="gallery-page">
    <GlassToaster title="通知" aria-label="通知" side="bottom" align="center" labels={{ less: "收起", clear: "清空" }}/>
    <header className="gallery-top">
      <div className="gallery-row">
        <a href="?studio" aria-label="返回 Sunny UI 工作空间"><Sun weight="duotone" size={31} color="var(--accent)"/>Sunny UI</a>
        <GlassBadge className="gallery-badge">液态玻璃</GlassBadge>
      </div>
      <div className="gallery-row">
        <GlassPopover>
          <GlassPopoverTrigger aria-label="操作提示" className="gallery-icon"><Question/></GlassPopoverTrigger>
          <GlassPopoverContent over="edge" align="end">
            <GlassPopoverTitle>切换插画</GlassPopoverTitle>
            <GlassPopoverDescription>在画面上搜索「海岸」或「城市」，也可以拖动画面下方的导航。切换时会保留每张图的修改。</GlassPopoverDescription>
            <GlassPopoverClose>知道了</GlassPopoverClose>
          </GlassPopoverContent>
        </GlassPopover>
        <GlassButton size="lg" aria-label={theme === "dark" ? "切换浅色" : "切换深色"}
          className="gallery-icon" icon={theme === "dark" ? <Sun/> : <Moon/>}
          onClick={event => {
            const change = () => setTheme(theme === "dark" ? "light" : "dark");
            if (!sweepPage({ ...sweepFrom(event.currentTarget, "right"), work: Promise.resolve(), change })) change();
          }}/>
      </div>
    </header>

    <main>
      <div className="gallery-title">
        <h1>明信片工作室</h1>
        <div className="gallery-row">
          <GlassDialog>
            <GlassDialogTrigger icon={<Eye/>} iconPosition="start">预览</GlassDialogTrigger>
            <GlassDialogContent className="gallery-modal">
              <GlassDialogTitle>明信片预览</GlassDialogTitle>
              <Artwork card={card}/>
              <GlassDialogFooter><GlassDialogClose>继续编辑</GlassDialogClose></GlassDialogFooter>
            </GlassDialogContent>
          </GlassDialog>
          <GlassActionButton className="gallery-save" material="tinted" onAction={save}
            pendingLabel="保存中" successLabel="已保存" resetAfter={1500}>保存快照</GlassActionButton>
        </div>
      </div>

      <div className="gallery-work">
        <section className="gallery-stage" aria-label="明信片画布">
          <GlassSearch {...field} label="搜索插画" placeholder="搜索插画或分类" empty="没有匹配的插画"
            layers={layers} layersAfter={850} className="gallery-search" onAction={item => select(item.value)}/>
          <GlassTabBar aria-label="切换插画" items={scenes} value={selected} onValueChange={select} className="gallery-bar">
            {scenes.map(scene => <GlassTabBarPanel key={scene.value} value={scene.value} keepMounted={false} className="gallery-panel">
              <Artwork card={cards[scene.id]}/>
            </GlassTabBarPanel>)}
          </GlassTabBar>
        </section>

        <section className="gallery-editor" aria-label="画面调整">
          <div className="gallery-line">
            <h2>画面调整</h2>
            <GlassMenu>
              <GlassMenuTrigger className="gallery-icon" aria-label="更多画面操作"><DotsThree weight="bold"/></GlassMenuTrigger>
              <GlassMenuContent align="end">
                <GlassMenuItem onSelect={() => edit({ title: scenes[index].title })}>恢复原题</GlassMenuItem>
                <GlassMenuItem onSelect={() => edit(initialCards()[index])}>重置这张明信片</GlassMenuItem>
              </GlassMenuContent>
            </GlassMenu>
          </div>
          <div className="gallery-field">
            <label htmlFor="gallery-caption">标题</label>
            <GlassInput {...field} id="gallery-caption" className="gallery-full" placeholder="输入明信片标题" clearLabel="清空标题"
              maxLength={10} value={card.title} onValueChange={title => edit({ title })}/>
          </div>
          <GlassTabs aria-label="文字对齐" size="sm" options={alignment} value={card.align} onValueChange={align => edit({ align })}/>
          <RangeSlider {...slider} label="色相（度）" min={-180} max={180} value={card.hue} onChange={hue => edit({ hue })}/>
          <div className="gallery-line">
            <Switch label="水平翻转" checked={card.mirror} color={color} onChange={mirror => edit({ mirror })}/>
            <GlassButtonGroup aria-label="快速调色">
              <GlassButtonGroupItem aria-label="随机色相" title="随机色相" onClick={() => edit({ hue: Math.round(Math.random() * 360) - 180 })}>
                <Shuffle/>
              </GlassButtonGroupItem>
              <GlassButtonGroupSeparator/>
              <GlassButtonGroupItem aria-label="恢复原色" title="恢复原色" onClick={() => edit({ hue: 0 })}>
                <ArrowCounterClockwise/>
              </GlassButtonGroupItem>
            </GlassButtonGroup>
          </div>
          <GlassSelect label="标题字体" options={fonts} value={card.font} className="gallery-full"
            onValueChange={font => font && edit({ font })}/>
        </section>
      </div>

      <div className="gallery-tools">
        <section>
          <div className="gallery-line">
            <h2>落款日期</h2>
            <GlassDropdownMenu>
              <GlassDropdownMenuTrigger>快捷日期<CaretDown/></GlassDropdownMenuTrigger>
              <GlassDropdownMenuContent align="end">
                <GlassDropdownMenuItem onSelect={() => date(0)}>今天</GlassDropdownMenuItem>
                <GlassDropdownMenuItem onSelect={() => date(1)}>明天</GlassDropdownMenuItem>
                <GlassDropdownMenuItem onSelect={() => date(7)}>一周后</GlassDropdownMenuItem>
              </GlassDropdownMenuContent>
            </GlassDropdownMenu>
          </div>
          <div className="gallery-reel">
            <GlassDateReel aria-label="落款日期" mode="date" intro={false} locale="zh-CN" value={card.date}
              onValueChange={value => { if (value) edit({ date: value }); }}/>
          </div>
          <Checkbox label="印上日期" color={color} checked={card.stamp} onChange={stamp => edit({ stamp })}/>
        </section>
        <section>
          <h2>快照</h2>
          <div className="gallery-snapshot">
            {saved ? <Artwork card={saved}/> : <GlassCard className="gallery-empty">尚未保存</GlassCard>}
          </div>
          <GlassSlideToConfirm size="sm" disabled={!saved} onConfirm={restore} resetAfter={1500}
            pendingLabel="还原中" successLabel="已还原">滑动还原快照</GlassSlideToConfirm>
        </section>
        <section>
          <h2>操作指南</h2>
          <GlassAccordion variant="tiles">
            <GlassAccordionItem value="search">
              <GlassAccordionTrigger>按分类搜索</GlassAccordionTrigger>
              <GlassAccordionContent>在空白搜索框停留片刻，选择「自然」或「生活」限定范围。输入关键词，用方向键选择插画，回车切换。</GlassAccordionContent>
            </GlassAccordionItem>
            <GlassAccordionItem value="save">
              <GlassAccordionTrigger>保存与还原</GlassAccordionTrigger>
              <GlassAccordionContent>每次保存都会替换上一张快照。向右滑动或聚焦后按 End 可还原这张明信片，其他插画保持原样。刷新会清空本次编辑。</GlassAccordionContent>
            </GlassAccordionItem>
          </GlassAccordion>
        </section>
      </div>
    </main>
  </div>;
}
