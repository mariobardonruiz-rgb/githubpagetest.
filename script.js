/* ========== UTILIDADES ========== */
function el(tag, clase, texto) {
    const n = document.createElement(tag);
    if (clase) n.className = clase;
    if (texto) n.textContent = texto;
    return n;
}

function mezclar(lista) {
    for (let i = lista.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [lista[i], lista[j]] = [lista[j], lista[i]];
    }
    return lista;
}

/* ========== PASAPORTE ========== */
const CLAVE = "sinfronteras-pasaporte";

const SELLOS = [
    { id: "retos",   nombre: "Corazón amable",  icono: "💗", actividad: "Termina ¿Qué harías tú?" },
    { id: "memoria", nombre: "Memoria viajera", icono: "🧩", actividad: "Termina la memoria" },
    { id: "vof",     nombre: "Mente abierta",   icono: "✅", actividad: "Termina Verdadero o falso" },
    { id: "idiomas", nombre: "Políglota",       icono: "🗣️", actividad: "Termina el quiz de idiomas" },
    { id: "mapa",    nombre: "Viajero",         icono: "🧭", actividad: "Visita los 7 países" }
];

const AVATARES = ["🌎", "🦋", "🌈", "⭐", "🦊", "🐬"];

function estadoInicial() {
    return { apodo: "", avatar: "🌎", pais: "", sellos: {}, visitados: [] };
}

function cargarEstado() {
    try {
        const texto = localStorage.getItem(CLAVE);
        if (texto) {
            const g = JSON.parse(texto);
            return {
                apodo: g.apodo || "",
                avatar: g.avatar || "🌎",
                pais: g.pais || "",
                sellos: g.sellos || {},
                visitados: g.visitados || []
            };
        }
    } catch (err) { /* sin almacenamiento: se usa el estado inicial */ }
    return estadoInicial();
}

function guardarEstado() {
    try { localStorage.setItem(CLAVE, JSON.stringify(estado)); } catch (err) { /* ignorar */ }
}

let estado = cargarEstado();

const inApodo = document.getElementById("pas-apodo");
const inPais = document.getElementById("pas-pais");
const elTitulo = document.getElementById("pas-titulo");
const elAvatar = document.getElementById("pas-avatar");
const elAvatares = document.getElementById("avatares");
const elSellos = document.getElementById("sellos");
const elPasProgreso = document.getElementById("pas-progreso");
const elPasMsg = document.getElementById("pas-msg");
const elContador = document.getElementById("contador-sellos");
const elAviso = document.getElementById("aviso-sello");
let temporizadorAviso;

function avisar(texto) {
    elAviso.textContent = texto;
    elAviso.hidden = false;
    clearTimeout(temporizadorAviso);
    temporizadorAviso = setTimeout(function () { elAviso.hidden = true; }, 4500);
}

function pintarDatos() {
    elTitulo.textContent = estado.apodo ? "Pasaporte de " + estado.apodo : "Pasaporte de viajero";
    elAvatar.textContent = estado.avatar;
    inApodo.value = estado.apodo;
    inPais.value = estado.pais;
    elAvatares.querySelectorAll(".avatar").forEach(function (b) {
        b.setAttribute("aria-pressed", b.textContent === estado.avatar ? "true" : "false");
    });
}

function pintarSellos() {
    elSellos.innerHTML = "";
    let total = 0;
    SELLOS.forEach(function (s) {
        const fecha = estado.sellos[s.id];
        const d = el("div", "sello " + (fecha ? "ganado" : "vacio"));
        if (fecha) {
            total++;
            d.appendChild(el("span", "sello-icono", s.icono));
            d.appendChild(el("span", "sello-nombre", s.nombre));
            d.appendChild(el("span", "", fecha));
        } else {
            d.appendChild(el("span", "sello-icono", "?"));
            d.appendChild(el("span", "", s.actividad));
        }
        elSellos.appendChild(d);
    });
    elPasProgreso.textContent = "Tienes " + total + " de " + SELLOS.length + " sellos";
    elContador.textContent = total;
}

function nombreSello(id) {
    const s = SELLOS.find(function (x) { return x.id === id; });
    return s ? s.icono + " " + s.nombre : "";
}

// Entrega el sello solo la primera vez que se completa la actividad
function darSello(id) {
    if (estado.sellos[id]) return false;
    estado.sellos[id] = new Date().toLocaleDateString("es");
    guardarEstado();
    pintarSellos();
    avisar("¡Nuevo sello en tu pasaporte! " + nombreSello(id));
    return true;
}

AVATARES.forEach(function (a) {
    const b = el("button", "avatar", a);
    b.type = "button";
    b.setAttribute("aria-label", "Dibujo " + a);
    b.setAttribute("aria-pressed", "false");
    b.addEventListener("click", function () {
        estado.avatar = a;
        guardarEstado();
        pintarDatos();
    });
    elAvatares.appendChild(b);
});

document.getElementById("pas-guardar").addEventListener("click", function () {
    estado.apodo = inApodo.value.trim();
    estado.pais = inPais.value.trim();
    guardarEstado();
    pintarDatos();
    elPasMsg.textContent = "¡Datos guardados!";
});

document.getElementById("pas-borrar").addEventListener("click", function () {
    if (confirm("¿Seguro que quieres borrar tu pasaporte y empezar de nuevo?")) {
        estado = estadoInicial();
        guardarEstado();
        pintarDatos();
        pintarSellos();
        pintarMapaProgreso();
        elPasMsg.textContent = "Pasaporte reiniciado.";
    }
});

/* ========== CUESTIONARIOS (reutilizable) ========== */
function crearQuiz(cfg) {
    const cont = document.getElementById(cfg.id);
    let i = 0;
    let puntos = 0;

    function pregunta() {
        const p = cfg.preguntas[i];
        cont.innerHTML = "";
        cont.appendChild(el("p", "progreso", cfg.etiqueta + " " + (i + 1) + " de " + cfg.preguntas.length));
        cont.appendChild(el("h3", "pregunta", p.texto));

        const caja = el("div", "opciones");
        const msg = el("p", "mensaje");
        msg.setAttribute("role", "status");
        msg.setAttribute("aria-live", "polite");
        const sig = el("button", "boton", i < cfg.preguntas.length - 1 ? "Siguiente" : "Ver resultado");
        sig.hidden = true;

        let lista = p.opciones.map(function (t, k) { return { t: t, ok: k === p.correcta }; });
        if (cfg.mezclar !== false) lista = mezclar(lista);

        lista.forEach(function (op) {
            const b = el("button", "opcion", op.t);
            b.addEventListener("click", function () {
                const todos = caja.querySelectorAll(".opcion");
                todos.forEach(function (x) { x.disabled = true; });
                if (op.ok) {
                    puntos++;
                    b.classList.add("correcta");
                    msg.textContent = "¡Muy bien! " + p.explicacion;
                } else {
                    b.classList.add("incorrecta");
                    todos.forEach(function (x, k) { if (lista[k].ok) x.classList.add("correcta"); });
                    msg.textContent = "Casi. " + p.explicacion;
                }
                sig.hidden = false;
                sig.focus();
            });
            caja.appendChild(b);
        });

        sig.addEventListener("click", function () {
            i++;
            if (i < cfg.preguntas.length) pregunta(); else final();
        });

        cont.appendChild(caja);
        cont.appendChild(msg);
        cont.appendChild(sig);
    }

    function final() {
        cont.innerHTML = "";
        cont.appendChild(el("p", "progreso", "¡Terminaste!"));
        cont.appendChild(el("h3", "pregunta", "Lograste " + puntos + " de " + cfg.preguntas.length + " respuestas correctas."));
        const msg = el("p", "mensaje");
        msg.setAttribute("role", "status");
        msg.textContent = (puntos === cfg.preguntas.length ? "¡Perfecto! " : "¡Buen trabajo! ") +
            "Recibiste el sello " + nombreSello(cfg.sello) + " en tu pasaporte.";
        cont.appendChild(msg);

        darSello(cfg.sello);

        const otra = el("button", "boton boton-claro", "Jugar otra vez");
        otra.addEventListener("click", function () {
            i = 0;
            puntos = 0;
            pregunta();
        });
        cont.appendChild(otra);
    }

    pregunta();
}

/* ========== 5. ¿QUÉ HARÍAS TÚ? ========== */
crearQuiz({
    id: "quiz-retos",
    etiqueta: "Situación",
    sello: "retos",
    preguntas: [
        {
            texto: "Llega al salón un niño nuevo que viene de otro país y todavía no habla bien español. ¿Qué haces?",
            opciones: ["Lo invito a jugar con nosotros y le enseño palabras nuevas.", "Lo dejo solo hasta que aprenda español.", "Me río cuando pronuncia mal."],
            correcta: 0,
            explicacion: "Invitar y ayudar hace que se sienta parte del grupo."
        },
        {
            texto: "Una compañera trae una comida que no conoces y huele distinto. ¿Qué haces?",
            opciones: ["Le pregunto de qué es y le pido probar un poquito.", "Digo que es asqueroso.", "Me alejo de su mesa."],
            correcta: 0,
            explicacion: "La curiosidad respetuosa nos acerca a otras culturas."
        },
        {
            texto: "Alguien dice que los niños migrantes no pertenecen aquí. ¿Qué haces?",
            opciones: ["Le explico que todos merecemos respeto y se lo cuento a la profesora si sigue.", "No digo nada y me voy.", "Me uno a la burla para caerle bien."],
            correcta: 0,
            explicacion: "Defender el respeto y pedir ayuda a un adulto protege a todos."
        },
        {
            texto: "En el recreo, un compañero migrante está sentado solo. ¿Qué haces?",
            opciones: ["Me siento a su lado y le pregunto si quiere jugar.", "Pienso que seguro quiere estar solo.", "Le digo que juegue con los de su país."],
            correcta: 0,
            explicacion: "Un gesto amable puede cambiarle el día."
        }
    ]
});

/* ========== 6. JUEGOS ========== */
// Verdadero o falso
crearQuiz({
    id: "quiz-vof",
    etiqueta: "Afirmación",
    sello: "vof",
    mezclar: false,
    preguntas: [
        {
            texto: "Las personas migrantes dejan su país solo por aventura.",
            opciones: ["Verdadero", "Falso"],
            correcta: 1,
            explicacion: "Muchas migran para buscar seguridad, trabajo, estudio o reunirse con su familia."
        },
        {
            texto: "Aprender un idioma y unas costumbres nuevas puede ser un gran reto.",
            opciones: ["Verdadero", "Falso"],
            correcta: 0,
            explicacion: "Por eso la paciencia y la ayuda de los compañeros importan tanto."
        },
        {
            texto: "Una comunidad puede aprender cosas nuevas de las personas que llegan.",
            opciones: ["Verdadero", "Falso"],
            correcta: 0,
            explicacion: "Compartir comidas, música y palabras enriquece a todos."
        },
        {
            texto: "Está bien burlarse del acento de alguien que llegó de otro lugar.",
            opciones: ["Verdadero", "Falso"],
            correcta: 1,
            explicacion: "Las burlas lastiman. Es mejor ayudar y escuchar con respeto."
        },
        {
            texto: "Todos los niños, vengan de donde vengan, merecen estudiar y ser respetados.",
            opciones: ["Verdadero", "Falso"],
            correcta: 0,
            explicacion: "Todas las niñas y los niños tienen los mismos derechos."
        }
    ]
});

// Memoria de saludos
const parejas = [
    { id: 1, pais: "Brasil", saludo: "Olá" },
    { id: 2, pais: "Haití", saludo: "Bonjou" },
    { id: 3, pais: "Japón", saludo: "Konnichiwa" },
    { id: 4, pais: "Senegal", saludo: "Salaam aleekum" },
    { id: 5, pais: "Perú (quechua)", saludo: "Imaynalla" },
    { id: 6, pais: "Italia", saludo: "Ciao" }
];

const elMemoria = document.getElementById("memoria");
const msgMemoria = document.getElementById("memoria-msg");
let primera = null;
let bloqueo = false;
let aciertos = 0;
let intentos = 0;

function iniciarMemoria() {
    elMemoria.innerHTML = "";
    msgMemoria.textContent = "";
    primera = null;
    bloqueo = false;
    aciertos = 0;
    intentos = 0;

    const cartas = [];
    parejas.forEach(function (p) {
        cartas.push({ id: p.id, texto: p.pais });
        cartas.push({ id: p.id, texto: p.saludo });
    });

    mezclar(cartas).forEach(function (c) {
        const b = el("button", "carta", "?");
        b.dataset.id = c.id;
        b.dataset.texto = c.texto;
        b.addEventListener("click", function () { voltear(b); });
        elMemoria.appendChild(b);
    });
}

function voltear(b) {
    if (bloqueo || b.classList.contains("abierta") || b.classList.contains("acertada")) return;

    b.classList.add("abierta");
    b.textContent = b.dataset.texto;

    if (!primera) {
        primera = b;
        return;
    }

    intentos++;
    if (primera.dataset.id === b.dataset.id) {
        primera.classList.add("acertada");
        b.classList.add("acertada");
        primera = null;
        aciertos++;
        if (aciertos === parejas.length) {
            msgMemoria.textContent = "¡Lo lograste en " + intentos + " intentos! Recibiste el sello " + nombreSello("memoria") + ".";
            darSello("memoria");
        }
    } else {
        bloqueo = true;
        const anterior = primera;
        primera = null;
        setTimeout(function () {
            anterior.classList.remove("abierta");
            b.classList.remove("abierta");
            anterior.textContent = "?";
            b.textContent = "?";
            bloqueo = false;
        }, 900);
    }
}

document.getElementById("memoria-reiniciar").addEventListener("click", iniciarMemoria);
iniciarMemoria();

/* ========== 7. CULTURAS, MAPA E IDIOMAS ========== */
// x e y son la posición en el mapa (0-800, 0-400). lx, ly y ancla colocan el nombre.
const culturas = [
    { id: "venezuela", pais: "Venezuela", x: 253, y: 184, lx: 14, ly: 5, ancla: "start",
      idioma: "Español venezolano", saludo: "¡Epa!",
      tradicion: "En Navidad las familias preparan hallacas juntas y las arepas se comen casi todos los días.",
      leccion: [["Epa", "Hola (informal)"], ["Chévere", "Genial"], ["Chamo", "Chico o amigo"]] },
    { id: "haiti", pais: "Haití", x: 240, y: 158, lx: 0, ly: -14, ancla: "middle",
      idioma: "Criollo haitiano", saludo: "Bonjou",
      tradicion: "Los autobuses llamados tap-tap se pintan con colores y dibujos muy alegres.",
      leccion: [["Bonjou", "Hola"], ["Mèsi", "Gracias"], ["Orevwa", "Adiós"]] },
    { id: "peru", pais: "Perú", x: 231, y: 227, lx: -14, ly: 5, ancla: "end",
      idioma: "Quechua", saludo: "Imaynalla",
      tradicion: "Perú tiene miles de variedades de papa y textiles tejidos con colores muy vivos.",
      leccion: [["Imaynalla", "Hola"], ["Sulpayki", "Gracias"], ["Tinkunakama", "Hasta que nos encontremos"]] },
    { id: "brasil", pais: "Brasil", x: 289, y: 218, lx: 14, ly: 5, ancla: "start",
      idioma: "Portugués", saludo: "Olá",
      tradicion: "La capoeira mezcla baile, música y artes marciales.",
      leccion: [["Olá", "Hola"], ["Obrigado", "Gracias"], ["Tchau", "Adiós"]] },
    { id: "senegal", pais: "Senegal", x: 369, y: 169, lx: -14, ly: 5, ancla: "end",
      idioma: "Wolof", saludo: "Salaam aleekum",
      tradicion: "La teranga es la hospitalidad: recibir muy bien a quien llega.",
      leccion: [["Salaam aleekum", "Hola"], ["Jërëjëf", "Gracias"], ["Ba beneen yoon", "Hasta la próxima"]] },
    { id: "italia", pais: "Italia", x: 427, y: 107, lx: 0, ly: -14, ancla: "middle",
      idioma: "Italiano", saludo: "Ciao",
      tradicion: "Comer en familia alrededor de la mesa es muy importante.",
      leccion: [["Ciao", "Hola o adiós"], ["Grazie", "Gracias"], ["Arrivederci", "Hasta luego"]] },
    { id: "japon", pais: "Japón", x: 706, y: 120, lx: -14, ly: 5, ancla: "end",
      idioma: "Japonés", saludo: "Konnichiwa",
      tradicion: "Se saluda con una pequeña reverencia y se dejan los zapatos al entrar a una casa.",
      leccion: [["Konnichiwa", "Hola"], ["Arigatō", "Gracias"], ["Sayōnara", "Adiós"]] }
];

const NS = "http://www.w3.org/2000/svg";
const elPines = document.getElementById("pines");
const elPaises = document.getElementById("paises");
const elFicha = document.getElementById("ficha");
const elMapaProgreso = document.getElementById("mapa-progreso");

function pintarMapaProgreso() {
    elMapaProgreso.textContent = "Países explorados: " + estado.visitados.length + " de " + culturas.length;
    document.querySelectorAll(".pais, .pin").forEach(function (n) {
        n.classList.toggle("visitado", estado.visitados.indexOf(n.dataset.id) !== -1);
    });
}

function seleccionar(id) {
    const c = culturas.find(function (x) { return x.id === id; });
    if (!c) return;

    document.querySelectorAll(".pais").forEach(function (b) {
        b.setAttribute("aria-pressed", b.dataset.id === id ? "true" : "false");
    });
    document.querySelectorAll(".pin").forEach(function (p) {
        p.classList.toggle("activo", p.dataset.id === id);
    });

    let html = "<h3>" + c.pais + "</h3>" +
        '<p class="idioma">' + c.idioma + "</p>" +
        '<p class="saludo">' + c.saludo + "</p>" +
        "<p><strong>Tradición:</strong> " + c.tradicion + "</p>" +
        "<p><strong>Mini lección:</strong></p><ul>";
    c.leccion.forEach(function (par) {
        html += "<li><strong>" + par[0] + "</strong> significa " + par[1] + "</li>";
    });
    html += "</ul>";
    elFicha.innerHTML = html;

    if (estado.visitados.indexOf(id) === -1) {
        estado.visitados.push(id);
        guardarEstado();
        pintarMapaProgreso();
        if (estado.visitados.length === culturas.length) {
            darSello("mapa");
        }
    }
}

culturas.forEach(function (c) {
    // Botón (accesible con teclado)
    const b = el("button", "pais", c.pais);
    b.type = "button";
    b.dataset.id = c.id;
    b.setAttribute("aria-pressed", "false");
    b.addEventListener("click", function () { seleccionar(c.id); });
    elPaises.appendChild(b);

    // Marcador en el mapa
    const g = document.createElementNS(NS, "g");
    g.setAttribute("class", "pin");
    g.setAttribute("tabindex", "0");
    g.setAttribute("role", "button");
    g.setAttribute("aria-label", c.pais);
    g.dataset.id = c.id;

    const circulo = document.createElementNS(NS, "circle");
    circulo.setAttribute("cx", c.x);
    circulo.setAttribute("cy", c.y);
    circulo.setAttribute("r", 9);

    const etiqueta = document.createElementNS(NS, "text");
    etiqueta.setAttribute("x", c.x + c.lx);
    etiqueta.setAttribute("y", c.y + c.ly);
    etiqueta.setAttribute("text-anchor", c.ancla);
    etiqueta.textContent = c.pais;

    g.appendChild(circulo);
    g.appendChild(etiqueta);
    g.addEventListener("click", function () { seleccionar(c.id); });
    g.addEventListener("keydown", function (ev) {
        if (ev.key === "Enter" || ev.key === " ") {
            ev.preventDefault();
            seleccionar(c.id);
        }
    });
    elPines.appendChild(g);
});

// Quiz de idiomas
crearQuiz({
    id: "quiz-idiomas",
    etiqueta: "Pregunta",
    sello: "idiomas",
    preguntas: [
        {
            texto: "¿Qué significa «Obrigado» en portugués?",
            opciones: ["Gracias", "Hola", "Adiós"],
            correcta: 0,
            explicacion: "«Obrigado» se usa para dar las gracias."
        },
        {
            texto: "¿Cómo se dice «hola» en criollo haitiano?",
            opciones: ["Bonjou", "Mèsi", "Orevwa"],
            correcta: 0,
            explicacion: "«Bonjou» es hola. «Mèsi» es gracias y «Orevwa» es adiós."
        },
        {
            texto: "«Jërëjëf» es una palabra de Senegal en wolof. ¿Qué significa?",
            opciones: ["Gracias", "Hola", "Perdón"],
            correcta: 0,
            explicacion: "«Jërëjëf» significa gracias."
        },
        {
            texto: "En Japón, una forma de saludar con respeto es hacer una...",
            opciones: ["Reverencia", "Palmada", "Canción"],
            correcta: 0,
            explicacion: "La pequeña reverencia es un gesto de respeto."
        },
        {
            texto: "¿Qué es la «teranga» en Senegal?",
            opciones: ["Recibir muy bien a quien llega", "Un baile de fiesta", "Una comida de Navidad"],
            correcta: 0,
            explicacion: "La teranga es la hospitalidad: hacer sentir bien a quien llega."
        }
    ]
});

/* ========== 8. MURO DE EXPERIENCIAS ========== */
// Cuando recibas un mensaje por correo y quieras publicarlo,
// copia uno de estos bloques, cambia el texto y agrégalo a la lista.
// Estos dos son ejemplos: bórralos o cámbialos.
const experiencias = [
    {
        nombre: "Ejemplo 1",
        pais: "Venezuela",
        mensaje: "Cuando llegué al colegio nuevo no entendía algunas palabras y me daba pena preguntar.",
        respuesta: "Gracias por contarlo. Preguntar es de valientes y en este canal siempre habrá espacio para hacerlo."
    },
    {
        nombre: "Ejemplo 2",
        pais: "",
        mensaje: "Creo que todos podemos aprender cosas nuevas de las personas que llegan de otros lugares.",
        respuesta: ""
    }
];

const muro = document.getElementById("muro");

function pintarMuro() {
    muro.innerHTML = "";
    if (experiencias.length === 0) {
        muro.textContent = "Aún no hay mensajes publicados. ¡Sé la primera persona en compartir!";
        return;
    }
    experiencias.forEach(function (e) {
        const art = el("article", "mensaje-muro");
        art.appendChild(el("h4", "", e.nombre + (e.pais ? " - " + e.pais : "")));
        art.appendChild(el("p", "", e.mensaje));

        if (e.respuesta) {
            const resp = el("div", "respuesta");
            resp.appendChild(el("strong", "", "Respuesta de Sin fronteras: "));
            resp.appendChild(el("span", "", e.respuesta));
            art.appendChild(resp);
        }
        muro.appendChild(art);
    });
}

/* ========== 8 y 9. ENVÍO DE FORMULARIOS ========== */
document.querySelectorAll("form[data-enviar]").forEach(function (f) {
    const msg = f.querySelector(".mensaje");
    f.addEventListener("submit", async function (ev) {
        ev.preventDefault();
        msg.textContent = "Enviando...";
        try {
            const r = await fetch(f.action, {
                method: "POST",
                body: new FormData(f),
                headers: { Accept: "application/json" }
            });
            if (!r.ok) throw new Error("fallo");
            f.reset();
            msg.textContent = f.dataset.ok;
        } catch (err) {
            msg.textContent = "No se pudo enviar. Inténtalo de nuevo en un momento.";
        }
    });
});

/* ========== INICIO ========== */
pintarDatos();
pintarSellos();
pintarMapaProgreso();
pintarMuro();