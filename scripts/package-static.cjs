/* Explicit allowlist: do not deploy historical photos, draft JSON, SQL, or tests. */
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const files=['index.html','admin.html','styles.css','store-placeholder.svg','motion.js','script.js','ordering.js','customizer.js','admin.js','menu-api.js','menu-model.js','supabase-config.js','cart.js','owner-orders.js','order-confirmation.html','order-confirmation.js'];
fs.mkdirSync(path.join(root,'dist'),{recursive:true});
for(const file of fs.readdirSync(path.join(root,'dist'))) {
  if(!files.includes(file)) throw Error(`Unexpected dist entry ${file}; review and remove it before packaging.`);
}
for(const file of files) fs.copyFileSync(path.join(root,file),path.join(root,'dist',file));
console.log('Prepared static files in dist/. Nothing deployed. Draft data and source photos excluded.');
