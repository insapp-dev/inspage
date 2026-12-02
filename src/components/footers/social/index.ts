import type { ComponentDefinition } from '../../../types';
import { defineComponent } from '../../../core/factory';
import {
  bindTargets,
  contentSlots,
  inlineTextEditFields,
  propsSchema,
  styleSchema,
} from './schema';
import { renderFooterSocial } from './render';

export const footerSocial: ComponentDefinition = defineComponent({
  type: 'FooterSocial',
  label: '页脚 · 品牌与社交',
  description: '一行：品牌版权与社交图标',
  category: 'footer',
  tag: 'footer',
  children: 'none',
  thumbnail: 'footer-social',
  propsSchema,
  inlineTextEditFields,
  contentSlots,
  bindTargets,
  styleSchema,
  render: renderFooterSocial,
});
