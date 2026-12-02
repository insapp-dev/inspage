import React from 'react';
import { Button, Form } from 'react-bootstrap';
import { BootstrapIcon } from '../core/BootstrapIcon';
import { collectLinkItems, nextLinkIndex } from '../core/linkItems';

/**
 * 可增删、可排序的导航链接列表（内容槽浮层专用）。
 *
 * 数据结构仍是扁平 props：nav1Text/nav1Href、nav2Text/nav2Href……
 * 这样既有 JSON 与字段绑定不用迁移；编辑器只把同前缀字段当列表呈现。
 * 文字与地址各占一个独立输入框，不再塞进 InputGroup；增删与上下移动都是纯图标按钮。
 */
export function LinksControl({
  prefix,
  label,
  defaultHref = '#',
  values,
  setField,
  setFields,
  removeFields,
  swapFields,
}: {
  prefix: string;
  label: string;
  defaultHref?: string;
  values: Record<string, unknown>;
  setField: (key: string, value: unknown) => void;
  setFields?: (patch: Record<string, unknown>, remove?: string[]) => void;
  removeFields?: (keys: string[]) => void;
  swapFields?: (a: string[], b: string[]) => void;
}) {
  const items = collectLinkItems(values, prefix);

  const set = (index: number, key: 'Text' | 'Href', value: string) =>
    setField(`${prefix}${index}${key}`, value);

  const add = () => {
    const n = nextLinkIndex(values, prefix);
    const patch = { [`${prefix}${n}Text`]: '', [`${prefix}${n}Href`]: defaultHref };
    if (setFields) setFields(patch);
    else Object.entries(patch).forEach(([key, value]) => setField(key, value));
  };

  const remove = (index: number) => {
    const keys = [`${prefix}${index}Text`, `${prefix}${index}Href`];
    if (removeFields) removeFields(keys);
    else keys.forEach((key) => setField(key, ''));
  };

  /** 上下移动：交换两个位置的字段值与绑定元信息，绑定跟着位置走 */
  const move = (from: number, to: number) => {
    if (to < 0 || to >= items.length) return;
    const a = [`${prefix}${items[from].index}Text`, `${prefix}${items[from].index}Href`];
    const b = [`${prefix}${items[to].index}Text`, `${prefix}${items[to].index}Href`];
    if (swapFields) {
      swapFields(a, b);
      return;
    }
    setFields?.({
      [a[0]]: items[to].text,
      [a[1]]: items[to].href,
      [b[0]]: items[from].text,
      [b[1]]: items[from].href,
    });
  };

  return (
    <div className="inspage-link-items">
      {items.map((item, i) => (
        <div className="inspage-menu-link-row" key={item.index}>
          <Form.Control
            size="sm"
            value={item.text}
            placeholder={`${label}${i + 1}文字`}
            aria-label={`${label}${i + 1}文字`}
            onChange={(e) => set(item.index, 'Text', e.target.value)}
          />
          <Form.Control
            size="sm"
            value={item.href}
            placeholder={`${label}${i + 1}地址`}
            aria-label={`${label}${i + 1}地址`}
            onChange={(e) => set(item.index, 'Href', e.target.value)}
          />
          <Button
            size="sm"
            variant="outline-secondary"
            className="inspage-icon-btn inspage-link-sort"
            title={`上移${label}${i + 1}`}
            aria-label={`上移${label}${i + 1}`}
            disabled={i === 0}
            onClick={() => move(i, i - 1)}
          >
            <BootstrapIcon name="arrow-up-short" size={13} />
          </Button>
          <Button
            size="sm"
            variant="outline-secondary"
            className="inspage-icon-btn inspage-link-sort"
            title={`下移${label}${i + 1}`}
            aria-label={`下移${label}${i + 1}`}
            disabled={i === items.length - 1}
            onClick={() => move(i, i + 1)}
          >
            <BootstrapIcon name="arrow-down-short" size={13} />
          </Button>
          <Button
            size="sm"
            variant="outline-danger"
            className="inspage-icon-btn"
            title={`删除${label}${i + 1}`}
            aria-label={`删除${label}${i + 1}`}
            onClick={() => remove(item.index)}
          >
            <BootstrapIcon name="trash" size={13} />
          </Button>
        </div>
      ))}
      <Button
        size="sm"
        variant="outline-primary"
        className="inspage-icon-btn inspage-menu-add-link"
        title={`添加${label}`}
        aria-label={`添加${label}`}
        onClick={add}
      >
        <BootstrapIcon name="plus" size={14} />
      </Button>
    </div>
  );
}
