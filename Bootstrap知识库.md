# Bootstrap 开发知识库（inspage 编辑器包）

> 整理日期：2026-12-01
> 来源：Bootstrap 5.3 官方文档（getbootstrap.com/docs/5.3 + 中文镜像 v5.bootcss.com）、react-bootstrap 官方仓库
> 用途：inspage 预置组件集与 Bootstrap 组件对齐时的**权威参考**——不要自己造轮子，直接照搬官方类名 / 组件结构 / React API。
> 约定：Bootstrap 6 目前仍是 alpha（`6.0.0-alpha.2`），本项目锁定 **Bootstrap 5.3 稳定版**。

---

## 〇、版本对应（关键）

| Bootstrap | react-bootstrap | 本项目 |
| --- | --- | --- |
| v5.x | **2.x** | ✅ 采用这一组 |
| v4.x | 1.x（不再维护） | — |
| v3.x | 0.33.x（不再维护） | — |

技术栈：`React 18+` + `react-bootstrap@2.x` + `bootstrap@5.3` + `dnd-kit`。

---

## 一、栅格系统（拖拽布局的底层模型）

Bootstrap 栅格 = mobile-first flexbox，**12 列 + 6 个断点**。inspage 的布局拖拽应直接映射到这套模型。

### 1.1 六个断点

| 断点 | 前缀 | 触发宽度 | container 最大宽 |
| --- | --- | --- | --- |
| Extra small | `.col-` | <576px | none (auto) |
| Small | `.col-sm-` | ≥576px | 540px |
| Medium | `.col-md-` | ≥768px | 720px |
| Large | `.col-lg-` | ≥992px | 960px |
| Extra large | `.col-xl-` | ≥1200px | 1140px |
| Extra extra large | `.col-xxl-` | ≥1400px | 1320px |

断点基于 `min-width`，即 `.col-sm-4` 作用于 sm 及所有更大断点。

### 1.2 核心结构三件套

```html
<div class="container">        <!-- 或 container-fluid / container-{断点} -->
  <div class="row">            <!-- 行的包装，用负 margin 抵消列的 gutter -->
    <div class="col">Column</div>
    <div class="col">Column</div>
  </div>
</div>
```

- `.container` 响应式固定宽居中；`.container-fluid` 全宽；`.container-md` 组合
- 每行 12 列；列宽用百分比；列 class 表示占几列（`.col-4` = 4 列）
- gutter 默认 1.5rem（左右各 .75rem），可响应定制

### 1.3 列宽类名

| 需求 | 类名 | 说明 |
| --- | --- | --- |
| 等宽 | `.col` / `.col-sm` | 不加数字，自动等宽 |
| 指定列数 | `.col-6` `.col-md-4` | 占 6 列 / md 起占 4 列 |
| 内容自适应宽 | `.col-auto` `.col-md-auto` | 按内容自然宽度 |
| 响应式混合 | `.col-6 .col-md-4` | 移动端占 6、md 起占 4 |
| Row columns（设在 row 上） | `.row-cols-2` `.row-cols-md-4` `.row-cols-auto` | 快捷设置每行列数 |
| 嵌套 | 在 col 内再放 `.row` + `.col-*` | 嵌套列总数 ≤12 |
| 列排序 | `.order-*` | 实现阶段细化 |

### 1.4 栅格间距 gutter

- `.g-0` 移除间距；`.gx-*` 横向；`.gy-*` 纵向；`.g-*` 全部（0–5）
- 响应式：`.g-md-4` 等

### 1.5 定制（主题覆盖用）

```scss
$grid-columns: 12 !default;
$grid-gutter-width: 1.5rem !default;
$grid-row-columns: 6 !default;
$grid-breakpoints: (xs: 0, sm: 576px, md: 768px, lg: 992px, xl: 1200px, xxl: 1400px);
```

> **inspage 映射建议**：`ComponentNode` 的布局类组件直接产出 `container / row / col-{bp}-{n}`；属性面板里「断点 + 列数」两个字段对应生成列 class。这是待细化项 #2。

---

## 二、间距工具类（样式面板核心）

### 2.1 命名格式

- xs：`{property}{sides}-{size}`
- 其他断点：`{property}{sides}-{breakpoint}-{size}`

**property**：`m`=margin，`p`=padding

**sides**：
| 值 | 含义 |
| --- | --- |
| `t` / `b` | top / bottom |
| `s` / `e` | start（LTR 左）/ end（LTR 右） |
| `x` / `y` | 左右 / 上下 |
| 空 | 四边 |

**size**（基于 `$spacer: 1rem`）：
| 值 | 实际值 |
| --- | --- |
| `0` | 0 |
| `1` | .25rem |
| `2` | .5rem |
| `3` | 1rem |
| `4` | 1.5rem |
| `5` | 3rem |
| `auto` | auto（仅 margin） |

示例：`.mt-0`、`.ms-1`、`.px-2`、`.p-3`、`.mx-auto`（定宽块居中）、`.mt-md-4`

### 2.2 Gap（flex/grid 容器子元素间距）

- `.gap-0..5`、`.row-gap-*`、`.column-gap-*`，支持响应式前缀
- 无 `.gap-auto`
- 负 margin：`.mt-n1`（默认禁用，Sass 开启 `$enable-negative-margins`）

---

## 三、颜色工具类

### 3.1 主题色

`primary` `secondary` `success` `danger` `warning` `info` `light` `dark`

Sass 值：
```scss
$blue:#0d6efd; $indigo:#6610f2; $purple:#6f42c1; $pink:#d63384; $red:#dc3545;
$orange:#fd7e14; $yellow:#ffc107; $green:#198754; $teal:#20c997; $cyan:#0dcaf0;
$primary:$blue; $secondary:$gray-600; $success:$green; $info:$cyan;
$warning:$yellow; $danger:$red; $light:$gray-100; $dark:$gray-900;
```

### 3.2 文本色

`.text-{color}`（8 个主题色）、`.text-{color}-emphasis`（更深）
`.text-body` `.text-body-secondary` `.text-body-tertiary` `.text-body-emphasis`
`.text-black` `.text-white`
透明度：`.text-opacity-25/50/75/100`，或 `style="--bs-text-opacity:.5"`
> ⚠️ 5.3 起 `.text-muted`、`.text-black-50`、`.text-white-50` 已弃用，v6 移除。

### 3.3 背景色 / 文字背景组合

- 背景：`.bg-{color}`（含 `.bg-body-tertiary` 等）
- 5.2+ 推荐组合：`.text-bg-{color}`（自动配对比前景色）— badge、navbar 等组件都用这个

---

## 四、排版 Typography

| 类别 | 类 / 元素 | 说明 |
| --- | --- | --- |
| 标题 | `<h1>`~`<h6>` 或 `.h1`~`.h6` | 语义标签 vs 仅样式 |
| 展示标题 | `.display-1`~`.display-6` | 更大更醒目，适合 Hero 区 |
| 引导段 | `.lead` | 让段落突出 |
| 次级文字 | `<small class="text-body-secondary">` | 标题旁的浅色说明 |
| 引用 | `<blockquote class="blockquote">` + `.blockquote-footer` | 引用块，配 `figure.text-center/text-end` 对齐 |
| 无样式列表 | `.list-unstyled` | 去项目符号（仅直接子元素） |
| 内联列表 | `.list-inline` + `.list-inline-item` | 横排 |
| 省略 | `.text-truncate` | 单行省略号 |
| 缩写 | `<abbr>` + `.initialism` | 悬停显示全称 |
| 响应式字号 | 默认开启 RFS | 字号随视口自然缩放 |

文本对齐/转换/字重/行高等走 utilities（`.text-start/center/end`、`.fw-*`、`.lh-*`）。

---

## 五、展示型组件（官网预置组件集参照）

### 5.1 Navbar 导航栏

```html
<nav class="navbar navbar-expand-lg bg-body-tertiary">
  <div class="container-fluid">
    <a class="navbar-brand" href="#">
      <img src="logo.svg" class="d-inline-block align-text-top" alt="Logo"> Brand
    </a>
    <button class="navbar-toggler" type="button" data-bs-toggle="collapse"
            data-bs-target="#nav" aria-controls="nav" aria-expanded="false">
      <span class="navbar-toggler-icon"></span>
    </button>
    <div class="collapse navbar-collapse" id="nav">
      <ul class="navbar-nav me-auto mb-2 mb-lg-0">
        <li class="nav-item"><a class="nav-link active" aria-current="page" href="#">Home</a></li>
        <li class="nav-item dropdown">
          <a class="nav-link dropdown-toggle" href="#" data-bs-toggle="dropdown">More</a>
          <ul class="dropdown-menu">
            <li><a class="dropdown-item" href="#">Action</a></li>
            <li><hr class="dropdown-divider"></li>
          </ul>
        </li>
      </ul>
      <form class="d-flex" role="search">
        <input class="form-control me-2" type="search" aria-label="Search">
        <button class="btn btn-outline-success" type="submit">Search</button>
      </form>
    </div>
  </div>
</nav>
```

关键类：`.navbar` `.navbar-expand-{sm|md|lg|xl|xxl}`（不写则始终折叠）`.navbar-brand` `.navbar-toggler` `.navbar-collapse` `.navbar-nav` `.nav-item` `.nav-link` `.navbar-text` `.navbar-nav-scroll`
定位：`.fixed-top` `.fixed-bottom` `.sticky-top` `.sticky-bottom`（fixed 需给 body 加 padding）
主题：5.3 用 `data-bs-theme="dark"`（弃用 `.navbar-dark`），配 `.bg-dark` / `.bg-primary`

### 5.2 Card 卡片（数据引用组件的主要载体）

```html
<div class="row row-cols-1 row-cols-md-3 g-4">
  <div class="col">
    <div class="card h-100">
      <img src="..." class="card-img-top" alt="...">
      <div class="card-body">
        <h5 class="card-title">标题</h5>
        <p class="card-text">简介文字</p>
        <a href="#" class="btn btn-primary">查看详情</a>
      </div>
    </div>
  </div>
</div>
```

关键类：`.card` `.card-body` `.card-title` `.card-subtitle` `.card-text` `.card-link` `.card-img-top` `.card-img-bottom` `.card-img` `.card-img-overlay` `.card-header` `.card-footer`
- 卡片默认宽 100%，无固定宽度；等高用 `.h-100`
- 排列：`.row.row-cols-* > .col > .card`（官网最常用）；间距 `.g-4`
- `.card-group` 把卡片连成等宽等高组合（sm 起 flex），footer 自动对齐
- 大图叙事：`.card.text-bg-dark > .card-img + .card-img-overlay.d-flex.flex-column.justify-content-end`
- 横向卡片：`.card > .row.g-0 > .col-md-4(图) + .col-md-8(.card-body)`
- 图片叠加内容不要超过图片高度，否则溢出

### 5.3 Button 按钮

```html
<button class="btn btn-primary">Primary</button>
<button class="btn btn-outline-primary">Outline</button>
<button class="btn btn-primary btn-lg">Large</button>
<a class="btn btn-primary disabled" role="button" aria-disabled="true">Disabled link</a>
```

- 变体：`btn-primary/secondary/success/danger/warning/info/light/dark/link`
- 描边：`btn-outline-{color}`
- 尺寸：`btn-lg` `btn-sm`；自定义用 CSS 变量 `--bs-btn-padding-y` 等
- 禁用：`<button disabled>`；`<a>` 需加 `.disabled` + `aria-disabled="true"` 且去掉 href
- 块级：用 `.w-100` 或栅格 col（v5 移除 `btn-block`）
- `.text-nowrap` 防换行
- 按钮组：`.btn-group`、`.btn-toolbar`

### 5.4 Badge 徽章

```html
<span class="badge text-bg-primary">Primary</span>
<span class="badge rounded-pill text-bg-danger">New</span>
<button class="btn btn-primary position-relative">
  Inbox<span class="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger">99+</span>
</button>
```

- 5.2+ 用 `.text-bg-{color}` 替代手动 `text-{color}` + `bg-{color}`
- 胶囊：`.rounded-pill`
- 角标定位：`.position-relative` 父级 + `.position-absolute.top-0.start-100.translate-middle`

### 5.5 图片与 Figure

- `.img-fluid`（响应式，`max-width:100%;height:auto`）— 最常用
- `.img-thumbnail`（1px 圆角边框）
- 对齐：`.rounded.float-start/end`、`.mx-auto.d-block`（居中）、`.text-center` 容器
- Figure：`<figure class="figure"> <img class="figure-img img-fluid rounded"> <figcaption class="figure-caption">`
- `<picture>` 时 `.img-*` 加在 `<img>` 上而非 `<picture>`

### 5.6 其余可用组件（清单，用到时查官方）

`Alert` `Breadcrumb` `Accordion` `Carousel` `ListGroup` `Table` `Pagination` `Placeholder` `Spinner` `Progress` `Modal` `Offcanvas` `Dropdown` `Collapse` `Toast` `Tooltip` `Popover`
> 展示型官网高频：Breadcrumb（面包屑）、Accordion（FAQ）、Carousel（Banner 轮播）、ListGroup（列表）、Table（参数表）。

---

## 六、react-bootstrap 2.x 组件清单（实际编码用）

开发环境用 React 组件而非手写 class。**组件名 → Bootstrap 类名一一对应**，属性面板生成的结构最终由这些组件渲染。

### 6.1 布局

`Container` `Row` `Col` `Stack`

### 6.2 导航

`Nav` `NavItem` `NavLink` `Navbar` `NavbarBrand` `NavbarCollapse` `NavbarToggle` `NavbarText` `NavDropdown` `NavbarOffcanvas` `Breadcrumb` `BreadcrumbItem` `Pagination` `PageItem` `Dropdown` 系列（`DropdownButton` `DropdownItem` `DropdownMenu` `DropdownToggle` `DropdownDivider` `DropdownHeader`）

### 6.3 内容展示

`Card` `CardBody` `CardHeader` `CardFooter` `CardImg` `CardImgOverlay` `CardTitle` `CardSubtitle` `CardText` `CardLink` `CardGroup`
`Accordion` `AccordionItem` `AccordionHeader` `AccordionButton` `AccordionBody` `AccordionCollapse`
`Carousel` `CarouselItem` `CarouselCaption`
`Table` `Figure` `FigureImage` `FigureCaption` `Image` `CloseButton` `Ratio` `Placeholder`

### 6.4 反馈 / 操作

`Alert` `AlertHeading` `AlertLink` `Badge` `Button` `ButtonGroup` `ButtonToolbar` `Spinner` `ProgressBar` `Toast`
`Modal` `ModalDialog` `ModalHeader` `ModalBody` `ModalFooter` `ModalTitle`
`Offcanvas` `OffcanvasHeader` `OffcanvasBody` `OffcanvasTitle`
`Overlay` `OverlayTrigger` `Popover` `Tooltip`

### 6.5 表单

`Form` `FormGroup` `FormControl` `FormLabel` `FormText` `FormCheck` `FormCheckInput` `FormCheckLabel` `FormSelect` `FormRange` `FloatingLabel` `FormFloating` `InputGroup` `InputGroupText` `Feedback`

### 6.6 工具组件

`Fade` `Collapse` `Anchor`

---

## 七、inspage 组件映射原则（开发时遵守）

1. **优先复用 react-bootstrap 组件**，不手写等价 HTML/CSS；只有 react-bootstrap 缺失的能力才补充自定义组件。
2. **组件树节点 `type`** 对应 react-bootstrap 组件名（如 `Card`、`Navbar`、`Row`、`Col`），`props` 映射到组件 props，`style` / className 走 Bootstrap utilities。
3. **布局容器**：`Container/Row/Col` 组件直接对应栅格模型；属性面板暴露断点 + 列数 → 生成 `xs/sm/md/lg/xl/xxl` 与 `1-12`。
4. **样式面板**：间距（m/p + sides + 0-5）、颜色（主题色 + text-bg-*）、排版（display/lead/fw/lh）直接映射官方 utilities，不造自定义样式名。
5. **不要自己造轮子**：任何新预置组件先在本知识库查是否已有官方对应；有则照搬，无则按同样命名风格扩展并注册到组件表。
6. **主题定制**：用 Sass 变量覆盖（`$primary` 等）做全站换肤，属性面板只暴露语义选项（如"主色"），不暴露裸色值（除非待细化确认）。

---

## 八、官方参考链接

- Bootstrap 5.3 文档：https://getbootstrap.com/docs/5.3/
- Bootstrap 5 中文镜像：https://v5.bootcss.com/docs/
- react-bootstrap 文档：https://react-bootstrap.github.io/
- react-bootstrap 源码：https://github.com/react-bootstrap/react-bootstrap
- Bootstrap 官方示例：https://v5.bootcss.com/docs/examples/

---

## 九、官方 examples 组件参考清单（2026-12-01 整理，待选做）

来源：https://v5.bootcss.com/docs/examples/ 。inspage 只做**前台页面给访客看**的组件；**纯后台管理 / 交易向的不要**。以下按"前台可用 / 排除"分类，供挑选预置组件时参照，非全部要做。

### 9.1 前台可用（访客可见）

| 官方示例 | 对应预置区块 | 状态 | 主要 Bootstrap 组件 / 结构 |
| --- | --- | --- | --- |
| Heroes / Cover / Jumbotron | 首屏横幅 Hero | ✅ 已有 | display 标题 + lead + Button，utilities 为主 |
| Features | 特性网格 FeatureGrid | ✅ 已有 | Row + Card + 图标 + 标题/说明 |
| （无对应官方页） | 图文区块 ImageText | ✅ 已有 | Row/Col + Image + 标题/正文/按钮 |
| （无对应官方页） | 文字区块 TextBlock | ✅ 已有 | 标题 + 正文 + Button |
| Headers / Navbars（含 offcanvas/static/fixed/bottom） | 导航 Header | ⬜ 待选 | `nav` 标签 + Navbar + Nav + 品牌 + 按钮；移动端 Toggler/offcanvas |
| Footers（含 sticky footer） | 页脚 Footer | ⬜ 待选 | `footer` 标签 + 多列链接 + 品牌 + 版权 + 订阅表单 |
| Pricing | 定价表 | ⬜ 待选 | 多张 Card：套餐名 + 价格 + list-group 特性 + Button；highlight 主推 |
| Carousel | 轮播 | ⬜ 待选 | react-bootstrap `Carousel`：幻灯片 + 标题/按钮 + 指示器 + 控制 |
| Album | 画廊 / 相册 | ⬜ 待选 | 图片网格（Row/Col + thumbnail 卡片），可配 Masonry |
| Product | 产品页 | ⬜ 待选 | 大幅图片 + 栅格特性分栏（可由 ImageText/FeatureGrid 组合覆盖） |
| List groups | 列表组 | ⬜ 待选 | `ListGroup` 展示条目；前台可做动态/文章列表的静态骨架 |
| Modals | 弹窗 | ⬜ 待选 | react-bootstrap `Modal`：详情/咨询弹窗（前台交互，非页面区块） |

### 9.2 排除（纯后台管理 / 交易 / 框架演示，不进前台组件集）

- **Dashboard**：后台管理仪表盘（固定侧栏 + 顶栏）——后台。
- **Sidebars**：后台/文档向侧边导航——后台。
- **Checkout**：结账表单与校验——交易向。
- **Sign-in**：登录表单——后台/账户向。
- **Starter template / Grid / Cheatsheet / Cheatsheet RTL**：框架能力演示页，不是页面区块。
- **RTL 系列（Album/Checkout/Carousel/Blog/Dashboard RTL）**：镜像版本，不算独立组件。
- **Blog**：杂志式博客模板，含文章内容；文章/列表属程序主体（全栈）范围，动态组件暂缓，当前不做。
- **Dropdowns**：多为筛选/后台交互；前台导航里作为 Header 的一部分体现，不单列组件。

### 9.3 说明

- 这批清单仅作**参考储备**，具体做哪些、何时做由用户后续决定（本轮不动手）。
- 新增组件一律遵守：预设复合区块（非原子布局件）、复用 react-bootstrap 与官方 utilities、标签由组件定义指定（普通 `section`，导航 `nav`，页脚 `footer`）、默认静态（数据绑定暂缓）。
