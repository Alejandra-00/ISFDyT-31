function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function mostrar(id) {
    const formulario = document.getElementById(id);
    const inicio = document.getElementById('inicio');

    if (id === 'inicio') {
        document.querySelectorAll('.formulario')
            .forEach(f => f.classList.remove('activo'));
        inicio.classList.add('activo');
        return;
    }

    if (formulario.classList.contains('activo')) {
        formulario.classList.remove('activo');
        inicio.classList.add('activo');
        return;
    }
    document.querySelectorAll('.formulario')
        .forEach(f => f.classList.remove('activo'));
    formulario.classList.add('activo');

    // Garantiza que al entrar a la sección de "Gráficos" o "Ver Pagos", 
    // se vuelva a consultar a la API.php y se rendericen los datos más recientes para los graficos.
    if (id === 'verPagos') {
        cargarPagos();
    }
    // INVOCACIÓN AGREGADA PARA LA SECCIÓN GRÁFICOS
    if (id === 'graficos') {
        cargarGraficos();
    }
}

document.addEventListener('DOMContentLoaded', () => {
    cargarInicio();
    cargarVoluntarios();
    cargarAlumnos();
    cargarMonto();
    cargarPagos();
    cargarGraficos();
});

// Inicio del panel
function cargarInicio() {
    Promise.all([
        // obtener usuarios
        fetch('API.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json'},
            body: JSON.stringify({ recurso: 'usuarios', consulta: 'Read'})
        })
        .then(res => res.ok ? res.json() : [])
        .catch(() => []),

        // obtener carreras
        fetch('API.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json'},
            body: JSON.stringify({ recurso: 'carreras', consulta: 'Read'})
        })
        .then(async response => {
            const text = await response.text();
            try {
                const json = JSON.parse(text);
                return Array.isArray(json) ? json : [];
            } catch (e) {
                console.error("Error al obtener carreras en inicio:", text);
                return [];
            }
        })
        .catch(error => {
            console.error(error);
            return [];
        }),

        // obtener montos
        fetch('API.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json'},
            body: JSON.stringify({ recurso: 'monto', consulta: 'Read'})
        })
        .then(res => res.ok ? res.json() : [])
        .catch(() => [])
    ])
    .then(([usuarios, carreras, montos]) => {
        usuarios = Array.isArray(usuarios) ? usuarios : [];
        carreras = Array.isArray(carreras) ? carreras : [];
        montos = Array.isArray(montos) ? montos : [];

        let alumnos = 0; 
        let voluntarios = 0;

        const listaAlumnos = [];
        const listaVoluntarios = [];

        usuarios.forEach(usuario => {
            if (usuario.nombre_socio === 'Alumno') { 
                alumnos++; 
                listaAlumnos.push(usuario);
            }
            if (usuario.nombre_socio === 'Voluntario') { 
                voluntarios++; 
                listaVoluntarios.push(usuario);
            }
        });

        const elAlumnos = document.getElementById('cantAlumnos');
        const elVoluntarios = document.getElementById('cantVoluntarios');
        const elCarreras = document.getElementById('cantCarreras');
        const elMonto = document.getElementById('montoActual');

        if (elAlumnos) elAlumnos.textContent = alumnos;
        if (elVoluntarios) elVoluntarios.textContent = voluntarios;
        if (elCarreras) elCarreras.textContent = carreras.length;

        if (montos.length > 0 && elMonto) {
            const ultimoMonto = montos[montos.length - 1];
            elMonto.textContent = '$' + ultimoMonto.importe;
        }

        const ultimosAlumnos = listaAlumnos.sort((a, b) => b.id - a.id).slice(0, 5);
        const ultimosVoluntarios = listaVoluntarios.sort((a, b) => b.id - a.id).slice(0, 5);
            
        const contAlumnos = document.getElementById('socAlumno');
        if (contAlumnos) {
            contAlumnos.innerHTML = '';
            if (ultimosAlumnos.length === 0) {
                contAlumnos.innerHTML = '<div class="listado-item"><span class="item-email">No hay alumnos registrados</span></div>';
            } else {
                ultimosAlumnos.forEach(alumno => {
                    const item = document.createElement('div');
                    item.className = 'listado-item';
                    item.innerHTML = `
                        <strong>${escapeHtml(alumno.nombre_completo)}</strong>
                        <span class="item-dato">DNI: ${escapeHtml(alumno.DNI ?? '')}</span>
                    `;
                    contAlumnos.appendChild(item);
                });
            }
        }

        const contVoluntarios = document.getElementById('socVoluntario');
        if (contVoluntarios) {
            contVoluntarios.innerHTML = '';
            if (ultimosVoluntarios.length === 0) {
                contVoluntarios.innerHTML = '<div class="listado-item"><span class="item-email">No hay voluntarios registrados</span></div>';
            } else {
                ultimosVoluntarios.forEach(voluntario => {
                    const item = document.createElement('div');
                    item.className = 'listado-item';
                    item.innerHTML = `
                        <strong>${escapeHtml(voluntario.nombre_completo)}</strong>
                        <span class="item-dato">DNI: ${escapeHtml(voluntario.DNI ?? '')}</span>
                    `;
                    contVoluntarios.appendChild(item);
                });
            }
        }
    })
    .catch(error => {
        console.error("Error general en cargarInicio:", error);
    });
}

// socio alumnos
function cargarAlumnos() {
    fetch('API.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            recurso: 'usuarios',
            consulta: 'socios',
            id_socio: 1  
        })
    })
    .then(response => response.json())
    .then(data => { 
        const tbody = document.getElementById('tablasocios-Alumno');
        tbody.innerHTML = '';
        data.forEach(usuarios => {
            const dni = usuarios.DNI ?? '';
            const nombre = usuarios.nombre_completo ?? '';

            const fila = document.createElement('tr');

            // Celda DNI 
            const tdDni = document.createElement('td');
            const contDni = document.createElement('div');
            contDni.className = 'dni-con-boton';

            const spanDni = document.createElement('span');
            spanDni.textContent = escapeHtml(dni);

            const btnEditar = document.createElement('button');
            btnEditar.className = 'btn-editar-dni';
            btnEditar.innerHTML = '<img src="iconos/dni.png" alt="Editar">';
            btnEditar.onclick = () => editarDNI(dni);

            contDni.appendChild(btnEditar);
            contDni.appendChild(spanDni);
            tdDni.appendChild(contDni);

            // Celda Nombre
            const tdNombre = document.createElement('td');
            tdNombre.textContent = escapeHtml(nombre);

            // Celda Inactivo 
            const tdBoton = document.createElement('td');
            const btnInactivo = document.createElement('button');
            btnInactivo.className = 'btn-inactivo';

            // Según el estado, mostramos una imagen u otra
            const activo = usuarios.activo == 1; // 1 = activo, 0 = inactivo
            btnInactivo.innerHTML = activo
                ? '<img src="iconos/inactivo.png" alt="Inactivar">'
                : '<img src="iconos/activo.png" alt="Activar">';

            // Al clickear, alternamos el estado
            btnInactivo.onclick = () => cambiarEstadoActivo(usuarios.id, activo);
            tdBoton.appendChild(btnInactivo);

            fila.appendChild(tdDni);
            fila.appendChild(tdNombre);
            fila.appendChild(tdBoton);
            tbody.appendChild(fila);

            const tdTipo = document.createElement('td');
            const btnTipo = document.createElement('button');
            btnTipo.className = 'btn-editar';
            btnTipo.textContent = '→ Voluntario';
            btnTipo.onclick = () => cambiarTipoSocio(usuarios.id, 2);
            tdTipo.appendChild(btnTipo);
            fila.appendChild(tdTipo);
        });
    })
    .catch(error => {
        console.error(error);
        const tbody = document.getElementById('tablasocios-Alumno');
        tbody.innerHTML = '<tr><td colspan="4">Error al cargar los socios.</td></tr>';
    }); 
}

// socio voluntarios
function cargarVoluntarios() {
    fetch('API.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            recurso: 'usuarios',
            consulta: 'socios',
            id_socio: 2
        })
    })
    .then(response => response.json())
    .then(data => { 
        const tbody = document.getElementById('tablasocios-Voluntario');
        tbody.innerHTML = '';
        data.forEach(usuarios => {
            const dni = usuarios.DNI ?? ''; // llama el dni, si no tiene mostramos vacío
            const nombre = usuarios.nombre_completo ?? ''; // llama el nombre, si no tiene nombre, mostramos vacío

            const fila = document.createElement('tr');

            // Celda DNI 
            const tdDni = document.createElement('td');
            const contDni = document.createElement('div');
            contDni.className = 'dni-con-boton';

            const spanDni = document.createElement('span'); // span para mostrar el DNI
            spanDni.textContent = escapeHtml(dni);

            const btnEditar = document.createElement('button');
            btnEditar.className = 'btn-editar-dni';
            btnEditar.innerHTML = '<img src="iconos/dni.png" alt="Editar">';
            btnEditar.onclick = () => editarDNI(dni);

            contDni.appendChild(btnEditar);
            contDni.appendChild(spanDni);
            tdDni.appendChild(contDni);

            // Celda Nombre
            const tdNombre = document.createElement('td');
            tdNombre.textContent = escapeHtml(nombre);

            // Celda Inactivo 
            const tdBoton = document.createElement('td');
            const btnInactivo = document.createElement('button');
            btnInactivo.className = 'btn-inactivo';

            // Según el estado, mostramos una imagen u otra
            const activo = usuarios.activo == 1;  
            btnInactivo.className = 'btn-inactivo'; 
            btnInactivo.innerHTML = activo
                ? '<img src="iconos/inactivo.png" alt="Inactivar">' 
                : '<img src="iconos/activo.png" alt="Activar">';

            // Al clickear, alternamos el estado
            btnInactivo.onclick = () => cambiarEstadoActivo(usuarios.id, activo);
            tdBoton.appendChild(btnInactivo); 

            fila.appendChild(tdDni);
            fila.appendChild(tdNombre);
            fila.appendChild(tdBoton);
            tbody.appendChild(fila);

            const tdTipo = document.createElement('td');
            const btnTipo = document.createElement('button');
            btnTipo.className = 'btn-editar';
            btnTipo.textContent = '→ Alumno';
            btnTipo.onclick = () => cambiarTipoSocio(usuarios.id, 1);
            tdTipo.appendChild(btnTipo);
            fila.appendChild(tdTipo);
        });
    })
    .catch(error => {
        console.error(error);
        const tbody = document.getElementById('tablasocios-Voluntario');
        tbody.innerHTML = '<tr><td colspan="4">Error al cargar los socios.</td></tr>';
    });
}

function cambiarEstadoActivo(idUsuario, activo) {
    const consulta = activo ? 'Inactivate' : 'Activate'; 

    fetch('API.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            recurso: 'usuarios',
            consulta: consulta,
            id: idUsuario
        })
    })
    .then(response => response.json())
    .then(data => {
        if (data.error) {
            console.error(data.error);
            return;
        }
        // Refrescar según el estado de la barra de búsqueda
        refrescarAlumnos();
        refrescarVoluntarios();
    })
    .catch(error => {
        console.error(error);
        const mensajeSocioAlumno = document.getElementById('mensajeSociosAlumnos');
        const mensajeSocioVoluntario = document.getElementById('mensajeSociosVoluntarios');
        if (mensajeSocioAlumno) mensajeSocioAlumno.innerText = 'Error al cambiar estado de usuario.';
        if (mensajeSocioVoluntario) mensajeSocioVoluntario.innerText = 'Error al cambiar estado de usuario.';
    });
}

// Refresca alumnos: si hay búsqueda activa, la repite; si no, carga todos
function refrescarAlumnos() {
    const busqueda = document.getElementById("barraBusquedaAlumnos").value.trim(); 
    if (busqueda === "") {
        cargarAlumnos();
    } else {
        buscarUsuariosAlumnos();
    }
}

// Ídem para voluntarios
function refrescarVoluntarios() {
    const busqueda = document.getElementById("barraBusquedaVoluntarios").value.trim();
    if (busqueda === "") {
        cargarVoluntarios();
    } else {
        buscarUsuariosVoluntarios();
    }
}

let usuarioEditando = null; // declaramos la variable global para almacenar el id del usuario que se está editando
let seccionAnterior = null; // declaramos la variable global para almacenar la sección anterior antes de editar el DNI

function editarDNI(dni) {
    // Limpiar mensaje anterior
    document.getElementById('mensajeEditarDni').textContent = '';

    // Guardar de dónde venimos (alumno o voluntario)
    seccionAnterior = document.querySelector('.formulario.activo').id;

    fetch('API.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            recurso: 'usuarios',
            consulta: 'ReadByDNI',
            dni: dni
        })
    })
    .then(response => response.json())
    .then(data => {
        if (data.error) {
            console.error(data.error);
            document.getElementById('mensajeEditarDni').textContent = 'Usuario no encontrado.';
            return;
        }
        // Guardamos el id del usuario que vamos a editar
        usuarioEditando = data.id;

        // Prellenamos el input con el DNI actual
        document.getElementById('nuevoDni').value = data.DNI || '';

        // Mostramos el formulario de edición
        mostrar('editarDni');
    })
    .catch(error => {
        console.log(error);
        document.getElementById('mensajeEditarDni').textContent = 'Error al actualizar DNI.';
    });
}

function guardarDni() {
    const nuevoDni = document.getElementById('nuevoDni').value.trim();
    const mensaje = document.getElementById('mensajeEditarDni');

    if (!usuarioEditando) {
        mensaje.textContent = 'No hay ningún usuario seleccionado para editar.';
        return;
    }
    if (!nuevoDni) { 
        mensaje.textContent = 'Ingresá un DNI.';
        return;
    }
    if (!/^\d{7,8}$/.test(nuevoDni)) {
        mensaje.textContent = 'El DNI debe contener entre 7 y 8 dígitos numéricos.';
        return;
    }

    fetch('API.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            recurso: 'usuarios',
            consulta: 'UpdateDNI',
            id: usuarioEditando,
            dni: nuevoDni
        })
    })
    .then(response => response.json())
    .then(data => {
        if (data.error) {
            mensaje.textContent = data.error || 'Error al actualizar usuario.';
            console.error(data.error);
            return;
        }
        mensaje.textContent = 'DNI actualizado correctamente.';
        // Recargamos las tablas
        cargarAlumnos();
        cargarVoluntarios();
        // Volver a donde estábamos
        setTimeout(() => {
            mostrar(seccionAnterior || 'inicio');
            mensaje.textContent = ''; 
        }, 1500);
        usuarioEditando = null;
    })
    .catch(error => {
        console.error(error);
        mensaje.textContent = 'Error al conectar con el servidor.';
    });
}

async function buscarUsuariosAlumnos() { 
    const busqueda = document.getElementById("barraBusquedaAlumnos").value.trim();

    // Si está vacío, recargar todos los alumnos
    if (busqueda === "") {
        cargarAlumnos();
        return;
    }

    try {
        const respuesta = await fetch("API.php", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                recurso: "usuarios",
                consulta: "Buscar",
                busqueda: busqueda,
                id_socio: 1
            })
        });
        const datos = await respuesta.json();

        const tbody = document.getElementById('tablasocios-Alumno');
        tbody.innerHTML = '';

        if (respuesta.ok) {
            // Mismo pintado que cargarAlumnos()
            datos.forEach(usuarios => {
                const dni = usuarios.DNI ?? '';
                const nombre = usuarios.nombre_completo ?? '';

                const fila = document.createElement('tr');

                const tdDni = document.createElement('td');
                const contDni = document.createElement('div');
                contDni.className = 'dni-con-boton';

                const spanDni = document.createElement('span');
                spanDni.textContent = escapeHtml(dni);

                const btnEditar = document.createElement('button');
                btnEditar.className = 'btn-editar-dni';
                btnEditar.innerHTML = '<img src="iconos/dni.png" alt="Editar">';
                btnEditar.onclick = () => editarDNI(dni);

                contDni.appendChild(btnEditar);
                contDni.appendChild(spanDni);
                tdDni.appendChild(contDni);

                const tdNombre = document.createElement('td');
                tdNombre.textContent = escapeHtml(nombre);

                const tdBoton = document.createElement('td');
                const btnInactivo = document.createElement('button');
                btnInactivo.className = 'btn-inactivo';

                const activo = usuarios.activo == 1;
                btnInactivo.innerHTML = activo
                    ? '<img src="iconos/inactivo.png" alt="Inactivar">'
                    : '<img src="iconos/activo.png" alt="Activar">';

                btnInactivo.onclick = () => cambiarEstadoActivo(usuarios.id, activo);
                tdBoton.appendChild(btnInactivo);

                fila.appendChild(tdDni);
                fila.appendChild(tdNombre);
                fila.appendChild(tdBoton);
                tbody.appendChild(fila);

                const tdTipo = document.createElement('td');
                const btnTipo = document.createElement('button');
                btnTipo.className = 'btn-editar';
                btnTipo.textContent = '→ Voluntario';
                btnTipo.onclick = () => cambiarTipoSocio(usuarios.id, 2);
                tdTipo.appendChild(btnTipo);
                fila.appendChild(tdTipo);
            });
        } else {
            tbody.innerHTML = '<tr><td colspan="4">No se encontraron usuarios.</td></tr>';
        }
    } catch (error) {
        console.error(error);
        document.getElementById('tablasocios-Alumno').innerHTML = 
            '<tr><td colspan="4">Error al buscar.</td></tr>';
    }
}

async function buscarUsuariosVoluntarios() {
    const busqueda = document.getElementById("barraBusquedaVoluntarios").value.trim();

    // Si está vacío, recargar todos los voluntarios
    if (busqueda === "") {
        cargarVoluntarios();
        return;
    }

    try {
        const respuesta = await fetch("API.php", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                recurso: "usuarios",
                consulta: "Buscar",
                busqueda: busqueda,
                id_socio: 2
            })
        });
        const datos = await respuesta.json();

        const tbody = document.getElementById('tablasocios-Voluntario');
        tbody.innerHTML = '';

        if (respuesta.ok) {
            // Mismo pintado que cargarVoluntarios()
            datos.forEach(usuarios => {
                const dni = usuarios.DNI ?? '';
                const nombre = usuarios.nombre_completo ?? '';

                const fila = document.createElement('tr');

                const tdDni = document.createElement('td');
                const contDni = document.createElement('div');
                contDni.className = 'dni-con-boton';

                const spanDni = document.createElement('span');
                spanDni.textContent = escapeHtml(dni);

                const btnEditar = document.createElement('button');
                btnEditar.className = 'btn-editar-dni';
                btnEditar.innerHTML = '<img src="iconos/dni.png" alt="Editar">';
                btnEditar.onclick = () => editarDNI(dni);

                contDni.appendChild(btnEditar);
                contDni.appendChild(spanDni);
                tdDni.appendChild(contDni);

                const tdNombre = document.createElement('td');
                tdNombre.textContent = escapeHtml(nombre);

                const tdBoton = document.createElement('td');
                const btnInactivo = document.createElement('button');
                btnInactivo.className = 'btn-inactivo';

                const activo = usuarios.activo == 1;
                btnInactivo.innerHTML = activo
                    ? '<img src="iconos/inactivo.png" alt="Inactivar">'
                    : '<img src="iconos/activo.png" alt="Activar">';

                btnInactivo.onclick = () => cambiarEstadoActivo(usuarios.id, activo);
                tdBoton.appendChild(btnInactivo);

                fila.appendChild(tdDni);
                fila.appendChild(tdNombre);
                fila.appendChild(tdBoton);
                tbody.appendChild(fila);

                const tdTipo = document.createElement('td');
                const btnTipo = document.createElement('button');
                btnTipo.className = 'btn-editar';
                btnTipo.textContent = '→ Alumno';
                btnTipo.onclick = () => cambiarTipoSocio(usuarios.id, 1);
                tdTipo.appendChild(btnTipo);
                fila.appendChild(tdTipo);
            });
        } else {
            tbody.innerHTML = '<tr><td colspan="4">No se encontraron usuarios.</td></tr>';
        }
    } catch (error) {
        console.error(error);
        document.getElementById('tablasocios-Voluntario').innerHTML = 
            '<tr><td colspan="4">Error al buscar.</td></tr>';
    }
}

function cambiarTipoSocio(id, idSocio) {
    fetch('API.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            recurso: 'usuarios',
            consulta: 'UpdateTipoSocio',
            id: id,
            id_socio: idSocio
        })
    })
    .then(res => res.json())
    .then(data => {
        if (data.error) throw new Error(data.error);
        cargarAlumnos();
        cargarVoluntarios();
        cargarInicio();      
        cargarGraficos();  
    })
    .catch(err => console.error(err));
}

// carreras
// Variable global para almacenar el ID de la carrera que se está editando.
let carreraEnEdicionId = null;

/**
 * Obtiene el listado de carreras desde el servidor y las dibuja en la tabla HTML.
 */
function cargarCarreras() {
    const mensaje = document.getElementById('mensajeCarrera2') || document.getElementById('mensajeCarreras');
    const tbody = document.getElementById('tablaCarreras');
    if (!tbody) return;

    fetch('API.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            recurso: 'carreras',
            consulta: 'Read'
        })
    })
    .then(async response => {
        const text = await response.text();
        if (!text || !text.trim()) {
            throw new Error("El servidor no devolvió respuesta.");
        }
        try {
            return JSON.parse(text);
        } catch (e) {
            console.error("Respuesta HTML recibida del backend:", text);
            throw new Error("Error en el servidor MySQL / PHP.");
        }
    })
    .then(data => {
        tbody.innerHTML = '';

        if (data.error) {
            if (mensaje) mensaje.innerText = data.error;
            return;
        }

        if (!Array.isArray(data) || data.length === 0) {
            if (mensaje) mensaje.innerText = 'No se encontraron carreras.';
            return;
        }

        if (mensaje) mensaje.innerText = '';

        data.forEach(carrera => {
            const fila = document.createElement('tr');
            
            const celdaNombre = document.createElement('td');
            celdaNombre.textContent = carrera.nombre ?? '';
            fila.appendChild(celdaNombre);

            const celdaEditar = document.createElement('td');
            const btnEditar = document.createElement('button');
            btnEditar.type = 'button';
            btnEditar.className = 'btn-editar-dni';
            btnEditar.title = 'Editar carrera';
            btnEditar.innerHTML = '<img src="iconos/dni.png" alt="Editar">';
            btnEditar.onclick = () => editarCarrera(carrera);
            celdaEditar.appendChild(btnEditar);
            fila.appendChild(celdaEditar);

            tbody.appendChild(fila);
        });
    })
    .catch(error => {
        if (mensaje) mensaje.innerText = error.message || 'Error al cargar las carreras.';
        console.error(error);
    });
}

function mostrarFormularioCarrera() {
    carreraEnEdicionId = null;
    document.getElementById('tituloFormularioCarrera').textContent = 'Agregar carrera';
    document.getElementById('nombreCarrera').value = '';
    
    document.getElementById('vistaTablaCarreras').style.display = 'none';
    document.getElementById('formularioCarrera').style.display = 'flex';
    document.getElementById('nombreCarrera').focus();
}

function editarCarrera(carrera) {
    carreraEnEdicionId = carrera.id;
    document.getElementById('tituloFormularioCarrera').textContent = 'Editar carrera';
    document.getElementById('nombreCarrera').value = carrera.nombre ?? '';
    
    document.getElementById('vistaTablaCarreras').style.display = 'none';
    document.getElementById('formularioCarrera').style.display = 'flex';
    document.getElementById('nombreCarrera').focus();
}

function cancelarFormularioCarrera() {
    document.getElementById('formularioCarrera').style.display = 'none';
    document.getElementById('vistaTablaCarreras').style.display = 'block';
    document.getElementById('nombreCarrera').value = '';
    carreraEnEdicionId = null;
}

function guardarCarrera() {
    const nombre = document.getElementById('nombreCarrera').value.trim();
    const mensaje = document.getElementById('mensajeCarrera2');
    
    if (!nombre) {
        if (mensaje) mensaje.innerText = 'El nombre de la carrera no puede estar vacío.';
        return;
    }

    const consulta = carreraEnEdicionId === null ? 'Create' : 'Update';
    
    const payload = {
        recurso: 'carreras',
        consulta: consulta,
        nombre: nombre
    };
    
    if (carreraEnEdicionId !== null) {
        payload.id = carreraEnEdicionId;
    }

    fetch('API.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    })
    .then(response => response.json())
    .then(data => {
        if (data.error) throw new Error(data.error);
        
        cancelarFormularioCarrera();
        
        if (mensaje) {
            mensaje.style.color = '#a9cd46';
            mensaje.innerText = data.mensaje || 'Operación realizada correctamente.';
        }
        
        cargarCarreras();
    })
    .catch(error => {
        console.error(`Error al guardar carrera:`, error);
        if (mensaje) {
            mensaje.style.color = 'red';
            mensaje.innerText = error.message || 'Error al actualizar o crear carrera.';
        }
    });
}

// monto actual
let editandoMonto = false; 
let datosOriginalesMonto = null; 

function cargarMonto() {
    const mensaje = document.getElementById('mensajeCooperadora');
    fetch('API.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
            recurso: 'monto', 
            consulta: 'Read' 
        })
    })
    .then(response => response.json())
    .then(data => {
        const tbody = document.getElementById('tablaMonto');
        if (!tbody) return;
        tbody.innerHTML = '';

        if (!Array.isArray(data) || data.length === 0) {
           if (mensaje) mensaje.innerText = 'No se encontraron registros de monto.';
           return;
        }

        // Tomamos ÚNICAMENTE el último monto guardado (el vigente)
        const ultimoMonto = data[data.length - 1]; 

        const fila = document.createElement('tr');
        if (ultimoMonto.id) fila.dataset.id = ultimoMonto.id;

        fila.innerHTML = `
           <td>${ultimoMonto.importe ?? ''}</td>
           <td>${ultimoMonto.importe_anterior ?? ''}</td>
           <td>${ultimoMonto.fecha_guardado ?? ''}</td>
           <td>${ultimoMonto.fecha_efecto ?? ''}</td>
        `;
        tbody.appendChild(fila);
   })
   .catch(error => {
        if (mensaje) mensaje.innerText = 'Error al cargar el monto de la cooperadora.';
        console.error(error);
   });
}

// Convierte fechas en formato DD/MM/YYYY a YYYY-MM-DD,
function formatearFechaParaInput(fechaStr) {
    if (!fechaStr) return '';
    if (fechaStr.includes('/')) {
        const partes = fechaStr.split('/');
        if (partes.length === 3) {
            return `${partes[2]}-${partes[1].padStart(2, '0')}-${partes[0].padStart(2, '0')}`;
        }
    }
    return fechaStr; // Si ya venía en formato YYYY-MM-DD
}

function editarMonto() {
    const tbody = document.getElementById("tablaMonto");
    const tr = tbody.querySelector("tr"); // Obtenemos la fila de la tabla
    const btnEditar = document.getElementById("editar");
    const btnCancelar = document.getElementById("cancelar");
    const mensaje = document.getElementById('mensajeCooperadora');

    if (!tr) return; // Si no hay fila cargada, salimos de la función

    if (!editandoMonto) {
        const celdas = tr.querySelectorAll("td");

        // Guardamos una copia exacta de los textos originales
        datosOriginalesMonto = {
            importe: celdas[0].textContent.trim(),
            importeAnt: celdas[1].textContent.trim(),
            fechaGuardado: celdas[2].textContent.trim(), // Esta fecha no se editará
            fechaEfecto: celdas[3].textContent.trim()
        };

        // Convertimos la fecha de efecto al formato apto para input date
        const fechaEfectoInput = formatearFechaParaInput(datosOriginalesMonto.fechaEfecto);

        // Reemplazamos el texto plano de las celdas por campos <input>
        celdas[0].innerHTML = `<input type="number" step="0.01" id="inputImporte" value="${datosOriginalesMonto.importe}">`;
        celdas[1].innerHTML = `<input type="number" step="0.01" id="inputImporteAnt" value="${datosOriginalesMonto.importeAnt}">`;
        // Nota: celdas[2] (fecha_guardado) se omite intencionalmente para que no sea editable
        celdas[3].innerHTML = `<input type="date" id="inputFechaEfecto" value="${fechaEfectoInput}">`;

        // Cambiamos la interfaz del botón
        btnEditar.textContent = "Guardar"; // El botón "Editar" cambia su texto a "Guardar"
        btnEditar.classList.add("btn-guardar");
        if (btnCancelar) btnCancelar.style.display = "inline-block"; // Hacemos visible el botón Cancelar

        editandoMonto = true; // Actualizamos la bandera de estado a "editando"

    } else {
        // Capturamos los nuevos valores ingresados en los inputs
        const nuevoImporte = parseFloat(document.getElementById("inputImporte").value);
        const nuevoImporteAnt = parseFloat(document.getElementById("inputImporteAnt").value) || 0;
        const nuevaFechaEfecto = document.getElementById("inputFechaEfecto").value;

        if (isNaN(nuevoImporte) || nuevoImporte <= 0) {
            if (mensaje) mensaje.innerText = "El importe debe ser un número mayor a 0.";
            return;
        }
        if (nuevoImporteAnt < 0) {
            if (mensaje) mensaje.innerText = "El importe anterior no puede ser negativo.";
            return;
        }
        if (!nuevaFechaEfecto) {
            if (mensaje) mensaje.innerText = "Debe ingresar una fecha de efecto.";
            return;
        }
        if (mensaje) mensaje.innerText = "";
        
        // Obtenemos el ID de la fila desde el atributo data-id (o usa 1 por defecto)
        const idMonto = tr.dataset.id || 1;

        // Armamos el objeto con los datos a enviar a la BD
        const payload = {
            recurso: 'monto',
            consulta: 'Update',
            id: parseInt(idMonto),
            importe: nuevoImporte,
            importe_anterior: nuevoImporteAnt,
            fecha_efecto: nuevaFechaEfecto
        };

        // Enviamos la actualización vía Fetch a la API
        fetch('API.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }, // Header obligatorio para que la API procese el JSON
            body: JSON.stringify(payload)
        })
        .then(res => res.json())
        .then(res => {
            if (res.error) {
                if (mensaje) mensaje.innerText = res.error || "Error al guardar.";
                console.error(res.error);
                return;
            }

            // Si la BD se actualizó con éxito, quitamos los inputs y mostramos el nuevo texto plano
            const celdas = tr.querySelectorAll("td");
            celdas[0].textContent = nuevoImporte;
            celdas[1].textContent = nuevoImporteAnt;
            celdas[3].textContent = nuevaFechaEfecto;

            // Restablecemos los botones al estado inicial
            restaurarBotones();
            editandoMonto = false; // Desactivamos el modo edición
            cargarMonto();
        })
        .catch(error => {
            if (mensaje) mensaje.innerHTML = 'Error al actualizar el monto de la cooperadora';
            console.error(error);
        });
    }
}

function cancelarEdicionMonto() {
    // Si no estamos en modo edición o no hay datos respaldados, no hacemos nada
    if (!editandoMonto || !datosOriginalesMonto) return;

    const tbody = document.getElementById("tablaMonto");
    const tr = tbody.querySelector("tr");

    if (tr) {
        const celdas = tr.querySelectorAll("td");
        
        // Restauramos los valores originales en texto plano sin tocar la BD
        celdas[0].textContent = datosOriginalesMonto.importe;
        celdas[1].textContent = datosOriginalesMonto.importeAnt;
        celdas[3].textContent = datosOriginalesMonto.fechaEfecto;
    }

    // Ocultamos el botón Cancelar y volvemos el botón a "Editar"
    restaurarBotones();
    editandoMonto = false; // Desactivamos el modo edición
}

function restaurarBotones() {
    const btnEditar = document.getElementById("editar");
    const btnCancelar = document.getElementById("cancelar");

    if (btnEditar) {
        btnEditar.textContent = "Editar";
        btnEditar.classList.remove("btn-guardar");
    }
    if (btnCancelar) {
        btnCancelar.style.display = "none"; // Oculta el botón cancelar
    }
}

// Ver pagos
let todosLosPagos = []; // variable global que almacena todos los registros de pagos

// esta funcion busca los datos al servidor
function cargarPagos() {
    fetch('API.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ recurso: 'registroPagos', consulta: 'Read' })
    })
    .then(response => response.json()) // toma la respuesta y la transforma a json
    .then(data => {
        if (!Array.isArray(data)) { // verifica lo que devuelve la api sea un arreglo
            throw new Error('La API no devolvió una lista de pagos válida.');
        }
        todosLosPagos = data; // guarda los datos recibidos en la variable global
        mostrarPagos(todosLosPagos); // llama a la funcion para crear la tabla
    })
    .catch(error => { // si la peticion falla, crea una fila para mostrar el error
        const tbody = document.getElementById('tablapagos');
        tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;">Error al cargar los pagos.</td></tr>';
        console.error(error);
    });
}

// esta funcion toma el arreglo pagos y lo crea dentro del cuerpo de la tabla con id tablapagos
function mostrarPagos(pagos) {
    const tbody = document.getElementById('tablapagos');
    const mensaje = document.getElementById('mensajeFiltrosPagos');
    tbody.innerHTML = ''; // borra cualquier contenido que tuviera la tabla
    if (pagos.length === 0) { // si el arreglo esta vacio
        tbody.innerHTML = `
            <tr>
                <td colspan="8" style="text-align:center;">
                    No se encontraron pagos con esos filtros.
                </td>
            </tr>
        `;
        if (mensaje) {
            mensaje.textContent = 'No hay pagos que coincidan con los filtros.';
        }
        return;
    }
    if (mensaje) {
        mensaje.textContent = `Se encontraron ${pagos.length} pago(s).`;
    }

    pagos.forEach(pago => { // recorre pagos
        const fila = document.createElement('tr'); // crea una nueva fila por cada elemento
        // La API devuelve el contenido del BLOB en Base64 como pago.foto
        // Si no hay imagen asociada, la celda queda vacia
        let comprobanteHTML = '';
        if (pago.foto && pago.foto.trim() !== '') {
            let mimeType = 'image/jpeg'; // tipo de archivo por defecto
            // Infiere el tipo MIME por la firma Base64 para reconstruir la Data URL
            if (pago.foto.startsWith('/9j/')) {
                mimeType = 'image/jpeg'; // JPG / JPEG
            } else if (pago.foto.startsWith('iVBORw0KGg')) {
                mimeType = 'image/png'; // PNG
            } else if (pago.foto.startsWith('JVBERi0')) {
                mimeType = 'application/pdf'; // PDF
            }
            // Si la API ya devolvio una Data URL se reutiliza; si no, se agrega su cabecera
            const srcFoto = pago.foto.startsWith('data:') 
                ? pago.foto 
                : `data:${mimeType};base64,${pago.foto}`;
            comprobanteHTML = `
                <img
                    src="${srcFoto}"
                    alt="Comprobante"
                    class="comprobante"
                    style="
                        width: 100px;
                        height: 80px;
                        object-fit: contain;
                        cursor: pointer;
                        border-radius: 5px;
                    "
                >
            `;
        }

        const idEstadoActual = parseInt(pago.id_estado); // obtiene id del estado y lo convierte a entero para comprarlo
        const estadoSelect = `
            <select onchange="cambiarEstadoPago(${pago.id}, this.value)" class="estado">
                <option value="1" ${idEstadoActual === 1 ? 'selected' : ''}>Pagado</option>
                <option value="2" ${idEstadoActual === 2 ? 'selected' : ''}>Impago</option>
                <option value="3" ${idEstadoActual === 3 ? 'selected' : ''}>Pendiente</option>
            </select>
        `; // onchange llama a la funcion y le pasa el id del pago y la opcion seleccionada
           // le agregar la propiedad selected al option que coincia con el id del estado en la bd

        fila.innerHTML = `
            <td>${escapeHtml(pago.mes || '-')}</td>
            <td>${escapeHtml(pago.fecha || '-')}</td>
            <td>${escapeHtml(pago.nombre_completo || '-')}</td>
            <td>$${escapeHtml(pago.importe || '0')}</td>
            <td>${comprobanteHTML}</td>
            <td>${estadoSelect}</td>
            <td>${escapeHtml(pago.tipo_socio || '-')}</td>
            <td>${escapeHtml(pago.carrera || '-')}</td>
        `;
        tbody.appendChild(fila); // agrega la fila al tbody y termina el foreach
    });
}

function filtrarPagos() { // permite buscar y acotar los pagos según el mes y el estado seleccionados por el usuario
    // captura los valores actuales de los elementos de filtros
    const mesSeleccionado = document.getElementById('filtroMes').value.trim().toLowerCase();
    const estadoSeleccionado = document.getElementById('filtroEstado').value;

    // comprueba que coincida el mes y el estado o que el filtro este vacio
    const pagosFiltrados = todosLosPagos.filter(pago => {
        const mesPago = String(pago.mes || '').trim().toLowerCase();
        const coincideMes = mesSeleccionado === '' || mesPago === mesSeleccionado;
        const coincideEstado = estadoSeleccionado === '' || String(pago.id_estado) === estadoSeleccionado;
        return coincideMes && coincideEstado;
    });
    
    mostrarPagos(pagosFiltrados);
    // Cambiar la imagen del filtro 
    const icono = document.getElementById('iconoFiltro'); 
    if (icono) { 
        if (mesSeleccionado !== '' || estadoSeleccionado !== '') { 
            icono.src = 'iconos/filtro-lleno.png'; 
        } else { 
            icono.src = 'iconos/filtro-vacio.png'; 
        } 
    }
}

function limpiarFiltrosPagos() {
    // restablece los select
    document.getElementById('filtroMes').value = '';
    document.getElementById('filtroEstado').value = '';

    // muestra los pagos
    mostrarPagos(todosLosPagos);

    // Vuelve al icono de filtro vacio 
    document.getElementById('iconoFiltro').src = 'iconos/filtro-vacio.png';
}

document.addEventListener('click', function(event) { // permite hacer clic en cualquier miniatura de comprobante para verla en pantalla completa
    if (event.target.classList.contains('comprobante')) { // solo actua si el elemento clickeado tiene la clase comprobante
        const srcFoto = event.target.src;
        // Al seleccionar la miniatura se abre el comprobante en una vista ampliada
        mostrarComprobante(srcFoto);
    }
});

function mostrarComprobante(srcFoto) { // crea dinamicamente un div simulando una ventana modal
    // Crea una capa temporal con la imagen; al hacer clic en cualquier parte se cierra
    const modal = document.createElement('div');
    modal.style.position = 'fixed';
    modal.style.top = '0';
    modal.style.left = '0';
    modal.style.width = '100%';
    modal.style.height = '100%';
    modal.style.backgroundColor = 'rgba(0, 0, 0, 0.8)';
    modal.style.display = 'flex';
    modal.style.justifyContent = 'center';
    modal.style.alignItems = 'center';
    modal.style.zIndex = '9999';
    modal.style.cursor = 'pointer';

    modal.innerHTML = `
        <img src="${srcFoto}" style="
            max-width: 90%;
            max-height: 90%;
            object-fit: contain;
            cursor: default;
            border-radius: 5px;
        ">
    `;
    // al hacer click en cualquier parte el modal se elimina automaticamente
    modal.onclick = function () {
        modal.remove();
    };
    document.body.appendChild(modal);
}

function cambiarEstadoPago(idPago, idEstado) { // cuando un usuario cambia el estado del pago
    const mensaje = document.getElementById('mensajePagos');
    fetch('API.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            recurso: 'registroPagos',
            consulta: 'Update',
            id_pago: parseInt(idPago),
            id_estado: parseInt(idEstado) // convierte los valores a enteros
        })
    })
    .then(res => res.json()) // convierte la respuesta
    .then(res => {
        if (res.mensaje) { // si la respuesta tiene la propiedad mensaje (api) imprime en la consola
            // Recargar pagos desde el servidor para reflejar cambios de monto o fecha si pasó a Impago
            cargarPagos();
            
            if (mensaje) {
                mensaje.style.color = '#a9cd46'; // Verde para éxito
                mensaje.textContent = res.mensaje;
            }
        } else if (res.error) {
            if (mensaje) { // si no, muestra un mensaje de error
                mensaje.style.color = 'red'; // Rojo para error
                mensaje.textContent = "Error al actualizar estado del pago.";
                console.error(res.error);
            } 
        }
    })
    .catch(err => {
        if (mensaje) mensaje.innerHTML = 'Error al actualizar estado del pago.';
        console.error(err);
    });
}

// Muestra la tarjeta de confirmación en la pantalla
function mostrarModalDepuracion() {
    const modal = document.getElementById('modalConfirmarDepuracion');
    if (modal) modal.style.display = 'block';
}

// Oculta la tarjeta de confirmación
function ocultarModalDepuracion() {
    const modal = document.getElementById('modalConfirmarDepuracion');
    if (modal) modal.style.display = 'none';
}

// Ejecuta el borrado en el backend tras la confirmación del usuario
function ejecutarDepuracionPagos() {
    ocultarModalDepuracion();
    
    const mensaje = document.getElementById('mensajePagos');
    if (mensaje) {
        mensaje.style.color = '#a9cd46';
        mensaje.textContent = 'Procesando depuración...';
    }

    fetch('API.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            recurso: 'registroPagos',
            consulta: 'LimpiarAntiguos'
        })
    })
    .then(response => response.json())
    .then(res => {
        if (res.mensaje) {
            if (mensaje) {
                mensaje.style.color = '#a9cd46';
                mensaje.textContent = `${res.mensaje} (${res.registros_eliminados} registros eliminados).`;
            }
            // Refresca la tabla automáticamente
            cargarPagos();
        } else if (res.error) {
            if (mensaje) {
                mensaje.style.color = 'red';
                mensaje.textContent = res.error;
            }
        }
    })
    .catch(error => {
        console.error('Error al depurar pagos:', error);
        if (mensaje) {
            mensaje.style.color = 'red';
            mensaje.textContent = 'Error de conexión al depurar registros.';
        }
    });
}

// Gráficos
// Variables para conservar las instancias de los gráficos y destruirlas antes de redibujar
let chartUsuarios = null;
let chartCarreras = null;
let chartVoluntarios = null;

// Registro global del plugin datalabels para mostrar números/porcentajes en las porciones
if (typeof ChartDataLabels !== 'undefined') {
    Chart.register(ChartDataLabels);
}

function cargarGraficos() {
    const mensaje1 = document.getElementById('mensajeGrafico1');
    const mensaje2 = document.getElementById('mensajeGrafico2');
    const mensaje3 = document.getElementById('mensajeGrafico3');

    // Registros de pagos para procesar (Paga: id_estado === 1)
    fetch('API.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
            recurso: 'registroPagos', 
            consulta: 'Read'
        })
    })
    .then(response => response.json())
    .then(pagos => {
        if (!Array.isArray(pagos)) return;

        // Filtrar solo los pagos en estado "Paga" (id_estado = 1)
        const pagosAprobados = pagos.filter(p => parseInt(p.id_estado) === 1);

        renderGraficoUsuariosPagan(pagosAprobados);
        renderGraficoCarrerasPagan(pagosAprobados);
        renderGraficoVoluntariosPagan(pagosAprobados);
    })
    .catch(error => {
        if (mensaje1) mensaje1.innerText = 'Error al cargar datos.';
        if (mensaje2) mensaje2.innerText = 'Error al cargar datos.';
        if (mensaje3) mensaje3.innerText = 'Error al cargar datos.';
        console.error(error);
    });
}

// 1. Gráfico: Cantidad de usuarios registrados que pagan (Pagaron vs No Pagaron/Otros)
function renderGraficoUsuariosPagan(pagosAprobados) {
    // Extraer IDs únicos de usuarios que tienen al menos 1 pago aprobado
    const usuariosQuePagaron = new Set(pagosAprobados.map(p => p.nombre_completo)).size;

    fetch('API.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ recurso: 'usuarios', consulta: 'Read' })
    })
    .then(res => res.json())
    .then(usuarios => {
        if (!Array.isArray(usuarios)) return;

        const totalUsuarios = usuarios.length;
        const usuariosNoPagan = Math.max(0, totalUsuarios - usuariosQuePagaron);

        const ctx = document.getElementById('chartUsuariosPagan').getContext('2d');
        if (chartUsuarios) chartUsuarios.destroy();

        chartUsuarios = crearGraficoTorta(
            ctx, 
            ['Usuarios que Pagan', 'Usuarios Sin Pago'], 
            [usuariosQuePagaron, usuariosNoPagan],
            ['#2563eb', '#f97316'],
            'referenciasUsuarios'
        );
    })
    .catch(error => {
        const mensaje1 = document.getElementById('mensajeGrafico1');
        if (mensaje1) mensaje1.innerText = 'Error al cargar datos.';
        console.error(error);
    });
}

// 2. Gráfico: Cantidad de usuarios por carrera que pagan
function renderGraficoCarrerasPagan(pagosAprobados) {
    const conteoCarreras = {};

    pagosAprobados.forEach(p => {
        const carrera = p.carrera || 'Sin Carrera';
        conteoCarreras[carrera] = (conteoCarreras[carrera] || 0) + 1;
    });

    const etiquetas = Object.keys(conteoCarreras);
    const valores = Object.values(conteoCarreras);

    const colores = ['#2563eb', '#84cc16', '#f97316', '#a855f7', '#ec4899', '#06b6d4', '#eab308'];

    const ctx = document.getElementById('chartCarrerasPagan').getContext('2d');
    if (chartCarreras) chartCarreras.destroy();

    chartCarreras = crearGraficoTorta(ctx, etiquetas, valores, colores, 'referenciasCarreras');
}

// 3. Gráfico: Cantidad de socios voluntarios que pagar (Voluntarios que pagan vs resto)
function renderGraficoVoluntariosPagan(pagosAprobados) {
    // Filtrar pagos realizados por usuarios de tipo "Voluntario"
    const voluntariosPagan = pagosAprobados.filter(p => p.tipo_socio === 'Voluntario');
    const cantidadVoluntariosPagan = new Set(voluntariosPagan.map(p => p.nombre_completo)).size;

    fetch('API.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ recurso: 'usuarios', consulta: 'socios', id_socio: 2 })
    })
    .then(res => res.json())
    .then(voluntarios => {
        if (!Array.isArray(voluntarios)) return;

        const totalVoluntarios = voluntarios.length;
        const voluntariosSinPago = Math.max(0, totalVoluntarios - cantidadVoluntariosPagan);

        const ctx = document.getElementById('chartVoluntariosPagan').getContext('2d');
        if (chartVoluntarios) chartVoluntarios.destroy();

        chartVoluntarios = crearGraficoTorta(
            ctx,
            ['Voluntarios que Pagan', 'Voluntarios Sin Pago'],
            [cantidadVoluntariosPagan, voluntariosSinPago],
            ['#2563eb', '#84cc16'],
            'referenciasVoluntarios'
        );
    })
    .catch(error => {
        const mensaje3 = document.getElementById('mensajeGrafico3');
        if (mensaje3) mensaje3.innerText = 'Error al cargar datos.';
        console.error(error);
    });
}

// Función auxiliar constructora de los gráficos Chart.js y su lista lateral de referencias
function crearGraficoTorta(ctx, labels, data, colors, contenedorReferenciasId) {
    // Generar la lista lateral en HTML
    const contenedorRef = document.getElementById(contenedorReferenciasId);
    if (contenedorRef) {
        contenedorRef.innerHTML = '';
        let sumaTotal = data.reduce((a, b) => a + b, 0);

        labels.forEach((label, index) => {
            let valor = data[index] || 0;
            let porcentaje = sumaTotal === 0 ? '0%' : ((valor * 100) / sumaTotal).toFixed(0) + '%';
            let colorHex = colors[index % colors.length];

            const item = document.createElement('div');
            item.className = 'referencia-item';
            item.innerHTML = `
                <div class="referencia-color" style="background-color: ${colorHex};"></div>
                <div class="referencia-texto"><strong>${escapeHtml(label)}:</strong> ${valor} (${porcentaje})</div>
            `;
            contenedorRef.appendChild(item);
        });
    }

    return new Chart(ctx, {
        type: 'pie',
        data: {
            labels: labels,
            datasets: [{
                data: data,
                backgroundColor: colors,
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false // Ocultamos la leyenda superior para que no estorbe
                },
                datalabels: {
                    display: false // Desactivamos los textos flotantes dentro del gráfico para que quede limpio
                }
            }
        }
    });
}

// Exportar datos
function exportarExcelPagos() {
    const fecha_inicio = document.getElementById('fecha_inicio').value;
    const fecha_final = document.getElementById('fecha_final').value;
    const mensaje = document.getElementById('mensajeDescargar');

    if (!fecha_inicio || !fecha_final) {
        if (mensaje) mensaje.innerText = 'Por favor selecciona ambas fechas para definir el período.';
        return;
    }

    if (fecha_inicio > fecha_final) {
        if (mensaje) mensaje.innerText = 'La fecha "Desde" no puede ser mayor a la fecha "Hasta".';
        return;
    }

    if (mensaje) mensaje.innerText = '';

    const payload = {
        recurso: 'registroPagos',
        consulta: 'ExportarExcelPagos',
        fechaInicio: fecha_inicio,
        fechaFinal: fecha_final
    };

    fetch('API.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    })
    .then(response => response.json())
    .then(datos => {
        if (!Array.isArray(datos) || datos.length === 0) {
            if (mensaje) mensaje.innerText = "No se encontraron registros de pagos en el período seleccionado.";
            return;
        }

        // Formateamos los datos agregando únicamente la columna 'Mes que abono'
        const datosFormateados = datos.map(item => {
            let fechaObjeto = '';
            if (item.fecha && item.fecha.includes('-')) {
                const partes = item.fecha.split('-');
                if (partes.length === 3) {
                    fechaObjeto = new Date(partes[0], partes[1] - 1, partes[2]);
                }
            }

            return {
                "DNI": item.DNI ?? '',
                "Nombre Completo": item.nombre_completo ?? '',
                "Tipo de Socio": item.socio ?? '',
                "Carrera": item.carrera ?? '',
                "Mes que abono": item.mes ?? '',
                "Monto ($)": parseFloat(item.monto) || 0,
                "Fecha de Pago": fechaObjeto
            };
        });

        const hojaTrabajo = XLSX.utils.json_to_sheet(datosFormateados);

        hojaTrabajo['!cols'] = [
            { wch: 15 }, // DNI
            { wch: 30 }, // Nombre Completo
            { wch: 18 }, // Tipo de Socio
            { wch: 25 }, // Carrera
            { wch: 18 }, // Mes que abono
            { wch: 15 }, // Monto ($)
            { wch: 18 }  // Fecha de Pago (Ancho suficiente para que no aparezca ###)
        ];

        const libroTrabajo = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(libroTrabajo, hojaTrabajo, "Pagos");

        XLSX.writeFile(libroTrabajo, `Reporte_Pagos_${fecha_inicio}_a_${fecha_final}.xlsx`);
    })
    .catch(error => {
        if (mensaje) mensaje.innerText = "Error al exportar pagos.";
        console.error(error);
    });
}

function exportarExcelUsuarios() {
    const mensaje = document.getElementById('mensajeDescargar');
    fetch('API.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
            recurso: 'usuarios', 
            consulta: 'ExportarExcelUsuarios' 
        })
    })
    .then(response => response.json())
    .then(datos => {
        if (!Array.isArray(datos) || datos.length === 0) {
            if (mensaje) mensaje.innerText = "No se encontraron usuarios registrados.";
            return;
        }

        // Formateamos los datos forzando el monto como NÚMERO
        const datosFormateados = datos.map(item => ({
            "DNI": item.DNI ?? '',
            "Nombre Completo": item.nombre_completo ?? '',
            "Tipo de Socio": item.socio ?? '',
            "Carrera": item.carrera ?? '',
        }));

        const hojaTrabajo = XLSX.utils.json_to_sheet(datosFormateados);

        hojaTrabajo['!cols'] = [
            { wch: 15 }, // DNI
            { wch: 30 }, // Nombre Completo
            { wch: 20 }, // Tipo de Socio
            { wch: 30 }  // Carrera
        ];
        
        const libroTrabajo = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(libroTrabajo, hojaTrabajo, "Usuarios");

        XLSX.writeFile(libroTrabajo, `Reporte_Usuarios.xlsx`);
    })
    .catch(error => {
        if (mensaje) mensaje.innerText = "Error al exportar usuarios.";
        console.error(error);
    });
}