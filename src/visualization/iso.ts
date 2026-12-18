// Orthographic projection. Ground-plane axes are ±30°, height stays vertical.
// Only internal geometry and palette constants are accepted by the drawing helpers.
export const ink='#294f69', blue='#337fb6', teal='#148887', green='#318962', paper='#f6ffff';
export const glass='url(#pw-glass)', water='url(#pw-water)', leaf='url(#pw-leaf)';
export const colors = {
  glass:['#faffff','#a1d7f0'], water:['#d4fffa','#65cfc8'], leaf:['#eefff9','#7ee3ad'],
};
export function group(content:string, transform='', cls='') {
  return '<g transform="'+transform+'" class="'+cls+'">'+content+'</g>';
}
export function path(d:string,fill='none',stroke=ink,width=1,opacity=1) {
  return '<path d="'+d+'" stroke="'+stroke+'" stroke-width="'+width+'" fill="'+fill+'" opacity="'+opacity+'"/>';
}
export function line(d:string,stroke=ink,width=1) {return path(d,'none',stroke,width)}
export function oval(x:number,y:number,rx:number,ry:number,fill:string,stroke='none') {
  return '<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+fill+'" stroke="'+stroke+'"/>';
}
export function place(content:string,x:number,y:number,scale=1,cls='') {
  return group(content,'translate('+x+' '+y+') scale('+scale+')',cls);
}
export function plane(content:string,x:number,y:number,face:'top'|'front'|'side'='top') {
  const axes={top:'.866 .5 -.866 .5',front:'.866 .5 0 1',side:'-.866 .5 0 1'};
  return group(content,'matrix('+axes[face]+' '+x+' '+y+')');
}
export function block(x:number,y:number,w:number,d:number,h:number,fill=glass,edge=blue,opacity=.84) {
  const a=.866*w,b=.866*d,c=w/2,f=d/2;
  const top='M0 0L'+a+' '+c+'l-'+b+' '+f+'L-'+b+' '+f+'Z';
  const front='M-'+b+' '+f+'l'+a+' '+c+'v'+h+'l-'+a+' -'+c+'Z';
  const side='M'+a+' '+c+'l-'+b+' '+f+'v'+h+'l'+b+' -'+f+'Z';
  return place(path(front,fill,edge,.95,opacity)+path(side,fill,edge,.95,opacity)+
    path(side,edge,'none',0,.17)+path(top,fill,edge,.95,opacity),x,y);
}
export function parcel(x:number,y:number,s:number) {
  return place(block(0,0,34,32,28,water,teal)+path('M-18 10l29 17v11l6-3V24L-12 7Z','#e7ffff',teal,.6)+
    line('M-21 25l10 6m-10-2 7 4',teal,1.8),x,y,s);
}
export function person(x:number,y:number,s:number,role:'sales'|'warehouse'|'finance'|'buyer',flip=false) {
  const worker=role==='warehouse';
  const jacket=worker?teal:role==='finance'?green:role==='buyer'?'#557796':blue;
  const skin='#eac6a6';
  const legs=path('M-11 0l1 40 6 1 4-33 5 35 6 1 1-45Z',ink,ink)+
    path('M-10 40h6l6 3q2 3-12 2Zm15 3h6l7 4q0 2-13 1Z','#183a52');
  const body=path('M-11 1L-13-26Q-11-34 0-35Q10-35 12-27L12 3Q1 8-11 1',jacket,ink,.8)+
    path('M-3-34L8-31L4-12Z',paper,'none')+line('M3-10V3','#c1eff1',1.2)+
    path('M-4-40v7l7 3 2-8Z',skin,'none')+path('M-6-44Q-7-55 1-55Q12-55 10-45L12-42L10-41Q11-33 3-36L-5-39Z',skin,'none')+
    path('M-6-39Q-14-52-4-56Q7-61 12-51L4-49L0-44L-2-45L-2-39Z',ink,'none')+
    (worker?path('M-10-49Q-9-61 1-60Q11-59 11-50L16-47L-9-46Z',water,teal)+line('M-9-11L11-8','#c0f1df',4):'');
  const arms=group(line('M-9-26L-8-9L9-6',jacket,7)+line('M10-6l5-1',skin,5)+line('M10-26L13-16L23-19',jacket,6)+line('M23-19l4-1',skin,4),'','reach');
  return group(legs+body+arms,'translate('+x+' '+y+') scale('+(flip?-s:s)+' '+s+')');
}
export function page(kind:'quote'|'order'|'invoice'|'credit'|'paid'|'data'|'open') {
  const cash=kind==='paid'||kind==='credit';
  const stroke=cash?green:blue;
  const sum=['invoice','paid','credit','open'].includes(kind);
  const rows=[38,50,62,74].map((y,i)=>line('M12 '+y+'h'+(i%2?34:43),'#7aabbf',3)+line('M64 '+y+'h11',stroke,3)).join('');
  const marks=path('M0 0H88V108H0Z',paper,stroke,1.2,.92)+
    line('M12 14H47',stroke,6)+line('M12 24H36','#7aaabd',2)+
    group(rows+line('M12 83H76',stroke,.9)+line('M51 94H76',stroke,5),'','print')+
    (sum?line('M76 11C61 2 58 26 75 20M61 13H71M61 17H70',stroke,2.1):'')+
    (kind==='credit'?line('M48 13h8',green,3):'');
  return plane(marks,109,26);
}
export const note=plane(path('M0 0H91V50H0Z',leaf,green,1.2)+line('M6 6H85V44H6Z',green)+
  oval(45,25,15,15,'#dafbef',green)+line('M51 18C38 11 35 38 51 31M35 23H47M35 27H46',green,2)+
  oval(16,25,5,5,green)+oval(74,25,5,5,green),86,47);
export const van=block(71,23,81,50,53,glass,blue)+
  path('M28 105l70 40v-10l-70-40Z',water,teal)+
  path('M98 145V104L141 79L160 90L179 120V139L136 163Z',water,teal)+
  path('M98 104l43-25 19 11-43 25Z',paper,teal)+
  path('M104 111l11 6 14 23-25-14Z','#7ba8bc',ink)+
  path('M119 116l41-24 16 26-41 23Z','#bbe0ed',ink)+
  line('M142 145l31-18m-30 23 30-17',teal,2)+
  [51,115].map((x,i)=>place(oval(0,0,10,13,ink)+oval(0,0,5,7,glass)+line('M0-5V5M-4 0H4',ink),x,i?151:115,1,'wheel')).join('')+
  place(parcel(0,0,1),61,69,.62);
export const rack=[0,32,64].map(y=>block(67,14+y,68,34,4,glass,teal)).join('')+
  line('M38 31v82M97 65v82M126 48v82M67 14v82',teal,2.4)+
  parcel(65,29,.81)+parcel(94,46,.81)+parcel(65,62,.81)+group(parcel(94,78,.81),'','pick');
export function desk(role:'sales'|'finance'|'buyer') {
  return person(48,85,1.05,role)+line('M81 91v32m67-22v30m-37-15v32',ink,3)+
    block(111,62,58,47,5,glass,blue)+block(117,73,25,16,2,water,teal)+
    path('M105 55l43 24-4 32-43-24Z',glass,blue)+line('M112 68l24 14m-25-8 17 10',blue,2)+
    (role==='finance'?place(note,62,64,.55):place(page('quote'),78,77,.43));
}
export const bank = block(112,66,79,79,7,leaf,green)+
  [0,20,40,60].map(x=>block(51+x,66+x*.57,8,8,44,leaf,green)).join('')+
  block(109,26,78,78,6,leaf,green)+path('M42 65l33-24 34 63Z',paper,green)+
  path('M75 41l65-37 34 62-65 38Z',leaf,green)+oval(75,68,6,9,green)+place(note,92,86,.54,'settle');
export const tick=line('M129 100l13 9 29-34',green,5);
export const sales = {
  customer:person(65,87,1.05,'sales')+person(141,90,1.05,'buyer',true)+place(page('quote'),69,44,.36),
  quote:desk('sales')+place(page('quote'),102,-3,.52,'print'),
  order:place(page('order'),0,20)+page('order')+parcel(148,78,.95),
  signal:place(rack,1,-1,.91)+person(142,95,.94,'warehouse',true)+block(139,121,32,29,4,water,teal),
  truck:place(van,0,-6),
  invoice:place(page('data'),0,14)+page('invoice'),
  combined:place(page('invoice'),74,-1,.63)+place(van,-5,13,.86),
  bank,
  paid:desk('finance')+group(tick,'','settle'),
};

export function hall() {
  const walls=block(95,29,91,84,66,glass,teal);
  const roof=path('M22 71L61 48L140 3L174 74L100 117Z',water,teal)+
    path('M22 71L61 48L100 117Z',paper,teal)+
    line('M80 37l39 69M98 27l39 69M116 17l39 69',teal,.8);
  const gate=plane(path('M0 0H43V37H0Z','#71abaa',teal)+
    [6,12,18].map(y=>line('M0 '+y+'h43',paper)).join(''),40,94,'front');
  return place(walls+roof+gate+parcel(121,118,.77),10,-2,.92);
}
export const pallet=block(103,82,72,65,6,water,teal)+
  [0,20,40].map(x=>line('M'+(55+x)+' '+(121+x*.57)+'v7',teal,5)).join('')+
  parcel(103,54,1)+parcel(75,70,1)+parcel(105,87,1)+parcel(104,27,1);
export const machine=block(105,79,80,74,8,glass,teal)+block(84,71,29,28,21,water,teal)+
  group(line('M83 85L57 43L105 19L145 60',ink,18)+line('M83 85L57 43L105 19L145 60','#92dcd6',15)+
    [[83,85],[57,43],[105,19],[145,60]].map(([x,y])=>oval(x!,y!,10,10,paper,teal)+oval(x!,y!,4,4,blue)).join('')+
    line('M145 70v12l-15 7v11m15-18 15 7v11',ink,3),'','arm')+
    group(parcel(145,90,.72),'','lift');
export const office=block(104,11,62,54,91,glass,blue)+
  [0,1,2,3].map(i=>line('M62 '+(55+i*18)+'l48 28 40-23',blue,6)).join('')+
  block(67,68,35,34,52,water,teal)+line('M48 99l22 12m-22-1 22 12',teal,6);
export const display=block(105,93,42,38,5,glass,blue)+line('M106 115V84',ink,7)+
  plane(path('M0 0h138v80H0Z',glass,blue)+path('M6 6h126v68H6Z',paper,blue,.6),44,6,'front');
export const chart=display+plane(group([14,28,24,44,55].map((h,i)=>
  path('M'+(16+i*22)+' 68v-'+h+'h12v'+h+'Z',i===4?leaf:water,teal)).join(''),'','print'),44,6,'front');
export const lens=oval(119,96,23,26,'#d7faff95',ink)+line('M136 114l22 24',ink,6);
export const ledger=place(page('data'),0,22)+place(page('data'),0,10)+page('data');
export const archive=block(112,38,75,80,38,glass,blue)+block(112,21,75,80,8,water,teal)+
  line('M60 91l31 18',paper,10)+line('M63 92l25 15',ink,2);
export const network=line('M47 109L98 76L152 109M98 76V36',blue,2)+
  block(98,13,39,39,32,glass,blue)+block(47,87,36,36,28,water,teal)+block(152,87,36,36,28,leaf,green);
export const calendar=place(page('order'),0,17)+page('order')+
  line('M64 54l65 37M50 62l65 37M76 58l-35 21m57-9L63 91m57-9L85 103',blue,1.3);
export const payment=place(note,0,23)+place(note,0,12)+group(note,'','settle');
