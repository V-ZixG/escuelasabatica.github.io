let fechaActual = ""; 
let listaClases = [];   
let datosSemanales = {};  
let mesCalendarioActual = new Date();
let todosSabados = [];

document.addEventListener('DOMContentLoaded', () => {
    initFirebase();
    poblarSabados();
    renderizarCalendario();
    cargarSistema();
});

function poblarSabados() {
    const año = new Date().getFullYear();
    todosSabados = [];
    let d = new Date(año, 0, 1);
    while (d.getDay() !== 6) { d.setDate(d.getDate() + 1); } 
    while (d.getFullYear() === año) {
        todosSabados.push(new Date(d));
        d.setDate(d.getDate() + 7); 
    }
    fechaActual = todosSabados[0].toISOString().split('T')[0];
    actualizarFechaSeleccionada();
}

function renderizarCalendario() {
    const año = mesCalendarioActual.getFullYear();
    const mes = mesCalendarioActual.getMonth();
    
    document.getElementById('calendar-month-year').innerText = 
        new Date(año, mes).toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
    
    const primerDia = new Date(año, mes, 1);
    const ultimoDia = new Date(año, mes + 1, 0);
    const fechaInicio = new Date(primerDia);
    fechaInicio.setDate(fechaInicio.getDate() - primerDia.getDay());
    
    const contenedorFechas = document.getElementById('calendar-dates');
    contenedorFechas.innerHTML = '';
    
    let bucleActual = new Date(fechaInicio);
    for (let i = 0; i < 42; i++) {
        const btn = document.createElement('button');
        btn.className = 'date-btn';
        const dia = bucleActual.getDate();
        btn.innerText = dia;
        
        if (bucleActual.getMonth() !== mes) {
            btn.classList.add('other-month');
        }
        
        const fechaISO = bucleActual.toISOString().split('T')[0];
        const esSabado = bucleActual.getDay() === 6;
        
        if (esSabado && bucleActual.getMonth() === mes) {
            btn.classList.add('saturday');
            btn.onclick = () => seleccionarFecha(fechaISO);
        } else if (bucleActual.getMonth() !== mes) {
            btn.classList.add('disabled');
        } else {
            btn.classList.add('disabled');
        }
        
        if (fechaISO === fechaActual) {
            btn.classList.add('selected');
        }
        
        contenedorFechas.appendChild(btn);
        bucleActual.setDate(bucleActual.getDate() + 1);
    }
}

function mesAnterior() {
    mesCalendarioActual.setMonth(mesCalendarioActual.getMonth() - 1);
    renderizarCalendario();
}

function proximoMes() {
    mesCalendarioActual.setMonth(mesCalendarioActual.getMonth() + 1);
    renderizarCalendario();
}

function seleccionarFecha(fechaISO) {
    fechaActual = fechaISO;
    actualizarFechaSeleccionada();
    renderizarCalendario();
    cambiarFecha();
    setTimeout(() => alternarCalendario(), 300);
}

function actualizarFechaSeleccionada() {
    const fecha = new Date(fechaActual + 'T00:00:00');
    const texto = fecha.toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' });
    document.getElementById('selected-date').innerText = texto.charAt(0).toUpperCase() + texto.slice(1);
}

function alternarCalendario() {
    const popup = document.getElementById('calendar-popup');
    popup.classList.toggle('show');
}

document.addEventListener('click', (e) => {
    const calendario = document.querySelector('.calendar-wrapper');
    if (calendario && !calendario.contains(e.target)) {
        document.getElementById('calendar-popup').classList.remove('show');
    }
});

function cambiarFecha() {
    const textoLindo = document.getElementById('selected-date').innerText;
    document.getElementById('lbl-current-date').innerText = `- ${textoLindo}`;
    renderizarTarjetas();
    actualizarGlobales();
    actualizarRankings();
}

function cargarSistema() {
    const clasesGuardadas = localStorage.getItem('escuelita_classes');
    if (clasesGuardadas) {
        listaClases = JSON.parse(clasesGuardadas);
    } else {
        listaClases = [
            { id: 'cls-1', name: 'Pequeños (3-6 años)', defaultMembers: 25 },
            { id: 'cls-2', name: 'Niños (7-11 años)', defaultMembers: 30 }
        ];
        guardarListaClases();
    }
    const datosGuardados = localStorage.getItem('escuelita_records');
    if (datosGuardados) datosSemanales = JSON.parse(datosGuardados);
    cambiarFecha(); 
}

function guardarListaClases() { 
    localStorage.setItem('escuelita_classes', JSON.stringify(listaClases));
    if (currentUser && typeof saveUserData === 'function') saveUserData(currentUser.uid);
}
function guardarRegistros() { 
    localStorage.setItem('escuelita_records', JSON.stringify(datosSemanales));
    if (currentUser && typeof saveUserData === 'function') saveUserData(currentUser.uid);
}

function agregarNuevaClase() {
    document.getElementById('modal-add-class').classList.add('show');
    document.querySelector('#modal-add-class .in-class-name').focus();
}

function cerrarModalAgregarClase() {
    document.getElementById('modal-add-class').classList.remove('show');
    document.querySelector('#modal-add-class .in-class-name').value = '';
    document.querySelector('#modal-add-class .in-class-members').value = '0';
}

function guardarNuevaClase() {
    const nombre = document.querySelector('#modal-add-class .in-class-name').value.trim();
    const miembrosDefault = document.querySelector('#modal-add-class .in-class-members').value;
    
    if (!nombre) {
        alert('Por favor ingresa un nombre para la clase');
        return;
    }
    
    const nuevoId = 'cls-' + Date.now();
    listaClases.push({ id: nuevoId, name: nombre, defaultMembers: parseInt(miembrosDefault) || 0 });
    guardarListaClases();
    renderizarTarjetas();
    actualizarGlobales();
    actualizarRankings();
    cerrarModalAgregarClase();
}

function renderizarTarjetas() {
    const contenedor = document.getElementById('classes-container');
    contenedor.innerHTML = ''; 
    listaClases.forEach(clase => {
        let datos = { members: clase.defaultMembers, att: 0, off: 0, offGoal: 0, std: 0, stdGoal: 0, ver: 0, verGoal: 0, smallGroup: false };
        if (datosSemanales[fechaActual] && datosSemanales[fechaActual][clase.id]) {
            datos = datosSemanales[fechaActual][clase.id];
        }
        contenedor.insertAdjacentHTML('beforeend', crearHTMLTarjeta(clase.id, clase.name, datos));
        recalcularVisualesTarjeta(clase.id, datos);
    });
}

function crearHTMLTarjeta(id, nombre, d) {
    const seleccionarSi = d.smallGroup ? 'selected' : '';
    const seleccionarNo = !d.smallGroup ? 'selected' : '';

    return `
    <div class="card class-card" id="${id}">
        <div class="class-header">
            <div class="header-title-area">
                <span class="sg-badge lbl-sg-badge"><i class="fa-solid fa-handshake"></i> GP: --</span>
                <h3>${nombre}</h3>
                <p><i class="fa-solid fa-user-group"></i> <span class="lbl-members">${d.members}</span> registrados</p>
            </div>
            <div class="header-buttons">
                <button class="btn-edit-card" onclick="alternarEdicion('${id}')" title="Editar datos"><i class="fa-solid fa-pen"></i></button>
                <button class="btn-fullscreen-card" onclick="abrirPantallaCompleta('${id}')" title="Ver en pantalla completa"><i class="fa-solid fa-expand"></i></button>
                <button class="btn-delete-card" onclick="eliminarClase('${id}')" title="Eliminar clase"><i class="fa-solid fa-trash"></i></button>
            </div>
        </div>
        <div class="class-body view-mode">
            <div class="metric-general">
                <div class="mg-title"><i class="fa-solid fa-arrow-trend-up"></i> Rendimiento General</div>
                <div class="mg-value"><span class="lbl-general">0%</span></div>
                <div class="progress-track"><div class="progress-fill bar-general" style="width: 0%"></div></div>
            </div>
            <div class="metrics-grid">
                <div class="metric-block metric-att">
                    <div class="metric-label"><i class="fa-solid fa-users"></i> Asistencia</div>
                    <div class="metric-main"><span class="lbl-att">${d.att}</span></div>
                    <div class="metric-secondary">de <span class="lbl-members-sub">${d.members}</span></div>
                    <div class="metric-percent pct-att">0%</div>
                    <div class="progress-track mini"><div class="progress-fill bar-att" style="width: 0%"></div></div>
                </div>
                <div class="metric-block metric-off">
                    <div class="metric-label"><i class="fa-solid fa-dollar-sign"></i> Ofrenda</div>
                    <div class="metric-main">$<span class="lbl-off">${d.off}</span></div>
                    <div class="metric-secondary">Meta: $<span class="lbl-off-goal-display">${d.offGoal}</span></div>
                    <div class="metric-percent pct-off">0%</div>
                    <div class="progress-track mini"><div class="progress-fill bar-off" style="width: 0%"></div></div>
                </div>
                <div class="metric-block metric-std">
                    <div class="metric-label"><i class="fa-solid fa-book-open"></i> Estudio Diario</div>
                    <div class="metric-main"><span class="lbl-std">${d.std}</span></div>
                    <div class="metric-secondary">Meta: ${d.stdGoal}</div>
                    <div class="metric-percent pct-std">0%</div>
                    <div class="progress-track mini"><div class="progress-fill bar-std" style="width: 0%"></div></div>
                </div>
                <div class="metric-block metric-ver">
                    <div class="metric-label"><i class="fa-solid fa-ribbon"></i> Versículos</div>
                    <div class="metric-main"><span class="lbl-ver">${d.ver}</span></div>
                    <div class="metric-secondary">Meta: ${d.verGoal}</div>
                    <div class="metric-percent pct-ver">0%</div>
                    <div class="progress-track mini"><div class="progress-fill bar-ver" style="width: 0%"></div></div>
                </div>
            </div>
        </div>
        <div class="class-body edit-form">
            <div class="edit-group" style="background: #f0f9ff; padding: 10px; border-radius: 6px; border: 1px solid #bae6fd;">
                <label style="color: #0369a1; font-weight: bold;"><i class="fa-solid fa-users-rectangle"></i> ¿Se reúnen en Grupo Pequeño?</label>
                <select class="in-sg"><option value="true" ${seleccionarSi}>SÍ, se están reuniendo</option><option value="false" ${seleccionarNo}>NO se reúnen</option></select>
            </div>
            <div class="edit-group"><label>Miembros Totales</label><input type="number" class="in-members" value="${d.members}"></div>
            <div class="edit-group"><label>Asistencia</label><input type="number" class="in-att" value="${d.att}"></div>
            <div class="edit-group"><label>Ofrenda ($)</label><input type="number" class="in-off" value="${d.off}"></div>
            <div class="edit-group"><label>Meta Ofrenda ($)</label><input type="number" class="in-off-goal" value="${d.offGoal}"></div>
            <div class="edit-group"><label>Estudio Diario</label><input type="number" class="in-std" value="${d.std}"></div>
            <div class="edit-group"><label>Meta Estudio</label><input type="number" class="in-std-goal" value="${d.stdGoal}"></div>
            <div class="edit-group"><label>Versículos</label><input type="number" class="in-ver" value="${d.ver}"></div>
            <div class="edit-group"><label>Meta Versículos</label><input type="number" class="in-ver-goal" value="${d.verGoal}"></div>
            <button class="btn-save-card" onclick="guardarDatos('${id}')">Guardar Datos</button>
        </div>
    </div>
    `;
}

function guardarDatos(id) {
    const tarjeta = document.getElementById(id);
    const datos = {
        members: parseFloat(tarjeta.querySelector('.in-members').value) || 0,
        att: parseFloat(tarjeta.querySelector('.in-att').value) || 0,
        off: parseFloat(tarjeta.querySelector('.in-off').value) || 0,
        offGoal: parseFloat(tarjeta.querySelector('.in-off-goal').value) || 0,
        std: parseFloat(tarjeta.querySelector('.in-std').value) || 0,
        stdGoal: parseFloat(tarjeta.querySelector('.in-std-goal').value) || 0,
        ver: parseFloat(tarjeta.querySelector('.in-ver').value) || 0,
        verGoal: parseFloat(tarjeta.querySelector('.in-ver-goal').value) || 0,
        smallGroup: tarjeta.querySelector('.in-sg').value === 'true'
    };
    if (!datosSemanales[fechaActual]) datosSemanales[fechaActual] = {};
    datosSemanales[fechaActual][id] = datos;
    guardarRegistros(); 
    recalcularVisualesTarjeta(id, datos);
    alternarEdicion(id);
    actualizarGlobales();
    actualizarRankings(); 
}

function recalcularVisualesTarjeta(id, d) {
    const tarjeta = document.getElementById(id);

    tarjeta.querySelector('.lbl-members').innerText = d.members;
    tarjeta.querySelector('.lbl-members-sub').innerText = d.members;
    tarjeta.querySelector('.lbl-att').innerText = d.att;
    tarjeta.querySelector('.lbl-off').innerText = d.off;

    const pantallaMeta = tarjeta.querySelector('.lbl-off-goal-display');
    if(pantallaMeta) pantallaMeta.innerText = d.offGoal;
    
    tarjeta.querySelector('.lbl-std').innerText = d.std;
    tarjeta.querySelector('.lbl-ver').innerText = d.ver;

    const pAsistencia = d.members > 0 ? (d.att / d.members) * 100 : 0;
    const pOfrenda = d.offGoal > 0 ? (d.off / d.offGoal) * 100 : 0;
    const pEstudio = d.stdGoal > 0 ? (d.std / d.stdGoal) * 100 : 0;
    const pVersiculos = d.verGoal > 0 ? (d.ver / d.verGoal) * 100 : 0;
    const pGeneral = (pAsistencia + pOfrenda + pEstudio + pVersiculos) / 4;

    actualizarBloqueMétrica(tarjeta.querySelector('.metric-att'), tarjeta.querySelector('.pct-att'), tarjeta.querySelector('.bar-att'), pAsistencia);
    actualizarBloqueMétrica(tarjeta.querySelector('.metric-off'), tarjeta.querySelector('.pct-off'), tarjeta.querySelector('.bar-off'), pOfrenda);
    actualizarBloqueMétrica(tarjeta.querySelector('.metric-std'), tarjeta.querySelector('.pct-std'), tarjeta.querySelector('.bar-std'), pEstudio);
    actualizarBloqueMétrica(tarjeta.querySelector('.metric-ver'), tarjeta.querySelector('.pct-ver'), tarjeta.querySelector('.bar-ver'), pVersiculos);
    
    actualizarBarra(tarjeta.querySelector('.bar-general'), tarjeta.querySelector('.lbl-general'), pGeneral, true);

    const insignia = tarjeta.querySelector('.lbl-sg-badge');
    tarjeta.classList.remove('card-status-green', 'card-status-red', 'fire-green', 'fire-red');
    insignia.classList.remove('sg-yes', 'sg-no');

    if (d.smallGroup) { 
        tarjeta.classList.add('card-status-green', 'fire-green'); 
        insignia.classList.add('sg-yes'); 
        insignia.innerText = "GP: SÍ"; 
    } else { 
        tarjeta.classList.add('card-status-red', 'fire-red'); 
        insignia.classList.add('sg-no'); 
        insignia.innerText = "GP: NO"; 
    }
}

function actualizarBloqueMétrica(elementoBloqueMetrica, elementoPorcentaje, elementoBarra, porcentaje) {
    const anchoVisual = porcentaje > 100 ? 100 : porcentaje;
    
    elementoBarra.style.width = anchoVisual + '%';
    
    elementoPorcentaje.innerText = porcentaje.toFixed(0) + '%';
    
    let colorFondo, colorBarra, colorTexto, colorBorde;
    
    if (porcentaje < 40) {
        colorFondo = 'linear-gradient(135deg, #fef2f2 0%, #fee2e2 100%)';
        colorBarra = 'linear-gradient(90deg, #ef4444 0%, #dc2626 100%)';
        colorTexto = '#dc2626';
        colorBorde = '#fca5a5';
    } else if (porcentaje < 80) {
        colorFondo = 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)';
        colorBarra = 'linear-gradient(90deg, #f97316 0%, #ea580c 100%)';
        colorTexto = '#ea580c';
        colorBorde = '#fed7aa';
    } else {
        colorFondo = 'linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%)';
        colorBarra = 'linear-gradient(90deg, #10b981 0%, #059669 100%)';
        colorTexto = '#059669';
        colorBorde = '#6ee7b7';
    }
    
    elementoBloqueMetrica.style.background = colorFondo;
    elementoBloqueMetrica.style.borderColor = colorBorde;
    elementoBarra.style.background = colorBarra;
    elementoPorcentaje.style.color = colorTexto;
}

function actualizarBarra(barra, txt, porcentaje, esEtiqueta = false) {
    const anchoVisual = porcentaje > 100 ? 100 : porcentaje;
    barra.style.width = anchoVisual + '%';
    
    const textoString = porcentaje.toFixed(0) + '%';
    if(esEtiqueta) txt.innerText = textoString; else txt.innerText = textoString;
    
    let gradiente;
    let color;
    if (porcentaje < 40) { gradiente = 'linear-gradient(90deg,#fca5a5,#ef4444)'; color = '#ef4444'; }
    else if (porcentaje < 80) { gradiente = 'linear-gradient(90deg,#fed7aa,#f97316)'; color = '#f97316'; }
    else { gradiente = 'linear-gradient(90deg,#bbf7d0,#10b981)'; color = '#10b981'; }

    barra.style.background = gradiente;
    barra.style.boxShadow = `0 6px 20px ${color}33, inset 0 -6px 18px ${color}22`;
    txt.style.color = color;
}

function actualizarGlobales() {
    let totalMiembros=0, totalOfrenda=0, totalEstudio=0, totalVersiculos=0, totalPorcentajeAsistencia=0, cantidad=0, metasCumplidas=0;
    const registrosActuales = datosSemanales[fechaActual] || {};
    listaClases.forEach(clase => {
        const d = registrosActuales[clase.id] || { members: clase.defaultMembers, att: 0, off: 0, std: 0, ver: 0, offGoal: 0, stdGoal: 0, verGoal: 0 };
        totalMiembros += d.members; totalOfrenda += d.off; totalEstudio += d.std; totalVersiculos += d.ver;
        const pAsistencia = d.members > 0 ? d.att / d.members : 0;
        totalPorcentajeAsistencia += pAsistencia; cantidad++;
        const pOfrenda = d.offGoal > 0 ? d.off / d.offGoal : 0;
        const pEstudio = d.stdGoal > 0 ? d.std / d.stdGoal : 0;
        const pVersiculos = d.verGoal > 0 ? d.ver / d.verGoal : 0;
        if ( ((pAsistencia+pOfrenda+pEstudio+pVersiculos)/4) >= 0.9 ) metasCumplidas++;
    });
    const asistenciaPromedio = cantidad > 0 ? (totalPorcentajeAsistencia / cantidad) * 100 : 0;
    document.getElementById('gl-members').innerText = totalMiembros;
    document.getElementById('gl-offering').innerText = '$' + totalOfrenda;
    document.getElementById('gl-attendance').innerText = asistenciaPromedio.toFixed(1) + '%';
    document.getElementById('gl-study').innerText = totalEstudio;
    document.getElementById('gl-verses').innerText = totalVersiculos;
    document.getElementById('gl-goals').innerText = `${metasCumplidas}/${listaClases.length}`;
}

function alternarEdicion(id) {
    const c = document.getElementById(id);
    const v = c.querySelector('.view-mode');
    const f = c.querySelector('.edit-form');
    if(v.style.display !== 'none') { v.style.display = 'none'; f.style.display = 'block'; }
    else { v.style.display = 'block'; f.style.display = 'none'; }
}

function eliminarClase(id) {
    const elementoClase = listaClases.find(clase => clase.id === id);
    const nombreClase = elementoClase ? elementoClase.name : 'la clase';
    window.claseAEliminar = id;
    document.getElementById('modal-delete-class-name').innerText = nombreClase;
    document.getElementById('modal-delete-class').classList.add('show');
}

function cerrarModalEliminar() {
    document.getElementById('modal-delete-class').classList.remove('show');
    window.claseAEliminar = null;
}

function confirmarEliminarClase() {
    const id = window.claseAEliminar;
    if (!id) return;
    
    listaClases = listaClases.filter(clase => clase.id !== id);
    guardarListaClases();
    Object.keys(datosSemanales).forEach(fecha => {
        if (datosSemanales[fecha][id]) {
            delete datosSemanales[fecha][id];
        }
    });
    guardarRegistros(); 
    renderizarTarjetas();
    actualizarGlobales();
    actualizarRankings();
    
    cerrarModalEliminar();
    mostrarNotificacionExito('¡Clase eliminada correctamente!');
}

function abrirPantallaCompleta(id) {
    const original = document.getElementById(id);
    if (!original) return;

    const clon = original.cloneNode(true);
    clon.id = 'fs-' + id;

    const botonesEncabezado = clon.querySelector('.header-buttons');
    if (botonesEncabezado) botonesEncabezado.remove();
    const formularioEdicion = clon.querySelector('.edit-form');
    if (formularioEdicion) formularioEdicion.style.display = 'none';

    const sobreposicion = document.createElement('div');
    sobreposicion.className = 'fullscreen-overlay';
    sobreposicion.id = 'fullscreen-modal';

    sobreposicion.innerHTML = `
        <div class="fullscreen-content">
            <button class="btn-close-fullscreen" onclick="cerrarPantallaCompleta()"><i class="fa-solid fa-times"></i></button>
            <div id="fullscreen-card-container"></div>
        </div>
    `;

    document.body.appendChild(sobreposicion);
    const contenedor = document.getElementById('fullscreen-card-container');
    if (contenedor) {
        contenedor.appendChild(clon);
        clon.style.height = '100%';
        clon.style.boxSizing = 'border-box';
        const cuerpos = clon.querySelectorAll('.class-body');
        cuerpos.forEach(b => { b.style.maxHeight = 'calc(100vh - 240px)'; b.style.overflow = 'auto'; });
    }
    document.body.style.overflow = 'hidden';
}

function cerrarPantallaCompleta() {
    const sobreposicion = document.getElementById('fullscreen-modal');
    if (sobreposicion) {
        sobreposicion.remove();
        document.body.style.overflow = '';
    }
}

function actualizarRankings() {
    const registrosActuales = datosSemanales[fechaActual] || {};
    
    let estadisticas = listaClases.map(clase => {
        let d = registrosActuales[clase.id];
        if(!d) d = { members: clase.defaultMembers, att: 0, off: 0, std: 0, ver: 0 };
        
        let pctAsistencia = d.members > 0 ? (d.att / d.members) * 100 : 0;
        return {
            name: clase.name,
            pctAsistencia: pctAsistencia,
            asistenciaRaw: d.att,
            ofrenda: d.off,
            estudio: d.std,
            versiculos: d.ver,
            miembros: d.members
        };
    });

    renderizarListaRanking('rank-list-att', [...estadisticas].sort((a,b) => b.pctAsistencia - a.pctAsistencia), 'pctAsistencia', '%', 'asistenciaRaw');
    renderizarListaRanking('rank-list-off', [...estadisticas].sort((a,b) => b.ofrenda - a.ofrenda), 'ofrenda', '$', 'miembros');
    renderizarListaRanking('rank-list-std', [...estadisticas].sort((a,b) => b.estudio - a.estudio), 'estudio', '', 'miembros');
    renderizarListaRanking('rank-list-ver', [...estadisticas].sort((a,b) => b.versiculos - a.versiculos), 'versiculos', '', 'miembros');
}

function renderizarListaRanking(idContenedor, datos, claveValor, sufijo, claveSubtexto) {
    const contenedor = document.getElementById(idContenedor);
    contenedor.innerHTML = '';
    
    datos.slice(0, 3).forEach((elemento, indice) => {
        const posicion = indice + 1;
        let claseRenglon = 'r-pos-n';
        let iconoMedalla = '';
        
        if (posicion === 1) { claseRenglon = 'r-pos-1'; iconoMedalla = '<i class="fa-solid fa-crown"></i>'; }
        else if (posicion === 2) { claseRenglon = 'r-pos-2'; iconoMedalla = '<i class="fa-solid fa-medal"></i>'; }
        else if (posicion === 3) { claseRenglon = 'r-pos-3'; iconoMedalla = '<i class="fa-solid fa-medal"></i>'; }

        let valorPrincipal = elemento[claveValor];
        if (typeof valorPrincipal === 'number') {
            if (sufijo === '%') valorPrincipal = valorPrincipal.toFixed(1);
        }
        valorPrincipal = sufijo === '$' ? `$${valorPrincipal}` : `${valorPrincipal}${sufijo}`;

        let textoSecundario = '';
        if (claveSubtexto === 'miembros') textoSecundario = `<i class="fa-solid fa-user-group"></i> ${elemento.miembros} miembros`;
        if (claveSubtexto === 'asistenciaRaw') textoSecundario = `${elemento.asistenciaRaw} asistentes`;

        const html = `
            <div class="r-item ${claseRenglon}">
                <div class="r-left">
                    <div class="r-medal">${iconoMedalla}</div>
                    <div class="r-info">
                        <h5>${elemento.name}</h5>
                        <p>${textoSecundario}</p>
                    </div>
                </div>
                <div class="r-right">
                    <span class="r-val">${valorPrincipal}</span>
                    <span class="r-rank-num">#${posicion}</span>
                </div>
            </div>
        `;
        contenedor.insertAdjacentHTML('beforeend', html);
    });
}

// ------------------ Firebase Auth + Firestore helpers ------------------
let firebaseInitialized = false;
let currentUser = null;
let auth = null;
let db = null;

async function initFirebase() {
    if (window.firebase && !firebaseInitialized) {
        const cfg = window.firebaseConfig || {};
        if (!cfg.apiKey || cfg.apiKey.includes('YOUR')) {
            console.warn('Firebase no está configurado. Rellena window.firebaseConfig en index.html con tus credenciales.');
        }
        try {
            firebase.initializeApp(cfg);
            auth = firebase.auth();
            // Persist session across tabs and browser restarts
            try { await auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL); } catch(e){ console.warn('No se pudo establecer persistencia:', e); }
            db = firebase.firestore();
            auth.onAuthStateChanged(async (user) => {
                currentUser = user;
                window.currentUser = user;
                updateAuthUI();
                if (user) await loadUserData(user.uid);
            });
            firebaseInitialized = true;
        } catch (e) {
            console.error('Error inicializando Firebase:', e);
        }
    } else {
        updateAuthUI();
    }
}

function updateAuthUI() {
    const area = document.getElementById('auth-area');
    if (!area) return;
    area.innerHTML = '';
    if (currentUser) {
        const img = currentUser.photoURL ? `<img src="${currentUser.photoURL}" style="width:36px;height:36px;border-radius:50%;object-fit:cover;" alt="avatar">` : '';
        area.innerHTML = `<div style="display:flex;gap:10px;align-items:center"><div style="font-weight:700">${currentUser.displayName || currentUser.email}</div>${img}<button class="btn" onclick="signOutUser()" style="background:#ef4444;padding:8px 12px"><i class="fa-solid fa-right-from-bracket"></i> Cerrar</button></div>`;
    } else {
        area.innerHTML = `<button class="btn" onclick="signInWithGoogle()" id="btn-signin" style="background:#fff;color:#111;border:1px solid #e5e7eb"><i class="fa-brands fa-google"></i> Iniciar con Google</button>`;
    }
}

async function signInWithGoogle() {
    if (!auth) return alert('Firebase no está inicializado.');
    const provider = new firebase.auth.GoogleAuthProvider();
    try {
        await auth.signInWithPopup(provider);
        mostrarNotificacionExito('Sesión iniciada');
    } catch (err) {
        console.error(err);
        alert('Error al iniciar sesión: ' + err.message);
    }
}

async function signOutUser() {
    if (!auth) return;
    await auth.signOut();
    mostrarNotificacionExito('Sesión cerrada');
}

async function loadUserData(uid) {
    if (!db) return;
    try {
        const docRef = db.collection('users').doc(uid);
        const snap = await docRef.get();
        if (snap.exists) {
            const data = snap.data();
            if (data.listaClases) {
                listaClases = data.listaClases;
                localStorage.setItem('escuelita_classes', JSON.stringify(listaClases));
            }
            if (data.datosSemanales) {
                datosSemanales = data.datosSemanales;
                localStorage.setItem('escuelita_records', JSON.stringify(datosSemanales));
            }
            renderizarTarjetas();
            actualizarGlobales();
            actualizarRankings();
            mostrarNotificacionExito('Datos cargados desde tu cuenta');
        } else {
            // Si no hay datos en la nube, subimos los locales
            await saveUserData(uid);
        }
    } catch (err) {
        console.error('Error al cargar datos de usuario:', err);
    }
}

async function saveUserData(uid) {
    if (!db) return;
    try {
        await db.collection('users').doc(uid).set({
            listaClases,
            datosSemanales,
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        }, { merge: true });
        mostrarNotificacionExito('Datos sincronizados');
    } catch (err) {
        console.error('Error al guardar datos de usuario:', err);
    }
}

function mostrarNotificacionExito(mensaje) {
    const notif = document.getElementById('notificacion-exito');
    const notifMensaje = document.getElementById('notif-mensaje');
    notifMensaje.innerText = mensaje;
    notif.classList.add('show');
    setTimeout(() => {
        notif.classList.remove('show');
    }, 3000);
}