import React, { useCallback, useEffect, useRef } from 'react';
import { useDroppable } from '@dnd-kit/core';
import type { RenderContext } from '../types';
import { registerRichTarget, sanitizeRichHTML, setRichTarget } from './richText';

/** 编辑态字段外层：作为数据字段拖放的落点，并显示"已绑定"标记 */
function BindableWrapper({
  nodeId,
  field,
  editor,
  children,
}: {
  nodeId: string;
  field: string;
  editor: NonNullable<RenderContext['editor']>;
  children: React.ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: `field:${nodeId}:${field}`,
    data: { dropType: 'field', nodeId, field },
  });
  const bound = editor.fieldBindings?.[field];
  return (
    <span
      ref={setNodeRef}
      className={`inspage-bindable ${isOver ? 'is-over' : ''} ${bound ? 'is-bound' : ''}`.trim()}
    >
      {children}
      {bound ? (
        <button
          type="button"
          className="inspage-bind-badge"
          title={`已绑定 {{${bound.field}}}，点击解绑`}
          aria-label={`解绑 ${field}`}
          onClick={(e) => { e.stopPropagation(); editor.onUnbindField?.(field); }}
        >
          <i className="bi bi-database-fill" style={{ fontSize: 11 }} aria-hidden="true" />
        </button>
      ) : null}
    </span>
  );
}

type EditableTag = keyof JSX.IntrinsicElements;

/**
 * 编辑态的可直接输入文本区。
 *
 * 关键设计：非受控 contentEditable。DOM 内容由浏览器（含 execCommand）直接维护，
 * React 绝不因为 state 更新而重写 innerHTML —— 否则会把 execCommand 施加的格式
 * 与选区覆盖掉（此前"只有颜色生效、其它格式无效、失焦后格式消失"的根因）。
 *
 * - 初次挂载写入 initialHtml；之后由用户编辑/execCommand 改 DOM。
 * - 每次输入或提交都把「清洗后的 HTML」写回字段，并用 lastHtml 记住，避免 effect 反向覆盖。
 * - 只有外部值真的变化（切换组件、面板改值）时才同步 DOM。
 */
function EditableInner({
  Tag,
  html,
  className,
  field,
  multiline,
  allowLink,
  setField,
}: {
  Tag: React.ElementType;
  html: string;
  className?: string;
  field: string;
  multiline: boolean;
  allowLink: boolean;
  setField: (key: string, value: unknown) => void;
}) {
  const elRef = useRef<HTMLElement | null>(null);
  // 首次内容固定，React 后续渲染不会重写 innerHTML
  const initialHtml = useRef(html);
  // 最近一次「由本编辑器写入字段」的干净值；用于区分内部更新与外部更新
  const lastHtml = useRef(html);

  const commit = useCallback(() => {
    const el = elRef.current;
    if (!el) return;
    const clean = sanitizeRichHTML(el.innerHTML);
    lastHtml.current = clean;
    setField(field, clean);
  }, [field, setField]);

  // 按宿主元素登记写回函数：浮动工具栏点按钮时编辑区可能失焦，
  // onBlur 会清掉全局 active target，但仍能按元素取到 commit，避免操作改了 DOM 却没保存。
  useEffect(() => {
    const el = elRef.current;
    if (el) registerRichTarget(el, commit);
  }, [commit]);

  // 外部值变化时同步 DOM（切换组件、面板改值）；自己写入的变化一律跳过
  useEffect(() => {
    const el = elRef.current;
    if (!el) return;
    if (html !== lastHtml.current) {
      el.innerHTML = html;
      lastHtml.current = html;
    }
  }, [html]);

  return (
    <Tag
      ref={(el: HTMLElement | null) => { elRef.current = el; }}
      className={`inspage-direct-edit ${className ?? ''}`.trim()}
      contentEditable
      suppressContentEditableWarning
      data-inspage-rich="1"
      data-inspage-link={allowLink ? '1' : '0'}
      dangerouslySetInnerHTML={{ __html: initialHtml.current }}
      onInput={(e: React.FormEvent<HTMLElement>) => {
        const clean = sanitizeRichHTML((e.currentTarget as HTMLElement).innerHTML);
        lastHtml.current = clean;
        setField(field, clean);
      }}
      onFocus={() => {
        if (elRef.current) setRichTarget({ el: elRef.current, commit });
      }}
      onBlur={() => {
        commit();
        setRichTarget(null);
      }}
      onKeyDown={(e: React.KeyboardEvent<HTMLElement>) => {
        e.stopPropagation();
        if (e.key === 'Enter' && !multiline) {
          e.preventDefault();
          (e.currentTarget as HTMLElement).blur();
        }
      }}
    />
  );
}

/**
 * 把组件里真实可见的文字变成可点击输入的区域，支持行内富文本
 * （加粗 / 斜体 / 下划线 / 删除线 / 链接 / 文字颜色）。
 *
 * - 编辑态：非受控 contentEditable，选中文字浮出全局格式工具栏；
 * - 非编辑态：直接输出富文本 HTML，不产生任何编辑器痕迹；
 * - allowLink=false（按钮文字）：工具栏只提供 B/I/U/S。
 */
export function EditableField({
  ctx,
  field,
  children,
  as = 'span',
  className,
  multiline = false,
  allowLink = true,
}: {
  ctx: RenderContext;
  field: string;
  children: React.ReactNode;
  as?: EditableTag;
  className?: string;
  multiline?: boolean;
  /** 是否允许「链接 / 文字颜色」格式；按钮文字传 false */
  allowLink?: boolean;
}) {
  const editor = ctx.editor;
  const html = sanitizeRichHTML(typeof children === 'string' ? children : String(children ?? ''));
  const Tag = as as React.ElementType;

  // 非编辑态：直接输出富文本 HTML，无编辑器痕迹
  if (!editor) {
    return <Tag className={className} dangerouslySetInnerHTML={{ __html: html }} />;
  }

  return (
    <BindableWrapper nodeId={editor.nodeId} field={field} editor={editor}>
      <EditableInner
        Tag={Tag}
        html={html}
        className={className}
        field={field}
        multiline={multiline}
        allowLink={allowLink}
        setField={editor.setField}
      />
    </BindableWrapper>
  );
}
