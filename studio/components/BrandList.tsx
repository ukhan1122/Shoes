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
const baseId = (id: string) => (id.startsWith('drafts.') ? id.slice(7) : id)

interface BrandRow {
  openId: string
  deleteIds: string[]
  name: string
  logo: string | null
  productCount: number
}

interface BrandDoc {
  _id: string
  name: string
  logo: string | null
  productCount: number
}

const logoUrl = (url: string | null) =>
  url ? `${url}?w=100&h=100&fit=crop&auto=format` : null

export const BrandList: UserComponent = () => {
  const client = useClient({apiVersion: API_VERSION})
  const {navigateIntent} = usePaneRouter()
  const toast = useToast()
  const [rows, setRows] = useState<BrandRow[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [selectMode, setSelectMode] = useState(false)
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set())
  const [deleting, setDeleting] = useState<BrandRow | null>(null)
  const [deletingMany, setDeletingMany] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const [busyMany, setBusyMany] = useState(false)
  const [creating, setCreating] = useState(false)

  const createBrand = useCallback(async () => {
    setCreating(true)
    try {
      const id = `drafts.${crypto.randomUUID()}`
      await client.create({_id: id, _type: 'brand'})
      navigateIntent('edit', {id, type: 'brand'})
    } catch (err) {
      toast.push({
        status: 'error',
        title: 'Create collection failed',
        description: err instanceof Error ? err.message : undefined,
      })
    } finally {
      setCreating(false)
    }
  }, [client, navigateIntent, toast])

  const load = useCallback(async () => {
    setRows(null)
    setError(null)
    try {
      const docs = await client.fetch<BrandDoc[]>(
        `*[_type == "brand"] | order(name asc) {
          _id,
          name,
          "logo": logo.asset->url,
          "productCount": count(*[_type == "product" && brand._ref == ^._id])
        }`,
      )
      const merged = new Map<string, BrandRow>()
      for (const doc of docs) {
        const id = baseId(doc._id)
        const existing = merged.get(id)
        if (!existing) {
          merged.set(id, {
            openId: id,
            deleteIds: [doc._id],
            name: doc.name,
            logo: doc.logo,
            productCount: doc.productCount,
          })
        } else {
          existing.deleteIds.push(doc._id)
          if (doc._id !== id) {
            existing.name = doc.name
            existing.logo = doc.logo
            existing.productCount = doc.productCount
          }
        }
      }
      setRows([...merged.values()])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load collections')
    }
  }, [client])

  useEffect(() => {
    void load()
  }, [load])

  const open = useCallback(
    (row: BrandRow) => {
      navigateIntent('edit', {id: row.openId, type: 'brand'})
    },
    [navigateIntent],
  )
  const toggleKey = useCallback((key: string) => {
    setSelectedKeys((previous) => {
      const next = new Set(previous)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }, [])
  const allSelected =
    rows !== null && rows.length > 0 && rows.every((row) => selectedKeys.has(row.openId))
  const enterSelectMode = () => {
    setSelectedKeys(new Set())
    setSelectMode(true)
  }
  const exitSelectMode = () => {
    setSelectedKeys(new Set())
    setSelectMode(false)
  }
  const blocked = (row: BrandRow) => row.productCount > 0

  const confirmDelete = useCallback(async () => {
    if (!deleting) return
    if (blocked(deleting)) {
      toast.push({
        status: 'error',
        title: 'Collection cannot be deleted',
        description: 'Reassign or delete its products first.',
      })
      setDeleting(null)
      return
    }
    setBusy(true)
    try {
      for (const id of deleting.deleteIds) await client.delete(id)
      toast.push({status: 'success', title: `Deleted ${deleting.name}`})
      setDeleting(null)
      await load()
    } catch (err) {
      toast.push({status: 'error', title: 'Delete failed', description: err instanceof Error ? err.message : undefined})
      setBusy(false)
    } finally {
      setBusy(false)
    }
  }, [client, deleting, load, toast])

  const confirmBulkDelete = useCallback(async () => {
    if (deletingMany === null) return
    const selected = (rows ?? []).filter((row) => selectedKeys.has(row.openId))
    const blockedRows = selected.filter(blocked)
    if (blockedRows.length > 0) {
      toast.push({
        status: 'error',
        title: 'Some collections cannot be deleted',
        description: `${blockedRows.map((row) => row.name).join(', ')} still have products assigned.`,
      })
      setDeletingMany(null)
      return
    }
    setBusyMany(true)
    try {
      const tx = client.transaction()
      for (const row of selected) for (const id of row.deleteIds) tx.delete(id)
      await tx.commit()
      toast.push({status: 'success', title: `Deleted ${selected.length} collections`})
      exitSelectMode()
      setDeletingMany(null)
      await load()
    } catch (err) {
      toast.push({status: 'error', title: 'Bulk delete failed', description: err instanceof Error ? err.message : undefined})
    } finally {
      setBusyMany(false)
    }
  }, [client, deletingMany, load, rows, selectedKeys, toast])

  return (
    <Flex direction="column" flex={1} style={{minHeight: 0}}>
      <Flex align="center" gap={2} padding={2} style={{borderBottom: '1px solid var(--card-border-color)'}}>
        <Box flex={1}><Text size={1} muted>{rows === null ? 'Loading…' : `${rows.length} collections`}</Text></Box>
        <Button
          mode="bleed"
          icon={AddIcon}
          aria-label="Create brand"
          loading={creating}
          disabled={creating}
          onClick={() => void createBrand()}
        />
        {selectMode ? (
          <Flex gap={2}>
            <Button mode="ghost" text={allSelected ? 'Clear selection' : 'Select all'} onClick={() => setSelectedKeys(allSelected ? new Set() : new Set((rows ?? []).map((row) => row.openId)))} />
            <Button text="Done" onClick={exitSelectMode} />
          </Flex>
        ) : (
          <Button text="Select" icon={SelectIcon} disabled={rows === null || rows.length === 0} onClick={enterSelectMode} />
        )}
      </Flex>
      <Card flex={1} overflow="auto">
        <Stack padding={2} gap={2}>
          {!rows && !error && <Flex justify="center" padding={4}><Spinner muted /></Flex>}
          {error && <Card tone="critical" padding={2}><Text>{error}</Text></Card>}
          {rows?.map((row) => {
            const selected = selectedKeys.has(row.openId)
            return (
              <Card key={row.openId} radius={2} padding={2} tabIndex={0} role="button" onClick={() => selectMode ? toggleKey(row.openId) : open(row)} style={{cursor: 'pointer'}}>
                <Flex align="center" gap={3}>
                  {selectMode && <Box onClick={(event) => event.stopPropagation()}><input type="checkbox" checked={selected} readOnly onChange={() => toggleKey(row.openId)} aria-label={`Select ${row.name}`} /></Box>}
                  {row.logo ? <img src={logoUrl(row.logo) ?? ''} alt="" style={{width: 44, height: 44, objectFit: 'cover', borderRadius: 6}} /> : <Box style={{width: 44, height: 44, borderRadius: 6, background: 'var(--card-muted-fg-color)', opacity: 0.15}} />}
                  <Stack flex={1} space={3} style={{minWidth: 0}}>
                    <Box>
                      <Text size={2} weight="semibold" style={{display: 'block'}}>
                        {row.name || 'Unnamed collection'}
                      </Text>
                      <Text size={1} muted style={{display: 'block', marginTop: 4}}>
                        {row.productCount} product{row.productCount === 1 ? '' : 's'}
                      </Text>
                    </Box>
                  </Stack>
                  <Box onClick={(event) => event.stopPropagation()}>
                    <MenuButton id={`brand-menu-${row.openId}`} popover={{portal: true, placement: 'bottom-end'}} button={<Button mode="bleed" icon={EllipsisVerticalIcon} aria-label={`Actions for ${row.name}`} />} menu={<Menu><MenuItem text="Edit" icon={EditIcon} onClick={() => open(row)} /><MenuItem text="Delete" icon={TrashIcon} tone="critical" onClick={() => setDeleting(row)} /></Menu>} />
                  </Box>
                </Flex>
              </Card>
            )
          })}
        </Stack>
        {selectMode && selectedKeys.size > 0 && <Card tone="positive" shadow={2} radius={2} margin={2}><Flex align="center" gap={3} padding={3}><Text size={1} weight="semibold">{selectedKeys.size} selected</Text><Box flex={1} /><Button tone="critical" icon={TrashIcon} text="Delete selected" onClick={() => setDeletingMany(selectedKeys.size)} /></Flex></Card>}
      </Card>
      {deleting && <Dialog id="delete-brand-dialog" header="Delete brand" onClose={() => setDeleting(null)} footer={<Flex justify="flex-end" gap={2} padding={3}><Button text="Cancel" mode="ghost" onClick={() => setDeleting(null)} /><Button text="Delete" tone="critical" loading={busy} disabled={busy} onClick={() => void confirmDelete()} /></Flex>}><Stack gap={3} padding={3}><Text>{blocked(deleting) ? `${deleting.name} still has ${deleting.productCount} assigned product${deleting.productCount === 1 ? '' : 's'}. Reassign or delete those products first.` : `Delete ${deleting.name}? This cannot be undone.`}</Text></Stack></Dialog>}
      {deletingMany !== null && <Dialog id="bulk-delete-brand-dialog" header="Delete collections" onClose={() => setDeletingMany(null)} footer={<Flex justify="flex-end" gap={2} padding={3}><Button text="Cancel" mode="ghost" onClick={() => setDeletingMany(null)} /><Button text={`Delete ${deletingMany} collections`} tone="critical" loading={busyMany} disabled={busyMany} onClick={() => void confirmBulkDelete()} /></Flex>}><Stack gap={3} padding={3}><Text>Collections with assigned products cannot be deleted. Reassign or delete those products first.</Text></Stack></Dialog>}
    </Flex>
  )
}
