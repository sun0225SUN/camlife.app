# 活动日历

[English](./README.md)

`@camlife/calendar-heatmap` 把一段时间里的活动画成按天排列的格子。一格是一天，颜色深浅表示这一天有多少记录。

仪表盘概览用它显示这一年新增的照片。组件本身不关心照片，只接收日期和次数。

## 引入

这个包在 Bun workspace 里。应用已经依赖它：

```ts
import { CalendarHeatmap } from '@camlife/calendar-heatmap'
```

用包名引入。不要用相对路径去引 `packages/calendar-heatmap` 里的文件。

## 画一张日历

```tsx
const data = [
  { date: '2024-06-02', count: 3 },
  { date: '2024-06-18', count: 1 },
]

export function Activity() {
  return <CalendarHeatmap data={data} year={2024} />
}
```

`date` 是 `yyyy-MM-dd`。`count` 是这一天的数量。没有提交的日期按 0 画。组件会把次数分成 0 到 4 的等级；你也可以自己传入 `level`。

传入 `year` 就画那一整年。不传 `year` 时，范围从 `data` 里最早的日期到最晚的日期。

## 可以改什么

- 颜色跟着页面主题。某一张日历要单独配色时，传 `theme`。
- `labels` 和 `locale` 决定月份、星期、图例和总计的文案。
- `weekStart` 决定每一列从星期几开始。默认是星期日。
- `blockSize`、`blockMargin`、`blockRadius` 控制格子的尺寸。不传 `blockSize` 时，格子会随容器变大。
- `loading` 画出一张空白、缓慢闪动的日历。
- `tooltips.activity` 替换默认的日期和次数提示。
- `renderBlock` 用来把某一天包成链接，或加上点击处理。

属性、默认值和等级规则写在 [api.md](./docs/zh/api.md)。英文介绍是 [README.md](./README.md)。包的结构写在 [architecture.md](./docs/architecture.md)。
