import React from 'react';
import type { MenuGroup, RenderContext } from '../../../types';
import { mergeClasses, styleToClasses } from '../../../core/styleUtils';
import { EditableField } from '../../../core/editable';
import { Brand, MenuGroupArrayView } from '../shared';
import { brandSlot } from './schema';

/** 官方多列 Footer：品牌 + N 个导航菜单组（组数在设置面板增删） */
export function renderFooterColumns(
  props: Record<string, unknown>,
  style: Record<string, unknown>,
  _children: React.ReactNode,
  ctx: RenderContext,
): React.ReactNode {
  const groups: MenuGroup[] = Array.isArray(props.menuGroups) ? (props.menuGroups as MenuGroup[]) : [];
  return (
    <>
      <hr />
      <div className={mergeClasses('py-5', ...styleToClasses(style))}>
        <div className="row row-cols-1 row-cols-sm-2 row-cols-md-5 g-4">
          <div className="col mb-3">
            <Brand ctx={ctx} props={props} slot={brandSlot} iconSize={40} className="d-inline-flex align-items-center mb-3 text-reset text-decoration-none" />
            <p className="text-reset mb-0">
              <EditableField ctx={ctx} field="copyright">{String(props.copyright ?? '')}</EditableField>
            </p>
          </div>
          {/* 空列占位，对齐官方 row-cols-md-5 的留白；组数增多时自动换行 */}
          <div className="col mb-3 d-none d-md-block" />
          {groups.map((group, gi) => (
            <div className="col mb-3" key={gi}>
              <MenuGroupArrayView ctx={ctx} groups={[group]} />
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
