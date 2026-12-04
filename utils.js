window.V=window.V||{};window.V.utils="a10";
// دوال مساعدة: التنسيق، الحماية من XSS، وزر الوضع الليلي
var $=function(i){return document.getElementById(i)};
var n=function(v){return Number(v||0).toLocaleString("ar-SA")};
var R=function(v){return n(Math.round(v))+" ريال"};
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
$("tg").onclick=function(){var d=document.documentElement,t=d.getAttribute("data-theme")==="dark"?"light":"dark";d.setAttribute("data-theme",t);try{localStorage.setItem("aqm_theme",t)}catch(e){}};
