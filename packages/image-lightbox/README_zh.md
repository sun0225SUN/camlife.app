# 灯箱

[English](./README.md)

`@camlife/image-lightbox` 用对话框打开一组图片。列表和当前下标由调用方持有。这个包负责画出当前那张，并在翻页或关闭时把结果交回去。它立刻显示 `src`。如果传了 `fullSrc`，更清晰的那张要等下载完成才换上去。

公开相册和控制台的活动弹层都用它。包本身不认识照片。你传入幻灯片即可。

## 安装

这个包是 Bun workspace。应用已经依赖它：

```ts
import { ImageLightbox } from '@camlife/image-lightbox'
```

用包名引入。不要用相对路径去引 `packages/image-lightbox` 里的文件。

## 一个查看器

```tsx
;<ImageLightbox
  slides={[
    { src: photo.url, alt: photo.title },
    { src: next.url, alt: next.title },
  ]}
  index={index}
  onIndexChange={setIndex}
  onClose={() => setIndex(null)}
/>
```

`slides` 是列表。`index` 选中当前一张。`onIndexChange` 收到下一张的下标。关闭按钮和 Escape 会调用 `onClose`。`footer` 是可选内容，宽屏时固定在对话框底部。

方向键、两侧按钮和横向滑动用来翻页。滑到两端就停住。滚轮和双击用来缩放当前图片。只有放大之后，拖动才会平移。当前 `src` 变了，图片回到原始大小。

属性表和手势规则写在 [api.md](./docs/zh/api.md)。英文介绍是 [README.md](./README.md)。包的结构写在 [architecture.md](./docs/architecture.md)。
