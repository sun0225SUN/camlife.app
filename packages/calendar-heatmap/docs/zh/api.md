# 活动日历 API

从 `@camlife/calendar-heatmap` 引入组件和类型。

```tsx
import {
  CalendarHeatmap,
  type Activity,
  type CalendarHeatmapProps,
} from '@camlife/calendar-heatmap'
```

`CalendarContribution` 是 `Activity` 的另一个名字。

## Activity

| 字段    | 类型     | 必填 | 含义                                        |
| ------- | -------- | ---- | ------------------------------------------- |
| `date`  | `string` | 是   | 日期，格式 `yyyy-MM-dd`。无效日期会被忽略。 |
| `count` | `number` | 是   | 这一天的数量。同一天出现多次时，次数相加。  |
| `level` | `number` | 否   | 强度。不传时，组件根据 `count` 计算。       |

自动计算时，以当前范围内最大的 `count` 为满分。0 对应 `minLevel`，最忙的那天对应 `maxLevel`。中间值用 `count / maxCount` 的平方根，避免少数高峰把其他日子都压成同一档。

自己传入的 `level` 会被限制在 `[minLevel, maxLevel]`。

## CalendarHeatmap

```tsx
;<CalendarHeatmap data={data} year={2024} locale='zh' label='照片活动' />
```

| 属性                | 类型                             | 默认值             | 含义                                                                                                                 |
| ------------------- | -------------------------------- | ------------------ | -------------------------------------------------------------------------------------------------------------------- |
| `data`              | `readonly Activity[]`            | `[]`               | 要画的日期。范围内没提交的日期按 0 画。                                                                              |
| `year`              | `number`                         | 数据的起止         | 画这一年的 1 月 1 日到 12 月 31 日。这一年以外的数据会被忽略。                                                       |
| `weekStart`         | `0`–`6`                          | `0`                | 每一列的第一行。`0` 是星期日。                                                                                       |
| `minLevel`          | `number`                         | `0`                | 最低强度。                                                                                                           |
| `maxLevel`          | `number`                         | `4`                | 最高强度。                                                                                                           |
| `locale`            | `string`                         | `"en"`             | 默认月份、星期、日期和数字使用的语言。                                                                               |
| `labels`            | `Labels`                         | 随 `locale`        | 替换月份、星期、图例或总计文案。                                                                                     |
| `label`             | `string`                         | 无                 | 日历的无障碍名称。                                                                                                   |
| `blockSize`         | `number`                         | 随容器             | 格子边长，单位像素。不传时，格子在 10px 到 24px 之间随容器变大。                                                     |
| `blockMargin`       | `number`                         | `3`                | 格子间距，单位像素。                                                                                                 |
| `blockRadius`       | `number`                         | `3.2`              | 圆角，单位像素。                                                                                                     |
| `fontSize`          | `number`                         | `11`               | 文字大小，单位像素。                                                                                                 |
| `showMonthLabels`   | `boolean`                        | `true`             | 是否显示月份。两个月份靠得太近时，后一个会被省略。                                                                   |
| `showWeekdayLabels` | `boolean` 或星期名               | 周一、周三、周五   | `false` 全部隐藏。`true` 显示这三天。数组如 `['mon', 'fri']` 用来指定行。                                            |
| `showColorLegend`   | `boolean`                        | `true`             | 是否显示下方的深浅图例。                                                                                             |
| `showTotalCount`    | `boolean`                        | `false`            | 是否在下方显示总计。                                                                                                 |
| `loading`           | `boolean`                        | `false`            | 空白且缓慢闪动的日历。此时忽略 `data`。                                                                              |
| `theme`             | `ThemeInput`                     | 页面主题           | 自定义颜色，见下文。                                                                                                 |
| `colorScheme`       | `'light'` 或 `'dark'`            | 跟随页面           | 固定使用浅色或深色。                                                                                                 |
| `tooltips.activity` | `(activity: Activity) => string` | 本地化的日期和次数 | 悬停文字，也是这一天的无障碍名称。                                                                                   |
| `renderBlock`       | 函数                             | 无                 | 收到当天的按钮和活动数据。可以原样返回，或包进别的元素。                                                             |
| `view`              | `'flat'` 或 `'3d'`               | `'flat'`           | `3d` 把每一天画成等距方柱，高度跟当天次数走。                                                                        |
| `isometricTheme`    | 主题名                           | `'green'`          | `view` 为 `3d` 时使用。可选 `green`、`season`、`south-season`、`night-view`、`night-green`、`rainbow`、`halloween`、`blocks`。 |
| `className`         | `string`                         | 无                 | 加在根节点上。                                                                                                       |
| `style`             | `CSSProperties`                  | 无                 | 加在内部布局上。                                                                                                     |

星期名是 `'sun' | 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat'`。

## Labels

```ts
type Labels = {
  months?: string[]
  weekdays?: string[]
  totalCount?: string
  legend?: { less?: string; more?: string }
}
```

`months` 要有 12 项，从一月开始。`weekdays` 要有 7 项，从星期日开始。长度不够时，这次传入会被忽略，改用 `locale` 的名称。

`totalCount` 只在打开 `showTotalCount` 时使用。`{{count}}` 会换成总计，`{{year}}` 会换成年份。默认模板是 `{{count}}`。

图例默认是 “Less” 和 “More”。`locale` 以 `zh` 开头时用 “较少” 和 “较多”。

## 主题

不传 `theme` 时，格子使用页面的 `--primary`、`--muted`、`--background` 和 `--border`，深色模式同样生效。

```tsx
;<CalendarHeatmap
  data={data}
  theme={{
    light: ['#ebedf0', '#1f6feb'],
    dark: ['#161b22', '#39d353'],
  }}
/>
```

- 两个颜色分别是空白和最忙。中间等级在 OKLCH 里混合。
- 每个等级一个颜色时，数量要等于从 `minLevel` 到 `maxLevel` 的档数，并按这个顺序使用。
- 三个颜色，且范围跨过 0 时，分别是负向一端、零和正向一端。

其他长度会被忽略，继续使用页面主题。

`colorScheme` 固定浅色或深色。不传时，祖先节点上的 `.dark` 会选中深色列表。

## 提示和点击

```tsx
;<CalendarHeatmap
  data={data}
  tooltips={{
    activity: (activity) => `${activity.date}：${activity.count}`,
  }}
  renderBlock={(block, activity) => (
    <a href={`/day/${activity.date}`}>{block}</a>
  )}
/>
```

选定范围之外的日期仍占着格子，用来把每一周对齐，但它们是隐藏的，也没有提示。
