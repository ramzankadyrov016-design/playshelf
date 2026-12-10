// PlayShelf: личная коллекция игр. Auth + Firestore CRUD + статусы, поиск, фильтр, статистика
import { auth, db, ADMIN_EMAIL } from "./firebase.js";
import { onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, updateProfile }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { collection, addDoc, updateDoc, deleteDoc, doc, setDoc, onSnapshot, query, where, serverTimestamp }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const PLATFORMS = ["ПК", "PlayStation", "Xbox", "Nintendo Switch", "Мобильные", "Другое"];
const STATUSES = { playing: "Играю", done: "Прошёл", wish: "Хочу пройти" };
const $ = (s) => document.querySelector(s);
let user = null, entries = [], unsub = null, registerMode = false, editId = null;

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
function toast(m) { const t = $("#toast"); t.textContent = m; t.classList.add("show"); setTimeout(() => t.classList.remove("show"), 2500); }

// ---------- отрисовка ----------
function cardHtml(e) {
  const opts = Object.entries(STATUSES).map(([k, v]) => `<option value="${k}" ${k === e.status ? "selected" : ""}>${v}</option>`).join("");
  return `<article class="card" data-id="${e.id}"><h3>${esc(e.title)}</h3>
    <div class="meta">${esc(e.platform)} · ${e.hours || 0} ч${e.score ? " · оценка " + e.score + "/10" : ""}</div>
    ${e.note ? `<p class="note">${esc(e.note)}</p>` : ""}
    <div class="actions"><select data-act="status" aria-label="Статус игры">${opts}</select>
    <button class="btn btn-ghost btn-sm" data-act="edit">Изменить</button>
    <button class="btn btn-danger btn-sm" data-act="del">Удалить</button></div></article>`;
}

function render() {
  const q = $("#search").value.trim().toLowerCase(), pf = $("#platformFilter").value;
  const list = entries.filter((e) => e.title.toLowerCase().includes(q) && (!pf || e.platform === pf))
    .sort((a, b) => a.title.localeCompare(b.title, "ru"));
  for (const s of Object.keys(STATUSES)) {
    const part = list.filter((e) => e.status === s);
    $("#col-" + s).innerHTML = part.map(cardHtml).join("") || `<p class="empty">Пусто</p>`;
    $("#n-" + s).textContent = `(${part.length})`;
  }
  const count = (s) => entries.filter((e) => e.status === s).length;
  const hours = entries.reduce((sum, e) => sum + (Number(e.hours) || 0), 0);
  $("#stats").innerHTML = `<span><b>${entries.length}</b>всего игр</span><span><b>${count("done")}</b>пройдено</span><span><b>${hours}</b>часов сыграно</span>`;
}

// ---------- CRUD ----------
function openForm(e = null) {
  editId = e?.id || null;
  $("#formTitle").textContent = e ? "Редактирование игры" : "Новая игра";
  $("#fTitle").value = e?.title || ""; $("#fPlatform").value = e?.platform || PLATFORMS[0];
  $("#fStatus").value = e?.status || "wish"; $("#fHours").value = e?.hours ?? 0;
  $("#fScore").value = e?.score ?? 0; $("#fNote").value = e?.note || ""; $("#formError").textContent = "";
  $("#formDialog").showModal();
}

$("#entryForm").addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const data = { title: $("#fTitle").value.trim(), platform: $("#fPlatform").value, status: $("#fStatus").value,
    hours: Number($("#fHours").value) || 0, score: Number($("#fScore").value) || 0, note: $("#fNote").value.trim() };
  try {
    if (editId) await updateDoc(doc(db, "entries", editId), data);                         // Update
    else await addDoc(collection(db, "entries"), { ...data, ownerId: user.uid,              // Create
      ownerName: user.displayName || user.email, createdAt: serverTimestamp() });
    $("#formDialog").close(); toast("Сохранено");
  } catch (err) { $("#formError").textContent = "Не удалось сохранить: " + err.message; }
});

async function onAction(ev) {
  const el = ev.target.closest("[data-act]"); if (!el) return;
  if (el.tagName === "SELECT" && ev.type === "click") return; // у списка ждём change
  const e = entries.find((x) => x.id === el.closest(".card").dataset.id);
  try {
    if (el.dataset.act === "status") { await updateDoc(doc(db, "entries", e.id), { status: el.value }); toast("Статус: " + STATUSES[el.value]); }
    else if (el.dataset.act === "edit") openForm(e);
    else if (el.dataset.act === "del" && confirm(`Удалить «${e.title}»?`)) { await deleteDoc(doc(db, "entries", e.id)); toast("Удалено"); } // Delete
  } catch (err) { toast("Ошибка: " + err.message); }
}
document.querySelector(".board").addEventListener("click", onAction);
document.querySelector(".board").addEventListener("change", onAction);

// ---------- авторизация ----------
function setMode(reg) {
  registerMode = reg; $("#authTitle").textContent = reg ? "Регистрация" : "Вход";
  $("#authSubmit").textContent = reg ? "Зарегистрироваться" : "Войти";
  $("#authSwitch").textContent = reg ? "У меня есть аккаунт" : "Создать аккаунт";
  $("#authName").hidden = !reg; $("#authName").required = reg; $("#authError").textContent = "";
}
const AUTH_ERR = { "auth/invalid-credential": "Неверный e-mail или пароль", "auth/email-already-in-use": "Этот e-mail уже зарегистрирован", "auth/weak-password": "Пароль слишком простой" };

$("#authForm").addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const email = $("#authEmail").value, pass = $("#authPass").value, name = $("#authName").value.trim();
  try {
    if (registerMode) {
      const { user: u } = await createUserWithEmailAndPassword(auth, email, pass);
      await updateProfile(u, { displayName: name });
      await setDoc(doc(db, "users", u.uid), { email, displayName: name, createdAt: serverTimestamp() });
    } else await signInWithEmailAndPassword(auth, email, pass);
    $("#authDialog").close(); $("#authForm").reset();
  } catch (err) { $("#authError").textContent = AUTH_ERR[err.code] || err.message; }
});

// Состояние входа: показываем коллекцию только вошедшему и подписываемся на ЕГО записи
onAuthStateChanged(auth, (u) => {
  user = u; if (unsub) { unsub(); unsub = null; }
  $("#loginBtn").hidden = !!u; $("#logoutBtn").hidden = !u; $("#app").hidden = !u;
  $("#adminLink").hidden = !(u && u.email === ADMIN_EMAIL);
  $("#userName").textContent = u ? u.displayName || u.email : "";
  $("#heroText").hidden = !!u;
  if (!u) { entries = []; return; }
  unsub = onSnapshot(query(collection(db, "entries"), where("ownerId", "==", u.uid)),
    (snap) => { entries = snap.docs.map((d) => ({ id: d.id, ...d.data() })); render(); },
    (err) => toast("Не удалось загрузить данные: " + err.message));
});

// ---------- события интерфейса ----------
$("#fPlatform").innerHTML = PLATFORMS.map((p) => `<option>${p}</option>`).join("");
$("#platformFilter").innerHTML = `<option value="">Все платформы</option>` + PLATFORMS.map((p) => `<option>${p}</option>`).join("");
["#search", "#platformFilter"].forEach((s) => $(s).addEventListener("input", render));
$("#addBtn").addEventListener("click", () => openForm());
$("#loginBtn").addEventListener("click", () => { setMode(false); $("#authDialog").showModal(); });
$("#authSwitch").addEventListener("click", () => setMode(!registerMode));
$("#logoutBtn").addEventListener("click", () => signOut(auth));
document.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", () => b.closest("dialog").close()));
