// URL base de TheMealDB 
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
    return datos.meals || [];
}

/** Devuelve el detalle completo de una receta, o null si no existe. */
async function obtenerDetalleReceta(id) {
    const respuesta = await fetch(`${API_URL}/lookup.php?i=${encodeURIComponent(id)}`);
    if (!respuesta.ok) throw new Error('No se pudo obtener el detalle de la receta.');
    const datos = await respuesta.json();
    return datos.meals ? datos.meals[0] : null;
}

/* ---------- Traducción al español ---------- */

// TheMealDB solo ofrece los datos en inglés, así que se traducen con la API gratuita de MyMemory.
const TRADUCTOR_URL = 'https://api.mymemory.translated.net/get';
// Opcional: poniendo un email real, MyMemory sube el límite diario de caracteres gratis.
const TRADUCTOR_EMAIL = '';
const CLAVE_CACHE = 'traducciones-es';
const MAX_CARACTERES = 450; // MyMemory acepta hasta 500 caracteres por pedido

// Las categorías y cocinas son pocas, así que se traducen con un diccionario (no gasta pedidos)
const CATEGORIAS = {
    Beef: 'carne vacuna', Chicken: 'pollo', Dessert: 'postre', Lamb: 'cordero',
    Miscellaneous: 'variada', Pasta: 'pasta', Pork: 'cerdo', Seafood: 'mariscos',
    Side: 'acompañamiento', Starter: 'entrada', Vegan: 'vegana', Vegetarian: 'vegetariana',
    Breakfast: 'desayuno', Goat: 'cabra'
};
const COCINAS = {
    Chinese: 'china', Italian: 'italiana', British: 'británica', American: 'estadounidense'
};

// Caché: una frase ya traducida se guarda y no se vuelve a pedir
let cacheTraducciones = {};
try {
    cacheTraducciones = JSON.parse(localStorage.getItem(CLAVE_CACHE)) || {};
} catch (error) {
    cacheTraducciones = {};
}

function guardarCache() {
    try {
        localStorage.setItem(CLAVE_CACHE, JSON.stringify(cacheTraducciones));
    } catch (error) {
        // Si no se puede guardar, simplemente no hay caché
    }
}

// Limita a 4 traducciones simultáneas para no saturar la API
let traduccionesActivas = 0;
const colaTraducciones = [];

function limitar(tarea) {
    return new Promise((resolve) => {
        const ejecutar = async () => {
            traduccionesActivas++;
            try {
                resolve(await tarea());
            } catch (error) {
                resolve(null); // null significa "no se pudo traducir"
            } finally {
                traduccionesActivas--;
                if (colaTraducciones.length > 0) colaTraducciones.shift()();
            }
        };
        if (traduccionesActivas < 4) ejecutar();
        else colaTraducciones.push(ejecutar);
    });
}

/** MyMemory a veces devuelve entidades HTML (&#39;, &quot;): se convierten en texto normal. */
function decodificarEntidades(texto) {
    const auxiliar = document.createElement('textarea');
    auxiliar.innerHTML = texto;
    return auxiliar.value;
}

/** Traduce un fragmento corto (hasta MAX_CARACTERES) de inglés a español. */
async function traducirFragmento(texto) {
    if (cacheTraducciones[texto]) return cacheTraducciones[texto];

    const parametros = new URLSearchParams({ q: texto, langpair: 'en|es' });
    if (TRADUCTOR_EMAIL) parametros.set('de', TRADUCTOR_EMAIL);

    const respuesta = await fetch(`${TRADUCTOR_URL}?${parametros}`);
    if (!respuesta.ok) throw new Error('Falló el traductor.');
    const datos = await respuesta.json();

    const traducido = datos.responseData && datos.responseData.translatedText;
    // Si se acabó el límite diario, MyMemory devuelve un aviso en vez de la traducción
    if (Number(datos.responseStatus) !== 200 || !traducido || traducido.includes('MYMEMORY WARNING')) {
        throw new Error('No hay traducción disponible.');
    }

    const resultado = decodificarEntidades(traducido);
    cacheTraducciones[texto] = resultado;
    guardarCache();
    return resultado;
}

/** Corta un texto largo en fragmentos de hasta MAX_CARACTERES, respetando las oraciones. */
function dividirTexto(texto) {
    const oraciones = texto.match(/[^.!?]+[.!?]*\s*/g) || [texto];
    const partes = [];
    let actual = '';
    oraciones.forEach((oracion) => {
        if ((actual + oracion).length > MAX_CARACTERES && actual !== '') {
            partes.push(actual.trim());
            actual = '';
        }
        actual += oracion;
        while (actual.length > MAX_CARACTERES) {
            partes.push(actual.slice(0, MAX_CARACTERES));
            actual = actual.slice(MAX_CARACTERES);
        }
    });
    if (actual.trim() !== '') partes.push(actual.trim());
    return partes;
}

/** Traduce cualquier texto al español. Si algo falla, devuelve el texto original en inglés. */
async function traducir(texto) {
    const limpio = (texto || '').trim();
    if (limpio === '') return texto;

    const partes = dividirTexto(limpio);
    const traducidas = await Promise.all(
        partes.map(parte => limitar(() => traducirFragmento(parte)).then(t => (t === null ? parte : t)))
    );
    return traducidas.join(' ');
}

/** Traduce los datos que se muestran en el detalle de una receta. */
async function traducirReceta(receta) {
    const [nombre, ingredientes, pasos] = await Promise.all([
        traducir(receta.strMeal),
        Promise.all(obtenerIngredientes(receta).map(ingrediente => traducir(ingrediente))),
        Promise.all(obtenerPasos(receta).map(paso => traducir(paso)))
    ]);
    const categoria = CATEGORIAS[receta.strCategory] || receta.strCategory;
    const cocina = COCINAS[receta.strArea] || receta.strArea;
    return {
        nombre: nombre,
        descripcion: `Receta de la categoría ${categoria}, de cocina ${cocina}.`,
        ingredientes: ingredientes,
        pasos: pasos
    };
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
    titulo.title = receta.strMeal; // al pasar el mouse se ve el nombre original
    traducir(receta.strMeal).then(nombreEs => { titulo.textContent = nombreEs; });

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
        if (recetas.length === 0) mostrarError('No se encontraron recetas.');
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
function dibujarDetalle(receta, traduccion) {
    modalTitulo.textContent = traduccion.nombre;
    modalContenido.innerHTML = '';

    const imagen = document.createElement('img');
    imagen.className = 'img-fluid rounded mb-3 imagen-detalle';
    imagen.alt = receta.strMeal;
    asignarImagen(imagen, receta.strMealThumb, 'large');

    // La API no trae una descripción: usamos categoría y origen como descripción
    const descripcion = document.createElement('p');
    descripcion.className = 'lead';
    descripcion.textContent = traduccion.descripcion;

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
        crearLista('ul', traduccion.ingredientes),
        tituloPasos,
        crearLista('ol', traduccion.pasos)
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
        // El spinner del modal sigue visible mientras se traduce
        dibujarDetalle(receta, await traducirReceta(receta));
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
