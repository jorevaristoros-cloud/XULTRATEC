"use strict";

const productosPorId = new Map(PRODUCTOS.map(producto => [producto.id, producto]));
const categorias = {
  gaming: "Gaming",
  rendimiento: "Rendimiento",
  fotografia: "Fotografía"
};
const moneda = new Intl.NumberFormat("es-PE", {
  style: "currency",
  currency: "PEN"
});
const monedaTexto = importe => moneda.format(importe);
const claveCarrito = "ultratec-carrito-v1";
const limiteCantidad = 99;

const ficha = document.querySelector("#ficha");
const carrito = document.querySelector("#carrito");
const aviso = document.querySelector("[data-toast]");
const disparadorCarrito = document.querySelector("[data-open-cart]");

let usarAlmacenamientoCarrito = true;
let cesta = leerCarrito() ?? {};
let confirmacion = null;
let temporizadorAviso;

function leerCarrito() {
  if (!usarAlmacenamientoCarrito) return null;
  let texto;
  try {
    texto = localStorage.getItem(claveCarrito);
  } catch {
    usarAlmacenamientoCarrito = false;
    return null;
  }

  let guardado;
  try {
    guardado = JSON.parse(texto ?? "{}");
  } catch {
    return {};
  }
  if (guardado === null || typeof guardado !== "object" || Array.isArray(guardado)) return {};

  return Object.fromEntries(
    Object.entries(guardado).filter(([id, cantidad]) =>
      productosPorId.has(id) && Number.isInteger(cantidad) &&
      cantidad > 0 && cantidad <= limiteCantidad
    )
  );
}

function guardarCarrito(id, cantidad) {
  if (!productosPorId.has(id) || !Number.isInteger(cantidad) ||
      cantidad < 0 || cantidad > limiteCantidad) return;

  if (cantidad > 0) {
    cesta[id] = cantidad;
  } else {
    delete cesta[id];
  }
  persistirCarrito();
}

function persistirCarrito() {
  if (!usarAlmacenamientoCarrito) return;
  try {
    localStorage.setItem(claveCarrito, JSON.stringify(cesta));
  } catch {
    // El carrito sigue disponible en la página cuando el navegador bloquea el almacenamiento.
    usarAlmacenamientoCarrito = false;
  }
}

function anunciar(mensaje) {
  clearTimeout(temporizadorAviso);
  aviso.textContent = mensaje;
  temporizadorAviso = setTimeout(() => { aviso.textContent = ""; }, 3200);
}

function urlFicha(id) {
  return `catalogo.html?equipo=${encodeURIComponent(id)}`;
}

function tarjeta(producto) {
  const enlace = urlFicha(producto.id);
  const { tipo, pulgadas, hz } = producto.pantalla;
  return `<article class="product-card">
    <a class="product-art" data-theme="${producto.categoria}" data-detail="${producto.id}"
      href="${enlace}" aria-label="Abrir ficha de ${producto.nombre}">
      <span class="product-tag">${categorias[producto.categoria]}</span>
      <img src="assets/${producto.imagen}.webp" alt="${producto.alt}" loading="lazy" decoding="async">
    </a>
    <div class="product-content">
      <h3><a href="${enlace}" data-detail="${producto.id}">${producto.nombre}</a></h3>
      <p class="product-specs"><span>${tipo} ${pulgadas}″ · ${hz} Hz</span><span>${producto.ram} GB / ${producto.almacenamiento} GB</span></p>
      <p class="product-price">${monedaTexto(producto.precio)}</p>
      <div class="product-actions">
        <a class="button outline" href="${enlace}" data-detail="${producto.id}" aria-label="Ver más de ${producto.nombre}">Ver más</a>
        <button class="button primary" type="button" data-add="${producto.id}" aria-label="Agregar al carrito: ${producto.nombre}">Agregar al carrito</button>
      </div>
    </div>
  </article>`;
}

function abrirFicha(producto) {
  const { tipo, pulgadas, hz, resolucion } = producto.pantalla;
  const especificaciones = [
    ["Pantalla", `${tipo} de ${pulgadas}″ · ${resolucion} · hasta ${hz} Hz`],
    ["RAM", `${producto.ram} GB`],
    ["Almacenamiento", `${producto.almacenamiento} GB`],
    ["Procesador", producto.procesador],
    ["Batería", producto.bateria],
    ["Carga", producto.carga],
    ["Cámaras", producto.camara],
    ["Red", producto.red]
  ];
  ficha.querySelector("[data-product-detail]").innerHTML = `
    <article class="detail-layout">
      <figure class="detail-visual"><img src="assets/${producto.imagen}.webp" alt="${producto.alt}"></figure>
      <div class="detail-info">
        <p class="eyebrow"><span></span>${categorias[producto.categoria]}</p>
        <h2 id="ficha-titulo">${producto.nombre}</h2>
        <p>${producto.variante} · ${producto.descripcion}</p>
        <dl>${especificaciones.map(([titulo, valor]) => `<div><dt>${titulo}</dt><dd>${valor}</dd></div>`).join("")}</dl>
        <a class="text-link" href="${producto.fuente}" target="_blank" rel="noopener noreferrer">Ficha oficial del fabricante</a>
        <div class="detail-actions">
          <strong>${monedaTexto(producto.precio)}</strong>
          <button class="button primary" type="button" data-add="${producto.id}">Agregar al carrito</button>
          <button class="button outline" type="button" data-open-cart>Ver carrito</button>
        </div>
        <p class="form-status" role="status" data-detail-status></p>
      </div>
    </article>`;
  ficha.showModal();
}

function lineaCarrito(producto, cantidad) {
  return `<li class="cart-row">
    <img src="assets/${producto.imagen}.webp" alt="">
    <div>
      <h3>${producto.nombre}</h3>
      <p>${producto.variante} · ${monedaTexto(producto.precio)} c/u</p>
      <div class="quantity">
        <button type="button" data-change="${producto.id}" data-step="-1" aria-label="Reducir cantidad de ${producto.nombre}">−</button>
        <output aria-label="Cantidad de ${producto.nombre}">${cantidad}</output>
        <button type="button" data-change="${producto.id}" data-step="1" aria-label="Aumentar cantidad de ${producto.nombre}" ${cantidad >= limiteCantidad ? "disabled" : ""}>+</button>
        <button class="remove" type="button" data-remove="${producto.id}" aria-label="Quitar ${producto.nombre}">Quitar</button>
      </div>
    </div>
    <strong>${monedaTexto(producto.precio * cantidad)}</strong>
  </li>`;
}

function resumenCarrito() {
  return Object.entries(cesta).reduce((resumen, [id, cantidad]) => {
    resumen.unidades += cantidad;
    resumen.total += productosPorId.get(id).precio * cantidad;
    return resumen;
  }, { unidades: 0, total: 0 });
}

function pintarCarrito(enfoque) {
  const { unidades, total } = resumenCarrito();
  const resumen = `${unidades} ${unidades === 1 ? "unidad" : "unidades"}`;
  document.querySelector("[data-cart-count]").textContent = unidades;
  disparadorCarrito.setAttribute("aria-label", `Abrir carrito, ${resumen}`);
  carrito.querySelector("[data-cart-summary]").textContent = resumen;
  carrito.querySelector("[data-cart-total]").textContent = monedaTexto(total);
  carrito.querySelector("[data-cart-footer]").hidden = unidades === 0;
  const cuerpo = carrito.querySelector("[data-cart-body]");

  if (unidades > 0) {
    cuerpo.innerHTML = `<ul>${Object.entries(cesta).map(([id, cantidad]) =>
      lineaCarrito(productosPorId.get(id), cantidad)
    ).join("")}</ul>`;
  } else if (confirmacion) {
    cuerpo.innerHTML = `<div class="empty-cart" role="status">
      <h3>Pedido simulado</h3>
      <p>${confirmacion.unidades} ${confirmacion.unidades === 1 ? "equipo" : "equipos"} · ${monedaTexto(confirmacion.total)}. No se realizó ningún cobro.</p>
      <a class="button outline" href="catalogo.html">Volver al catálogo</a>
    </div>`;
  } else {
    cuerpo.innerHTML = `<div class="empty-cart">
      <h3>Tu carrito está vacío</h3>
      <p>Agrega un equipo desde el catálogo.</p>
      <a class="button outline" href="catalogo.html">Explorar catálogo</a>
    </div>`;
  }

  if (enfoque && carrito.open) {
    const actual = cuerpo.querySelector(enfoque);
    const siguiente = actual && !actual.disabled ? actual : cuerpo.querySelector("button:not(:disabled), a");
    (siguiente ?? carrito.querySelector("[data-close-dialog]")).focus();
  }
}

function agregarProducto(id, boton) {
  cesta = leerCarrito() ?? cesta;
  const producto = productosPorId.get(id);
  const cantidad = cesta[id] ?? 0;
  const mensaje = cantidad >= limiteCantidad
    ? "Alcanzaste el límite de unidades por equipo."
    : `${producto.nombre} agregado al carrito.`;
  if (cantidad < limiteCantidad) {
    confirmacion = null;
    guardarCarrito(id, cantidad + 1);
    pintarCarrito();
  }

  if (ficha.contains(boton)) {
    ficha.querySelector("[data-detail-status]").textContent = mensaje;
  } else {
    anunciar(mensaje);
  }
}

function abrirCarrito() {
  if (ficha.open) ficha.close();
  cesta = leerCarrito() ?? cesta;
  confirmacion = null;
  pintarCarrito();
  carrito.showModal();
  carrito.querySelector("[data-close-dialog]").focus();
}

document.addEventListener("click", event => {
  const boton = event.target.closest("a, button");
  if (!boton) return;

  if (boton.hasAttribute("data-open-cart")) abrirCarrito();
  if (boton.hasAttribute("data-close-dialog")) boton.closest("dialog").close();

  const { detail, add, change, step, remove } = boton.dataset;
  if (detail && productosPorId.has(detail) && !event.metaKey && !event.ctrlKey &&
      !event.shiftKey && !event.altKey) {
    event.preventDefault();
    abrirFicha(productosPorId.get(detail));
  }
  if (add && productosPorId.has(add)) agregarProducto(add, boton);

  if (change || remove) {
    const id = change ?? remove;
    if (!productosPorId.has(id) || (change && step !== "1" && step !== "-1")) return;
    cesta = leerCarrito() ?? cesta;
    const cantidad = change ? (cesta[id] ?? 0) + Number(step) : 0;
    guardarCarrito(id, Math.max(0, Math.min(limiteCantidad, cantidad)));
    pintarCarrito(`[data-change="${id}"][data-step="${step ?? "1"}"]`);
  }

  if (boton.hasAttribute("data-simulate")) {
    cesta = leerCarrito() ?? cesta;
    const resumen = resumenCarrito();
    if (resumen.unidades > 0) {
      confirmacion = resumen;
      cesta = {};
      persistirCarrito();
    }
    pintarCarrito(".empty-cart a");
  }
});

for (const dialogo of [ficha, carrito].filter(Boolean)) {
  dialogo.addEventListener("click", event => {
    if (event.target !== dialogo) return;
    const borde = dialogo.getBoundingClientRect();
    if (event.clientX < borde.left || event.clientX > borde.right ||
        event.clientY < borde.top || event.clientY > borde.bottom) dialogo.close();
  });
}

window.addEventListener("storage", event => {
  if (event.key === claveCarrito || event.key === null) {
    cesta = leerCarrito() ?? cesta;
    pintarCarrito();
  }
});
window.addEventListener("pageshow", () => {
  cesta = leerCarrito() ?? cesta;
  pintarCarrito();
});

const destacados = document.querySelector("[data-featured]");
if (destacados) destacados.innerHTML = PRODUCTOS.slice(0, 3).map(tarjeta).join("");

const catalogo = document.querySelector("[data-catalog]");
if (catalogo) {
  const buscador = document.querySelector("[data-search]");
  const filtros = document.querySelectorAll("[data-filter]");
  const resultados = document.querySelector("[data-results]");
  const normalizar = texto => texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
  let categoriaActiva = "todos";

  function mostrarCatalogo() {
    const consulta = normalizar(buscador.value.trim());
    const modelos = PRODUCTOS.filter(producto =>
      (categoriaActiva === "todos" || producto.categoria === categoriaActiva) &&
      normalizar(producto.nombre).includes(consulta)
    );
    resultados.textContent = `${modelos.length} ${modelos.length === 1 ? "equipo" : "equipos"}`;
    catalogo.innerHTML = modelos.map(tarjeta).join("") ||
      '<p class="empty-results">No hay modelos que coincidan. Prueba otro nombre o categoría.</p>';
  }

  for (const filtro of filtros) {
    filtro.addEventListener("click", () => {
      categoriaActiva = filtro.dataset.filter;
      filtros.forEach(opcion => opcion.setAttribute("aria-pressed", String(opcion === filtro)));
      mostrarCatalogo();
    });
  }
  buscador.addEventListener("input", mostrarCatalogo);
  mostrarCatalogo();

  const seleccionado = productosPorId.get(new URLSearchParams(location.search).get("equipo"));
  if (seleccionado) abrirFicha(seleccionado);
}

const menu = document.querySelector("[data-menu]");
const navegacion = document.querySelector("#navegacion");

function alternarMenu(abierto) {
  navegacion.toggleAttribute("data-open", abierto);
  menu.setAttribute("aria-expanded", String(abierto));
  menu.setAttribute("aria-label", abierto ? "Cerrar menú" : "Abrir menú");
}

menu.addEventListener("click", () => alternarMenu(!navegacion.hasAttribute("data-open")));
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && navegacion.hasAttribute("data-open")) {
    alternarMenu(false);
    if (!ficha.open && !carrito.open) menu.focus();
  }
});
document.addEventListener("click", event => {
  if (!menu.contains(event.target) && !navegacion.contains(event.target)) alternarMenu(false);
});

const formulario = document.querySelector("[data-contact-form]");
if (formulario) {
  const campos = [...formulario.querySelectorAll("input, textarea")];
  const estado = formulario.querySelector("[data-form-status]");
  const textosVacios = {
    nombre: "Escribe tu nombre.",
    correo: "Escribe tu correo electrónico.",
    mensaje: "Escribe un mensaje."
  };
  let intentoEnvio = false;

  function errorDelCampo(campo) {
    const valor = campo.value.trim();
    if (!valor) return textosVacios[campo.name];
    if (valor.length > campo.maxLength) return "El texto supera el límite de caracteres.";

    if (campo.name === "nombre") {
      const letras = valor.match(/\p{L}/gu)?.length ?? 0;
      if (letras < campo.minLength || !/^[\p{L}\p{M} .’'‐‑-]+$/u.test(valor)) {
        return "Escribe un nombre con al menos 2 letras y sin números.";
      }
    }
    if (campo.name === "correo" && (campo.validity.typeMismatch || campo.validity.patternMismatch)) {
      return "Escribe un correo válido, por ejemplo nombre@ejemplo.com.";
    }
    if (campo.name === "mensaje" && valor.length < campo.minLength) {
      return "El mensaje debe tener al menos 5 caracteres.";
    }
    return "";
  }

  function validarCampo(campo) {
    const mensaje = errorDelCampo(campo);
    const avisoCampo = document.getElementById("error-" + campo.id);
    campo.setCustomValidity(mensaje);
    if (mensaje) {
      campo.setAttribute("aria-invalid", "true");
    } else {
      campo.removeAttribute("aria-invalid");
    }
    avisoCampo.textContent = mensaje;
    avisoCampo.hidden = !mensaje;
    return !mensaje;
  }

  for (const campo of campos) {
    campo.addEventListener("blur", () => {
      if (intentoEnvio || campo.value !== "") validarCampo(campo);
    });
    campo.addEventListener("input", () => {
      if (estado.dataset.state === "success") estado.textContent = "";
      if (intentoEnvio || campo.hasAttribute("aria-invalid")) {
        validarCampo(campo);
        if (estado.dataset.state === "error" && campos.every(c => !c.hasAttribute("aria-invalid"))) {
          estado.textContent = "";
        }
      }
    });
  }

  formulario.addEventListener("submit", event => {
    event.preventDefault();
    intentoEnvio = true;
    const invalidos = campos.filter(campo => !validarCampo(campo));
    if (invalidos.length) {
      estado.dataset.state = "error";
      estado.textContent = "Revisa los campos señalados.";
      invalidos[0].focus();
      return;
    }

    intentoEnvio = false;
    formulario.reset();
    estado.dataset.state = "success";
    estado.textContent = "Envío simulado. Tu mensaje no salió de esta página.";
  });
  formulario.noValidate = true;
  formulario.querySelector("button[type='submit']").disabled = false;
}

const anuncioPortada = document.querySelector("[data-hero-ad]");
if (anuncioPortada) {
  const iniciarSinSonido = () => {
    anuncioPortada.muted = true;
    anuncioPortada.play().catch(() => {});
  };

  anuncioPortada.addEventListener("click", () => {
    if (!anuncioPortada.muted && !anuncioPortada.paused) return;
    anuncioPortada.muted = false;
    anuncioPortada.play().catch(iniciarSinSonido);
  });
}

const trailer = document.querySelector("[data-scroll-trailer]");
if (trailer) {
  const observador = new IntersectionObserver(([entrada]) => {
    if (entrada.intersectionRatio < 0.25) return;
    if (!trailer.paused || trailer.ended || trailer.currentTime > 0) {
      observador.disconnect();
      return;
    }
    trailer.play().then(() => observador.disconnect()).catch(() => {});
  }, { threshold: 0.25 });
  observador.observe(trailer);
}
