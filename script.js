import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getFirestore, doc, setDoc, onSnapshot } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// Tu configuración de Firebase (Inyectada con éxito)
const firebaseConfig = {
  apiKey: "AIzaSyCUlxYNOh_npJZ-imwjm9hlqy2hI3sostI",
  authDomain: "liga-futbol-dd8b5.firebaseapp.com",
  projectId: "liga-futbol-dd8b5",
  storageBucket: "liga-futbol-dd8b5.firebasestorage.app",
  messagingSenderId: "58909227091",
  appId: "1:58909227091:web:5386f73292600082132ea6",
  measurementId: "G-C6ZBX5X7SL"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const ligaRef = doc(db, "torneo", "actual");

let soyAdmin = false;
let data = { players: [], teams: {}, live: { hScore: 0, aScore: 0, time: 0, events: [] } };

// --- SINCRONIZACIÓN EN TIEMPO REAL ---
onSnapshot(ligaRef, (doc) => {
    if (doc.exists()) {
        data = doc.data();
        render();
    }
});

async function save() {
    if (soyAdmin) await setDoc(ligaRef, data);
}

// --- FUNCIONES PARA EL HTML ---
window.showSection = (id) => {
    if ((id === 'match' || id === 'admin') && !soyAdmin) {
        const pass = prompt("Clave de Organizador:");
        if (pass === "2026") { soyAdmin = true; } 
        else { alert("Incorrecto"); return; }
    }
    document.querySelectorAll('.view').forEach(v => v.style.display = 'none');
    document.getElementById('sec-' + id).style.display = 'block';
    render();
};

window.addPlayer = async () => {
    const n = document.getElementById('new-player').value;
    const t = document.getElementById('new-team').value;
    if(n && t) {
        data.players.push({ name: n, team: t, goals: 0 });
        if (!data.teams[t]) data.teams[t] = { pj: 0, pts: 0 };
        await save();
        document.getElementById('new-player').value = "";
        alert("Jugador añadido");
    }
};

window.recordGoal = async () => {
    const pIdx = document.getElementById('player-select').value;
    if(pIdx === "") return;
    const p = data.players[pIdx];
    p.goals = (p.goals || 0) + 1;
    
    // Sumar al marcador
    const hName = document.getElementById('h-name').value;
    p.team === hName ? data.live.hScore++ : data.live.aScore++;
    
    await save();
};

window.finalizeMatch = async () => {
    if(!confirm("¿Cerrar partido y sumar puntos?")) return;
    const hN = document.getElementById('h-name').value;
    const aN = document.getElementById('a-name').value;
    
    if(!data.teams[hN]) data.teams[hN] = {pj:0, pts:0};
    if(!data.teams[aN]) data.teams[aN] = {pj:0, pts:0};
    
    data.teams[hN].pj++; data.teams[aN].pj++;
    if (data.live.hScore > data.live.aScore) data.teams[hN].pts += 3;
    else if (data.live.aScore > data.live.hScore) data.teams[aN].pts += 3;
    else { data.teams[hN].pts++; data.teams[aN].pts++; }
    
    data.live = { hScore: 0, aScore: 0, time: 0, events: [] };
    await save();
    window.showSection('tables');
};

function render() {
    document.getElementById('h-score').innerText = data.live.hScore;
    document.getElementById('a-score').innerText = data.live.aScore;
    
    document.getElementById('player-select').innerHTML = data.players
        .map((p, i) => `<option value="${i}">${p.name} (${p.team})</option>`).join('');

    document.querySelector('#pos-table tbody').innerHTML = Object.entries(data.teams)
        .sort((a,b) => b[1].pts - a[1].pts)
        .map(([n, s]) => `<tr><td>${n}</td><td>${s.pj}</td><td>${s.pts}</td></tr>`).join('');

    document.querySelector('#goal-table tbody').innerHTML = [...data.players]
        .sort((a,b) => (b.goals || 0) - (a.goals || 0))
        .map(p => `<tr><td>${p.name}</td><td>${p.goals || 0}</td></tr>`).join('');

    document.querySelectorAll('.admin-only').forEach(el => el.style.display = soyAdmin ? 'block' : 'none');
}