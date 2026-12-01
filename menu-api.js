/* Supabase Auth + PostgREST. Admin tokens remain in memory, never localStorage.
 * Expired sessions require sign-in again. Every write is independently protected by RLS.
 */
(function (root) {
  'use strict';
  let token = null;
  const config = root.PageBagelsConfig || {};
  const configured = Boolean(config.url && config.publishableKey);
  function assertConfig() {
    if (!configured) throw new Error('Supabase is not configured. Follow docs/SUPABASE-SETUP.md.');
    const url = new URL(config.url);
    if (url.protocol !== 'https:' && !['localhost','127.0.0.1'].includes(url.hostname)) throw new Error('Supabase requires HTTPS.');
    if (!config.publishableKey.startsWith('sb_publishable_')) throw new Error('Use a Supabase publishable key, never a secret or service-role key.');
  }
  async function request(path, {method='GET',body,auth=true}={}) {
    assertConfig();
    const headers = {apikey:config.publishableKey,'Content-Type':'application/json'};
    if(auth && token) headers.Authorization=`Bearer ${token}`;
    const response=await fetch(`${config.url.replace(/\/$/,'')}${path}`,{method,headers,body:body===undefined?undefined:JSON.stringify(body),cache:'no-store'});
    const raw=await response.text();
    const result=raw ? JSON.parse(raw) : null;
    if(!response.ok) {
      if(response.status===401) {
        token=null;
        root.dispatchEvent(new Event('menu-session-expired'));
      }
      throw new Error(result?.message||result?.msg||result?.error_description||'Request failed.');
    }
    return result;
  }
  async function signIn(email,password) {
    token=null;
    const session=await request('/auth/v1/token?grant_type=password',{method:'POST',body:{email,password},auth:false});
    token=session.access_token;
    try {
      if(!await rpc('menu_admin_access',{})) throw new Error('This account is not an authorized menu administrator.');
    } catch(error) { await signOut(); throw error; }
  }
  async function signOut() { try { if(token) await request('/auth/v1/logout',{method:'POST'}); } finally {token=null;} }
  const rpc=(name,body)=>request(`/rest/v1/rpc/${name}`,{method:'POST',body});
  const update=(table,id,patch)=>request(`/rest/v1/${table}?id=eq.${encodeURIComponent(id)}`,{method:'PATCH',body:patch});
  async function rows(table) {
    const result=[];
    // Paginate below Supabase's default 1,000-row response limit.
    for(let offset=0;;offset+=500) {
      const page=await request(`/rest/v1/${table}?select=*&order=${table==='product_ingredients'?'product_id,ingredient_id':table==='product_option_groups'?'product_id,group_id':'id'}&limit=500&offset=${offset}`);
      result.push(...page); if(page.length<500) return result;
    }
  }
  async function catalog(admin=false) {
    const names=['categories','products','ingredients','product_ingredients','option_groups','option_choices','product_option_groups','product_variants'];
    if(admin) names.push('menu_sources','import_issues');
    return Object.fromEntries(await Promise.all(names.map(async n=>[n,await rows(n)])));
  }
  root.MenuAPI={configured,signIn,signOut,rpc,update,catalog,rows};
})(window);
