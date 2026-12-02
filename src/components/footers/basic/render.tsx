import React from 'react';
import type { RenderContext } from '../../../types';
import { mergeClasses, styleToClasses } from '../../../core/styleUtils';
import { EditableField } from '../../../core/editable';
import { Brand, NavLinks } from '../shared';
import { brandSlot, navSlots } from './schema';

/** 官方 Footer：© 版权（左）+ 品牌（中）+ 导航（右），单行 flex */
export function renderFooterBasic(
  props: Record<string, unknown>,
  style: Record<string, unknown>,
  _children: React.ReactNode,
  ctx: RenderContext,
): React.ReactNode {
  return (
    <>
      <hr />
      <div
        className={mergeClasses(
          'd-flex flex-wrap justify-content-between align-items-center py-3',
          ...styleToClasses(style),
        )}
      >
        <div className="col-md-4 mb-0 text-reset">
          <EditableField ctx={ctx} field="copyright">
            {String(props.copyright ?? '')}
          </EditableField>
        </div>
        <div className="col-md-4 d-flex align-items-center justify-content-center">
          <Brand
            ctx={ctx}
            props={props}
            slot={brandSlot}
            className="text-reset text-decoration-none d-inline-flex align-items-center"
          />
        </div>
        <div className="col-md-4 d-flex justify-content-end">
          <NavLinks
            ctx={ctx}
            props={props}
            slot={navSlots[0]}
            className="nav justify-content-end"
            linkClassName="nav-link px-2 text-reset"
          />
        </div>
      </div>
    </>
  );
}
