import type { ComponentDefinition } from '../../../types';
import { defineComponent } from '../../../core/factory';
import {
  bindTargets,
  contentSlots,
  inlineTextEditFields,
  propsSchema,
  styleSchema,
} from './schema';
import { renderFooterCentered } from './render';

export const footerCentered: ComponentDefinition = defineComponent({
  type: 'FooterCentered',
  label: '页脚 · 居中导航',
  description: '居中导航（带分隔线）与版权文字',
  category: 'footer',
  tag: 'footer',
  children: 'none',
  thumbnail: 'footer-centered',
  propsSchema,
  inlineTextEditFields,
  contentSlots,
  bindTargets,
  styleSchema,
  render: renderFooterCentered,
});
