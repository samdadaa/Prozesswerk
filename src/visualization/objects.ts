import { svg } from '../ui/components/dom.ts';
import {
  archive, bank, block, blue, calendar, chart, colors, desk, display, glass, green, group, hall,
  ink, leaf, ledger, lens, line, machine, network, note, office, page, pallet, parcel, payment,
  person, place, rack, sales, teal, tick, van, water,
} from './iso.ts';

export function palette() {
  const defs = svg('defs',{});
  for (const [name,stops] of Object.entries(colors)) {
    const gradient = svg('linearGradient',{id:'pw-'+name,x1:'10%',y1:'0%',x2:'85%',y2:'100%'});
    stops.forEach((value,i)=>gradient.append(svg('stop',{offset:String(i),'stop-color':value})));
    defs.append(gradient);
  }
  return defs;
}

const scenes = {
  ...sales,
  supplier:person(53,92,1,'warehouse')+person(141,90,1,'buyer',true)+parcel(96,65,.82),
  seller:desk('sales'), buyer:desk('buyer'), accountant:desk('finance'),
  office, sheet:page('data'), clipboard:calendar, warehouse:hall(), machine, chart,
  box:parcel(100,31,2.2), stacks:pallet, folder:archive, data:ledger, gears:network,
  lens:page('data')+lens, book:ledger+place(note,56,71,.52),
  open:page('open')+line('M120 109l40-23',blue,4),
  review:page('order')+group(lens,'','inspect'),
  finish:ledger+group(tick,'','settle'),
  reject:page('order')+line('M132 91l24 28m0-28-24 28',ink,5),
  credit:page('credit'), payment, coin:note,
  picker:sales.signal, inventory:rack,
  dispatch:place(hall(),-8,-4,.79)+place(van,61,53,.65),
  decision:network,
  transfer:block(100,26,65,65,12,glass,blue)+block(100,55,65,65,12,water,teal)+
    block(100,84,65,65,12,leaf,green),
  account:display+place(note,41,9,.68,'settle'),
  statement:bank+place(page('invoice'),-13,74,.64),
  material:parcel(73,50,1)+parcel(121,68,1)+parcel(81,88,1),
  product:block(94,59,68,61,43,water,teal)+block(92,30,39,33,27,glass,blue)+line('M56 113l21 12',green,3),
};
export type Motif = keyof typeof scenes;
const templates = new Map<Motif,SVGSVGElement>();

export function illustration(motif:Motif) {
  let template=templates.get(motif);
  if (!template) {
    // All drawing markup comes from the internal geometry library. JSON is never parsed as SVG.
    const xml='<svg xmlns="http://www.w3.org/2000/svg" class="art" viewBox="0 0 200 170" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">'+scenes[motif]+'</svg>';
    const parsed=new DOMParser().parseFromString(xml,'image/svg+xml');
    if (!(parsed.documentElement instanceof SVGSVGElement)) throw new Error('Ungültiges Motiv '+motif);
    template=document.importNode(parsed.documentElement,true) as SVGSVGElement;
    templates.set(motif,template);
  }
  return template.cloneNode(true) as SVGSVGElement;
}

/** Namen aller Illustrationen (Wissensblöcke referenzieren sie per Namen; Test gleicht mit core ab). */
export const motifNames = Object.keys(scenes) as Motif[];
