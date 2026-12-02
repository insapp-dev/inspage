import React from 'react';
import { useDroppable } from '@dnd-kit/core';
import { Form, InputGroup, OverlayTrigger, Popover } from 'react-bootstrap';
import type { ContentSlot, RenderContext } from '../types';
import { FieldControl } from '../builder/PropertyPanel';
import { LinksControl } from '../builder/LinksControl';

/**
 * 内容槽浮层编辑：点击组件里的一处内容（按钮 / 图片 / 条目等），
 * 弹出 Bootstrap Popover，在浮层里编辑该槽关联的多个内容字段。
 *
 * - 只在编辑态（ctx.editor 存在）生效；正式渲染时原样输出 children，无任何编辑器痕迹；
 * - 浮层字段控件复用 FieldControl，与右侧面板一致；
 * - slot.inputGroups 可把若干字段合并成一个 Bootstrap InputGroup（如按钮「图标+文字」）；
 * - 未选中的组件：点击槽位不弹浮层，事件冒泡到 section 先选中组件（"先选中再编辑"）；
 * - 全局同一时刻最多一个浮层：由编辑器的 openSlotKey 受控，实现互斥。
 */
export function EditableSlot({
  ctx,
  slot,
  values,
  children,
  className,
}: {
  ctx: RenderContext;
  slot: ContentSlot;
  /** 当前节点的原始 props（未插值），用于回填浮层字段值 */
  values: Record<string, unknown>;
  children: React.ReactNode;
  className?: string;
  /** 保留：浮层已去掉标题栏，此 prop 不再渲染 */
  title?: string;
}) {
  const editor = ctx.editor;
  // 整个内容槽作为拖放落点：data 带 slot 的所有字段，编辑器按拖入数据类型
  // 在这些字段里匹配合适的绑定目标（如 link → xxxHref）。
  const { setNodeRef: setDropRef, isOver } = useDroppable({
    id: `slot:${editor?.nodeId ?? 'none'}:${slot.key}`,
    data: { dropType: 'slot', nodeId: editor?.nodeId, fields: slot.fields },
    disabled: !editor,
  });
  if (!editor) return <>{children}</>;

  const fieldMap = new Map(
    (editor.fields ?? []).map((f) => [f.key, f] as const),
  );

  // 已被 inputGroups 收纳的字段 key
  const groupedKeys = new Set((slot.inputGroups ?? []).flat());
  // 单独渲染的字段（保持原 fields 顺序）
  const soloFields = slot.fields.filter((k) => !groupedKeys.has(k));

  const renderControl = (key: string, compact = false) => {
    const field = fieldMap.get(key);
    if (!field) return null;
    return (
      <FieldControl
        key={key}
        field={field}
        value={values[key]}
        compact={compact}
        onChange={(v) => editor.setField(key, v)}
      />
    );
  };

  const overlay = (
    <Popover
      id={`slot-${editor.nodeId}-${slot.key}`}
      className={`inspage-slot-popover ${slot.repeatable ? 'inspage-slot-popover-links' : ''}`.trim()}
    >
      <Popover.Body onClick={(e) => e.stopPropagation()}>
        {slot.repeatable ? (
          <LinksControl
            prefix={slot.repeatable.prefix}
            label={slot.repeatable.label}
            defaultHref={slot.repeatable.defaultHref}
            values={values}
            setField={editor.setField}
            setFields={editor.setFields}
            removeFields={editor.removeFields}
            swapFields={editor.swapFields}
          />
        ) : (
          <>
            {(slot.inputGroups ?? []).map((group, gi) => (
              <Form.Group className="mb-3" key={`grp-${gi}`}>
                <InputGroup>
                  {group.map((key, ki) => {
                    const control = renderControl(key, true);
                    if (!control) return null;
                    // 图标类字段作为 InputGroup 前置 addon（灰底方块）；其余作为普通输入
                    const field = fieldMap.get(key);
                    if (field?.type === 'icon') {
                      return <InputGroup.Text key={key} className="p-0 inspage-slot-addon">{control}</InputGroup.Text>;
                    }
                    return <React.Fragment key={key}>{control}</React.Fragment>;
                  })}
                </InputGroup>
              </Form.Group>
            ))}
            {soloFields.length ? soloFields.map((key) => renderControl(key)) : null}
          </>
        )}
      </Popover.Body>
    </Popover>
  );

  const slotKey = `${editor.nodeId}:${slot.key}`;
  const show = editor.openSlotKey === slotKey;
  // 整组链接列表里包着 <ul>，用 div 避免 span 包块级元素
  const WrapperTag: React.ElementType = slot.repeatable ? 'div' : 'span';

  return (
    <OverlayTrigger
      trigger="click"
      placement="bottom"
      rootClose
      show={show}
      onToggle={(next) => {
        // 正在拖选文字：让位给浮动格式工具栏，不弹链接/颜色浮层。
        if (next && typeof window !== 'undefined') {
          const sel = window.getSelection();
          if (sel && !sel.isCollapsed && sel.toString().trim()) return;
        }
        // 未选中的组件：忽略打开请求，点击交给冒泡去选中组件；
        // 受控值为 false 时（点空白处/rootClose 关闭）也只关自己，避免误关其他浮层。
        const setKey = editor.setOpenSlotKey;
        if (!setKey) return;
        if (!editor.selected) {
          if (!next) setKey((prev) => (prev === slotKey ? null : prev));
          return;
        }
        setKey((prev) => (next ? slotKey : prev === slotKey ? null : prev));
      }}
      overlay={overlay}
    >
      <WrapperTag
        ref={setDropRef}
        className={`inspage-slot ${isOver ? 'is-over' : ''} ${className ?? ''}`.trim()}
        onClick={(e) => {
          // 未选中：让事件冒泡到 section 先选中组件，不弹浮层；
          // 已选中：阻止冒泡，避免选中态被外层 onClick 改写。
          if (editor.selected) e.stopPropagation();
        }}
      >
        {children}
      </WrapperTag>
    </OverlayTrigger>
  );
}
