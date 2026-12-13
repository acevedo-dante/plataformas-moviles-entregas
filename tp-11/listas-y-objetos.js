cript
Listas y objetos
 · JS
let listaPersonasEjemplo = [
    {
        "apellido": "Perez",
        "nombre": "Juan",
        "edad": 20,
        "documento": 12345
    },
    {
        "apellido": "Lopez",
        "nombre": "Luis",
        "edad": 20,
        "documento": 23456
    },
    {
        "apellido": "Zapata",
        "nombre": "Pablo",
        "edad": 10,
        "documento": 34567
    },
    {
        "apellido": "Acuña",
        "nombre": "Ana",
        "edad": 30,
        "documento": 45678
    },
];
 
/**
 * 01 - ordenarPorApellido
 * 
 * Recibe
 * - `listaDePersonas`: una lista, array, con objetos de la forma `persona`.
 * 
 * Retorna: 
 * - el mismo listado, ordenado alfabéticamente por el apellido de la persona 
 */
function ordenarPorApellido(listaDePersonas) {
    // Se ordena una copia para no modificar la lista original.
    // localeCompare con "es" respeta caracteres como la "ñ" o las tildes.
    return [...listaDePersonas].sort((a, b) => a.apellido.localeCompare(b.apellido, "es"));
}
console.log("ordenarPorApellido()", ordenarPorApellido(listaPersonasEjemplo));
 
/**
 * 02 - soloNombres
 * 
 * Recibe
 * - `listaDePersonas`: una lista, array, con objetos de la forma `persona`
 * 
 * Retorna: 
 * - una lista de strings, con solo los nombres de las personas
 */
function soloNombres(listaDePersonas) {
    return listaDePersonas.map(persona => persona.nombre);
}
console.log("soloNombres()", soloNombres(listaPersonasEjemplo));
 
/**
 * 03 - promedioEdades
 * 
 * Recibe
 * - `listaDePersonas`: una lista, array, con objetos de la forma `persona`
 * 
 * Retorna: 
 * - un número, con el cálculo del promedio de las edades
 */
function promedioEdades(listaDePersonas) {
    if (listaDePersonas.length === 0) {
        return 0;
    }
    const sumaEdades = listaDePersonas.reduce((suma, persona) => suma + persona.edad, 0);
    return sumaEdades / listaDePersonas.length;
}
console.log("promedioEdades()", promedioEdades(listaPersonasEjemplo));
 
/**
 * 04 - cumplirAños
 * 
 * Recibe
 * - `listaDePersonas`: una lista, array, con objetos de la forma `persona`
 * 
 * Retorna: 
 * - una nueva lista, donde la edad de cada persona se incrementa en 1.
 */
function cumplirAños(listaDePersonas) {
    // Se crean objetos nuevos para no modificar los originales.
    return listaDePersonas.map(persona => ({ ...persona, edad: persona.edad + 1 }));
}
console.log("cumplirAños()", cumplirAños(listaPersonasEjemplo));
 
/**
 * 05 - soloMayoresDeEdad
 * 
 * Recibe
 * - `listaDePersonas`: una lista, array, con objetos de la forma `persona`
 * 
 * Retorna: 
 * - una lista, array, conteniendo solamente las personas con más de 18 años
 */
function soloMayoresDeEdad(listaDePersonas) {
    return listaDePersonas.filter(persona => persona.edad > 18);
}
console.log("soloMayoresDeEdad()", soloMayoresDeEdad(listaPersonasEjemplo));
 
/**
 * 06 - laPersonaMayor
 * 
 * Recibe
 * - `listaDePersonas`: una lista, array, con objetos de la forma `persona`
 * 
 * Retorna: 
 * - un objeto con la persona de mayor edad en todo el listado. En caso de que haya 2 personas con la misma edad, se puede retornar la primera que aparezca en el listado.
 */
function laPersonaMayor(listaDePersonas) {
    if (listaDePersonas.length === 0) {
        return null;
    }
    // Con ">" estricto, ante una edad igual se conserva la primera que apareció.
    return listaDePersonas.reduce((mayor, persona) => persona.edad > mayor.edad ? persona : mayor);
}
console.log("laPersonaMayor()", laPersonaMayor(listaPersonasEjemplo));
 
/**
 * 07 - agregarHeladoFavorito
 * 
 * Recibe
 * - `listaDePersonas`: una lista, array, con objetos de la forma `persona`.
 * - `listaDeHelados`: una lista, array, con strings para gustos de helado.
 * 
 * Retorna: 
 * - una nueva lista, donde a cada persona se le agrega un campo `heladoFavorito` tomado de la lista de listaDeHelados. Si no hay más helados disponibles, se asigna "vainilla" por defecto.
 */
function agregarHeladoFavorito(listaDePersonas, listaDeHelados) {
    return listaDePersonas.map((persona, indice) => ({
        ...persona,
        heladoFavorito: indice < listaDeHelados.length ? listaDeHelados[indice] : "vainilla"
    }));
}
console.log("agregarHeladoFavorito()", agregarHeladoFavorito(listaPersonasEjemplo, ["chocolate", "limón", "frutilla"]));
