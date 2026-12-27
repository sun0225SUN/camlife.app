import {
  type DeepSeekLanguageModelChatOptions,
  deepSeek,
} from '@ai-sdk/deepseek'
import { generateText, Output } from 'ai'
import { z } from 'zod'

export const photoInfoSchema = z.object({
  title: z.string().trim().min(1).max(80),
  description: z.string().trim().max(2000),
})

export type PhotoInfo = z.infer<typeof photoInfoSchema>

const imageTypes = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
} as const

export function imageMediaType(url: string) {
  const path = url.split('?')[0] ?? url
  const extension = path.split('.').pop()?.toLowerCase()
  if (extension && extension in imageTypes) {
    return imageTypes[extension as keyof typeof imageTypes]
  }
  return 'image/jpeg'
}

export function photoInfoPrompt(photo: { fileName: string; place?: string }) {
  const place = photo.place
    ? `已知拍摄地点：${photo.place}。只有画面能对上时才提到它。`
    : '不要编造地点或人名。'
  return [
    '你在为一本摄影集写图说。根据这张照片写中文标题和描述。',
    '标题不超过 20 个字，像作品名，不要复述文件名。',
    '描述用一两句话，只写画面里能看到的内容和气氛。',
    place,
    `文件名仅供参考：${photo.fileName}`,
  ].join('\n')
}

export async function generatePhotoInfo(photo: {
  imageUrl: string
  fileName: string
  place?: string
}) {
  const { output } = await generateText({
    model: deepSeek('deepseek-v4-flash-vision-exp'),
    output: Output.object({ schema: photoInfoSchema }),
    providerOptions: {
      deepseek: {
        thinking: { type: 'disabled' },
      } satisfies DeepSeekLanguageModelChatOptions,
    },
    messages: [
      {
        role: 'user',
        content: [
          { type: 'text', text: photoInfoPrompt(photo) },
          {
            type: 'file',
            data: new URL(photo.imageUrl),
            mediaType: imageMediaType(photo.imageUrl),
            providerOptions: {
              deepseek: { imageDetail: 'low' },
            },
          },
        ],
      },
    ],
  })
  return photoInfoSchema.parse(output)
}
