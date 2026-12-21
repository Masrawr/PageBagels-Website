/* Owner authorized the readable attachment prices on 2026-12-21.
 * Do not infer cropped prices or prices absent from the retained source material.
 */
const base={
 'special-sandwiches-reuben':999,'special-sandwiches-blazer':999,'special-sandwiches-americano':1199,
 'special-sandwiches-cuban':1099,'special-sandwiches-tottenville':1099,'special-sandwiches-page-special':1199,
 'special-sandwiches-chop-cheese':999,'special-sandwiches-mustang':1199,'special-sandwiches-chicken-parm':999,
 'special-sandwiches-peter-lugar':999,'special-sandwiches-cheesestake':999,'special-sandwiches-10307':1099,
 'special-sandwiches-buffalo-bill':999,'special-sandwiches-body-builder':1299,'special-sandwiches-hello-honey':1099,
 'special-sandwiches-yankees':1299,'special-sandwiches-italiano':1299,'special-sandwiches-siscilian':999,
 'special-sandwiches-hail-ceaser':1099,'special-sandwiches-don-carleone':999,'special-sandwiches-god-father':1299,
 'bagels-spreads-cream-cheese':399,'bagels-spreads-butter':299,'bagels-spreads-flavored-cream-cheese':399,
 'egg-sandwiches-eggs-cheese':499,'egg-sandwiches-eggs-meat':599,'egg-sandwiches-eggs-meat-cheese':699,
 'egg-sandwiches-two-egg':399,'omelets-7':999,'omelets-12':999,'omelets-16':999,'omelets-15':999,'omelets-13':799
};
function apply(tables){
 const choiceUpdates=[];
 for(const p of tables.products)if(base[p.id]!==undefined)p.base_price_cents=base[p.id];
 for(const c of tables.option_choices){
  const assignment=tables.product_option_groups.find(g=>g.group_id===c.group_id);
  const p=tables.products.find(p=>p.id===assignment?.product_id),g=tables.option_groups.find(g=>g.id===c.group_id);
  let price;
  if(p?.source_id==='photo-6'&&g.kind==='bread')price={Bagel:0,Roll:0,Wrap:100,Hero:300,Croissant:200}[c.name];
  if(p?.source_id==='photo-6'&&g.kind==='side')price=150;
  if(p?.id==='egg-sandwiches-two-egg'&&g.kind==='bread')price={Bagel:0,Roll:0,Croissant:200}[c.name];
  if(p?.id==='pancakes-three-piece'&&g.kind==='topping')price=100;
  // Named alternatives are included in the printed sandwich price. Unspecified extra dressings stay pending.
  if(p?.source_id==='photo-5'&&assignment.min_selections>0&&g.kind!=='bread')price=0;
  if(p?.id==='breakfast-platters-stuffed-french-toast-two-piece'&&g.kind==='filling')price=0;
  if(price!==undefined){c.additional_price_cents=price;choiceUpdates.push(c);}
 }
 const resolved=[];
 for(const i of tables.import_issues){
  if(/^Photo lists a roll at/.test(i.note)||/^Photo 6 lists \$\d+\.\d+; confirm the current base price before entering it\.$/.test(i.note)||i.note==='Photo 6 lists +$1 for chocolate chips or blueberries; confirm the current topping charge.'){
   i.resolved=true;i.resolution='Owner confirmed photo prices on 2026-12-21. Readable price applied; no cropped value inferred.';resolved.push(i);
  }
 }
 return {choiceUpdates,resolved};
}
module.exports={base,apply};
