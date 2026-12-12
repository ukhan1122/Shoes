import {PackageIcon} from '@sanity/icons/Package'
import {TagIcon} from '@sanity/icons/Tag'
import {CalendarIcon} from '@sanity/icons/Calendar'
import type {StructureResolver} from 'sanity/structure'
import {BrandList} from './components/BrandList'
import {BrandProductList} from './components/BrandProductList'

const API_VERSION = '2024-01-01'

interface OrderRow {
  _id: string
  status: string | null
}

const ORDER_STATUSES = [
  {value: 'new', title: 'New'},
  {value: 'confirmed', title: 'Confirmed'},
  {value: 'shipped', title: 'Shipped'},
  {value: 'delivered', title: 'Delivered'},
  {value: 'cancelled', title: 'Cancelled'},
]

export const structure: StructureResolver = async (S, context) => {
  const client = context.getClient({apiVersion: API_VERSION})

  const orders = await client.fetch<OrderRow[]>(`*[_type == "order"] {_id, status}`)

  const orderStatusItems = ORDER_STATUSES.map((status) => {
    const count = orders.filter((order) => order.status === status.value).length
    return S.listItem()
      .id(`orders-${status.value}`)
      .title(`${status.title} (${count})`)
      .child(
        S.documentList()
          .id(`orders-${status.value}-list`)
          .title(status.title)
          .filter(`_type == "order" && status == $status`)
          .params({status: status.value})
          .defaultOrdering([{field: 'createdAt', direction: 'desc'}]),
      )
  })

  return S.list()
    .id('content')
    .title('Content')
    .items([
      S.listItem()
        .id('allProducts')
        .icon(PackageIcon)
        .title('Products')
        .schemaType('product')
        .child(
          S.component(BrandProductList)
            .id('productsList')
            .title('Products')
            .options({allProducts: true})
            .child((documentId) =>
              S.document().documentId(documentId).schemaType('product'),
            )
            .canHandleIntent((intent, params) =>
              ['edit', 'create'].includes(intent) && (!params.type || params.type === 'product'),
            ),
        ),
      S.divider(),
      S.listItem()
        .id('orders')
        .icon(CalendarIcon)
        .title('Orders')
        .child(
          S.list()
            .id('ordersGroup')
            .title('Orders')
            .items([
              S.documentTypeList('order')
                .id('allOrders')
                .title('All orders')
                .defaultOrdering([{field: 'createdAt', direction: 'desc'}]),
              S.divider(),
              S.listItem()
                .id('ordersByStatus')
                .title('By status')
                .child(
                  S.list()
                    .id('ordersStatusGroup')
                    .title('Orders by status')
                    .items(orderStatusItems),
                ),
            ]),
        ),
      S.listItem()
        .id('paymentProofs')
        .title('Payment screenshots')
        .child(
          S.documentTypeList('paymentProof')
            .title('Payment screenshots')
            .defaultOrdering([{field: 'createdAt', direction: 'desc'}]),
        ),
      S.listItem()
        .id('whatsappMessages')
        .title('WhatsApp messages')
        .child(
          S.documentTypeList('whatsappMessage')
            .title('WhatsApp messages')
            .defaultOrdering([{field: 'timestamp', direction: 'desc'}]),
        ),
      S.listItem()
        .id('brands')
        .icon(TagIcon)
        .title('Collections')
        .child(
          S.list()
            .id('brandsRoot')
            .title('Collections')
            .items([
              S.component({
                id: 'brands-custom-list',
                title: 'All collections',
                component: BrandList,
              }),
              S.listItem()
                .id('brandDocuments')
                .title('Collection documents')
                .child(S.documentTypeList('brand').id('brand')),
            ]),
        ),
    ])
}