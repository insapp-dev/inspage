import type { ComponentDefinition } from '../../../types';
import { defineComponent } from '../../../core/factory';
import {
  bindTargets,
  contentSlots,
  inlineTextEditFields,
  propsSchema,
  styleSchema,
} from './schema';
import { renderFooterNewsletter } from './render';

export const footerNewsletter: ComponentDefinition = defineComponent({
  type: 'FooterNewsletter',
  label: '页脚 · 导航与订阅',
  description: '多列导航菜单 + 邮件订阅表单 + 版权社交',
  category: 'footer',
  tag: 'footer',
  children: 'none',
  thumbnail: 'footer-newsletter',
  propsSchema,
  inlineTextEditFields,
  contentSlots,
  bindTargets,
  styleSchema,
  render: renderFooterNewsletter,
});
