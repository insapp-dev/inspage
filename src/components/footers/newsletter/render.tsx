import React from 'react';
import type { MenuGroup, RenderContext } from '../../../types';
import { mergeClasses, styleToClasses } from '../../../core/styleUtils';
import { EditableField } from '../../../core/editable';
import { MenuGroupArrayView, SocialLinks, safeHref } from '../shared';
import { socialSlots } from './schema';

/** 官方 Footer with newsletter：N 个导航菜单组 + 订阅表单 + 底部版权/社交 */
export function renderFooterNewsletter(
  props: Record<string, unknown>,
  style: Record<string, unknown>,
  _children: React.ReactNode,
  ctx: RenderContext,
): React.ReactNode {
  const groups: MenuGroup[] = Array.isArray(props.menuGroups) ? (props.menuGroups as MenuGroup[]) : [];
  const action = String(props.newsletterAction ?? 'none');
  const href = safeHref(props.newsletterHref);
  const canSubmit = action === 'link' && Boolean(href) && !ctx.editor;
  const button = (
    <button
      type="button"
      className="btn btn-primary"
      onClick={canSubmit ? () => { window.open(href, '_blank', 'noopener,noreferrer'); } : undefined}
    >
      {String(props.newsletterButton ?? '')}
    </button>
  );
  return (
    <div className={mergeClasses('py-5', ...styleToClasses(style))}>
      <div className="row">
        <div className="col-6 col-md-2 mb-3">
          <MenuGroupArrayView ctx={ctx} groups={groups.slice(0, 1)} />
        </div>
        <div className="col-6 col-md-2 mb-3">
          <MenuGroupArrayView ctx={ctx} groups={groups.slice(1, 2)} />
        </div>
        <div className="col-6 col-md-2 mb-3">
          <MenuGroupArrayView ctx={ctx} groups={groups.slice(2, 3)} />
        </div>
        {/* 第 4 组及以后自动续到下一行，避免组数增多时内容丢失 */}
        {groups.length > 3 ? (
          <div className="col-12 d-flex flex-wrap gap-4 mb-3">
            {groups.slice(3).map((g, gi) => (
              <div key={gi} style={{ minWidth: 140 }}>
                <MenuGroupArrayView ctx={ctx} groups={[g]} />
              </div>
            ))}
          </div>
        ) : null}
        <div className="col-md-5 offset-md-1 mb-3">
          <h5>
            <EditableField ctx={ctx} field="newsletterTitle">{String(props.newsletterTitle ?? '')}</EditableField>
          </h5>
          <p>
            <EditableField ctx={ctx} field="newsletterText" as="span">{String(props.newsletterText ?? '')}</EditableField>
          </p>
          <div className="d-flex flex-column flex-sm-row w-100 gap-2">
            <label className="visually-hidden" htmlFor="inspage-newsletter-email">
              {String(props.newsletterPlaceholder ?? '')}
            </label>
            <input
              id="inspage-newsletter-email"
              type="text"
              className="form-control"
              placeholder={String(props.newsletterPlaceholder ?? '')}
              readOnly
            />
            {button}
          </div>
        </div>
      </div>
      <hr />
      <div className="d-flex flex-column flex-sm-row justify-content-between py-4 my-4">
        <p className="mb-0">
          <EditableField ctx={ctx} field="copyright">{String(props.copyright ?? '')}</EditableField>
        </p>
        <SocialLinks ctx={ctx} props={props} slots={socialSlots} linkClassName="text-reset" />
      </div>
    </div>
  );
}
