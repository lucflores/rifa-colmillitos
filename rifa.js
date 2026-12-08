(function () {
  const ESCALA = 2;
  const ANCHO = 1004;
  const CORTE_ENCABEZADO = 482;
  const MARGEN = 36;
  const SEPARACION = 16;
  const ANCHO_PANEL = (ANCHO - MARGEN * 2 - SEPARACION) / 2;
  const Y_ETIQUETAS = 486;
  const Y_GRILLA = 516;
  const ALTO_FILA = 17;
  const RELLENO_ARRIBA = 10;
  const RELLENO_ABAJO = 7;
  const SEPARACION_BLOQUES = 5;
  const RELLENO_COSTADO = 10;

  const AZUL_OSCURO = "#12285a";
  const AZUL_MARCA = "#123a8a";
  const AZUL_CLARO = "#cfe4fb";
  const AZUL_PATITA = "#3d8ee6";

  const lienzo = document.getElementById("rifa");
  const ctx = lienzo.getContext("2d");
  const botonDescargar = document.getElementById("descargar");
  const botonCompartir = document.getElementById("compartir");
  const estado = document.getElementById("estado");
  const config = window.RIFA || {};

  function altoBloque(filas) {
    return RELLENO_ARRIBA + filas * ALTO_FILA + RELLENO_ABAJO;
  }

  const ALTO_GRILLA = altoBloque(10) * 4 + altoBloque(11) + SEPARACION_BLOQUES * 4;
  const Y_PIE = Y_GRILLA + ALTO_GRILLA + 14;
  const ALTO = Y_PIE + 190;

  function formatear(n) {
    return n === 1000 ? "1000" : String(n).padStart(3, "0");
  }

  function cargarImagen(src) {
    return new Promise((resolver, rechazar) => {
      const img = new Image();
      img.onload = () => resolver(img);
      img.onerror = () => rechazar(new Error("No se pudo cargar " + src));
      img.src = src;
    });
  }

  async function leerVendidos() {
    const url = config.planillaCsv
      ? config.planillaCsv + (config.planillaCsv.includes("?") ? "&" : "?") + "t=" + Date.now()
      : "vendidos.txt?t=" + Date.now();
    const respuesta = await fetch(url, { cache: "no-store" });
    if (!respuesta.ok) throw new Error("No se pudo leer la lista de vendidos");
    return interpretarVendidos(await respuesta.text());
  }

  function interpretarVendidos(texto) {
    const vendidos = new Set();
    for (const linea of texto.split(/\r?\n/)) {
      const celdas = linea.split(",").map((c) => c.replace(/"/g, "").trim());
      const numero = celdas[0];
      if (!/^[\d.\s]+$/.test(numero)) continue;
      const n = parseInt(numero.replace(/\D/g, ""), 10);
      if (Number.isNaN(n) || n < 0 || n > 1000) continue;
      const tieneMarca = celdas.length < 2 || celdas.slice(1).some((c) => c !== "");
      if (tieneMarca) vendidos.add(n);
    }
    return vendidos;
  }

  function rectRedondeado(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function colorEn(img, x, y) {
    const c = document.createElement("canvas");
    c.width = 1;
    c.height = 1;
    const k = c.getContext("2d");
    k.drawImage(img, x, y, 1, 1, 0, 0, 1, 1);
    const [r, g, b] = k.getImageData(0, 0, 1, 1).data;
    return `rgb(${r},${g},${b})`;
  }

  function realzar(x, y, w, h, cantidad) {
    const datos = ctx.getImageData(x, y, w, h);
    const p = datos.data;
    const copia = new Uint8ClampedArray(p);
    const fila = w * 4;
    for (let j = 1; j < h - 1; j++) {
      for (let i = 1; i < w - 1; i++) {
        const k = j * fila + i * 4;
        for (let c = 0; c < 3; c++) {
          const suma =
            copia[k - fila - 4 + c] + copia[k - fila + c] + copia[k - fila + 4 + c] +
            copia[k - 4 + c] + copia[k + c] + copia[k + 4 + c] +
            copia[k + fila - 4 + c] + copia[k + fila + c] + copia[k + fila + 4 + c];
          const borroso = suma / 9;
          p[k + c] = copia[k + c] + cantidad * (copia[k + c] - borroso);
        }
      }
    }
    ctx.putImageData(datos, x, y);
  }

  function dibujarFondo(base) {
    const izquierda = colorEn(base, 4, CORTE_ENCABEZADO - 2);
    const centro = colorEn(base, ANCHO / 2, CORTE_ENCABEZADO - 2);
    const derecha = colorEn(base, ANCHO - 4, CORTE_ENCABEZADO - 2);
    const degrade = ctx.createLinearGradient(0, 0, ANCHO, 0);
    degrade.addColorStop(0, izquierda);
    degrade.addColorStop(0.5, centro);
    degrade.addColorStop(1, derecha);
    ctx.fillStyle = degrade;
    ctx.fillRect(0, 0, ANCHO, ALTO);

    for (const [cx, cy, r] of [[-40, ALTO - 60, 220], [ANCHO + 40, ALTO - 120, 260]]) {
      const mancha = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      mancha.addColorStop(0, "#bcdaf7");
      mancha.addColorStop(0.7, "#d9eafbaa");
      mancha.addColorStop(1, "#d9eafb00");
      ctx.fillStyle = mancha;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    }
  }

  function dibujarEncabezado(base) {
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(base, 0, 0, ANCHO, CORTE_ENCABEZADO, 0, 0, ANCHO, CORTE_ENCABEZADO);
    ctx.restore();
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    realzar(0, 0, ANCHO * ESCALA, CORTE_ENCABEZADO * ESCALA, 0.8);
    ctx.restore();
  }

  function dibujarPerrito(cx, cy, tam) {
    const s = tam / 20;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);

    ctx.fillStyle = "#8a4a1c";
    ctx.beginPath();
    ctx.ellipse(-8.2, -1, 3.6, 7, 0.35, 0, Math.PI * 2);
    ctx.ellipse(8.2, -1, 3.6, 7, -0.35, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#f2b46d";
    ctx.beginPath();
    ctx.ellipse(0, 0.5, 7.6, 8.2, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#fff6ea";
    ctx.beginPath();
    ctx.ellipse(0, 4.2, 4.8, 3.9, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#c8742d";
    ctx.beginPath();
    ctx.ellipse(-3.2, -3.6, 2.6, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#2b1a10";
    ctx.beginPath();
    ctx.arc(-2.8, -0.8, 1.25, 0, Math.PI * 2);
    ctx.arc(2.8, -0.8, 1.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, 2.6, 1.9, 1.3, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#2b1a10";
    ctx.lineWidth = 0.8;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, 3.6);
    ctx.lineTo(0, 5);
    ctx.moveTo(-1.8, 5.6);
    ctx.quadraticCurveTo(0, 6.8, 1.8, 5.6);
    ctx.stroke();

    ctx.fillStyle = "#ff8fa3";
    ctx.beginPath();
    ctx.ellipse(0, 6.9, 1.1, 1.2, 0, 0, Math.PI);
    ctx.fill();
    ctx.restore();
  }

  function dibujarEtiqueta(texto, cx, y) {
    const w = 186;
    const h = 24;
    ctx.fillStyle = AZUL_CLARO;
    rectRedondeado(cx - w / 2, y, w, h, h / 2);
    ctx.fill();
    ctx.fillStyle = AZUL_OSCURO;
    ctx.font = "900 17px Nunito, Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(texto, cx, y + h / 2 + 1);
  }

  function dibujarColumna(x, primerNumero, ultimoNumero, vendidos) {
    let y = Y_GRILLA;
    const anchoCelda = (ANCHO_PANEL - RELLENO_COSTADO * 2) / 10;
    for (let b = 0; b < 5; b++) {
      const filas = b === 4 ? 11 : 10;
      const alto = altoBloque(filas);
      ctx.fillStyle = "#ffffff";
      rectRedondeado(x, y, ANCHO_PANEL, alto, 9);
      ctx.fill();
      ctx.strokeStyle = "#8fa6cf";
      ctx.lineWidth = 1.2;
      ctx.stroke();

      for (let f = 0; f < filas; f++) {
        for (let c = 0; c < 10; c++) {
          const n = primerNumero + b * 100 + f * 10 + c;
          if (n > ultimoNumero) continue;
          const cx = x + RELLENO_COSTADO + anchoCelda * (c + 0.5);
          const cy = y + RELLENO_ARRIBA + ALTO_FILA * (f + 0.5);
          if (vendidos.has(n)) {
            dibujarPerrito(cx, cy, 19);
          } else {
            ctx.fillStyle = AZUL_OSCURO;
            ctx.font = "900 13px Nunito, Arial, sans-serif";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(formatear(n), cx, cy + 0.5);
          }
        }
      }
      y += alto + SEPARACION_BLOQUES;
    }
  }

  function dibujarPatita(cx, cy, tam, angulo) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angulo);
    ctx.scale(tam / 40, tam / 40);
    ctx.fillStyle = AZUL_PATITA;
    ctx.beginPath();
    ctx.ellipse(0, 8, 11, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();
    for (const [dx, dy, rx, ry, rot] of [[-14, -4, 4.6, 6, -0.4], [-5.5, -13, 4.8, 6.4, -0.12], [5.5, -13, 4.8, 6.4, 0.12], [14, -4, 4.6, 6, 0.4]]) {
      ctx.beginPath();
      ctx.ellipse(dx, dy, rx, ry, rot, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function dibujarRayitas(cx, cy, espejo) {
    ctx.save();
    ctx.translate(cx, cy);
    if (espejo) ctx.scale(-1, 1);
    ctx.strokeStyle = AZUL_MARCA;
    ctx.lineWidth = 3.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, -12); ctx.lineTo(14, -4);
    ctx.moveTo(-2, 2); ctx.lineTo(16, 4);
    ctx.stroke();
    ctx.restore();
  }

  function dibujarPie() {
    const cx = ANCHO / 2;
    let y = Y_PIE;

    ctx.fillStyle = AZUL_CLARO;
    rectRedondeado(cx - 150, y, 300, 30, 15);
    ctx.fill();
    dibujarPerrito(cx - 92, y + 15, 22);
    ctx.fillStyle = AZUL_OSCURO;
    ctx.font = "900 18px Nunito, Arial, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("Número vendido", cx - 74, y + 16);

    y += 44;
    const anchoPrecio = 340;
    const altoPrecio = 42;
    ctx.fillStyle = AZUL_MARCA;
    rectRedondeado(cx - 22 - anchoPrecio, y, anchoPrecio, altoPrecio, altoPrecio / 2);
    ctx.fill();
    ctx.fillStyle = AZUL_CLARO;
    rectRedondeado(cx + 22, y, anchoPrecio, altoPrecio, altoPrecio / 2);
    ctx.fill();
    ctx.fillStyle = AZUL_MARCA;
    ctx.fillRect(cx - 2, y + 6, 4, altoPrecio - 12);

    ctx.font = "900 25px Nunito, Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffffff";
    ctx.fillText(config.precioUno || "", cx - 22 - anchoPrecio / 2, y + altoPrecio / 2 + 1);
    ctx.fillStyle = AZUL_MARCA;
    ctx.fillText(config.precioDos || "", cx + 22 + anchoPrecio / 2, y + altoPrecio / 2 + 1);

    dibujarRayitas(cx - anchoPrecio - 60, y + 12, false);
    dibujarRayitas(cx + anchoPrecio + 60, y + 12, true);

    y += altoPrecio + 12;
    const anchoAlias = 390;
    ctx.fillStyle = AZUL_MARCA;
    rectRedondeado(cx - anchoAlias / 2, y, anchoAlias, 84, 34);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 18px Nunito, Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(config.aliasTitulo || "", cx, y + 17);
    ctx.fillStyle = "#ffffff";
    rectRedondeado(cx - anchoAlias / 2 + 7, y + 32, anchoAlias - 14, 45, 22);
    ctx.fill();
    ctx.fillStyle = AZUL_MARCA;
    ctx.font = "900 32px Nunito, Arial, sans-serif";
    ctx.fillText(config.alias || "", cx, y + 56);

    dibujarPatita(90, ALTO - 62, 66, -0.25);
    dibujarPatita(ANCHO - 90, ALTO - 62, 66, 0.25);
  }

  function dibujar(base, vendidos) {
    lienzo.width = ANCHO * ESCALA;
    lienzo.height = ALTO * ESCALA;
    ctx.setTransform(ESCALA, 0, 0, ESCALA, 0, 0);
    dibujarFondo(base);
    dibujarEncabezado(base);
    dibujarEtiqueta("000-500", MARGEN + ANCHO_PANEL / 2, Y_ETIQUETAS);
    dibujarEtiqueta("501-1000", MARGEN + ANCHO_PANEL + SEPARACION + ANCHO_PANEL / 2, Y_ETIQUETAS);
    dibujarColumna(MARGEN, 0, 500, vendidos);
    dibujarColumna(MARGEN + ANCHO_PANEL + SEPARACION, 501, 1000, vendidos);
    dibujarPie();
  }

  function nombreArchivo() {
    const hoy = new Date();
    const fecha = [hoy.getFullYear(), String(hoy.getMonth() + 1).padStart(2, "0"), String(hoy.getDate()).padStart(2, "0")].join("-");
    return `rifa-colmillitos-${fecha}.png`;
  }

  function generarArchivo() {
    return new Promise((resolver) => {
      lienzo.toBlob((blob) => resolver(new File([blob], nombreArchivo(), { type: "image/png" })), "image/png");
    });
  }

  botonDescargar.addEventListener("click", async () => {
    const archivo = await generarArchivo();
    const enlace = document.createElement("a");
    enlace.href = URL.createObjectURL(archivo);
    enlace.download = archivo.name;
    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();
    setTimeout(() => URL.revokeObjectURL(enlace.href), 5000);
  });

  botonCompartir.addEventListener("click", async () => {
    const archivo = await generarArchivo();
    try {
      await navigator.share({ files: [archivo], title: "Rifa solidaria · Colmillitos al Rescate" });
    } catch (e) {
      if (e.name !== "AbortError") estado.textContent = "No se pudo compartir; usá Descargar imagen.";
    }
  });

  async function iniciar() {
    try {
      if (document.fonts && document.fonts.load) {
        await Promise.race([
          Promise.all([document.fonts.load("900 16px Nunito"), document.fonts.load("800 16px Nunito")]),
          new Promise((r) => setTimeout(r, 3000))
        ]);
      }
      const [base, vendidos] = await Promise.all([cargarImagen("base.jpg"), leerVendidos()]);
      dibujar(base, vendidos);
      const libres = 1001 - vendidos.size;
      const hora = new Date().toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" });
      estado.textContent = `${vendidos.size} vendidos · ${libres} disponibles · actualizado ${hora}`;
      botonDescargar.disabled = false;
      const prueba = new File([new Blob()], "x.png", { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [prueba] })) {
        botonCompartir.hidden = false;
        botonCompartir.disabled = false;
      }
    } catch (e) {
      estado.textContent = "No se pudieron cargar los números. Probá recargar la página.";
      console.error(e);
    }
  }

  iniciar();
})();
