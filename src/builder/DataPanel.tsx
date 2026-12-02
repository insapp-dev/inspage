/**
 * 数据设置面板：给选中组件配置数据绑定。
 *
 * - 渲染模式 dynamic/static：写进 dataConfig 输出给后端，编辑器不实现输出逻辑；
 * - 数据源：host 提供的选项，点取数调用 fetchData，结果解析成字段列表；
 * - 数据形态 auto/object/array：auto 由取数结果自动识别，可手动覆盖；
 * - 字段 chip 可拖拽（source:'data-field'），拖到页面上组件的可绑定字段即建立绑定；
 * - 已绑定字段可一键解绑。
 *
 * 不配置数据源 = 静态组件，走默认行为，这里只提示不强制。
 */

import React from 'react';
import { Alert, Button, ButtonGroup, Form, InputGroup, Spinner } from 'react-bootstrap';
import { useDraggable } from '@dnd-kit/core';
import type { DataFieldInfo, DataFieldKind, RenderMode } from '../types';
import { BootstrapIcon } from '../core/BootstrapIcon';
import { useDataBinding } from './DataBindingContext';

/** 字段类型的图标 + 中文标签（图标辅助识别，文字仍保留，避免纯色块看不懂） */
const KIND_META: Record<DataFieldKind, { icon: string; label: string }> = {
  text: { icon: 'font', label: '文本' },
  html: { icon: 'article', label: '富文本' },
  image: { icon: 'image', label: '图片' },
  link: { icon: 'link-45deg', label: '链接' },
  number: { icon: 'hash', label: '数字' },
  boolean: { icon: 'toggle-on', label: '布尔' },
};

/** 可拖拽的数据字段 chip */
function FieldChip({ field, sourceId }: { field: DataFieldInfo; sourceId: string }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `data-field:${sourceId}:${field.key}`,
    data: {
      source: 'data-field',
      sourceId,
      field: field.key,
      kind: field.kind,
      label: field.label,
    },
  });
  const meta = KIND_META[field.kind] ?? KIND_META.text;
  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      className={`inspage-data-chip ${isDragging ? 'opacity-50' : ''}`}
      title={`拖动「${field.label}」到组件字段上绑定`}
    >
      <BootstrapIcon name={meta.icon} size={13} />
      <span className="inspage-data-chip-name">{field.label}</span>
      <span className="inspage-data-chip-kind">{meta.label}</span>
    </div>
  );
}

export function DataPanel() {
  const api = useDataBinding();
  if (!api) {
    return <div className="text-body-secondary small">数据绑定由宿主提供，当前上下文不可用。</div>;
  }
  const {
    sources, fetched, loading, errors, fetchSource,
    config, patchConfig, targets, bindField, bindingOf, enabled,
  } = api;

  const sourceId = config?.sourceId ?? '';
  const result = sourceId ? fetched[sourceId] : undefined;
  const renderMode: RenderMode = config?.renderMode ?? 'dynamic';
  const shape = config?.shape ?? 'auto';
  const bindings = config?.bindings ?? {};

  return (
    <div className="inspage-data-panel">
      {/* 渲染模式：写进 JSON 给后端，决定动态/静态输出 */}
      <div className="mb-3">
        <div className="inspage-data-label">渲染模式</div>
        <ButtonGroup size="sm" className="w-100">
          <Button
            variant={renderMode === 'dynamic' ? 'primary' : 'outline-secondary'}
            active={renderMode === 'dynamic'}
            onClick={() => patchConfig({ renderMode: 'dynamic' })}
          >
            <BootstrapIcon name="lightning-charge" size={13} className="me-1" />动态
          </Button>
          <Button
            variant={renderMode === 'static' ? 'primary' : 'outline-secondary'}
            active={renderMode === 'static'}
            onClick={() => patchConfig({ renderMode: 'static' })}
          >
            <BootstrapIcon name="hdd" size={13} className="me-1" />静态
          </Button>
        </ButtonGroup>
        <div className="inspage-data-hint">
          {renderMode === 'dynamic'
            ? '数据源更新时重新渲染（如文章列表）'
            : '仅整站静态输出时更新（低频内容）；编辑时仍取最新数据'}
        </div>
      </div>

      <hr className="my-3" />

      {/* 数据源选择 + 取数 */}
      <div className="mb-3">
        <div className="inspage-data-label">数据源</div>
        {sources.length === 0 ? (
          <div className="inspage-data-hint">宿主未提供数据源。未配置时按静态组件处理。</div>
        ) : (
          <>
            <InputGroup size="sm">
              <Form.Select
                value={sourceId}
                aria-label="选择数据源"
                onChange={(e) => patchConfig({ sourceId: e.target.value, bindings: {} })}
              >
                <option value="">（不绑定，静态组件）</option>
                {sources.map((s) => (
                  <option key={s.id} value={s.id}>{s.label}</option>
                ))}
              </Form.Select>
              <Button
                variant="outline-secondary"
                disabled={!sourceId || loading === sourceId}
                onClick={() => fetchSource(sourceId)}
                title="重新取数"
              >
                {loading === sourceId
                  ? <Spinner as="span" animation="border" size="sm" />
                  : <BootstrapIcon name="arrow-clockwise" size={14} />}
              </Button>
            </InputGroup>
            {sourceId && result ? (
              <div className="inspage-data-hint">
                取到 {result.rows.length} 条{result.detected === 'array' ? '列表' : '数据'} · {result.fields.length} 个字段
              </div>
            ) : null}
            {sourceId && errors[sourceId] ? (
              <Alert variant="danger" className="inspage-data-error py-1 px-2 mt-2 mb-0">
                {errors[sourceId]}
              </Alert>
            ) : null}
          </>
        )}
      </div>

      {/* 数据形态：自动识别为主，可手动覆盖 */}
      {sourceId && result ? (
        <>
          <div className="mb-3">
            <div className="inspage-data-label">数据形态</div>
            <ButtonGroup size="sm" className="w-100">
              {([
                { value: 'auto', label: `自动（${result.detected === 'array' ? '列表' : '单条'}）` },
                { value: 'object', label: '单条' },
                { value: 'array', label: '列表' },
              ] as const).map((o) => (
                <Button
                  key={o.value}
                  variant={shape === o.value ? 'primary' : 'outline-secondary'}
                  active={shape === o.value}
                  onClick={() => patchConfig({ shape: o.value })}
                >
                  {o.label}
                </Button>
              ))}
            </ButtonGroup>
          </div>

          {/* 取数结果路径（可选，如 data.items） */}
          <div className="mb-3">
            <div className="inspage-data-label">结果路径（可选）</div>
            <Form.Control
              size="sm"
              type="text"
              placeholder="如 data.items，留空取整个结果"
              value={config?.path ?? ''}
              onChange={(e) => patchConfig({ path: e.target.value })}
              spellCheck={false}
            />
          </div>

          <hr className="my-3" />

          {/* 数据字段列表：拖到组件字段上绑定 */}
          <div className="mb-3">
            <div className="inspage-data-label d-flex justify-content-between align-items-center">
              <span>数据字段</span>
              <span className="inspage-data-hint">拖到组件字段绑定</span>
            </div>
            <div className="inspage-data-chips">
              {result.fields.length === 0 ? (
                <div className="inspage-data-hint">没有解析到字段。</div>
              ) : (
                result.fields.map((f) => (
                  <FieldChip key={f.key} field={f} sourceId={sourceId} />
                ))
              )}
            </div>
          </div>
        </>
      ) : null}

      {/* 绑定目标：显示每个字段的绑定状态，可解绑 */}
      {enabled ? (
        <>
          <hr className="my-3" />
          <div className="mb-3">
            <div className="inspage-data-label">组件字段绑定</div>
            {targets.length === 0 ? (
              <div className="inspage-data-hint">该组件没有声明可绑定字段。</div>
            ) : (
              targets.map((t) => {
                const b = bindingOf(t.field);
                return (
                  <div key={t.field} className="inspage-bind-row">
                    <span className="inspage-bind-target">{t.label}</span>
                    {b ? (
                      <>
                        <span className="inspage-bind-value" title={`${b.sourceId} · ${b.field}`}>
                          {`{{${b.field}}}`}
                        </span>
                        <button
                          type="button"
                          className="inspage-bind-clear"
                          title="解绑，恢复静态编辑"
                          aria-label={`解绑 ${t.label}`}
                          onClick={() => bindField(t.field, null)}
                        >
                          <BootstrapIcon name="x" size={12} />
                        </button>
                      </>
                    ) : (
                      <span className="inspage-bind-empty">未绑定</span>
                    )}
                  </div>
                );
              })
            )}
          </div>
          {Object.keys(bindings).length > 0 ? (
            <div className="inspage-data-hint">
              列表数据：拖到任意一项的字段即设置共享绑定，所有项自动生效。
            </div>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
