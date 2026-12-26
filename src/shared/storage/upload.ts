export async function uploadFileToSignedUrl(file: File, signedUrl: string) {
  const response = await fetch(signedUrl, {
    method: 'PUT',
    body: file,
    headers: { 'content-type': file.type },
  })
  if (!response.ok) {
    throw new Error(`Upload failed with status ${response.status}`)
  }
}
