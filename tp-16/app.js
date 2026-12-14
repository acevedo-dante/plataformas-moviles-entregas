// URL base de TheMealDB (la clave "1" es la clave pública de pruebas)
const API_URL = 'https://www.themealdb.com/api/json/v1/1';

// Referencias a elementos del DOM
const grilla = document.getElementById('grilla');
const spinner = document.getElementById('spinner');
const errorBox = document.getElementById('error');
const botonesCocina = document.getElementById('botones-cocina');
const modalElemento = document.getElementById('modal-receta');
const modalTitulo = document.getElementById('modal-titulo');
const modalSpinner = document.getElementById('modal-spinner');
const modalContenido = document.getElementById('modal-contenido');
const modal = bootstrap.Modal.getOrCreateInstance(modalElemento);

// Sirve para ignorar respuestas viejas si el usuario cambia de cocina muy rápido
let ultimaBusqueda = 0;

/* ---------- Funciones de acceso a la API ---------- */

/** Devuelve la lista de recetas (id, nombre e imagen) de una cocina. */
async function obtenerRecetasPorArea(area) {
    const respuesta = await fetch(`${API_URL}/filter.php?a=${encodeURIComponent(area)}`);
    if (!respuesta.ok) throw new Error('No se pudo obtener el listado de recetas.');
    const datos = await respuesta.json();
    return datos.meals || []; // la API devuelve null si no hay recetas
}

/** Devuelve el detalle completo de una receta, o null si no existe. */
async function obtenerDetalleReceta(id) {
    const respuesta = await fetch(`${API_URL}/lookup.php?i=${encodeURIComponent(id)}`);
    if (!respuesta.ok) throw new Error('No se pudo obtener el detalle de la receta.');
    const datos = await respuesta.json();
    return datos.meals ? datos.meals[0] : null;
}

/* ---------- Funciones de interfaz ---------- */

function mostrarError(mensaje) {
    errorBox.textContent = mensaje;
    errorBox.classList.remove('d-none');
}

function ocultarError() {
    errorBox.classList.add('d-none');
}

/**
 * Asigna la imagen de una receta. Primero pide una versión más liviana
 * (TheMealDB acepta /small, /medium y /large al final de la URL); si esa
 * versión falla, usa la imagen original.
 */
function asignarImagen(img, urlOriginal, tamanio) {
    img.addEventListener('error', function alFallar() {
        img.removeEventListener('error', alFallar);
        img.src = urlOriginal;
    });
    img.src = `${urlOriginal}/${tamanio}`;
}

/** Crea la carta de una receta con nombre, imagen y botón de detalle. */
function crearCarta(receta) {
    const columna = document.createElement('div');
    columna.className = 'col-12 col-sm-6 col-md-4 col-lg-3';

    const carta = document.createElement('div');
    carta.className = 'card h-100 card-receta';

    const imagen = document.createElement('img');
    imagen.className = 'card-img-top';
    imagen.alt = receta.strMeal;
    asignarImagen(imagen, receta.strMealThumb, 'medium');

    const cuerpo = document.createElement('div');
    cuerpo.className = 'card-body d-flex flex-column';

    const titulo = document.createElement('h2');
    titulo.className = 'card-title fs-5';
    titulo.textContent = receta.strMeal;

    const boton = document.createElement('button');
    boton.type = 'button';
    boton.className = 'btn btn-primary mt-auto';
    boton.textContent = 'Ver receta';
    boton.addEventListener('click', () => mostrarDetalle(receta.idMeal, receta.strMeal));

    cuerpo.append(titulo, boton);
    carta.append(imagen, cuerpo);
    columna.appendChild(carta);
    return columna;
}

/** Carga y dibuja la grilla de recetas para una cocina. */
async function cargarRecetas(area) {
    const busqueda = ++ultimaBusqueda;

    ocultarError();
    grilla.innerHTML = '';
    spinner.classList.remove('d-none');

    try {
        const recetas = await obtenerRecetasPorArea(area);
        if (busqueda !== ultimaBusqueda) return; // llegó una búsqueda más nueva

        recetas.forEach(receta => grilla.appendChild(crearCarta(receta)));
        if (recetas.length === 0) {
            mostrarError('La API no tiene recetas cargadas para esta cocina.');
        }
    } catch (error) {
        if (busqueda === ultimaBusqueda) mostrarError(error.message);
    } finally {
        if (busqueda === ultimaBusqueda) spinner.classList.add('d-none');
    }
}

/** Arma la lista de ingredientes: la API trae strIngredient1..20 y strMeasure1..20. */
function obtenerIngredientes(receta) {
    const ingredientes = [];
    for (let i = 1; i <= 20; i++) {
        const ingrediente = receta[`strIngredient${i}`];
        const medida = receta[`strMeasure${i}`];
        if (ingrediente && ingrediente.trim() !== '') {
            ingredientes.push(`${(medida || '').trim()} ${ingrediente.trim()}`.trim());
        }
    }
    return ingredientes;
}

/** Arma la lista de pasos: cada línea no vacía de las instrucciones es un paso. */
function obtenerPasos(receta) {
    return (receta.strInstructions || '')
        .split(/\r?\n/)
        .map(linea => linea.trim())
        .filter(linea => linea !== '');
}

/** Crea una lista (ul u ol) a partir de un arreglo de textos. */
function crearLista(tipo, items) {
    const lista = document.createElement(tipo);
    items.forEach(texto => {
        const li = document.createElement('li');
        li.textContent = texto;
        lista.appendChild(li);
    });
    return lista;
}

/** Dibuja el detalle de una receta dentro del modal. */
function dibujarDetalle(receta) {
    modalTitulo.textContent = receta.strMeal;
    modalContenido.innerHTML = '';

    const imagen = document.createElement('img');
    imagen.className = 'img-fluid rounded mb-3 imagen-detalle';
    imagen.alt = receta.strMeal;
    asignarImagen(imagen, receta.strMealThumb, 'large');

    // La API no trae una descripción: usamos categoría y origen como descripción
    const descripcion = document.createElement('p');
    descripcion.className = 'lead';
    descripcion.textContent = `Categoría: ${receta.strCategory}. Cocina: ${receta.strArea}.`;

    const tituloIngredientes = document.createElement('h3');
    tituloIngredientes.className = 'fs-5';
    tituloIngredientes.textContent = 'Ingredientes';

    const tituloPasos = document.createElement('h3');
    tituloPasos.className = 'fs-5 mt-4';
    tituloPasos.textContent = 'Pasos';

    modalContenido.append(
        imagen,
        descripcion,
        tituloIngredientes,
        crearLista('ul', obtenerIngredientes(receta)),
        tituloPasos,
        crearLista('ol', obtenerPasos(receta))
    );
}

/** Abre el modal, muestra el spinner y carga el detalle de la receta. */
async function mostrarDetalle(id, nombre) {
    modalTitulo.textContent = nombre;
    modalContenido.innerHTML = '';
    modalSpinner.classList.remove('d-none');
    modal.show();

    try {
        const receta = await obtenerDetalleReceta(id);
        if (receta === null) throw new Error('La receta no existe.');
        dibujarDetalle(receta);
    } catch (error) {
        const aviso = document.createElement('div');
        aviso.className = 'alert alert-danger';
        aviso.textContent = error.message;
        modalContenido.appendChild(aviso);
    } finally {
        modalSpinner.classList.add('d-none');
    }
}

/* ---------- Eventos e inicio ---------- */

botonesCocina.addEventListener('click', (evento) => {
    const boton = evento.target.closest('button[data-area]');
    if (!boton) return;

    botonesCocina.querySelectorAll('button').forEach(b => b.classList.remove('active'));
    boton.classList.add('active');
    cargarRecetas(boton.dataset.area);
});

// Al abrir la página se muestran las recetas chinas
cargarRecetas('Chinese');

