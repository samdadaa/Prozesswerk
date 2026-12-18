import type { ProcessDefinition, ProcessNode } from '../core/types/process.ts';
import type { Motif } from './objects.ts';

// Presentation-only art direction. Slots correspond to start, n1, n2, ...
// independent of array order or the path taken through a decision.
const stories: Record<string, readonly Motif[]> = {
  'setup-company':['office','office','data','book','review'],
  'setup-posting-groups':['book','review','folder','coin','data','lens'],
  'setup-dimensions':['data','folder','sheet','clipboard','chart'],
  'setup-number-series':['gears','folder','sheet','data','review'],
  'master-data-customer':['customer','customer','data','bank','review'],
  'master-data-vendor':['supplier','supplier','bank','book','order'],
  'master-data-item':['stacks','box','warehouse','data','review'],
  'sales-quote-to-cash':['customer','quote','order','picker','truck','invoice','combined','bank'],
  'sales-direct-invoice':['customer','seller','review','invoice','sheet'],
  'sales-return':['customer','clipboard','box','truck','credit'],
  'sales-order':['customer','order','warehouse','truck','invoice','combined'],
  'purchase-quote':['supplier','buyer','review','order'],
  'purchase-order-to-payment':['buyer','order','review','dispatch','invoice','combined','bank'],
  'purchase-invoice':['supplier','quote','review','invoice'],
  'purchase-return':['box','clipboard','warehouse','truck','credit'],
  'inventory-transfer':['warehouse','order','truck','stacks','lens'],
  'inventory-count':['warehouse','chart','inventory','review','book'],
  'inventory-adjust':['stacks','quote','review','book'],
  'inventory-tracking':['box','gears','data','warehouse','clipboard','truck'],
  'warehouse-inbound':['supplier','clipboard','truck','stacks','warehouse','book'],
  'warehouse-outbound':['warehouse','order','truck','clipboard','box','truck'],
  'warehouse-basic-pick':['warehouse','order','inventory','picker','book'],
  'finance-general-journal':['accountant','quote','review','book','lens'],
  'finance-customer-payment':['open','account','book','accountant','payment','coin'],
  'finance-vendor-payment':['supplier','review','accountant','bank','paid'],
  'finance-bank-reconciliation':['statement','quote','transfer','clipboard','book'],
  'finance-year-close':['book','clipboard','folder','chart','book','review'],
  'crm-contact':['office','office','customer','data','book'],
  'crm-opportunity':['customer','quote','chart','decision','finish','reject'],
  'crm-interaction':['office','customer','quote','book'],
  'manufacturing-master-data':['machine','clipboard','gears','sheet','box'],
  'manufacturing-production-order':['machine','order','clipboard','material','machine','product','book'],
  'manufacturing-consumption-output':['machine','material','clipboard','machine','product','chart'],
  'planning-mrp':['warehouse','gears','stacks','chart','decision','supplier','machine','truck'],
  'planning-requisition':['stacks','box','chart','review','order'],
  'planning-order-planning':['order','stacks','warehouse','clipboard'],
  'assembly-bom':['machine','box','stacks','gears'],
  'assembly-to-stock':['warehouse','order','material','machine','product'],
  'assembly-to-order':['customer','order','review','machine','truck','invoice'],
  'projects-setup':['office','folder','clipboard','quote','book'],
  'projects-usage':['folder','quote','review','book','chart'],
  'projects-invoice':['folder','review','quote','invoice','chart'],
  'service-order':['customer','order','clipboard','gears','combined','lens'],
  'service-contract':['customer','quote','review','clipboard','invoice','book'],
  'fixed-assets-acquire':['machine','folder','book','invoice','book'],
  'fixed-assets-depreciation':['machine','gears','chart','book','lens'],
  'fixed-assets-disposal':['machine','review','quote','book','lens'],
  'approval-configure':['office','customer','gears','clipboard'],
  'approval-purchase':['supplier','order','customer','decision','finish','reject'],
  'controlling-financial-report':['chart','folder','book','lens','chart'],
  'controlling-budget':['coin','folder','quote','data','chart'],
  'controlling-analysis-view':['chart','gears','data','lens','chart'],
};

export function motif(def: ProcessDefinition, node: ProcessNode): Motif {
  if (node.type === 'end') {
    if (node.title.includes('offen')) return 'open';
    if (/ausgleich|ausgeglichen/i.test(node.title)) return 'paid';
    return 'finish';
  }
  const slot = node.id === def.startNodeId ? 0 : Number(node.id.match(/^n(\d+)$/)?.[1]);
  const object = stories[def.id]?.[slot];
  if (object) return object;
  if (node.type === 'decision') return 'decision';
  if (/rechnung/i.test(node.title)) return 'invoice';
  if (/zahlung/i.test(node.title)) return 'bank';
  return {start:'office',posting:'book',task:'clipboard',document:'sheet'}[node.type] as Motif;
}

export type Cargo = 'box' | 'coin' | 'sheet' | 'data';
export function cargo(from: Motif, to: Motif): Cargo {
  if (['truck','dispatch','combined','stacks','warehouse','box','machine','material','picker','product','inventory'].includes(to)) return 'box';
  if (['payment','coin','bank','account','paid','statement'].includes(to) || ['coin','payment'].includes(from)) return 'coin';
  if (['sheet','quote','order','invoice','credit','clipboard','review','folder'].includes(to) ||
      ['invoice','order','quote','combined','open'].includes(from)) return 'sheet';
  return 'data';
}
