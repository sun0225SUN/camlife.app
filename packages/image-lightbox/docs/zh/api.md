# 灯箱 API

从 `@camlife/image-lightbox` 引入组件和幻灯片类型。

```tsx
import { ImageLightbox, type ImageLightboxSlide } from '@camlife/image-lightbox'
```

## ImageLightboxSlide

| 字段      | 类型     | 必填 | 含义                                           |
| --------- | -------- | ---- | ---------------------------------------------- |
| `src`     | `string` | 是   | 立刻显示的图片。可以使用对象 URL。             |
| `alt`     | `string` | 是   | 无障碍名称。空字符串会显示为 “Photo”。         |
| `fullSrc` | `string` | 否   | 更清晰的图片。浏览器下载完成之后才替换 `src`。 |

## ImageLightbox

```tsx
;<ImageLightbox
  slides={slides}
  index={index}
  onIndexChange={setIndex}
  onClose={close}
  footer={info}
/>
```

| 属性            | 类型                            | 必填 | 含义                                     |
| --------------- | ------------------------------- | ---- | ---------------------------------------- |
| `slides`        | `readonly ImageLightboxSlide[]` | 是   | 按顺序排列的图片。下标超出列表时不渲染。 |
| `index`         | `number`                        | 是   | 当前一张。由调用方保存。                 |
| `onIndexChange` | `(index: number) => void`       | 是   | 按钮、方向键或滑动产生的下一个下标。     |
| `onClose`       | `() => void`                    | 是   | 关闭按钮或取消。对话框不会自己卸载。     |
| `footer`        | `ReactNode`                     | 否   | 底部内容。从 `md` 断点开始显示。         |

图片使用普通 `img`。这个包不是 Next.js 模块。`src` 在 `fullSrc` 下载期间一直显示。当前一张和相邻的原图会开始下载。更清晰的图片换上时，缩放保持不变。

## 手势

缩放范围是 1 到 4。滚轮每次改变 0.25。双击把缩放设为 2；已经大于 1 时回到 1，并清掉平移。

只有缩放大于 1 时，拖动才会改变平移。缩放为 1 时，横向滑动翻一张。滑动距离要超过 64 像素，并且横向位移要明显大于纵向。下标不会回绕。`src` 变化后，缩放回到 1，平移回到 0。
