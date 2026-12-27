'use client'

import { useQueryClient } from '@tanstack/react-query'
import { TRPCClientError } from '@trpc/client'
import { useTRPC, useTRPCClient } from '@/_app/trpc/client'

export type PhotoInfo = {
  title: string
  description: string
}

export function photoInfoError(error: unknown) {
  if (
    error instanceof TRPCClientError &&
    error.data?.code === 'PRECONDITION_FAILED'
  ) {
    return 'missing-api-key' as const
  }
  return 'generate-error' as const
}

export function usePhotoInfo(onSaved: (id: string, info: PhotoInfo) => void) {
  const trpc = useTRPC()
  const client = useTRPCClient()
  const queryClient = useQueryClient()

  function remember(id: string, info: PhotoInfo) {
    onSaved(id, info)
    const options = trpc.photos.list.queryOptions()
    queryClient.setQueryData(options.queryKey, (rows) =>
      rows?.map((row) => (row.id === id ? { ...row, ...info } : row)),
    )
  }

  return {
    async save(id: string, info: PhotoInfo) {
      const saved = await client.photos.updateInfo.mutate({ id, ...info })
      remember(saved.id, saved)
    },
    async generate(id: string) {
      const saved = await client.photos.generateInfo.mutate({ id })
      remember(saved.id, saved)
      return saved
    },
  }
}
