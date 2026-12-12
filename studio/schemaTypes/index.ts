import type {SchemaTypeDefinition} from 'sanity'

import {brand} from './brand'
import {order} from './order'
import {paymentProof} from './paymentProof'
import {product} from './product'
import {whatsappMessage} from './whatsappMessage'

export const schemaTypes: SchemaTypeDefinition[] = [brand, product, order, paymentProof, whatsappMessage]