import React from 'react';
import type { RenderContext } from '../../../types';
import { mergeClasses, styleToClasses } from '../../../core/styleUtils';
import { EditableField } from '../../../core/editable';
import { NavLinks } from '../shared';
import { navSlots } from './schema';

/** 官方 Footer with social links：居中导航（底部分隔线）+ 居中版权 */
export function renderFooterCentered(
  props: Record<string, unknown>,
  style: Record<string, unknown>,
  _children: React.ReactNode,
  ctx: RenderContext,
): React.ReactNode {
  return (
    <div className={mergeClasses('py-3', ...styleToClasses(style))}>
      <div className="border-bottom pb-3 mb-3 d-flex justify-content-center">
        <NavLinks ctx={ctx} props={props} slots={navSlots} className="nav justify-content-center" />
      </div>
      <p className="text-center text-muted mb-0">
        <EditableField ctx={ctx} field="copyright">{String(props.copyright ?? '')}</EditableField>
      </p>
    </div>
  );
}
