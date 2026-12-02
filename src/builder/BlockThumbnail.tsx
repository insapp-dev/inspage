import React from 'react';
import type { ComponentThumbnail } from '../types';

/**
 * 组件缩略图：用迷你结构预览组件形态，替代“图标 + 文字”。
 * 全部用 div + inline style 拼装，零图片依赖，深色/浅色主题下都清晰。
 *
 * 旧的预置缩略图已清空，等待重新构建组件时一并补回。
 * 目前任何 kind 都渲染为通用占位。
 */
export function BlockThumbnail({ kind }: { kind: ComponentThumbnail | undefined }) {
  return (
    <div className="inspage-thumb" aria-hidden="true">
      <Thumb kind={kind} />
    </div>
  );
}

function Thumb({ kind }: { kind: ComponentThumbnail | undefined }) {
  if (kind === 'hero') {
    return (
      <div className="inspage-thumb-center">
        <Bar w="45%" h={4} />
        <Bar w="70%" h={7} strong />
        <Bar w="55%" />
        <div className="inspage-thumb-btnrow">
          <div className="inspage-thumb-btn" />
          <div className="inspage-thumb-btn ghost" />
        </div>
      </div>
    );
  }
  return (
    <div className="inspage-thumb-center">
      <Bar w="70%" h={6} strong />
      <Bar w="90%" />
      <Bar w="60%" />
    </div>
  );
}

function Bar({ w, h = 4, strong = false }: { w: string; h?: number; strong?: boolean }) {
  return (
    <div
      style={{
        width: w,
        height: h,
        borderRadius: 2,
        margin: '0 0 4px',
        background: strong ? 'var(--inspage-accent)' : 'var(--bs-secondary-color, #adb5bd)',
        opacity: strong ? 0.85 : 0.6,
      }}
    />
  );
}
