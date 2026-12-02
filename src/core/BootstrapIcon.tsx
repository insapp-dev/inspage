import React from 'react';
import { BOOTSTRAP_ICON_MAP } from './bootstrapIcons';

/**
 * 渲染一个 Bootstrap Icon（图标字体：<i class="bi bi-{name}">）。
 * name 为空或不在官方收录范围内时不渲染，避免破坏按钮布局。
 * 字体 CSS 由包内 style.css 引入；size 走 font-size，颜色继承 currentColor。
 */
export function BootstrapIcon({
  name,
  size = 16,
  className,
}: {
  name?: unknown;
  size?: number;
  className?: string;
}) {
  const key = typeof name === 'string' ? name : '';
  const iconClass = BOOTSTRAP_ICON_MAP[key];
  if (!iconClass) return null;
  return (
    <i
      className={`bi ${iconClass}${className ? ` ${className}` : ''}`}
      style={{ fontSize: size, verticalAlign: 'middle' }}
      aria-hidden="true"
    />
  );
}
