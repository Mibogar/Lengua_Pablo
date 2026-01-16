"use strict";

/* Seguridad: si algo falla, lo veremos en consola */
window.addEventListener("error", e => console.log("JS ERROR:", e));
window.addEventListener("unhandledrejection", e => console.log("PROMISE ERROR:", e));

document.addEventListener("DOMContentLoaded", init);

const state = {
  view: "home",
  score: { ok: 0, ko: 0 },

  bv: { items: [], i: 0, locked: false },
  rec: { items: [], i: 0, locked: false }
};

function $(sel){ return document.querySelector(sel); }
function $all(sel){ return Array.from(document.querySelectorAll(sel)); }

/* ---------- INIT ---------- */

function init(){
  bindNavigation();
  bindScore();
  bindBV();
  bindRecursos();

  loadAllData().then(() => {
    loadScore();
    renderScore();
    go("home");
  });
}

/* ---------- NAVEGACIÓN ---------- */

function bindNavigation(){
  $all("[data-go]").forEach(btn => {
    btn.addEventListener("click", () => go(btn.dataset.go));
  });
}

function go(viewId){
  state.view = viewId;
  $all(".view").forEach(v => v.classList.remove("active"));
  const el = document.getElementById(viewId);
  if(el) el.classList.add("active");

  if(viewId === "bv") renderBV();
  if(viewId === "recursos") renderRecursos();
}

/* ---------- MARCADOR ---------- */

function bindScore(){
  $("#resetScore").addEventListener("click", () => {
    state.score = { ok: 0, ko: 0 };
    saveScore();
    renderScore();
  });
}

function renderScore(){
  $("#scoreOk").textContent = state.score.ok;
  $("#scoreKo").textContent = state.score.ko;
}

function saveScore(){
  localStorage.setItem("lp_score", JSON.stringify(state.score));
}

function loadScore(){
  const raw = localStorage.getItem("lp_score");
  if(!raw) return;
  try{
    const s = JSON.parse(raw);
    if(typeof s.ok === "number" && typeof s.ko === "number"){
      state.score = s;
    }
  }catch{}
}

function scoreOk(el){
  state.score.ok++;
  saveScore();
  renderScore();
  setFeedback(el, "✅ ¡Bien!", true);
}

function scoreKo(el, msg){
  state.score.ko++;
  saveScore();
  renderScore();
  setFeedback(el, `❌ ${msg}`, false);
}

function setFeedback(el, text, ok){
  el.classList.remove("ok","ko");
  el.textContent = text || "";
  if(text) el.classList.add(ok ? "ok" : "ko");
}

/* ---------- CARGA DE DATOS ---------- */

async function loadAllData(){
  const [bv, recursos] = await Promise.all([
    fetchJson("./data/bv.json"),
    fetchJson("./data/recursos.json")
  ]);

  state.bv.items = Array.isArray(bv) ? bv : [];
  state.rec.items = Array.isArray(recursos) ? recursos : [];
}

async function fetchJson(path){
  const res = await fetch(path, { cache: "no-store" });
  if(!res.ok) throw new Error(`No se puede cargar ${path}`);
  return res.json();
}

/* ---------- BV ---------- */

function bindBV(){
  $("#btnB").addEventListener("click", () => answerBV("b"));
  $("#btnV").addEventListener("click", () => answerBV("v"));
  $("#bvNext").addEventListener("click", nextBV);
}

function currentBV(){
  return state.bv.items[state.bv.i % state.bv.items.length];
}

function renderBV(){
  state.bv.locked = false;
  setFeedback($("#bvFeedback"), "", true);

  const item = currentBV();
  if(!item){
    $("#bvPrompt").textContent = "No hay datos en bv.json";
    return;
  }
  $("#bvPrompt").innerHTML = `Completa: <strong>${item.pattern}</strong>`;
}

function answerBV(letter){
  if(state.bv.locked) return;
  const item = currentBV();
  state.bv.locked = true;

  if(letter === item.missing){
    scoreOk($("#bvFeedback"));
  }else{
    scoreKo($("#bvFeedback"), `Era "${item.missing}" (${item.word})`);
  }
}

function nextBV(){
  state.bv.i++;
  renderBV();
}

/* ---------- RECURSOS (TEST) ---------- */

function bindRecursos(){
  $("#recNext").addEventListener("click", nextRecurso);
}

function currentRecurso(){
  return state.rec.items[state.rec.i % state.rec.items.length];
}

function renderRecursos(){
  state.rec.locked = false;
  setFeedback($("#recFeedback"), "", true);

  const item = currentRecurso();
  if(!item){
    $("#recText").textContent = "No hay datos en recursos.json";
    return;
  }

  $("#recText").textContent = item.text;
  const box = $("#recOptions");
  box.innerHTML = "";

  item.options.forEach(opt => {
    const btn = document.createElement("button");
    btn.className = "choice";
    btn.textContent = opt;
    btn.addEventListener("click", () => answerRecurso(opt));
    box.appendChild(btn);
  });
}

function answerRecurso(opt){
  if(state.rec.locked) return;
  const item = currentRecurso();
  state.rec.locked = true;

  if(opt === item.answer){
    scoreOk($("#recFeedback"));
  }else{
    scoreKo($("#recFeedback"), `Correcto: ${item.answer}`);
  }
}

function nextRecurso(){
  state.rec.i++;
  renderRecursos();
}
