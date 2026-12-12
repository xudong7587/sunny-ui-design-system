import { useState } from "react";
import { List, MagnifyingGlass, Bell, BookmarkSimple, CheckCircle, Clock, Folders, FolderSimple,
  GridFour, Hourglass, ListChecks, SquaresFour, PenNib, Plus, Stack, Star, Sun } from "@phosphor-icons/react";
import { Print } from "./Print";
import { StudioPageHeader, StudioCollection, StudioBadge, StudioEditor, StudioMetrics, StudioSections, StudioShell } from "../src";
import "./studio-demo.css";

const pages = [
  { id:"workspace", label:"工作空间", icon:<GridFour/> },
  { id:"library", label:"资源库", icon:<Stack/> },
  { id:"favorites", label:"收藏", icon:<Star/> },
  { id:"reviews", label:"待确认", icon:<ListChecks/> },
  { id:"notes", label:"通知", icon:<Bell/> },
];
const sections = [
  { id:"all", label:"全部项目", icon:<Folders/> },
  { id:"active", label:"进行中", icon:<Clock/> },
  { id:"done", label:"已完成", icon:<CheckCircle/> },
];
const examples = [
  ["山间手记", "风景", "done"], ["潮汐图鉴", "海岸", "active"], ["色彩实验", "静物", "active"],
  ["晚霞归途", "城市", "done"], ["雾岛", "海岸", "done"], ["青山漫步", "风景", "active"],
  ["日落时分", "城市", "done"], ["水彩练习", "静物", "active"], ["云端", "风景", "done"],
  ["南岸公园", "城市", "active"], ["落日余温", "风景", "done"], ["远航", "海岸", "active"],
].map(([title,type,status],i) => ({ title, type, status, favorite:i % 3 === 1, id:i, hue:0 }));
type Project = typeof examples[number];

export function StudioDemo() {
  const [current,setPage] = useState("workspace");
  const [section,setSection] = useState("all");
  const [projects,setProjects] = useState(examples);
  const [draft,setDraft] = useState<Project>();
  const [notice,setNotice] = useState("");
  const [query,setQuery] = useState("");
  const [view,setView] = useState<"grid" | "list">("grid");
  const choose = (id:string) => { setPage(id); setSection("all"); setView(id === "notes" || id === "reviews" ? "list" : "grid"); setNotice(""); setQuery(""); };
  const matches = projects.filter(p => {
    switch (current) {
      case "library": return true;
      case "favorites": return p.favorite;
      case "reviews": return p.status === "active";
      case "notes": return p.status === "done";
      default: return true;
    }
  });
  const done = matches.filter(p => p.status === "done").length;
  const shown = matches.filter(p => (section === "all" || p.status === section)
    && (p.title+" "+p.type).toLowerCase().includes(query.trim().toLowerCase()));
  if (current === "library") shown.sort((a,b)=>a.type.localeCompare(b.type,"zh-CN"));
  if (current === "notes") shown.reverse();
  const save = () => {
    if (!draft?.title.trim()) return;
    const next = [...projects];
    next[draft.id] = {...draft,title:draft.title.trim()};
    if(draft.id===projects.length) { choose("workspace"); }
    setProjects(next); setDraft(undefined); setNotice(`已在此示例中保存「${draft.title.trim()}」`);
  };
  const dismiss = () => setDraft(undefined);
  return <StudioShell brand={<><Sun weight="duotone" size={32} color="var(--accent)"/>Sunny UI</>}
    items={pages} active={current} onSelect={choose} tools={<>
      <button aria-label="待确认项目" onClick={() => choose("reviews")}><ListChecks size={21}/><StudioBadge count={projects.filter(p=>p.status==="active").length}/></button>
      <button aria-label="已完成项目" onClick={() => choose("notes")}><Bell size={21}/><StudioBadge count={projects.filter(p=>p.status==="done").length}/></button>
    </>} footer={<>Sunny UI 2.3 · 本地交互示例<a href="?classic">经典组件</a></>}>
    <StudioPageHeader title={pages.find(p=>p.id===current)?.label} actions={
      <button type="button" className="btn primary" onClick={() => setDraft({ title:"", type:"风景", id:projects.length, status:"active", favorite:false, hue:0 })}><Plus size={16}/>新建项目</button>
    }/>
    <StudioMetrics compact items={[
      {label:"项目",value:matches.length,icon:<FolderSimple/>,onClick:()=>setSection("all")},
      {label:"进行中",value:matches.length-done,icon:<Hourglass/>,onClick:()=>setSection("active")},
      {label:"已完成",value:done,icon:<CheckCircle/>,progress:matches.length?100*done/matches.length:0,onClick:()=>setSection("done")},
      {label:"收藏",value:matches.filter(p=>p.favorite).length,icon:<BookmarkSimple/>,onClick:()=>choose("favorites")},
    ]}/>
    <StudioSections items={sections} active={section} onSelect={setSection}>
      {notice && <p role="status">{notice}</p>}
      <StudioCollection title={section !== "all" ? sections.find(s=>s.id===section)?.label :
        ({workspace:"全部项目", library:"按分类浏览", favorites:"我的收藏", reviews:"等待确认", notes:"已完成的项目"} as Record<string,string>)[current]} count={shown.length} view={view}
        tools={<>
          <label className="studio-demo-search"><MagnifyingGlass size={17}/><input type="search" value={query}
            onChange={e=>setQuery(e.target.value)} aria-label="搜索项目" placeholder="搜索项目或分类"/></label>
          <button type="button" aria-label="网格视图" aria-pressed={view==="grid"} onClick={()=>setView("grid")}><SquaresFour size={20}/></button>
          <button type="button" aria-label="列表视图" aria-pressed={view==="list"} onClick={()=>setView("list")}><List size={20}/></button>
        </>}
        empty={<>{query ? "没有匹配的项目" : "此分区暂无项目"}<button className="btn ghost" onClick={()=>choose("workspace")}>查看全部</button></>}>
        {shown.map(p => <article className="studio-demo-entry" key={p.id}>
          <button type="button" aria-label={"编辑"+p.title} onClick={() => setDraft(p)}>
            <Print {...p}/>
            <span><b>{p.title}</b><small>{p.type}<i/>{p.status==="done"?"已完成":"进行中"}</small></span>
          </button>
          <button type="button" aria-label={"收藏"+p.title} aria-pressed={p.favorite}
            onClick={()=>setProjects(items=>items.map(item=>item.id===p.id?{...item,favorite:!item.favorite}:item))}>
            <Star weight={p.favorite?"fill":"regular"} size={18}/>
          </button>
        </article>)}
      </StudioCollection>
    </StudioSections>
    {draft && <StudioEditor title={draft.id===projects.length ? "新建项目" : "编辑项目"} onClose={dismiss}
      preview={<Print {...draft}/>} actions={<><button className="btn ghost" onClick={dismiss}>取消</button>
        <button className="btn primary" disabled={!draft.title.trim()} onClick={save}><PenNib size={17}/>保存</button></>}>
      <label className="field">项目名称<input className="input" maxLength={16} value={draft.title} onChange={e=>setDraft({...draft,title:e.target.value})}/></label>
      <label className="field">色相<input type="range" min={0} max={360} value={draft.hue} onChange={e=>setDraft({...draft,hue:e.target.valueAsNumber})}/></label>
      <label className="field">项目状态<select className="input" value={draft.status} onChange={e=>setDraft({...draft,status:e.target.value})}>
        <option value="active">进行中</option><option value="done">已完成</option></select></label>
      <label><input type="checkbox" checked={draft.favorite} onChange={e=>setDraft({...draft,favorite:e.target.checked})}/> 收藏项目</label>
    </StudioEditor>}
  </StudioShell>;
}
