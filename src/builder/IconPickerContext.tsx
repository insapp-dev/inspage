import React, { createContext, useContext, useMemo, useState } from 'react';
import { Form, InputGroup, Modal } from 'react-bootstrap';
import { BOOTSTRAP_ICONS } from '../core/bootstrapIcons';
import { BootstrapIcon } from '../core/BootstrapIcon';

type IconSelectHandler = (name: string) => void;

interface IconPickerApi {
  /**
   * 打开全局图标选择窗口。
   * @param current   当前值（用于高亮 + 再次点击恢复默认）
   * @param defaultVal 清空时回退的默认值
   * @param onSelect  选中回调
   */
  open: (current: string, defaultVal: string, onSelect: IconSelectHandler) => void;
}

const IconPickerContext = createContext<IconPickerApi | null>(null);

/** 在 FieldControl 等处取打开图标窗口的句柄；无 Provider 时返回 null（降级为内联网格） */
export function useIconPicker() {
  return useContext(IconPickerContext);
}

interface PickerState {
  current: string;
  defaultVal: string;
  onSelect: IconSelectHandler;
}

/**
 * 全局图标选择窗口。挂在编辑器顶层（与浮动工具栏同级），
 * 通过 Context 触发——避免从浮层内打开时，点 Modal（portal 到 body）
 * 触发浮层 rootClose 而把 Modal 一起卸载。
 */
export function IconPickerProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PickerState | null>(null);
  const [query, setQuery] = useState('');

  const api = useMemo<IconPickerApi>(() => ({
    open: (current, defaultVal, onSelect) => {
      setQuery('');
      setState({ current, defaultVal, onSelect });
    },
  }), []);

  const close = () => setState(null);

  const choose = (name: string) => {
    if (!state) return;
    // 再次点已选中的图标 → 恢复默认（与颜色/色块的 toggle 行为一致）
    const next = name === state.current ? state.defaultVal : name;
    state.onSelect(next);
    close();
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return BOOTSTRAP_ICONS;
    return BOOTSTRAP_ICONS.filter(
      (i) => i.name.toLowerCase().includes(q) || i.label.toLowerCase().includes(q),
    );
  }, [query]);

  const current = state?.current ?? '';

  return (
    <IconPickerContext.Provider value={api}>
      {children}
      <Modal
        show={!!state}
        onHide={close}
        centered
        size="lg"
        scrollable
        className="inspage-icon-modal"
        style={{ ['--bs-modal-zindex' as string]: '4100' } as React.CSSProperties}
        aria-labelledby="inspage-icon-modal-title"
      >
        <Modal.Header closeButton closeLabel="关闭">
          <Modal.Title id="inspage-icon-modal-title">选择图标</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {/* sticky：滚动 2000+ 图标网格时搜索框始终可操作 */}
          <div className="inspage-icon-modal-search">
            <InputGroup>
              <InputGroup.Text aria-hidden="true">
                <BootstrapIcon name="search" size={14} />
              </InputGroup.Text>
              <Form.Control
                type="text"
                placeholder="搜索图标名称…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                spellCheck={false}
                autoFocus
              />
            </InputGroup>
          </div>
          <div className="inspage-icon-modal-grid">
            <button
              type="button"
              className={`inspage-icon-modal-cell ${current === '' ? 'is-active' : ''}`}
              title="无图标"
              aria-label="无图标"
              aria-pressed={current === ''}
              onClick={() => choose('')}
            >
              <BootstrapIcon name="x" size={20} />
            </button>
            {filtered.map((ico) => (
              <button
                key={ico.name}
                type="button"
                className={`inspage-icon-modal-cell ${current === ico.name ? 'is-active' : ''}`}
                title={`${ico.label} (${ico.name})`}
                aria-label={ico.label}
                aria-pressed={current === ico.name}
                onClick={() => choose(ico.name)}
              >
                <BootstrapIcon name={ico.name} size={20} />
              </button>
            ))}
          </div>
          {filtered.length === 0 ? (
            <div className="text-body-secondary small mt-3">没有匹配的图标</div>
          ) : null}
        </Modal.Body>
      </Modal>
    </IconPickerContext.Provider>
  );
}
