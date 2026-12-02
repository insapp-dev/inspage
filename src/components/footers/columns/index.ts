import type { ComponentDefinition } from '../../../types';
import { defineComponent } from '../../../core/factory';
import {
  bindTargets,
  contentSlots,
  inlineTextEditFields,
  propsSchema,
  styleSchema,
} from './schema';
import { renderFooterColumns } from './render';

export const footerColumns: ComponentDefinition = defineComponent({
  type: 'FooterColumns',
  label: '页脚 · 多列导航',
  description: '品牌标识与多列导航菜单（每组标题 + 链接）',
  category: 'footer',
  tag: 'footer',
  children: 'none',
  thumbnail: 'footer-columns',
  propsSchema,
  inlineTextEditFields,
  contentSlots,
  bindTargets,
  styleSchema,
  render: renderFooterColumns,
});
