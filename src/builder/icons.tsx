import React from 'react';
import { Button, OverlayTrigger, Tooltip } from 'react-bootstrap';

/**
 * Bootstrap Icons 图标字体（<i class="bi bi-{name}">）。
 * 字体 CSS 由包内 style.css 引入，来源 bootstrap-icons@1.11.3（MIT）。
 */
export type IconName =
  | 'plus'
  | 'gear'
  | 'arrows-move'
  | 'copy'
  | 'trash'
  /** 复用开关：未复用 = bookmark，已复用 = bookmark-fill */
  | 'bookmark'
  | 'bookmark-fill'
  | 'arrow-up'
  | 'arrow-down'
  | 'text-left'
  | 'text-center'
  | 'text-right';

/** 单个 Bootstrap Icon（16px，颜色继承 currentColor） */
export function Icon({ name, className }: { name: IconName; className?: string }) {
  return (
    <i
      className={`bi bi-${name}${className ? ` ${className}` : ''}`}
      style={{ fontSize: 16 }}
      aria-hidden="true"
    />
  );
}

/**
 * 图标按钮：Bootstrap Button。图标本身能表意的（＋/齿轮/复制/垃圾桶）不挂 Tooltip；
 * 只有含义不够直白的操作（如拖动排序）才传 tip 显示引导。
 * 不写可见文字，省去界面文案翻译；aria-label 供无障碍读取。
 */
let tipSeq = 0;
export function IconButton({
  icon,
  tip,
  onClick,
  variant = 'light',
  size = 'sm',
  className,
  buttonRef,
  draggableProps,
  disabled,
  active,
}: {
  icon: IconName;
  /** 仅对图标表意不清的操作传入；传了才显示 Tooltip */
  tip?: string;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  variant?: string;
  size?: 'sm' | 'lg' | undefined;
  className?: string;
  buttonRef?: React.Ref<HTMLButtonElement>;
  /** dnd-kit 的 attributes/listeners 等透传给底层 Button */
  draggableProps?: Record<string, unknown>;
  disabled?: boolean;
  active?: boolean;
}) {
  const tipId = React.useMemo(() => `inspage-tip-${++tipSeq}`, []);
  const button = (
    <Button
      ref={buttonRef}
      variant={variant}
      size={size}
      className={className}
      onClick={onClick}
      disabled={disabled}
      aria-label={tip ?? icon}
      aria-pressed={active}
      {...draggableProps}
    >
      <Icon name={icon} />
    </Button>
  );
  if (!tip) return button;
  return (
    <OverlayTrigger placement="top" overlay={<Tooltip id={tipId}>{tip}</Tooltip>}>
      {button}
    </OverlayTrigger>
  );
}
