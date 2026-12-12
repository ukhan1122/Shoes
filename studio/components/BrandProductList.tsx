import {useCallback, useEffect, useState} from 'react'
import {AddIcon} from '@sanity/icons/Add'
import {EditIcon} from '@sanity/icons/Edit'
import {EllipsisVerticalIcon} from '@sanity/icons/EllipsisVertical'
import {SelectIcon} from '@sanity/icons/Select'
import {TrashIcon} from '@sanity/icons/Trash'
import {Box, Button, Card, Dialog, Flex, Spinner, Stack, Text} from '@sanity/ui'
import {Menu, MenuButton, MenuItem} from '@sanity/ui/menu'
import {useToast} from '@sanity/ui/toast'
import {useClient} from 'sanity'
import {usePaneRouter, type UserComponent} from 'sanity/structure'

const API_VERSION = '2024-01-01'
const DRAFTS_PREFIX = 'drafts.'

const baseId = (id: string) => (id.startsWith(DRAFTS_PREFIX) ? id.slice(DRAFTS_PREFIX.length) : id)

const thumbUrl = (url: string | null) =>
  url ? `${url}?w=100&h=100&fit=crop&auto=format` : null

interface ProductDoc {
  _id: string
  name: string
  image: string | null
}

interface ProductRow {
  openId: string
  deleteIds: string[]
  name: string
  image: string | null
}

export const BrandProductList: UserComponent = (props) => {
  const {options} = props
  const brandId = typeof options?.brandId === 'string' ? options.brandId : ''
  const {navigateIntent} = usePaneRouter()
  const client = useClient({apiVersion: API_VERSION})
  const toast = useToast()

  const [rows, setRows] = useState<ProductRow[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [selectMode, setSelectMode] = useState(false)
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set())
  const [deleting, setDeleting] = useState<ProductRow | null>(null)
  const [busy, setBusy] = useState(false)
  const [deletingMany, setDeletingMany] = useState<number | null>(null)
  const [busyMany, setBusyMany] = useState(false)
  const [creating, setCreating] = useState(false)

  const createProduct = useCallback(async () => {
    setCreating(true)
    try {
      const id = `drafts.${crypto.randomUUID()}`
      await client.create({_id: id, _type: 'product'})
      navigateIntent('edit', {id, type: 'product'})
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Create product failed')
    } finally {
      setCreating(false)
    }
  }, [client, navigateIntent])

  const load = useCallback(async () => {
    setRows(null)
    setError(null)
    try {
      const filter = brandId ? ' && brand._ref == $brandId' : ''
      const docs = await client.fetch<ProductDoc[]>(
        `*[_type == "product"${filter}] | order(name asc) {
          _id,
          name,
          "image": coalesce(image.asset->url, colors[0].images[0].asset->url, frontImage.asset->url)
        }`,
        brandId ? {brandId} : {},
      )

      const merged = new Map<string, ProductRow>()
      for (const doc of docs) {
        const base = baseId(doc._id)
        const existing = merged.get(base)
        if (!existing) {
          merged.set(base, {
            openId: base,
            deleteIds: [doc._id],
            name: doc.name,
            image: doc.image,
          })
          continue
        }
        existing.deleteIds.push(doc._id)
        if (doc._id !== base) {
          existing.name = doc.name
          existing.image = doc.image
        }
      }

      setRows([...merged.values()].sort((a, b) => a.name.localeCompare(b.name)))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load products')
    }
  }, [brandId, client])

  useEffect(() => {
    void load()
  }, [load])

  const open = useCallback(
    (row: ProductRow) => {
      navigateIntent('edit', {id: row.openId, type: 'product'})
    },
    [navigateIntent],
  )

  const toggleKey = useCallback((key: string) => {
    setSelectedKeys((prev) => {
      const next = new Set(prev)
      if (next.has(key)) {
        next.delete(key)
      } else {
        next.add(key)
      }
      return next
    })
  }, [])

  const isSelected = useCallback((key: string) => selectedKeys.has(key), [selectedKeys])

  const allSelected = rows !== null && rows.length > 0 && rows.every((row) => selectedKeys.has(row.openId))

  const toggleSelectAll = useCallback(() => {
    if (allSelected) {
      setSelectedKeys(new Set())
      return
    }
    setSelectedKeys(new Set((rows ?? []).map((row) => row.openId)))
  }, [allSelected, rows])

  const enterSelectMode = useCallback(() => {
    setSelectedKeys(new Set())
    setSelectMode(true)
  }, [])

  const exitSelectMode = useCallback(() => {
    setSelectMode(false)
    setSelectedKeys(new Set())
  }, [])

  const onRowClick = useCallback(
    (row: ProductRow) => {
      if (selectMode) {
        toggleKey(row.openId)
      } else {
        open(row)
      }
    },
    [open, selectMode, toggleKey],
  )

  const confirmDelete = useCallback(async () => {
    if (!deleting) return
    setBusy(true)
    try {
      for (const id of deleting.deleteIds) {
        await client.delete(id)
      }
      toast.push({status: 'success', title: `Deleted ${deleting.name}`})
      window.setTimeout(() => window.location.reload(), 900)
    } catch (err) {
      toast.push({
        status: 'error',
        title: 'Delete failed',
        description: err instanceof Error ? err.message : undefined,
      })
      setBusy(false)
      setDeleting(null)
    }
  }, [client, deleting, toast])

  const confirmBulkDelete = useCallback(async () => {
    if (deletingMany === null) return
    setBusyMany(true)
    try {
      const tx = client.transaction()
      for (const row of rows ?? []) {
        if (!selectedKeys.has(row.openId)) continue
        for (const id of row.deleteIds) {
          tx.delete(id)
        }
      }
      await tx.commit()
      toast.push({status: 'success', title: `Deleted ${deletingMany} products`})
      setSelectedKeys(new Set())
      setSelectMode(false)
      setDeletingMany(null)
      window.setTimeout(() => window.location.reload(), 900)
    } catch (err) {
      toast.push({
        status: 'error',
        title: 'Bulk delete failed',
        description: err instanceof Error ? err.message : undefined,
      })
      setBusyMany(false)
      setDeletingMany(null)
    }
  }, [client, deletingMany, rows, selectedKeys, toast])

  return (
    <Flex direction="column" flex={1} style={{minHeight: 0}}>
      <Flex
        align="center"
        gap={2}
        padding={2}
        style={{borderBottom: '1px solid var(--card-border-color)'}}
      >
        <Box flex={1} style={{minWidth: 0}}>
          <Text size={1} muted textOverflow="ellipsis">
            {rows === null
              ? 'Loading…'
              : `${rows.length} product${rows.length === 1 ? '' : 's'}${brandId ? '' : ' total'}`}
          </Text>
        </Box>
        {!brandId && (
          <Button
            mode="bleed"
            icon={AddIcon}
            aria-label="Create product"
            loading={creating}
            disabled={creating}
            onClick={() => void createProduct()}
          />
        )}
        {selectMode ? (
          <Flex gap={2}>
            <Button
              mode="ghost"
              text={allSelected ? 'Clear selection' : 'Select all'}
              onClick={toggleSelectAll}
            />
            <Button text="Done" mode="default" onClick={exitSelectMode} />
          </Flex>
        ) : (
          <Button
            text="Select"
            icon={SelectIcon}
            mode="default"
            disabled={rows === null || rows.length === 0}
            onClick={enterSelectMode}
          />
        )}
      </Flex>

      <Card flex={1} overflow="auto">
        <Box>
          <Stack padding={2} gap={2}>
            {!rows && !error && (
              <Flex justify="center" padding={4}>
                <Spinner muted />
              </Flex>
            )}

            {error && (
              <Card tone="critical" padding={2} radius={2}>
                <Text>{error}</Text>
              </Card>
            )}

            {rows && rows.length === 0 && (
              <Box padding={2}>
                <Text muted>No products in this collection.</Text>
              </Box>
            )}

            {rows?.map((row) => {
              const selected = isSelected(row.openId)
              return (
                <Card
                  key={row.openId}
                  radius={2}
                  padding={2}
                  tabIndex={0}
                  role="button"
                  aria-selected={selectMode ? selected : undefined}
                  onClick={() => onRowClick(row)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault()
                      onRowClick(row)
                    }
                  }}
                  style={{cursor: 'pointer'}}
                  data-product-row
                >
                  <Flex align="center" gap={3}>
                    {selectMode && (
                      <Box onClick={(event) => event.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={selected}
                          readOnly
                          onChange={() => {
                            toggleKey(row.openId)
                          }}
                          aria-label={`Select ${row.name}`}
                        />
                      </Box>
                    )}

                    {row.image ? (
                      <img
                        src={thumbUrl(row.image) ?? ''}
                        alt=""
                        loading="lazy"
                        style={{
                          width: 44,
                          height: 44,
                          objectFit: 'cover',
                          borderRadius: 6,
                          display: 'block',
                        }}
                      />
                    ) : (
                      <Box
                        style={{
                          width: 44,
                          height: 44,
                          borderRadius: 6,
                          background: 'var(--card-muted-fg-color)',
                          opacity: 0.15,
                        }}
                      />
                    )}

                    <Box flex={1} style={{minWidth: 0}}>
                      <Text size={2} weight="semibold" textOverflow="ellipsis">
                        {row.name}
                      </Text>
                    </Box>

                    <Box onClick={(event) => event.stopPropagation()}>
                      <MenuButton
                        id={`product-menu-${row.openId}`}
                        popover={{portal: true, placement: 'bottom-end'}}
                        button={
                          <Button
                            mode="bleed"
                            tone="default"
                            icon={EllipsisVerticalIcon}
                            aria-label={`Actions for ${row.name}`}
                          />
                        }
                        menu={
                          <Menu>
                            <MenuItem text="Edit" icon={EditIcon} onClick={() => open(row)} />
                            <MenuItem
                              text="Delete"
                              icon={TrashIcon}
                              tone="critical"
                              onClick={() => setDeleting(row)}
                            />
                          </Menu>
                        }
                      />
                    </Box>
                  </Flex>
                </Card>
              )
            })}
          </Stack>

          {selectMode && selectedKeys.size > 0 && (
            <div style={{position: 'sticky', bottom: 0, zIndex: 1}}>
              <Card tone="positive" shadow={2} radius={2} margin={2}>
                <Flex align="center" gap={3} padding={3}>
                  <Text size={1} weight="semibold">
                    {selectedKeys.size} selected
                  </Text>
                  <Box flex={1} />
                  <Button
                    mode="ghost"
                    text={allSelected ? 'Clear selection' : 'Select all'}
                    onClick={toggleSelectAll}
                  />
                  <Button
                    tone="critical"
                    icon={TrashIcon}
                    text="Delete selected"
                    onClick={() => setDeletingMany(selectedKeys.size)}
                  />
                </Flex>
              </Card>
            </div>
          )}
        </Box>
      </Card>

      {deleting && (
        <Dialog
          id={`delete-dialog-${deleting.openId}`}
          header="Delete product"
          onClose={() => setDeleting(null)}
          footer={
            <Flex justify="flex-end" gap={2} padding={3}>
              <Button text="Cancel" mode="ghost" onClick={() => setDeleting(null)} />
              <Button
                text="Delete"
                tone="critical"
                loading={busy}
                disabled={busy}
                onClick={() => void confirmDelete()}
              />
            </Flex>
          }
        >
          <Stack gap={3} padding={3}>
            <Text>Delete {deleting.name}? This cannot be undone.</Text>
          </Stack>
        </Dialog>
      )}

      {deletingMany !== null && (
        <Dialog
          id="bulk-delete-dialog"
          header="Delete products"
          onClose={() => setDeletingMany(null)}
          footer={
            <Flex justify="flex-end" gap={2} padding={3}>
              <Button text="Cancel" mode="ghost" onClick={() => setDeletingMany(null)} />
              <Button
                text={`Delete ${deletingMany} products`}
                tone="critical"
                loading={busyMany}
                disabled={busyMany}
                onClick={() => void confirmBulkDelete()}
              />
            </Flex>
          }
        >
          <Stack gap={3} padding={3}>
            <Text>Delete {deletingMany} products? This cannot be undone.</Text>
          </Stack>
        </Dialog>
      )}
    </Flex>
  )
}