import React from 'react';
import { Button } from 'react-bootstrap';
import type { RenderContext } from '../../types';
import { mergeClasses, styleToClasses } from '../../core/styleUtils';
import { EditableField } from '../../core/editable';
import { EditableSlot } from '../../core/EditableSlot';
import { BootstrapIcon } from '../../core/BootstrapIcon';
import { buttonSlots } from './schema';

/**
 * Hero 组件的渲染函数。
 * 用 react-bootstrap 组件 + 官方类搭结构，官方类只用于框架/排版；
 * 颜色边距背景一律由 styleUtils 统一处理。编辑态用 EditableField / EditableSlot
 * 包一下，正式渲染时它们原样输出 children，不留任何编辑器痕迹。
 */

/** 无效链接：留空、仅 '/#'、仅 '#' 都视为无跳转 */
function isDeadHref(href: unknown): boolean {
  const h = String(href ?? '').trim();
  return h === '' || h === '/' || h === '#';
}

/** 编辑态用 span 模拟 Bootstrap 按钮外观：variant 原样拼成官方 btn class */
function buttonClass(variant: string): string {
  const v = /^[a-z]+(?:-[a-z]+)?$/.test(variant) ? variant : 'primary';
  return `btn btn-${v} btn-lg`;
}

/** 正式渲染：无效链接不产出 href（Button 渲染为 button，天然不跳） */
function safeHref(_ctx: RenderContext, href: unknown): string | undefined {
  return isDeadHref(href) ? undefined : String(href);
}
function noNav(_ctx: RenderContext, href: unknown): React.MouseEventHandler | undefined {
  if (isDeadHref(href)) return (e) => e.preventDefault();
  return undefined;
}

/**
 * 数据绑定的文字链接：props 里带 xxxLink 时给文字加跳转，文字内容本身不变。
 * 编辑态不包真实 <a>，避免点文字编辑时触发跳转。
 */
function LinkedText({
  href,
  ctx,
  children,
}: {
  href: unknown;
  ctx: RenderContext;
  children: React.ReactNode;
}) {
  const h = safeHref(ctx, href);
  if (!h || ctx.editor) return <>{children}</>;
  return (
    <a href={h} target="_blank" rel="noopener noreferrer" onClick={noNav(ctx, href)}>
      {children}
    </a>
  );
}

export function renderHero(
  props: Record<string, unknown>,
  style: Record<string, unknown>,
  _children: React.ReactNode,
  ctx: RenderContext,
): React.ReactNode {
  // 框架类（Bootstrap）：内容宽度 w-* + 对齐 text-*。仅搭结构用。
  const framework = styleToClasses(style);
  const width = String(style.width ?? '100');
  const shouldCenter = width !== '100';

  // 对齐方式同时决定文字对齐与按钮行排布：左/中/右
  const align = String(props.textAlign ?? style.textAlign ?? 'center');
  const justify = align === 'start' ? 'justify-content-start' : align === 'end' ? 'justify-content-end' : 'justify-content-center';
  const count = Number(props.buttonCount) || 0;

  return (
    <div className={mergeClasses(...framework, shouldCenter ? 'mx-auto' : undefined)}>
      {String(props.subtitle || '') && props.showSubtitle !== false ? (
        <p className="text-uppercase fw-semibold small mb-2" style={{ opacity: 0.65 }}>
          <LinkedText href={props.subtitleLink} ctx={ctx}>
            <EditableField ctx={ctx} field="subtitle">{String(props.subtitle)}</EditableField>
          </LinkedText>
        </p>
      ) : null}

      <h1 className="display-5 fw-bold">
        <LinkedText href={props.titleLink} ctx={ctx}>
          <EditableField ctx={ctx} field="title">{String(props.title ?? '')}</EditableField>
        </LinkedText>
      </h1>

      {String(props.text || '') ? (
        <p className="lead mb-4" style={{ opacity: 0.75 }}>
          <LinkedText href={props.textLink} ctx={ctx}>
            <EditableField ctx={ctx} field="text" as="span">{String(props.text)}</EditableField>
          </LinkedText>
        </p>
      ) : null}

      {count > 0 ? (
        <div className={`d-flex flex-wrap gap-2 ${justify}`.trim()}>
          {Array.from({ length: count }, (_, i) => {
            const slot = buttonSlots[i];
            const text = String(props[`button${i + 1}Text`] ?? '');
            const icon = props[`button${i + 1}Icon`];
            const label = (
              <>
                <BootstrapIcon name={icon} className="inspage-btn-icon me-1" />
                <span>{text}</span>
              </>
            );
            return (
              <EditableSlot key={slot.key} ctx={ctx} slot={slot} values={props}>
                {ctx.editor ? (
                  <span className={buttonClass(String(props[`button${i + 1}Variant`] || 'primary'))}>
                    {label}
                  </span>
                ) : (
                  <Button
                    variant={String(props[`button${i + 1}Variant`] || 'primary')}
                    size="lg"
                    href={safeHref(ctx, props[`button${i + 1}Href`])}
                    onClick={noNav(ctx, props[`button${i + 1}Href`])}
                  >
                    {label}
                  </Button>
                )}
              </EditableSlot>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
