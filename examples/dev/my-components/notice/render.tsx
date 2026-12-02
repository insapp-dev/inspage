import React from 'react';
import { Alert } from 'react-bootstrap';
import type { RenderContext } from '../../../../src/types';
import { mergeClasses, styleToClasses } from '../../../../src/core/styleUtils';
import { EditableField } from '../../../../src/core/editable';

/**
 * 提示条组件渲染：用 react-bootstrap 的 Alert，官方类只搭结构。
 * 编辑态用 EditableField 包一层，正式渲染时原样输出 children，不留编辑器痕迹。
 */
export function renderNotice(
  props: Record<string, unknown>,
  style: Record<string, unknown>,
  _children: React.ReactNode,
  ctx: RenderContext,
): React.ReactNode {
  const framework = styleToClasses(style);
  const variant = String(props.variant || 'primary');
  return (
    <div className={mergeClasses(...framework)}>
      <Alert variant={variant} className="mb-0">
        <EditableField ctx={ctx} field="text">{String(props.text ?? '')}</EditableField>
      </Alert>
    </div>
  );
}
