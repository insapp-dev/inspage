import React from 'react';
import type { RenderContext } from '../../../types';
import { mergeClasses, styleToClasses } from '../../../core/styleUtils';
import { EditableField } from '../../../core/editable';
import { Brand, SocialLinks } from '../shared';
import { brandSlot, socialSlots } from './schema';

/** 官方 Footer with logo links：品牌 + 版权（左）+ 社交图标（右），单行 */
export function renderFooterSocial(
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
          'd-flex flex-wrap justify-content-between align-items-center py-3 gap-3',
          ...styleToClasses(style),
        )}
      >
        <div className="col-md-4 d-flex align-items-center">
          <Brand
            ctx={ctx}
            props={props}
            slot={brandSlot}
            iconSize={24}
            className="text-reset text-decoration-none lh-1 d-inline-flex align-items-center me-2"
          />
          <span className="mb-0 text-reset">
            <EditableField ctx={ctx} field="copyright">{String(props.copyright ?? '')}</EditableField>
          </span>
        </div>
        <div className="col-md-4 d-flex justify-content-end">
          <SocialLinks ctx={ctx} props={props} slots={socialSlots} />
        </div>
      </div>
    </>
  );
}
