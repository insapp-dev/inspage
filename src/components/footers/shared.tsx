import React from 'react';
import type {
  BindTarget,
  ContentSlot,
  DataFieldKind,
  FieldSchema,
  MenuGroup,
  PropsSchema,
  RenderContext,
} from '../../types';
import { content, field, schema } from '../../core/factory';
import { baseStyleSchemaGroups } from '../../core/styleUtils';
import { collectLinkItems } from '../../core/linkItems';
import { EditableSlot } from '../../core/EditableSlot';
import { BootstrapIcon } from '../../core/BootstrapIcon';

/**
 * Footer 组件组共享的字段生成与渲染片段。
 * 5 个变体（basic / social / centered / columns / newsletter）复用这里的实现，
 * 各自只负责组装 schema、定义 defaultProps 和段落结构。
 */

/** 无效链接：留空、仅 '/#'、仅 '#' 都视为无跳转 */
export function isDeadHref(href: unknown): boolean {
  const h = String(href ?? '').trim();
  return h === '' || h === '/' || h === '#';
}

export function safeHref(href: unknown): string | undefined {
  return isDeadHref(href) ? undefined : String(href);
}

/* ------------------------------------------------------------------ *
 * 字段 / 内容槽生成
 * ------------------------------------------------------------------ */

/** 生成 n 个链接的内容字段（文字 + 链接），均为 content scope，走内容槽浮层编辑 */
export function makeLinkFields(
  prefix: string,
  count: number,
  defaults: Array<[string, string]> = [],
): FieldSchema[] {
  const out: FieldSchema[] = [];
  for (let i = 0; i < count; i += 1) {
    const n = i + 1;
    out.push(content(field(`${prefix}${n}Text`, `链接${n}文字`, defaults[i]?.[0] ?? '')));
    out.push(content(field(`${prefix}${n}Href`, `链接${n}地址`, defaults[i]?.[1] ?? '#')));
  }
  return out;
}

/**
 * 生成一个「整组导航」内容槽：同前缀的扁平链接字段当列表处理。
 * 编辑器浮层提供加号 / 删除按钮，文字与地址各占独立输入框（不再 InputGroup）。
 * count 仅用于兼容旧调用签名，实际条目数由 props 中现有字段决定。
 */
export function makeLinkSlots(prefix: string, _count: number, label: string): ContentSlot[] {
  return [{
    key: `${prefix}Links`,
    label,
    fields: [],
    repeatable: { prefix, label, defaultHref: '#' },
  }];
}

/** 生成 n 个社交图标的内容字段（图标 + 链接） */
export function makeSocialFields(
  prefix: string,
  count: number,
  defaults: Array<[string, string]> = [],
): FieldSchema[] {
  const out: FieldSchema[] = [];
  for (let i = 0; i < count; i += 1) {
    const n = i + 1;
    out.push(content(field(`${prefix}${n}Icon`, `社交${n}图标`, defaults[i]?.[0] ?? '')));
    out.push(content(field(`${prefix}${n}Href`, `社交${n}链接`, defaults[i]?.[1] ?? '#')));
  }
  return out;
}

/** 生成 n 个社交图标的内容槽：图标 + 链接合并成一个 InputGroup */
export function makeSocialSlots(prefix: string, count: number, label = '社交图标'): ContentSlot[] {
  return Array.from({ length: count }, (_, i) => {
    const n = i + 1;
    return {
      key: `${prefix}${n}`,
      label: `${label} ${n}`,
      fields: [`${prefix}${n}Icon`, `${prefix}${n}Href`],
      inputGroups: [[`${prefix}${n}Icon`, `${prefix}${n}Href`]],
    };
  });
}

/** 链接类的绑定目标：文字接 text/html，地址只接 link */
export function linkBindTargets(
  prefix: string,
  count: number,
  label: string,
): BindTarget[] {
  const out: BindTarget[] = [];
  const kinds: DataFieldKind[] = ['text', 'html'];
  for (let i = 0; i < count; i += 1) {
    const n = i + 1;
    out.push({ field: `${prefix}${n}Text`, label: `${label}${n}文字`, accept: kinds });
    out.push({ field: `${prefix}${n}Href`, label: `${label}${n}地址`, accept: ['link'] });
  }
  return out;
}

/** 社交图标的绑定目标：地址接 link */
export function socialBindTargets(prefix: string, count: number): BindTarget[] {
  const out: BindTarget[] = [];
  for (let i = 0; i < count; i += 1) {
    out.push({ field: `${prefix}${i + 1}Href`, label: `社交${i + 1}链接`, accept: ['link'] });
  }
  return out;
}

/** Footer 共享样式 schema：间距 + 背景；垂直内边距默认 3（Bootstrap spacer 3 = 1rem） */
export function footerStyleSchema(): PropsSchema {
  const [spacing, background] = baseStyleSchemaGroups();
  return schema([
    {
      ...spacing,
      fields: (spacing.fields as FieldSchema[]).map((f: FieldSchema) =>
        f.key === 'padding' ? { ...f, default: { x: '', y: '3' } } : f,
      ),
    },
    background,
  ]);
}

/* ------------------------------------------------------------------ *
 * 渲染片段
 * ------------------------------------------------------------------ */

/**
 * 链接文字：编辑态输出 span（点击弹内容槽浮层，不触发跳转），
 * 正式渲染输出 <a>。始终用 text/html 数据插值后的字符串。
 */
function LinkLabel({
  href,
  ctx,
  children,
  className,
}: {
  href: unknown;
  ctx: RenderContext;
  children: React.ReactNode;
  className?: string;
}) {
  const h = ctx.editor ? undefined : safeHref(href);
  if (!h) return <span className={className}>{children}</span>;
  return (
    <a href={h} target="_blank" rel="noopener noreferrer" className={className}>
      {children}
    </a>
  );
}

/**
 * 一组导航链接：整组共用一个可增删内容槽。
 * 未选中时纯渲染；选中后点任意一项打开浮层，浮层里用加号/删除管理整组链接。
 */
export function NavLinks({
  ctx,
  props,
  slot,
  className = 'nav',
  itemClassName = 'nav-item',
  linkClassName = 'nav-link px-2 text-reset',
}: {
  ctx: RenderContext;
  props: Record<string, unknown>;
  slot: ContentSlot;
  className?: string;
  itemClassName?: string;
  linkClassName?: string;
}) {
  const prefix = slot.repeatable?.prefix ?? 'nav';
  const items = collectLinkItems(props, prefix);
  const list = (
    <ul className={className}>
      {items.map((item) => (
        <li className={itemClassName} key={item.index}>
          <LinkLabel href={item.href} ctx={ctx} className={linkClassName}>
            {item.text}
          </LinkLabel>
        </li>
      ))}
    </ul>
  );
  if (!ctx.editor) return list;
  return <EditableSlot ctx={ctx} slot={slot} values={props}>{list}</EditableSlot>;
}

/** 一组社交图标：<ul class="list-unstyled d-flex">…<li><a><i class="bi">…》，每项可编辑图标与链接 */
export function SocialLinks({
  ctx,
  props,
  slots,
  className = 'list-unstyled d-flex',
  linkClassName = 'text-reset',
  size = 24,
}: {
  ctx: RenderContext;
  props: Record<string, unknown>;
  slots: ContentSlot[];
  className?: string;
  linkClassName?: string;
  size?: number;
}) {
  return (
    <ul className={className}>
      {slots.map((slot) => {
        const icon = props[`${slot.key}Icon`];
        const href = props[`${slot.key}Href`];
        return (
          <li className="ms-3" key={slot.key}>
            <EditableSlot ctx={ctx} slot={slot} values={props}>
              <LinkLabel href={href} ctx={ctx} className={linkClassName}>
                <BootstrapIcon name={icon} size={size} />
              </LinkLabel>
            </EditableSlot>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * 从 MenuGroup[] 数组渲染导航菜单组（多列 footer）。
 * 菜单组的标题与链接在设置面板的数组控件里编辑，这里纯展示：
 * 每组 = 标题（h5/h6）+ 纵向链接列表。编辑态链接不跳转，正式渲染输出 <a>。
 */
export function MenuGroupArrayView({
  ctx,
  groups,
  titleAs = 'h5',
  linkClassName = 'nav-link p-0 text-reset',
}: {
  ctx: RenderContext;
  groups: MenuGroup[];
  titleAs?: 'h5' | 'h6';
  linkClassName?: string;
}) {
  const TitleTag = titleAs;
  return (
    <>
      {groups.map((g, gi) => {
        const links = Array.isArray(g?.links) ? g.links : [];
        return (
          <div className="mb-3" key={gi}>
            <TitleTag>{String(g?.title ?? '')}</TitleTag>
            <ul className="nav flex-column">
              {links.map((l, li) => (
                <li className="nav-item mb-2" key={li}>
                  <LinkLabel href={l?.href} ctx={ctx} className={linkClassName}>
                    {String(l?.text ?? '')}
                  </LinkLabel>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </>
  );
}

/**
 * 品牌标识：图片 + 文字，可点开内容槽编辑图片/文字/链接。
 * 图片走 host 注入的上传接口（type: 'image'），不再依赖 Bootstrap 图标库——
 * 站点自己的 logo / favicon 不会被 Bootstrap Icons 收录。
 * iconField 保留旧字段名，实际存的是图片 URL。
 */
export function Brand({
  ctx,
  props,
  slot,
  iconField = 'brandIcon',
  textField = 'brandText',
  hrefField = 'brandHref',
  iconSize = 32,
  className = 'text-reset text-decoration-none d-inline-flex align-items-center',
}: {
  ctx: RenderContext;
  props: Record<string, unknown>;
  slot: ContentSlot;
  iconField?: string;
  textField?: string;
  hrefField?: string;
  iconSize?: number;
  className?: string;
}) {
  const imageUrl = String(props[iconField] ?? '');
  const inner = (
    <>
      {imageUrl ? (
        <img
          src={imageUrl}
          alt=""
          className="inspage-brand-img me-2"
          style={{ width: iconSize, height: iconSize, objectFit: 'contain' }}
        />
      ) : null}
      <span>{String(props[textField] ?? '')}</span>
    </>
  );
  return (
    <EditableSlot ctx={ctx} slot={slot} values={props}>
      <LinkLabel href={props[hrefField]} ctx={ctx} className={className}>
        {inner}
      </LinkLabel>
    </EditableSlot>
  );
}
