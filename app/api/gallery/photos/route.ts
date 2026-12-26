import { listPublicPhotos } from '@/_pages/gallery/api/public-photos'

export async function GET() {
  const photos = await listPublicPhotos()
  return Response.json(photos)
}
