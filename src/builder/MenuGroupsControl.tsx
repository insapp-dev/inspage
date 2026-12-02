import React from 'react';
import { Button, Form, InputGroup } from 'react-bootstrap';
import type { MenuGroup } from '../types';
import { BootstrapIcon } from '../core/BootstrapIcon';

/**
 * 导航菜单组控件（多列 footer 用）。
 * 数据结构：MenuGroup[] = [{ title, links: [{ text, href }] }]。
 * 交互：设置里先用「添加组」图标按钮决定有几组；每组内用「添加链接」图标按钮增删链接项。
 * 所有增删都用图标按钮（plus / trash），不带文字；标题与链接就地用小输入框编辑。
 */
export function MenuGroupsControl({
  value,
  onChange,
}: {
  value: unknown;
  onChange: (next: MenuGroup[]) => void;
}) {
  const groups: MenuGroup[] = Array.isArray(value)
    ? (value as MenuGroup[]).map((g) => ({
        title: String(g?.title ?? ''),
        links: Array.isArray(g?.links)
          ? g.links.map((l) => ({ text: String(l?.text ?? ''), href: String(l?.href ?? '#') }))
          : [],
      }))
    : [];

  const commit = (next: MenuGroup[]) => onChange(next);
  const setTitle = (gi: number, title: string) =>
    commit(groups.map((g, i) => (i === gi ? { ...g, title } : g)));
  const setLink = (gi: number, li: number, key: 'text' | 'href', val: string) =>
    commit(
      groups.map((g, i) =>
        i === gi
          ? { ...g, links: g.links.map((l, j) => (j === li ? { ...l, [key]: val } : l)) }
          : g,
      ),
    );
  const addGroup = () =>
    commit([...groups, { title: 'Section', links: [{ text: '', href: '#' }] }]);
  const removeGroup = (gi: number) => commit(groups.filter((_, i) => i !== gi));
  const addLink = (gi: number) =>
    commit(
      groups.map((g, i) =>
        i === gi ? { ...g, links: [...g.links, { text: '', href: '#' }] } : g,
      ),
    );
  const removeLink = (gi: number, li: number) =>
    commit(
      groups.map((g, i) =>
        i === gi ? { ...g, links: g.links.filter((_, j) => j !== li) } : g,
      ),
    );

  return (
    <div className="inspage-menu-groups">
      {groups.map((g, gi) => (
        <div className="inspage-menu-group" key={gi}>
          <div className="inspage-menu-group-head">
            <Form.Control
              size="sm"
              value={g.title}
              placeholder="组标题"
              aria-label={`第${gi + 1}组标题`}
              onChange={(e) => setTitle(gi, e.target.value)}
            />
            <Button
              size="sm"
              variant="outline-danger"
              className="inspage-icon-btn"
              title="删除本组"
              aria-label="删除本组"
              onClick={() => removeGroup(gi)}
            >
              <BootstrapIcon name="trash" size={13} />
            </Button>
          </div>
          <div className="inspage-menu-group-links">
            {g.links.map((l, li) => (
              <div className="inspage-menu-link-row" key={li}>
                <Form.Control
                  size="sm"
                  value={l.text}
                  placeholder="链接文字"
                  aria-label={`第${gi + 1}组链接${li + 1}文字`}
                  onChange={(e) => setLink(gi, li, 'text', e.target.value)}
                />
                <Form.Control
                  size="sm"
                  value={l.href}
                  placeholder="链接地址"
                  aria-label={`第${gi + 1}组链接${li + 1}地址`}
                  onChange={(e) => setLink(gi, li, 'href', e.target.value)}
                />
                <Button
                  size="sm"
                  variant="outline-danger"
                  className="inspage-icon-btn"
                  title="删除链接"
                  aria-label="删除链接"
                  onClick={() => removeLink(gi, li)}
                >
                  <BootstrapIcon name="trash" size={13} />
                </Button>
              </div>
            ))}
          </div>
          <Button
            size="sm"
            variant="outline-secondary"
            className="inspage-icon-btn inspage-menu-add-link"
            title="添加链接"
            aria-label="添加链接"
            onClick={() => addLink(gi)}
          >
            <BootstrapIcon name="plus" size={14} />
          </Button>
        </div>
      ))}
      <Button
        size="sm"
        variant="outline-primary"
        className="inspage-icon-btn inspage-menu-add-group"
        title="添加菜单组"
        aria-label="添加菜单组"
        onClick={addGroup}
      >
        <BootstrapIcon name="plus" size={15} />
      </Button>
    </div>
  );
}
