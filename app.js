const $ = (id) => document.getElementById(id);
const STORE = "ktt-connect-v1";
let data = loadData();
let deferredInstall = null;

function loadData(){
  try { return JSON.parse(localStorage.getItem(STORE)) || {contacts:[],messages:[]}; }
  catch { return {contacts:[],messages:[]}; }
}
function persist(){ localStorage.setItem(STORE, JSON.stringify(data)); }
function escapeHtml(value=""){return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function dateLabel(iso){return new Intl.DateTimeFormat("fr-FR",{dateStyle:"medium",timeStyle:"short"}).format(new Date(iso));}
function showStatus(message){$("composeStatus").textContent=message;}
function currentMessage(){return {id:crypto.randomUUID?crypto.randomUUID():String(Date.now()),category:$("category").value,title:$("messageTitle").value.trim(),body:$("message").value.trim(),recipientId:$("recipient").value,createdAt:new Date().toISOString()};}
function refreshRecipients(){
  const select=$("recipient"), selected=select.value;
  select.innerHTML='<option value="">Choisir une destination…</option>'+data.contacts.map(c=>`<option value="${c.id}">${escapeHtml(c.name)} — ${escapeHtml(c.type)}</option>`).join("");
  if(data.contacts.some(c=>c.id===selected)) select.value=selected;
}
function renderContacts(){
  const root=$("contactList");
  if(!data.contacts.length){root.innerHTML='<div class="empty">Ton répertoire est encore vide.<br>Ajoute ta première destination ci-dessus.</div>';return;}
  root.innerHTML=data.contacts.map(c=>`<article class="item"><div class="item-top"><div><strong>${escapeHtml(c.name)}</strong><div class="meta">${escapeHtml(c.type)}${c.phone?" · "+escapeHtml(c.phone):""}</div></div><button class="small-btn danger" data-delete-contact="${c.id}">Supprimer</button></div></article>`).join("");
}
function renderHistory(){
  const root=$("historyList");
  if(!data.messages.length){root.innerHTML='<div class="empty">Aucun message enregistré pour le moment.</div>';return;}
  root.innerHTML=[...data.messages].sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).map(m=>{
    const contact=data.contacts.find(c=>c.id===m.recipientId);
    return `<article class="item"><div class="item-top"><div><strong>${escapeHtml(m.title||m.category)}</strong><div class="meta">${escapeHtml(m.category)} · ${dateLabel(m.createdAt)}${contact?" · "+escapeHtml(contact.name):""}</div></div></div><p>${escapeHtml(m.body).replace(/\n/g,"<br>").slice(0,280)}${m.body.length>280?"…":""}</p><div class="item-actions"><button class="small-btn" data-reuse="${m.id}">Réutiliser</button><button class="small-btn" data-copy="${m.id}">Copier</button><button class="small-btn danger" data-delete-message="${m.id}">Supprimer</button></div></article>`;
  }).join("");
}
function refresh(){persist();refreshRecipients();renderContacts();renderHistory();}
document.querySelectorAll(".tab").forEach(btn=>btn.addEventListener("click",()=>{
  document.querySelectorAll(".tab").forEach(x=>x.classList.toggle("active",x===btn));
  document.querySelectorAll(".panel").forEach(x=>x.classList.toggle("active",x.id===btn.dataset.tab));
}));
$("message").addEventListener("input",()=>{$("charCount").textContent=$("message").value.length+" caractère(s)";});
$("saveBtn").addEventListener("click",()=>{
  const m=currentMessage(); if(!m.body){showStatus("Écris un message avant de l'enregistrer.");return;}
  data.messages.push(m);refresh();showStatus("Message enregistré dans ton historique.");
});
$("clearBtn").addEventListener("click",()=>{$("message").value="";$("messageTitle").value="";$("charCount").textContent="0 caractère";showStatus("");});
$("shareBtn").addEventListener("click",()=>{
  const body=$("message").value.trim(); if(!body){showStatus("Écris un message avant d'ouvrir WhatsApp.");return;}
  const id=$("recipient").value, contact=data.contacts.find(c=>c.id===id);
  const text=encodeURIComponent(body);
  let url;
  if(contact && contact.type==="Contact individuel" && contact.phone){
    url=`https://wa.me/${contact.phone.replace(/\D/g,"")}?text=${text}`;
  } else {
    url=`https://wa.me/?text=${text}`;
  }
  window.open(url,"_blank","noopener");
  showStatus(contact && contact.type !== "Contact individuel"
    ? "WhatsApp va s'ouvrir avec le message prêt. Sélectionne le groupe ou la liste souhaitée, puis confirme toi-même l'envoi."
    : "WhatsApp va s'ouvrir. Vérifie le destinataire et appuie toi-même sur Envoyer.");
});
$("pickContactsBtn").addEventListener("click", async () => {
  const status = $("contactPickerStatus");
  if (!navigator.contacts || typeof navigator.contacts.select !== "function") {
    status.textContent = "La sélection native n'est pas disponible ici. Ouvre KTT Connect dans Chrome sur Android ou ajoute le contact manuellement.";
    return;
  }
  try {
    const available = typeof navigator.contacts.getProperties === "function" ? await navigator.contacts.getProperties() : ["name", "tel"];
    const requested = ["name", "tel"].filter(p => available.includes(p));
    if (requested.length !== 2) { status.textContent = "Ce navigateur ne fournit pas le nom et le numéro de téléphone."; return; }
    status.textContent = "Sélectionne les contacts à partager avec KTT Connect…";
    const selected = await navigator.contacts.select(requested, {multiple:true});
    let added=0, skipped=0;
    for (const item of selected) {
      const name = Array.isArray(item.name) ? item.name[0] : item.name;
      const tel = Array.isArray(item.tel) ? item.tel[0] : "";
      const phone = String(tel || "").replace(/\D/g, "");
      if (!name || !phone || data.contacts.some(c => c.phone && c.phone.replace(/\D/g, "") === phone)) { skipped++; continue; }
      data.contacts.push({id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now())+Math.random(), name:String(name).trim(), type:"Contact individuel", phone});
      added++;
    }
    refresh();
    status.textContent = added ? `${added} contact(s) ajouté(s). ${skipped ? skipped+" ignoré(s) (doublon ou numéro absent)." : ""}` : "Aucun nouveau contact ajouté. Vérifie les numéros des contacts choisis.";
  } catch (err) {
    status.textContent = err && err.name === "AbortError" ? "Sélection annulée." : "Import impossible. Réessaie depuis Chrome sur Android.";
  }
});


function updateDestinationTypeFields(){
  const individual = $("contactType").value === "Contact individuel";
  $("phoneFields").hidden = !individual;
  $("contactPhone").disabled = !individual;
  $("destinationTypeHelp").textContent = individual
    ? "Le numéro est facultatif. Avec un numéro, KTT Connect pourra ouvrir directement cette conversation WhatsApp."
    : "Aucun numéro n'est nécessaire. Tu choisiras le groupe ou la liste directement dans WhatsApp au moment du partage.";
}
$("contactType").addEventListener("change", updateDestinationTypeFields);
updateDestinationTypeFields();

$("contactForm").addEventListener("submit",e=>{
  e.preventDefault();
  const name=$("contactName").value.trim();if(!name)return;
  const type=$("contactType").value;
  const phone=type==="Contact individuel"?$("contactPhone").value.replace(/[^\d]/g,""):"";
  data.contacts.push({id:crypto.randomUUID?crypto.randomUUID():String(Date.now()),name,type,phone});
  $("contactForm").reset();updateDestinationTypeFields();refresh();
});
$("contactList").addEventListener("click",e=>{
  const id=e.target.dataset.deleteContact;if(!id)return;
  if(confirm("Supprimer cette destination du répertoire ?")){data.contacts=data.contacts.filter(c=>c.id!==id);refresh();}
});
$("historyList").addEventListener("click",async e=>{
  const reuse=e.target.dataset.reuse, copy=e.target.dataset.copy, del=e.target.dataset.deleteMessage;
  if(reuse){const m=data.messages.find(x=>x.id===reuse);if(m){$("category").value=m.category;$("messageTitle").value=m.title;$("message").value=m.body;$("recipient").value=m.recipientId||"";$("charCount").textContent=m.body.length+" caractère(s)";document.querySelector('[data-tab="compose"]').click();}}
  if(copy){const m=data.messages.find(x=>x.id===copy);if(m){await navigator.clipboard.writeText(m.body);alert("Message copié.");}}
  if(del && confirm("Supprimer ce message de l'historique ?")){data.messages=data.messages.filter(x=>x.id!==del);refresh();}
});
$("exportBtn").addEventListener("click",()=>{
  const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"});
  const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="ktt-connect-sauvegarde.json";a.click();URL.revokeObjectURL(a.href);
});
$("importBtn").addEventListener("click",()=>$("importFile").click());
$("importFile").addEventListener("change",async e=>{
  const file=e.target.files[0];if(!file)return;
  try{const incoming=JSON.parse(await file.text());if(!Array.isArray(incoming.contacts)||!Array.isArray(incoming.messages))throw Error("Format invalide");
    if(confirm("Importer cette sauvegarde et remplacer les données actuellement enregistrées ?")){data=incoming;refresh();alert("Sauvegarde importée.");}
  }catch{alert("Impossible de lire cette sauvegarde.");}e.target.value="";
});
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferredInstall=e;$("installBtn").hidden=false;});
$("installBtn").addEventListener("click",async()=>{if(!deferredInstall)return;deferredInstall.prompt();await deferredInstall.userChoice;deferredInstall=null;$("installBtn").hidden=true;});
if("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("./sw.js").catch(()=>{});
refresh();
