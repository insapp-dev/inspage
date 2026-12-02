import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { findRichElement, getRichTarget, getRichTargetFor } from '../core/richText';
import { BootstrapIcon } from '../core/BootstrapIcon';

/**
 * 选中文字时浮出的行内格式工具栏：加粗 / 斜体 / 下划线 / 删除线 / 文字颜色 / 字号 / 链接。
 *
 * 全部格式用 Range API 写进带 Bootstrap text utility 类的 <span>（fw-bold / fst-italic /
 * text-decoration-* / fs-* / text-*），链接写成 <a>，HTML 干净、服务端可直接渲染。不依赖
 * 第三方富文本库，也不用 execCommand（行为不一致、且依赖焦点）。
 *
 * 【关键时序】所有格式操作都绑在 onMouseDown：document 上监听 selectionchange / mouseup，
 * 原生 mousedown 会令编辑区失焦→选区塌陷→refresh 判无效→卸载工具栏→click 丢失。
 * mousedown 里 e.preventDefault() 保住焦点，立即用保存的选区执行。
 *
 * 【状态反馈】每次刷新选区都计算 active（哪个格式已应用、链接是否存在），按钮按下的
 * 高亮状态与真实格式一致；操作后不关工具栏，而是用文本偏移精确恢复选区并重新计算
 * active，因此可以连续施加多个格式。
 */

interface ActiveFormats {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strike: boolean;
  /** 当前颜色 variant（text-{variant}），空表示无 */
  color: string;
  /** 当前字号 class（inspage-fs-*），空表示无 */
  size: string;
  link: boolean;
  href: string;
}
const EMPTY_ACTIVE: ActiveFormats = {
  bold: false, italic: false, underline: false, strike: false,
  color: '', size: '', link: false, href: '',
};

interface Pos {
  top: number;
  left: number;
  /** 是否允许链接与文字颜色（按钮文字为 false） */
  allowLink: boolean;
  active: ActiveFormats;
}

/** 文字颜色预设：对应 Bootstrap text-* 类。预览块白底 + 主题色字母 T。 */
const TEXT_COLORS = [
  { label: '主色', variant: 'primary', hex: '#0d6efd' },
  { label: '次要', variant: 'secondary', hex: '#6c757d' },
  { label: '成功', variant: 'success', hex: '#198754' },
  { label: '信息', variant: 'info', hex: '#0dcaf0' },
  { label: '警告', variant: 'warning', hex: '#ffc107' },
  { label: '危险', variant: 'danger', hex: '#dc3545' },
  { label: '深色', variant: 'dark', hex: '#212529' },
  { label: '白色', variant: 'white', hex: '#ffffff' },
];

/**
 * 字号预设：相对当前文本继承的字号缩放（em），而不是 Bootstrap fs-* 那种
 * 相对根元素的固定字号。这样标题（本身字号很大）选"大"依然会变大。
 * 中=1em 即恢复继承字号。CSS 定义在 styles.css 的 inspage-fs-* 类。
 */
const FONT_SIZES = [
  { label: '小', cls: 'inspage-fs-sm' },
  { label: '中', cls: 'inspage-fs-md' },
  { label: '大', cls: 'inspage-fs-lg' },
];

/** 互斥组：同一组内后设置的类会替换先设置的类。返回类所属的组名（或 null 表示独立）。 */
function mutexGroup(cls: string): string | null {
  if (/^text-(primary|secondary|success|info|warning|danger|light|dark|body|muted|white|black|reset)$/.test(cls)) return 'color';
  if (/^(inspage-fs-(sm|md|lg)|fs-[1-6])$/.test(cls)) return 'size';
  if (/^fw-/.test(cls)) return 'weight';
  if (/^fst-/.test(cls)) return 'style';
  if (/^text-decoration-(underline|line-through|none)$/.test(cls)) return 'decoration';
  return null;
}
function conflicts(a: string, b: string): boolean {
  const ga = mutexGroup(a);
  return ga !== null && ga === mutexGroup(b);
}

/** 遍历 NodeList 内的元素（含各级子元素），移除与 cls 互斥的 class */
function stripConflicting(root: Node, cls: string) {
  const visit = (n: Node) => {
    if (n.nodeType === 1) {
      const el = n as HTMLElement;
      if (el.classList && el.classList.length) {
        const toRemove: string[] = [];
        el.classList.forEach((c) => { if (conflicts(c, cls)) toRemove.push(c); });
        toRemove.forEach((c) => el.classList.remove(c));
        if (el.classList.length === 0) el.removeAttribute('class');
      }
    }
    n.childNodes.forEach(visit);
  };
  root.childNodes.forEach(visit);
}

/** 找选区起点向上、完整覆盖选区的、带目标 class 的 span（用于 toggle 取消格式） */
function findCoveringSpan(range: Range, host: HTMLElement, cls: string): HTMLElement | null {
  let node: Node | null = range.startContainer;
  if (node.nodeType !== 1) node = node.parentElement;
  while (node && node !== host) {
    const el = node as HTMLElement;
    if (el.nodeType === 1 && el.classList?.contains(cls) && el.contains(range.endContainer)) return el;
    node = el.parentElement;
  }
  return null;
}

/**
 * toggle 取消格式：只移除目标 class；若该 span 还有其它 class（如同时加粗+变色），
 * 保留 span；没有任何 class 时才拆掉标签、把文字放回父级。
 */
function removeClassKeepOthers(span: HTMLElement, cls: string) {
  span.classList.remove(cls);
  if (span.classList.length > 0) return;
  const parent = span.parentNode;
  if (!parent) return;
  while (span.firstChild) parent.insertBefore(span.firstChild, span);
  parent.removeChild(span);
  parent.normalize();
}

/**
 * 取消选区内的目标格式：先走"起点向上完整覆盖"的最快路径；
 * 选区跨多个 span 时，移除选区内所有带该 class 的元素（保留其它 class），
 * 保证再次点击按钮一定能恢复默认，而不是重复套一层新格式。
 */
function removeClassInRange(range: Range, host: HTMLElement, cls: string) {
  const covering = findCoveringSpan(range, host, cls);
  if (covering) {
    removeClassKeepOthers(covering, cls);
    return;
  }
  const targets = Array.from(host.querySelectorAll('*')).filter(
    (el) => el.classList?.contains(cls) && range.intersectsNode(el),
  ) as HTMLElement[];
  targets.forEach((el) => removeClassKeepOthers(el, cls));
}

/** 把用户输入的链接补成可用 href；空 / # / / 视为无效。其余交给 sanitize 兜底。 */
function normalizeHref(raw: string): string {
  const v = raw.trim();
  if (!v || v === '#' || v === '/') return '';
  if (/^(https?:\/\/|mailto:|\.\/|\.\.\/)/i.test(v)) return v;
  if (/^www\./i.test(v)) return `https://${v}`;
  if (/^[\w.-]+\.[a-z]{2,}(\/|$)/i.test(v)) return `https://${v}`;
  return v;
}

/** 在指定范围内找最内层的 <a>（用于点已链接文字时回显、以及取消链接） */
function anchorInRange(range: Range, host: HTMLElement): HTMLAnchorElement | null {
  let node: Node | null = range.startContainer;
  if (node.nodeType !== 1) node = node.parentElement;
  while (node && node !== host) {
    if (node.nodeType === 1 && (node as HTMLElement).tagName === 'A') return node as HTMLAnchorElement;
    node = node.parentElement;
  }
  // 选区本身可能完整包住一个 a
  if (range.startContainer.nodeType === 1) {
    const el = range.startContainer as HTMLElement;
    const a = el.querySelector?.('a');
    if (a && range.intersectsNode(a)) return a;
  }
  return null;
}

/**
 * 选区是否"整体"带某格式 class。先查起点向上、完整覆盖选区的祖先元素；
 * 再检查选区内容片段里的元素是否全部带该 class（处理跨 span 的选区）。
 * 只在富文本宿主内部判定：组件自身的 display-5/fw-bold 属于组件级样式，
 * 不是字段内富文本，不应让工具栏误显示"已加粗"。
 */
function rangeHasClass(range: Range, host: HTMLElement, cls: string): boolean {
  let node: Node | null = range.startContainer;
  if (node.nodeType !== 1) node = node.parentElement;
  while (node && node !== host) {
    const el = node as HTMLElement;
    if (el.nodeType === 1 && el.classList?.contains(cls) && el.contains(range.endContainer)) return true;
    node = el.parentElement;
  }
  // 逐文本节点判断：文本被多层 span 包裹时（如 fst-italic > fw-bold > 文本），
  // 只有"文本祖先链上有该 class"才算已应用，不能要求每个元素都带该 class。
  const frag = range.cloneContents();
  const walker = document.createTreeWalker(frag, NodeFilter.SHOW_TEXT);
  let textNode: Node | null;
  let total = 0, matched = 0;
  while ((textNode = walker.nextNode())) {
    if (!(textNode.textContent ?? '').length) continue;
    total++;
    let p: Node | null = textNode.parentNode;
    let has = false;
    while (p && p !== frag) {
      if (p.nodeType === 1 && (p as HTMLElement).classList?.contains(cls)) { has = true; break; }
      p = p.parentNode;
    }
    if (has) matched++;
  }
  return total > 0 && matched === total;
}

/** 根据当前选区计算各格式按钮的按下态 */
function computeActive(range: Range, host: HTMLElement): ActiveFormats {
  const anchor = anchorInRange(range, host);
  return {
    bold: rangeHasClass(range, host, 'fw-bold'),
    italic: rangeHasClass(range, host, 'fst-italic'),
    underline: rangeHasClass(range, host, 'text-decoration-underline'),
    strike: rangeHasClass(range, host, 'text-decoration-line-through'),
    color: TEXT_COLORS.map((c) => c.variant).find((v) => rangeHasClass(range, host, `text-${v}`)) ?? '',
    size: FONT_SIZES.map((s) => s.cls).find((c) => rangeHasClass(range, host, c)) ?? '',
    link: !!anchor,
    href: anchor?.getAttribute('href') ?? '',
  };
}

/** 选区相对于宿主内纯文本的 [start, end) 偏移（DOM 重构后据此精确恢复） */
function getTextOffsets(range: Range, host: HTMLElement): [number, number] {
  try {
    const pre = range.cloneRange();
    pre.selectNodeContents(host);
    pre.setEnd(range.startContainer, range.startOffset);
    const start = pre.toString().length;
    return [start, start + range.toString().length];
  } catch {
    return [0, 0];
  }
}

/** 宿主内纯文本偏移 → Range。格式操作改了 DOM 结构后恢复选区，使工具栏保持可用。 */
function rangeFromOffsets(host: HTMLElement, start: number, end: number): Range | null {
  const walker = document.createTreeWalker(host, NodeFilter.SHOW_TEXT);
  let node: Node | null;
  let pos = 0;
  let sNode: Node | null = null, sOff = 0, eNode: Node | null = null, eOff = 0;
  while ((node = walker.nextNode())) {
    const len = node.textContent?.length ?? 0;
    // Range.extractContents 会留下空文本节点；跳过它们，否则选区起点落到空节点上
    if (len === 0) continue;
    if (sNode === null && start <= pos + len) { sNode = node; sOff = start - pos; }
    if (end <= pos + len) { eNode = node; eOff = end - pos; break; }
    pos += len;
  }
  if (!sNode || !eNode) return null;
  const r = document.createRange();
  try {
    r.setStart(sNode, Math.min(sOff, sNode.textContent?.length ?? 0));
    r.setEnd(eNode, Math.min(eOff, eNode.textContent?.length ?? 0));
  } catch { return null; }
  return r;
}

/**
 * 清理 extractContents 留下的空壳 span/a（没有文字也没有换行/图片），
 * 避免空节点干扰后续选区查找与格式判断。
 */
function pruneEmptyElements(host: HTMLElement) {
  for (let i = 0; i < 5; i++) {
    const empties = Array.from(host.querySelectorAll('span, a')).filter(
      (el) => !(el.textContent ?? '') && !el.querySelector('br, img'),
    );
    if (!empties.length) break;
    empties.forEach((el) => el.remove());
  }
}

/** 恢复选区到编辑区并刷新工具栏快照 */
function restoreSelection(host: HTMLElement, start: number, end: number): Range | null {
  const r = rangeFromOffsets(host, start, end);
  if (!r) return null;
  const sel = window.getSelection();
  if (sel) { sel.removeAllRanges(); sel.addRange(r); }
  return r;
}

export function InlineFormatToolbar() {
  const [pos, setPos] = useState<Pos | null>(null);
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkVal, setLinkVal] = useState('');
  const linkInputRef = useRef<HTMLInputElement>(null);
  /** 与 linkOpen 同步的 ref，供事件监听器同步读取（state 闭包会滞后） */
  const linkOpenRef = useRef(false);
  /** 最后一次有效选区（refresh 时快照；mousedown 时用它与 DOM 交互，不依赖塌陷的当前选区） */
  const savedRange = useRef<Range | null>(null);
  const hostRef = useRef<HTMLElement | null>(null);

  const setLinkMode = (open: boolean) => {
    linkOpenRef.current = open;
    setLinkOpen(open);
  };

  const refresh = useCallback(() => {
    // 链接输入期间冻结：输入框焦点会令选区塌陷，但工具栏必须保持显示
    if (linkOpenRef.current) return;
    const sel = typeof window !== 'undefined' ? window.getSelection() : null;
    if (!sel || sel.rangeCount === 0 || sel.isCollapsed || !sel.toString().trim()) {
      setPos(null);
      return;
    }
    const range = sel.getRangeAt(0);
    const host = findRichElement(range.commonAncestorContainer);
    if (!host) {
      setPos(null);
      return;
    }
    hostRef.current = host;
    savedRange.current = range.cloneRange();
    const rect = range.getBoundingClientRect();
    setPos({
      top: Math.max(8, rect.top - 44),
      left: rect.left + rect.width / 2,
      allowLink: host.dataset.inspageLink !== '0',
      active: computeActive(range, host),
    });
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const onSel = () => refresh();
    document.addEventListener('selectionchange', onSel);
    document.addEventListener('mouseup', onSel);
    document.addEventListener('keyup', onSel);
    const onScroll = () => { if (!linkOpenRef.current) setPos(null); };
    window.addEventListener('scroll', onScroll, true);
    return () => {
      document.removeEventListener('selectionchange', onSel);
      document.removeEventListener('mouseup', onSel);
      document.removeEventListener('keyup', onSel);
      window.removeEventListener('scroll', onScroll, true);
    };
  }, [refresh]);

  /** 提交写回字段：优先按宿主元素取（失焦也能写回），再退回全局焦点目标 */
  const commit = () => {
    const byHost = getRichTargetFor(hostRef.current);
    if (byHost) byHost.commit();
    else getRichTarget()?.commit();
  };

  /** 格式操作后：按文本偏移恢复选区 → 更新快照 → 重算按钮状态（不关工具栏） */
  const afterApply = (host: HTMLElement, start: number, end: number) => {
    pruneEmptyElements(host);
    commit();
    const r = restoreSelection(host, start, end);
    if (r) savedRange.current = r.cloneRange();
    refresh();
  };

  /**
   * 施加/取消一个 Bootstrap text 类格式。基于 savedRange 快照操作，
   * 不依赖 window.getSelection() 的当前状态（点击时它可能已塌陷）。
   */
  const applyClass = (cls: string) => {
    const host = hostRef.current;
    const saved = savedRange.current;
    if (!host || !saved) return;
    if (!host.contains(saved.startContainer) || !host.contains(saved.endContainer)) return;
    const [start, end] = getTextOffsets(saved, host);

    if (rangeHasClass(saved, host, cls)) {
      // 选区整体已带该格式 → 再次点击取消，恢复默认
      removeClassInRange(saved, host, cls);
    } else {
      const range = saved.cloneRange();
      const frag = range.extractContents();
      stripConflicting(frag, cls);
      const span = document.createElement('span');
      span.className = cls;
      span.appendChild(frag);
      range.insertNode(span);
      span.normalize();
    }
    afterApply(host, start, end);
  };

  /** 打开链接输入框：回显已有链接（若有），然后聚焦输入 */
  const openLink = () => {
    const host = hostRef.current;
    const saved = savedRange.current;
    if (!host || !saved) return;
    const anchor = anchorInRange(saved, host);
    setLinkVal(anchor?.getAttribute('href') ?? '');
    setLinkMode(true);
    window.setTimeout(() => linkInputRef.current?.focus(), 0);
  };

  /** 应用/取消链接：用 Range 手动包裹或解除 <a>，不用 execCommand */
  const applyLink = () => {
    const value = normalizeHref(linkVal);
    const host = hostRef.current;
    const saved = savedRange.current;
    if (host && saved && host.contains(saved.startContainer) && host.contains(saved.endContainer)) {
      const [start, end] = getTextOffsets(saved, host);
      const anchor = anchorInRange(saved, host);
      if (anchor) {
        // 取消链接：把 <a> 拆掉，保住内部文字
        const parent = anchor.parentNode;
        if (parent) {
          while (anchor.firstChild) parent.insertBefore(anchor.firstChild, anchor);
          parent.removeChild(anchor);
          parent.normalize();
        }
      }
      if (value) {
        const r2 = saved.cloneRange();
        const frag = r2.extractContents();
        const a = document.createElement('a');
        a.setAttribute('href', value);
        a.setAttribute('target', '_blank');
        a.setAttribute('rel', 'noopener noreferrer');
        a.appendChild(frag);
        r2.insertNode(a);
        a.normalize();
      }
      setLinkMode(false);
      afterApply(host, start, end);
      return;
    }
    setLinkMode(false);
    setPos(null);
  };

  const closeLink = () => {
    setLinkMode(false);
    setPos(null);
  };

  if (typeof document === 'undefined' || (!pos && !linkOpen)) return null;
  const active = pos?.active ?? EMPTY_ACTIVE;

  /**
   * 格式按钮：在 onMouseDown 里 preventDefault 保住编辑区焦点，
   * 并立即执行操作（不等 click，避免工具栏被卸载后 click 丢失）。
   * active 控制按下态，aria-pressed 供无障碍读取。
   */
  const Btn = ({
    label, title, onAction, isActive, strong, italic, underline, strike,
  }: {
    label: string;
    title: string;
    onAction: () => void;
    isActive?: boolean;
    strong?: boolean;
    italic?: boolean;
    underline?: boolean;
    strike?: boolean;
  }) => (
    <button
      type="button"
      className={`inspage-fmt-btn${isActive ? ' is-active' : ''}`}
      title={title}
      aria-label={title}
      aria-pressed={!!isActive}
      onMouseDown={(e) => { e.preventDefault(); onAction(); }}
    >
      <span
        style={{
          fontWeight: strong ? 700 : undefined,
          fontStyle: italic ? 'italic' : undefined,
          textDecoration: underline ? 'underline' : strike ? 'line-through' : undefined,
        }}
      >
        {label}
      </span>
    </button>
  );

  return createPortal(
    <div
      className="inspage-fmt-toolbar"
      style={{ top: pos?.top ?? 0, left: pos?.left ?? 0 }}
      onMouseDown={(e) => { if (!linkOpen) e.preventDefault(); }}
    >
      {linkOpen ? (
        <div className="inspage-fmt-linkrow">
          <input
            ref={linkInputRef}
            className="inspage-fmt-linkinput"
            placeholder="https://..."
            value={linkVal}
            onChange={(e) => setLinkVal(e.target.value)}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === 'Enter') { e.preventDefault(); applyLink(); }
              if (e.key === 'Escape') { e.preventDefault(); closeLink(); }
            }}
          />
          <button type="button" className="inspage-fmt-btn" title="应用链接" onClick={applyLink}>✓</button>
          <button type="button" className="inspage-fmt-btn" title="取消" onClick={closeLink}>✕</button>
        </div>
      ) : (
        <>
          <Btn label="B" title="加粗" isActive={active.bold} strong onAction={() => applyClass('fw-bold')} />
          <Btn label="I" title="斜体" isActive={active.italic} italic onAction={() => applyClass('fst-italic')} />
          <Btn label="U" title="下划线" isActive={active.underline} underline onAction={() => applyClass('text-decoration-underline')} />
          <Btn label="S" title="删除线" isActive={active.strike} strike onAction={() => applyClass('text-decoration-line-through')} />
          {pos?.allowLink ? (
            <>
              <span className="inspage-fmt-sep" />
              {TEXT_COLORS.map((c) => (
                <button
                  key={c.variant}
                  type="button"
                  className={`inspage-fmt-color${active.color === c.variant ? ' is-active' : ''}`}
                  title={c.label}
                  aria-label={`文字颜色：${c.label}`}
                  aria-pressed={active.color === c.variant}
                  onMouseDown={(e) => { e.preventDefault(); applyClass(`text-${c.variant}`); }}
                >
                  {/* 白底 + 主题色 T：T 的颜色即选中后的文字色，所见即所得 */}
                  <span className="inspage-fmt-color-letter" style={{ color: `var(--bs-${c.variant}, ${c.hex})` }}>T</span>
                </button>
              ))}
              <span className="inspage-fmt-sep" />
              {FONT_SIZES.map((s) => (
                <button
                  key={s.cls}
                  type="button"
                  className={`inspage-fmt-btn inspage-fmt-size${active.size === s.cls ? ' is-active' : ''}`}
                  title={`字号：${s.label}`}
                  aria-label={`字号：${s.label}`}
                  aria-pressed={active.size === s.cls}
                  onMouseDown={(e) => { e.preventDefault(); applyClass(s.cls); }}
                >
                  {s.label}
                </button>
              ))}
              <span className="inspage-fmt-sep" />
              <button
                type="button"
                className={`inspage-fmt-btn${active.link ? ' is-active' : ''}`}
                title={active.link ? `编辑链接：${active.href}` : '插入链接'}
                aria-label={active.link ? `编辑链接：${active.href}` : '插入链接'}
                aria-pressed={active.link}
                onMouseDown={(e) => { e.preventDefault(); openLink(); }}
              >
                <BootstrapIcon name="link-45deg" size={16} />
              </button>
            </>
          ) : null}
        </>
      )}
    </div>,
    document.body,
  );
}
