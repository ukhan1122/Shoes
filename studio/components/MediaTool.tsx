import {useCallback, useEffect, useRef, useState} from 'react'
import {AddIcon} from '@sanity/icons/Add'
import {UploadIcon} from '@sanity/icons/Upload'
import {TrashIcon} from '@sanity/icons/Trash'
import {Box, Button, Card, Checkbox, Container, Flex, Heading, Spinner, Stack, Text} from '@sanity/ui'
import {useToast} from '@sanity/ui/toast'
import {useClient} from 'sanity'
import {useRouter} from 'sanity/router'

const API_VERSION = '2024-01-01'

interface Asset {
  _id: string
  url: string
  originalFilename?: string
  usedBy: number
}

/** "sidr-honey_500g.jpg" → "Sidr Honey 500g" */
function nameFromFile(filename?: string) {
  const base = (filename || 'New product').replace(/\.[^.]+$/, '')
  return base
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase())
}

const randomId = () =>
  (globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`).replace(/[^a-z0-9-]/gi, '')

export function MediaTool() {
  const client = useClient({apiVersion: API_VERSION})
  const router = useRouter()
  const toast = useToast()
  const inputRef = useRef<HTMLInputElement>(null)
  const [assets, setAssets] = useState<Asset[] | null>(null)
  const [uploading, setUploading] = useState<{done: number; total: number} | null>(null)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [dragOver, setDragOver] = useState(false)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    const rows = await client.fetch<Asset[]>(
      `*[_type == "sanity.imageAsset"] | order(_createdAt desc) [0...500] {
        _id, url, originalFilename,
        "usedBy": count(*[references(^._id)])
      }`,
    )
    setAssets(rows)
  }, [client])

  useEffect(() => {
    void load()
  }, [load])

  const upload = useCallback(
    async (files: File[]) => {
      const images = files.filter((f) => f.type.startsWith('image/'))
      if (images.length === 0) return
      setUploading({done: 0, total: images.length})
      let failed = 0
      for (const file of images) {
        try {
          await client.assets.upload('image', file, {filename: file.name})
        } catch {
          failed++
        }
        setUploading((u) => (u ? {...u, done: u.done + 1} : u))
      }
      setUploading(null)
      toast.push({
        status: failed ? 'warning' : 'success',
        title: `Uploaded ${images.length - failed} photo${images.length - failed === 1 ? '' : 's'}`,
        description: failed ? `${failed} failed — try those again.` : undefined,
      })
      void load()
    },
    [client, load, toast],
  )

  const createProducts = useCallback(
    async (ids: string[]) => {
      if (!assets || ids.length === 0) return
      setBusy(true)
      try {
        const tx = client.transaction()
        let firstId = ''
        for (const assetId of ids) {
          const asset = assets.find((a) => a._id === assetId)
          const id = randomId()
          if (!firstId) firstId = id
          tx.create({
            _id: `drafts.${id}`,
            _type: 'product',
            name: nameFromFile(asset?.originalFilename),
            image: {_type: 'image', asset: {_type: 'reference', _ref: assetId}},
            isPublished: true,
          })
        }
        await tx.commit()
        toast.push({
          status: 'success',
          title: `Created ${ids.length} draft product${ids.length === 1 ? '' : 's'}`,
          description: 'Add a price and description, then click Publish.',
        })
        setSelected(new Set())
        if (ids.length === 1) router.navigateIntent('edit', {id: firstId, type: 'product'})
        void load()
      } catch (err) {
        toast.push({status: 'error', title: 'Could not create products', description: String(err)})
      } finally {
        setBusy(false)
      }
    },
    [assets, client, load, router, toast],
  )

  const deleteUnused = useCallback(async () => {
    if (!assets) return
    const ids = [...selected].filter((id) => assets.find((a) => a._id === id)?.usedBy === 0)
    if (ids.length === 0) {
      toast.push({status: 'warning', title: 'Selected photos are used by products and cannot be deleted'})
      return
    }
    if (!window.confirm(`Delete ${ids.length} unused photo${ids.length === 1 ? '' : 's'}? This cannot be undone.`)) return
    setBusy(true)
    try {
      const tx = client.transaction()
      ids.forEach((id) => tx.delete(id))
      await tx.commit()
      setSelected(new Set())
      toast.push({status: 'success', title: `Deleted ${ids.length} photo${ids.length === 1 ? '' : 's'}`})
      void load()
    } finally {
      setBusy(false)
    }
  }, [assets, client, load, selected, toast])

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  return (
    <Box padding={4} style={{overflowY: 'auto', height: '100%'}}>
      <Container width={5}>
        <Stack gap={5}>
          <Stack gap={3}>
            <Heading size={3}>Media</Heading>
            <Text muted>
              Upload many product photos at once. Then select photos and click “Create products” —
              each photo becomes a draft product. Add its price and description, then Publish.
            </Text>
          </Stack>

          <Card
            padding={5}
            radius={3}
            border
            tone={dragOver ? 'primary' : 'default'}
            style={{borderStyle: 'dashed', cursor: 'pointer', textAlign: 'center'}}
            onClick={() => inputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault()
              setDragOver(true)
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault()
              setDragOver(false)
              void upload(Array.from(e.dataTransfer.files))
            }}
          >
            <Stack gap={3}>
              <Text size={4}>
                <UploadIcon />
              </Text>
              {uploading ? (
                <Flex justify="center" align="center" gap={2}>
                  <Spinner />
                  <Text>
                    Uploading {uploading.done} / {uploading.total}…
                  </Text>
                </Flex>
              ) : (
                <>
                  <Text weight="semibold">Drag &amp; drop photos here, or click to choose</Text>
                  <Text size={1} muted>
                    JPG, PNG or WebP · select as many as you like
                  </Text>
                </>
              )}
            </Stack>
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              multiple
              hidden
              onChange={(e) => {
                void upload(Array.from(e.target.files ?? []))
                e.target.value = ''
              }}
            />
          </Card>

          <Flex gap={2} align="center" wrap="wrap">
            <Box flex={1}>
              <Text size={1} muted>
                {assets === null
                  ? 'Loading…'
                  : `${assets.length} photo${assets.length === 1 ? '' : 's'}${selected.size ? ` · ${selected.size} selected` : ''}`}
              </Text>
            </Box>
            {assets && assets.length > 0 && (
              <Button
                mode="bleed"
                text={selected.size === assets.length ? 'Clear selection' : 'Select all'}
                onClick={() =>
                  setSelected(selected.size === assets.length ? new Set() : new Set(assets.map((a) => a._id)))
                }
              />
            )}
            <Button
              icon={TrashIcon}
              mode="ghost"
              tone="critical"
              text="Delete unused"
              disabled={selected.size === 0 || busy}
              onClick={() => void deleteUnused()}
            />
            <Button
              icon={AddIcon}
              tone="primary"
              text={`Create product${selected.size === 1 ? '' : 's'}${selected.size ? ` (${selected.size})` : ''}`}
              disabled={selected.size === 0 || busy}
              loading={busy}
              onClick={() => void createProducts([...selected])}
            />
          </Flex>

          {assets === null ? (
            <Flex justify="center" padding={5}>
              <Spinner />
            </Flex>
          ) : (
            <div style={{display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))", gap: 12}}>
              {assets.map((asset) => {
                const isSelected = selected.has(asset._id)
                return (
                  <Card
                    key={asset._id}
                    radius={3}
                    border
                    tone={isSelected ? 'primary' : 'default'}
                    style={{overflow: 'hidden', cursor: 'pointer'}}
                    onClick={() => toggle(asset._id)}
                  >
                    <div style={{position: 'relative', aspectRatio: '1', background: '#f5efe2'}}>
                      <img
                        src={`${asset.url}?w=300&h=300&fit=max&auto=format`}
                        alt={asset.originalFilename || ''}
                        loading="lazy"
                        style={{width: '100%', height: '100%', objectFit: 'contain'}}
                      />
                      <div style={{position: 'absolute', top: 8, left: 8}}>
                        <Checkbox checked={isSelected} readOnly />
                      </div>
                    </div>
                    <Stack gap={2} padding={2}>
                      <Text size={1} textOverflow="ellipsis">
                        {asset.originalFilename || 'Untitled'}
                      </Text>
                      <Text size={0} muted>
                        {asset.usedBy > 0 ? `Used by ${asset.usedBy}` : 'Not used yet'}
                      </Text>
                    </Stack>
                  </Card>
                )
              })}
            </div>
          )}
        </Stack>
      </Container>
    </Box>
  )
}
