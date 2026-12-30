export function parseDriveFileId(src: string): string | null {
  try {
    const url = new URL(src)
    const host = url.hostname.replace(/^www\./, '')
    if (host !== 'drive.google.com' && host !== 'docs.google.com') {
      return null
    }

    const fileMatch = url.pathname.match(/\/file\/d\/([^/]+)/)
    if (fileMatch?.[1]) {
      return fileMatch[1]
    }

    const id = url.searchParams.get('id')
    if (id && (url.pathname === '/open' || url.pathname === '/uc' || url.pathname.startsWith('/uc/'))) {
      return id
    }
  } catch {
    return null
  }

  return null
}

export async function downloadDriveFile({
  fileId,
  accessToken,
}: {
  fileId: string
  accessToken: string
}): Promise<{ blob: Blob } | { error: 'unauthorized' | 'failed' }> {
  const params = new URLSearchParams({
    alt: 'media',
    supportsAllDrives: 'true',
  })
  const response = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?${params.toString()}`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    },
  )

  if (response.status === 401) {
    return { error: 'unauthorized' }
  }

  if (!response.ok) {
    return { error: 'failed' }
  }

  return { blob: await response.blob() }
}
