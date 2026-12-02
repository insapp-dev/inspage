import type { ComponentDefinition } from '../../../types';
import { defineComponent } from '../../../core/factory';
import {
  bindTargets,
  contentSlots,
  inlineTextEditFields,
  propsSchema,
  styleSchema,
} from './schema';
import { renderFooterBasic } from './render';

export const footerBasic: ComponentDefinition = defineComponent({
  type: 'FooterBasic',
  label: '页脚 · 单行导航',
  description: '一行：版权、品牌标识与导航链接',
  category: 'footer',
  tag: 'footer',
  children: 'none',
  thumbnail: 'footer-basic',
  propsSchema,
  inlineTextEditFields,
  contentSlots,
  bindTargets,
  styleSchema,
  render: renderFooterBasic,
});
