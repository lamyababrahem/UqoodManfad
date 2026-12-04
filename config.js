window.V=window.V||{};window.V.config="a10";
// إعدادات Supabase. المفتاح العام (publishable) فقط، ولا تضعي أي مفتاح سري هنا أبدًا
var SB_URL="https://ytdspvcycuhxwrypnrck.supabase.co",SB_KEY="sb_publishable_hoJzrByaEuw_E2jdvkRJYg_k5XksyHO";
var sb=null,me=null,role="user",real=false;
try{sb=supabase.createClient(SB_URL,SB_KEY)}catch(e){}
