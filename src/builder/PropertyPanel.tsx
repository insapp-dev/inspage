import React, { useRef, useState } from 'react';
import { Alert, Button, ButtonGroup, Col, Form, InputGroup, Row, Tab, Tabs } from 'react-bootstrap';
import type { ComponentNode, ComponentDefinition, ComponentDataConfig, ContainerMode, FieldSchema } from '../types';
import { Icon, type IconName } from './icons';
import { BOOTSTRAP_COLOR_VARS, BG_VARIANTS } from '../core/styleUtils';
import { BOOTSTRAP_ICONS } from '../core/bootstrapIcons';
import { BootstrapIcon } from '../core/BootstrapIcon';
import { useIconPicker } from './IconPickerContext';
import { useImageUpload } from './ImageUploadContext';
import { DataPanel } from './DataPanel';
import { MenuGroupsControl } from './MenuGroupsControl';

export interface PropertyPanelProps {
  node: ComponentNode | undefined;
  definition: ComponentDefinition | undefined;
  onChange: (patch: {
    props?: Record<string, unknown>;
    style?: Record<string, unknown>;
    binding?: string;
    containerMode?: ContainerMode;
    dataConfig?: ComponentDataConfig;
    reusableDescription?: string;
  }) => void;
  /** 当前组件是否已存为全站复用组件（站点级模板） */
  isReusable?: boolean;
  /** 用户填写的复用描述 */
  reusableDescription?: string;
  /** 存为 / 移出全站复用组件 */
  onToggleReusable?: (id: string) => void;
}

const CONTAINER_OPTIONS: Array<{ value: ContainerMode; label: string }> = [
  { value: 'container', label: 'container（定宽居中）' },
  { value: 'container-fluid', label: 'container-fluid（全宽）' },
  { value: 'container-sm', label: 'container-sm' },
  { value: 'container-md', label: 'container-md' },
  { value: 'container-lg', label: 'container-lg' },
  { value: 'container-xl', label: 'container-xl' },
  { value: 'container-xxl', label: 'container-xxl' },
];

/** 按 key 从组件 schema 中找字段定义，供组件框内“直接编辑”复用 */
export function findSchemaField(definition: ComponentDefinition | undefined, key: string): FieldSchema | undefined {
  if (!definition) return undefined;
  for (const group of definition.propsSchema.groups) {
    const found = group.fields.find((f) => f.key === key);
    if (found) return found;
  }
  return undefined;
}

/** 单个字段控件：属性面板与组件框内直接编辑共用 */
export function FieldControl({
  field,
  value,
  onChange,
  compact = false,
}: {
  field: FieldSchema;
  value: unknown;
  onChange: (v: unknown) => void;
  /** 紧凑模式：不渲染 label 与 mb-3 外壳，供 InputGroup 内嵌（如按钮文字+图标） */
  compact?: boolean;
}) {
  const id = `field-${field.key}`;
  // 全局图标选择窗口的句柄；无 Provider（单独使用 FieldControl）时为 null，图标字段降级为内联网格
  const iconPicker = useIconPicker();
  // 图片上传能力；无 Provider 时上传控件降级为禁用
  const imageUpload = useImageUpload();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  // 节点缺该字段时回退到 schema 默认值，面板显示与渲染默认（styleToHostStyle）保持一致
  const v = value === undefined || value === null ? (field.default ?? '') : value;
  switch (field.type) {
    case 'textarea':
      return (
        <Form.Group className="mb-3" key={field.key}>
          <Form.Label htmlFor={id}>{field.label}</Form.Label>
          <Form.Control
            id={id}
            as="textarea"
            rows={3}
            value={String(v)}
            onChange={(e) => onChange(e.target.value)}
          />
        </Form.Group>
      );
    case 'number':
      return (
        <Form.Group className="mb-3" key={field.key}>
          <Form.Label htmlFor={id}>{field.label}</Form.Label>
          <Form.Control
            id={id}
            type="number"
            value={Number(v)}
            min={field.min}
            max={field.max}
            step={field.step}
            onChange={(e) => onChange(Number(e.target.value))}
          />
        </Form.Group>
      );
    case 'boolean':
      return (
        <Form.Group className="mb-3" key={field.key}>
          <Form.Check
            id={id}
            type="checkbox"
            label={field.label}
            checked={Boolean(v)}
            onChange={(e) => onChange(e.target.checked)}
          />
        </Form.Group>
      );
    case 'select':
      return (
        <Form.Group className="mb-3" key={field.key}>
          <Form.Label htmlFor={id}>{field.label}</Form.Label>
          <Form.Select id={id} value={String(v)} onChange={(e) => {
            const raw = e.target.value;
            const opt = field.options?.find((o) => String(o.value) === raw);
            onChange(opt ? opt.value : raw);
          }}>
            {(field.options ?? []).map((o) => (
              <option key={String(o.value)} value={String(o.value)}>{o.label}</option>
            ))}
          </Form.Select>
        </Form.Group>
      );
    case 'color': {
      // 颜色控件三段式：
      //  1) 一排 Bootstrap 预设颜色变量色块，点选写入 var(--bs-xxx)（支持后续变量覆写）；
      //  2) 预览小方块，实时显示当前值解析后的颜色；
      //  3) 颜色代码输入框，可填 var(--bs-xxx) 或任意 CSS 颜色值。
      const raw = String(v || '');
      const activePreset = BOOTSTRAP_COLOR_VARS.find((o) => o.value === raw)?.value;
      return (
        <Form.Group className="mb-3" key={field.key}>
          <Form.Label className="d-block">{field.label}</Form.Label>
          <div className="d-flex flex-wrap gap-1 mb-2">
            {BOOTSTRAP_COLOR_VARS.map((o) => (
              <Button
                key={o.value}
                variant={activePreset === o.value ? 'primary' : 'outline-secondary'}
                size="sm"
                className="p-0 inspage-swatch"
                title={`${o.label} (${o.value})`}
                aria-label={o.label}
                aria-pressed={activePreset === o.value}
                onClick={() => onChange(activePreset === o.value ? (field.default ?? '') : o.value)}
              >
                <span className="inspage-swatch-chip" style={{ backgroundColor: o.value }} aria-hidden="true" />
              </Button>
            ))}
          </div>
          <InputGroup size="sm">
            <InputGroup.Text className="p-0 inspage-color-preview-cell">
              <span className="inspage-color-preview" style={{ backgroundColor: raw || 'transparent' }} aria-hidden="true" />
            </InputGroup.Text>
            <Form.Control
              id={id}
              type="text"
              value={raw}
              placeholder="var(--bs-primary) 或 #ff0000"
              spellCheck={false}
              onChange={(e) => onChange(e.target.value)}
            />
          </InputGroup>
        </Form.Group>
      );
    }
    case 'image': {
      // 图片一律走上传：接口由程序主体实例化编辑器时通过 imageUpload 参数注入，前台不改配置。
      // 这里不再提供手填 URL 的输入框；已有地址只作预览展示。
      const url = String(v || '');
      const enabled = Boolean(imageUpload?.enabled);
      const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        e.target.value = ''; // 允许连续选同一个文件
        if (!file || !imageUpload) return;
        setUploading(true);
        setUploadError('');
        try {
          onChange(await imageUpload.upload(file));
        } catch (err) {
          setUploadError(err instanceof Error ? err.message : '上传失败');
        } finally {
          setUploading(false);
        }
      };
      return (
        <Form.Group className="mb-3" key={field.key}>
          <Form.Label className="d-block">{field.label}</Form.Label>
          <input
            ref={fileInputRef}
            id={id}
            type="file"
            accept="image/*"
            className="d-none"
            onChange={handleFile}
          />
          <div className="inspage-image-field">
            <div className="inspage-image-preview">
              {url ? <img src={url} alt="" /> : <BootstrapIcon name="image" size={20} />}
            </div>
            <div className="flex-grow-1" style={{ minWidth: 0 }}>
              <div className="text-body-secondary small text-truncate" title={url}>{url || '未上传'}</div>
              <Button
                size="sm"
                variant={url ? 'outline-secondary' : 'primary'}
                disabled={!enabled || uploading}
                onClick={() => fileInputRef.current?.click()}
              >
                {uploading ? '上传中…' : url ? '更换' : '上传图片'}
              </Button>
              {url ? (
                <Button
                  size="sm"
                  variant="link"
                  className="p-0 ms-2"
                  onClick={() => onChange(field.default ?? '')}
                >
                  清除
                </Button>
              ) : null}
            </div>
          </div>
          {!enabled ? (
            <Form.Text className="text-body-secondary d-block">上传接口未配置：由网站程序在实例化编辑器时注入。</Form.Text>
          ) : null}
          {uploadError ? (
            <Alert variant="danger" className="py-1 px-2 mt-2 mb-0 small">{uploadError}</Alert>
          ) : null}
        </Form.Group>
      );
    }
    case 'segmented':
      return (
        <Form.Group className="mb-3" key={field.key}>
          <Form.Label className="d-block">{field.label}</Form.Label>
          <ButtonGroup size="sm" aria-label={field.label}>
            {(field.options ?? []).map((o) => {
              const active = String(v) === String(o.value);
              const iconName = o.icon as IconName | undefined;
              return (
                <Button
                  key={String(o.value)}
                  variant={active ? 'primary' : 'outline-secondary'}
                  active={active}
                  title={o.label}
                  aria-label={o.label}
                  aria-pressed={active}
                  onClick={() => onChange(o.value)}
                >
                  {iconName ? <Icon name={iconName} /> : o.label}
                </Button>
              );
            })}
          </ButtonGroup>
        </Form.Group>
      );
    case 'position-grid': {
      // 九宫格方位：3×3 无文字小方块，选中的格子直接亮起，无内部小方块。
      // 值为 CSS background-position 关键字（如 'left top' / 'center'）。
      const current = String(v || 'center');
      return (
        <Form.Group className="mb-3" key={field.key}>
          <Form.Label className="d-block">{field.label}</Form.Label>
          <div className="inspage-pos-grid">
            {(field.options ?? []).map((o) => {
              const val = String(o.value);
              const active = current === val;
              return (
                <Button
                  key={val}
                  variant={active ? 'primary' : 'outline-secondary'}
                  size="sm"
                  className="inspage-pos-cell"
                  title={o.label}
                  aria-label={o.label}
                  aria-pressed={active}
                  onClick={() => onChange(o.value)}
                />
              );
            })}
          </div>
        </Form.Group>
      );
    }
    case 'icon': {
      // Bootstrap 图标选择：点触发按钮打开全局 Modal（大网格 + 搜索）。
      // 无 Provider 时降级为内联网格，保证 FieldControl 可独立使用。
      const current = String(v || '');
      const currentLabel = BOOTSTRAP_ICONS.find((i) => i.name === current)?.label;
      if (iconPicker) {
        const trigger = compact ? (
          <button
            key={field.key}
            type="button"
            className="inspage-icon-trigger inspage-icon-trigger-compact"
            title={currentLabel ? `图标：${currentLabel} (${current})` : '选择图标'}
            aria-label={`${field.label}：${currentLabel ?? '选择图标'}`}
            onClick={() => iconPicker.open(current, String(field.default ?? ''), onChange)}
          >
            {current ? <BootstrapIcon name={current} size={16} /> : <BootstrapIcon name="plus" size={14} />}
          </button>
        ) : (
          <button
            type="button"
            className="inspage-icon-trigger"
            title={currentLabel ? `${currentLabel} (${current})` : '选择图标'}
            aria-label={`${field.label}：${currentLabel ?? '选择图标'}`}
            onClick={() => iconPicker.open(current, String(field.default ?? ''), onChange)}
          >
            <span className="inspage-icon-trigger-preview">
              {current ? <BootstrapIcon name={current} size={18} /> : <BootstrapIcon name="plus" size={16} />}
            </span>
            <span className="inspage-icon-trigger-text">{currentLabel ?? '选择图标'}</span>
            <BootstrapIcon name="search" size={14} />
          </button>
        );
        if (compact) return trigger;
        return (
          <Form.Group className="mb-3" key={field.key}>
            <Form.Label className="d-block">{field.label}</Form.Label>
            {trigger}
          </Form.Group>
        );
      }
      // 降级：无 Provider 时的内联网格
      return (
        <Form.Group className="mb-3" key={field.key}>
          <Form.Label className="d-block">{field.label}</Form.Label>
          <div className="inspage-icon-grid">
            <button
              type="button"
              className={`inspage-icon-cell ${current === '' ? 'is-active' : ''}`}
              title="无图标"
              aria-label="无图标"
              aria-pressed={current === ''}
              onClick={() => onChange(field.default ?? '')}
            >
              <BootstrapIcon name="x" />
            </button>
            {BOOTSTRAP_ICONS.map((ico) => (
              <button
                key={ico.name}
                type="button"
                className={`inspage-icon-cell ${current === ico.name ? 'is-active' : ''}`}
                title={ico.label}
                aria-label={ico.label}
                aria-pressed={current === ico.name}
                onClick={() => onChange(current === ico.name ? (field.default ?? '') : ico.name)}
              >
                <BootstrapIcon name={ico.name} />
              </button>
            ))}
          </div>
        </Form.Group>
      );
    }
    case 'button-style': {
      // Bootstrap 按钮样式：每个选项渲染成真实 btn/* 按钮外观（实心 / 描边 / 链接），
      // 选中写入 variant 字符串，由组件 render 拼成 btn CSS 类——不写按钮 style 属性。
      // 再次点击已选样式 → 恢复默认。
      const current = String(v || '');
      return (
        <Form.Group className="mb-3" key={field.key}>
          <Form.Label className="d-block">{field.label}</Form.Label>
          <div className="inspage-btnstyle-grid">
            {(field.options ?? []).map((o) => {
              const val = String(o.value);
              const active = current === val;
              return (
                <Button
                  key={val}
                  variant={val || 'primary'}
                  size="sm"
                  className={`inspage-btnstyle-item ${active ? 'is-active' : ''}`}
                  title={o.label}
                  aria-label={o.label}
                  aria-pressed={active}
                  onClick={() => onChange(active ? (field.default ?? '') : o.value)}
                >
                  B
                </Button>
              );
            })}
          </div>
        </Form.Group>
      );
    }
    case 'bg-variant': {
      // Bootstrap text-bg-* 背景色：一排主题色块点选，选中写入 variant，
      // 由组件宿主层拼成 text-bg-{variant} 类（同时设置配套文字色，随主题切换）。
      // 再次点击已选色块 → 恢复默认（无背景）。
      const current = String(v || '');
      const options = field.options ?? BG_VARIANTS;
      return (
        <Form.Group className="mb-3" key={field.key}>
          <Form.Label className="d-block">{field.label}</Form.Label>
          <div className="d-flex flex-wrap gap-1">
            <Button
              variant={current === '' ? 'primary' : 'outline-secondary'}
              size="sm"
              className="p-0 inspage-swatch inspage-swatch-letter"
              title="无背景"
              aria-label="无背景"
              aria-pressed={current === ''}
              onClick={() => onChange(field.default ?? '')}
            >
              <span
                className="inspage-swatch-chip"
                style={{ backgroundColor: 'var(--bs-body-bg, #fff)', boxShadow: 'inset 0 0 0 1px var(--bs-border-color, #dee2e6)' }}
                aria-hidden="true"
              >
                <span className="inspage-swatch-letter-t" style={{ color: 'var(--bs-body-color, #212529)' }}>T</span>
              </span>
            </Button>
            {options.map((o) => {
              const val = String(o.value);
              const active = current === val;
              return (
                <Button
                  key={val}
                  variant={active ? 'primary' : 'outline-secondary'}
                  size="sm"
                  className="p-0 inspage-swatch inspage-swatch-letter"
                  title={o.label}
                  aria-label={o.label}
                  aria-pressed={active}
                  onClick={() => onChange(active ? (field.default ?? '') : o.value)}
                >
                  {/* text-bg-* 同时设定配套文字色 + 背景色，T 直观展示两者搭配 */}
                  <span className={`inspage-swatch-chip text-bg-${val}`} aria-hidden="true">
                    <span className="inspage-swatch-letter-t">T</span>
                  </span>
                </Button>
              );
            })}
          </div>
        </Form.Group>
      );
    }
    case 'menu-groups':
      // 导航菜单组数组：设置面板里用图标按钮增删组/链接，值直接是 MenuGroup[]。
      // 多列 footer 用它替代固定数量的扁平字段。
      return (
        <Form.Group className="mb-3" key={field.key}>
          <Form.Label className="d-block">{field.label}</Form.Label>
          <MenuGroupsControl value={v} onChange={onChange} />
        </Form.Group>
      );
    case 'spacing': {
      // 间距组：V（Vertical 垂直）/ H（Horizontal 水平）两个数字输入合并成一组，
      // 显示顺序按 CSS 边距简写「垂直 水平」（如 padding: 1rem 2rem）。
      // 值为 { x?, y? }（x=水平、y=垂直），单位统一 rem。用 type=number（带上下箭头），step=0.5。
      const sv = (v && typeof v === 'object' ? v : {}) as { x?: unknown; y?: unknown };
      const x = sv.x === undefined || sv.x === null ? '' : String(sv.x);
      const y = sv.y === undefined || sv.y === null ? '' : String(sv.y);
      const update = (dim: 'x' | 'y', text: string) => onChange({ ...sv, [dim]: text });
      return (
        <Form.Group className="mb-3" key={field.key}>
          <Form.Label className="d-block">{field.label}</Form.Label>
          <InputGroup size="sm">
            <InputGroup.Text title="垂直（上下）">V</InputGroup.Text>
            <Form.Control
              type="number"
              step={0.5}
              value={y}
              placeholder="0"
              onChange={(e) => update('y', e.target.value)}
            />
            <InputGroup.Text title="水平（左右）">H</InputGroup.Text>
            <Form.Control
              type="number"
              step={0.5}
              value={x}
              placeholder="0"
              onChange={(e) => update('x', e.target.value)}
            />
          </InputGroup>
        </Form.Group>
      );
    }
    case 'swatch': {
      // 色块：一律实体纯色，不用棋盘格/透明。
      // - 用 option.color 内联着色；outlined 款用一圈白色内描边区分（对应 Bootstrap outline-* 按钮）
      // - 按钮 variant 这种"值不是颜色"的场景，靠 color 把预设色直观呈现出来。
      const current = String(v || '');
      return (
        <Form.Group className="mb-3" key={field.key}>
          <Form.Label className="d-block">{field.label}</Form.Label>
          <div className="d-flex flex-wrap gap-1">
            {(field.options ?? []).map((o) => {
              const val = String(o.value);
              const active = current === val;
              const chipColor = o.color || (val ? val : '');
              const validColor = /^(#|rgb\(|hsl\(|[a-z]+$)/i.test(chipColor) ? chipColor : '';
              const solid = validColor || '#6c757d';
              const chipStyle: React.CSSProperties = o.outlined
                ? { backgroundColor: solid, boxShadow: 'inset 0 0 0 2px rgba(255,255,255,0.9)' }
                : { backgroundColor: solid };
              return (
                <Button
                  key={val}
                  variant={active ? 'primary' : 'outline-secondary'}
                  size="sm"
                  className="p-0 inspage-swatch"
                  title={o.label}
                  aria-label={o.label}
                  aria-pressed={active}
                  onClick={() => onChange(active ? (field.default ?? '') : o.value)}
                >
                  <span
                    className="inspage-swatch-chip"
                    style={chipStyle}
                    aria-hidden="true"
                  />
                </Button>
              );
            })}
          </div>
        </Form.Group>
      );
    }
    case 'text':
      if (compact) {
        return (
          <Form.Control
            key={field.key}
            id={id}
            type="text"
            value={String(v)}
            placeholder={field.label}
            aria-label={field.label}
            onChange={(e) => onChange(e.target.value)}
          />
        );
      }
      return (
        <Form.Group className="mb-3" key={field.key}>
          <Form.Label htmlFor={id}>{field.label}</Form.Label>
          <Form.Control id={id} type="text" value={String(v)} onChange={(e) => onChange(e.target.value)} />
        </Form.Group>
      );
    default:
      if (compact) {
        return (
          <Form.Control
            key={field.key}
            id={id}
            type="text"
            value={String(v)}
            placeholder={field.label}
            aria-label={field.label}
            onChange={(e) => onChange(e.target.value)}
          />
        );
      }
      return (
        <Form.Group className="mb-3" key={field.key}>
          <Form.Label htmlFor={id}>{field.label}</Form.Label>
          <Form.Control id={id} type="text" value={String(v)} onChange={(e) => onChange(e.target.value)} />
        </Form.Group>
      );
  }
}

function SchemaFields({
  schema,
  values,
  onChange,
  emptyText = '（该组件无可配置项）',
  insert,
}: {
  schema: ComponentDefinition['propsSchema'] | undefined;
  values: Record<string, unknown>;
  onChange: (key: string, v: unknown) => void;
  emptyText?: string;
  /** 在指定字段前插入一个自定义控件（如「容器宽度」，数据源不在 schema 里） */
  insert?: { beforeField: string; node: React.ReactNode };
}) {
  // 只显示组件自身形态字段；scope=content 的内容字段由浮层 / 就地输入编辑
  const groups = (schema?.groups ?? [])
    .map((g) => ({ ...g, fields: g.fields.filter((f) => f.scope !== 'content') }))
    .filter((g) => g.fields.length > 0);
  const hasInsert = Boolean(insert && groups.some((g) => g.fields.some((f) => f.key === insert.beforeField)));
  if (!groups.length && !hasInsert) return <div className="text-body-secondary small">{emptyText}</div>;
  return (
    <>
      {groups.map((g, gi) => (
        <div key={gi}>
          {gi > 0 ? <hr className="my-3" /> : null}
          {g.fields.map((f) => (
            <React.Fragment key={f.key}>
              {insert?.beforeField === f.key ? insert.node : null}
              <FieldControl field={f} value={values[f.key]} onChange={(v) => onChange(f.key, v)} />
            </React.Fragment>
          ))}
        </div>
      ))}
    </>
  );
}

/**
 * 组件框内的直接编辑区：拖入后立即出现，不必打开右侧属性面板。
 */
export function InlineFields({
  node,
  definition,
  onChange,
  skipKey,
}: {
  node: ComponentNode;
  definition: ComponentDefinition;
  onChange: (patch: { props: Record<string, unknown> }) => void;
  /** 已支持“点击文字直接输入”的字段不必再重复出现 */
  skipKey?: string;
}) {
  const fields = (definition.inlineEditFields ?? [])
    .filter((key) => key !== skipKey)
    .map((key) => findSchemaField(definition, key))
    .filter((f): f is FieldSchema => Boolean(f));
  if (!fields.length) return null;
  return (
    <div className="inspage-inline-fields border-top pt-2 mt-2" onClick={(e) => e.stopPropagation()}>
      <div className="d-flex justify-content-between align-items-center mb-2">
        <span className="text-body-secondary small fw-semibold">直接编辑</span>
        <span className="text-body-secondary small">{definition.label}</span>
      </div>
      <Row className="g-2">
        {fields.map((f) => (
          <Col key={f.key} xs={12} md={f.type === 'textarea' ? 12 : 6}>
            <FieldControl
              field={f}
              value={node.props[f.key]}
              onChange={(v) => onChange({ props: { [f.key]: v } })}
            />
          </Col>
        ))}
      </Row>
    </div>
  );
}

/** 右侧属性面板：完整配置、样式与删除；内容可直接改在组件框内 */
export function PropertyPanel({
  node,
  definition,
  onChange,
  isReusable = false,
  reusableDescription = '',
  onToggleReusable,
}: PropertyPanelProps) {
  const hasNode = Boolean(node && definition);
  // 「容器宽度」数据源是 node.containerMode（不在 style schema 里），作为自定义控件
  // 插进样式 schema 的「间距」组、排在「内边距」之前，与内边距同组。
  const containerWidthControl = (
    <Form.Group className="mb-3">
      <Form.Label>容器宽度</Form.Label>
      <Form.Select
        value={node?.containerMode ?? 'container'}
        onChange={(e) => node && onChange({ containerMode: e.target.value as ContainerMode })}
      >
        {CONTAINER_OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </Form.Select>
    </Form.Group>
  );
  return (
    <div className="inspage-panel-body p-3 h-100 overflow-auto">
      <Tabs defaultActiveKey="component" className="mb-3">
        <Tab eventKey="component" title="组件设置">
          {hasNode ? (
            <>
              <div className="mt-3">
                <SchemaFields
                  schema={definition!.propsSchema}
                  values={node!.props}
                  onChange={(key, v) => onChange({ props: { [key]: v } })}
                />
              </div>

              <hr className="my-3" />
              <SchemaFields
                schema={definition!.styleSchema}
                values={node!.style}
                onChange={(key, v) => onChange({ style: { [key]: v } })}
                insert={{ beforeField: 'padding', node: containerWidthControl }}
              />

              <hr className="my-3" />
              {/* 复用设置置于面板最底部：开关 + 用户自填的用途描述 */}
              <Form.Check
                className="mb-3"
                type="switch"
                id="inspage-reusable-switch"
                label="存为全站复用组件"
                checked={isReusable}
                onChange={() => node && onToggleReusable?.(node.id)}
              />
              {isReusable ? (
                <Form.Group className="mb-3">
                  <Form.Label htmlFor="inspage-reusable-desc">复用描述</Form.Label>
                  <Form.Control
                    id="inspage-reusable-desc"
                    as="textarea"
                    rows={2}
                    value={reusableDescription}
                    placeholder="这个组件是做什么用的？"
                    onChange={(e) => onChange({ reusableDescription: e.target.value })}
                  />
                </Form.Group>
              ) : null}
            </>
          ) : (
            <div className="text-body-secondary small pt-3">选中页面上的组件后即可设置。</div>
          )}
        </Tab>

        <Tab eventKey="data" title="数据设置">
          {hasNode ? (
            <div className="pt-3">
              <DataPanel />
            </div>
          ) : (
            <div className="text-body-secondary small pt-3">选中组件后可设置数据。</div>
          )}
        </Tab>

      </Tabs>
    </div>
  );
}

// 避免未使用的 React 导入告警（JSX runtime 已自动注入）
void React;
