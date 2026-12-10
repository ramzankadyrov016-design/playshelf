// Админ-панель: видит записи всех пользователей, доступ только для ADMIN_EMAIL
import { auth, db, ADMIN_EMAIL } from "./firebase.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { collection, deleteDoc, doc, onSnapshot } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const NAMES = { playing: "Играю", done: "Прошёл", wish: "Хочу пройти" };
const toast = (m) => { const t = $("#toast"); t.textContent = m; t.classList.add("show"); setTimeout(() => t.classList.remove("show"), 2500); };
let list = [], unsub = null;

onAuthStateChanged(auth, (u) => {
  const ok = u && u.email === ADMIN_EMAIL; // проверка прав администратора
  $("#userName").textContent = u ? u.email : "";
  $("#panel").hidden = !ok; $("#denied").hidden = !!ok;
  if (unsub) unsub();
  if (ok) unsub = onSnapshot(collection(db, "entries"), (snap) => {
    list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    const owners = new Set(list.map((e) => e.ownerId)).size;
    $("#summary").textContent = `Записей: ${list.length}, пользователей с играми: ${owners}`;
    $("#rows").innerHTML = list.map((e) => `<tr data-id="${e.id}"><td>${esc(e.title)}</td><td>${esc(e.platform)}</td>
      <td>${NAMES[e.status] || ""}</td><td>${e.hours || 0}</td><td>${esc(e.ownerName)}</td>
      <td><button class="btn btn-danger btn-sm">Удалить</button></td></tr>`).join("");
  });
});

$("#rows").addEventListener("click", async (ev) => {
  const b = ev.target.closest("button"); if (!b) return;
  const e = list.find((x) => x.id === b.closest("tr").dataset.id);
  if (confirm(`Удалить «${e.title}» (${e.ownerName})?`)) {
    try { await deleteDoc(doc(db, "entries", e.id)); toast("Удалено"); } catch (err) { toast("Ошибка: " + err.message); }
  }
});
