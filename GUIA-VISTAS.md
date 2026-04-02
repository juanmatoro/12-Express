# Guia de Vistas - Como funciona el sistema de vistas en Express

## La diferencia con un front separado (React, Vue, etc.)

Cuando trabajas con un front separado, el flujo es:

```
Navegador pide /home → Servidor devuelve un HTML casi vacio
                     → El navegador descarga el JS de React
                     → React construye la pagina en el navegador
```

En este proyecto **no hay React ni ningun framework de frontend**. El flujo es:

```
Navegador pide /home → Express ejecuta HomeView.render() en el SERVIDOR
                     → render() devuelve un STRING con el HTML completo
                     → res.send() envia ese string al navegador
                     → El navegador solo lo muestra, no construye nada
```

**Las vistas son funciones de TypeScript que devuelven strings de HTML.** Nada mas. No hay magia, no hay framework, no hay compilacion de templates. Son funciones que concatenan strings.

---

## El concepto: piezas de un puzzle

Cada vista genera un **trozo de HTML** como string. Luego se ensamblan dentro de una vista mayor:

```
HomeView.render() genera:
┌──────────────────────────────────┐
│ <!doctype html>                  │
│ <html>                           │
│   <head>...</head>               │
│   <body>                         │
│     ┌────────────────────────┐   │
│     │ HeaderView.render()    │   │  ← string de HTML del header
│     └────────────────────────┘   │
│     ┌────────────────────────┐   │
│     │ MainView.render()      │   │  ← string de HTML del contenido
│     └────────────────────────┘   │
│     ┌────────────────────────┐   │
│     │ FooterView.render()    │   │  ← string de HTML del footer
│     └────────────────────────┘   │
│   </body>                        │
│ </html>                          │
└──────────────────────────────────┘
```

`HomeView` es la **pagina completa** (con `<html>`, `<head>`, etc.). Dentro usa template literals de JavaScript para insertar las otras vistas:

```typescript
const template = `
    <body>
        ${HeaderView.render()}      // se reemplaza por el HTML del header
        ${MainView.render('Pepe')}  // se reemplaza por el HTML del main
        ${FooterView.render()}      // se reemplaza por el HTML del footer
    </body>
`;
```

Es exactamente igual que hacer:

```javascript
const nombre = 'Pepe';
const saludo = `Hola ${nombre}`;  // → "Hola Pepe"
```

Pero en vez de insertar un nombre, insertamos **trozos de HTML**.

---

## Los dos tipos de vistas que existen en el proyecto

### Tipo 1: Vista simple (sin CSS propio)

Ejemplo: `src/views/main.ts`

```typescript
export class MainView {
    static render = (name: string) => {
        const template = /*html*/`
            <main>
                <p>${name}</p>
            </main>
        `;
        return template;
    };
}
```

Caracteristicas:

- Solo tiene un metodo estatico `render()` que devuelve un string de HTML.
- **No hereda** de ninguna clase base.
- **No tiene CSS propio** (usa los estilos globales de la pagina).
- **No tiene constructor** — no necesita crear una instancia.
- Se llama directamente: `MainView.render('Pepe')` → `"<main><p>Pepe</p></main>"`.
- `/*html*/` es un comentario que activa el syntax highlighting de HTML en VS Code (con la extension `es6-string-html`). No afecta al codigo.

**Cuando usar este tipo:** Cuando tu vista es simple y no necesita CSS propio.

---

### Tipo 2: Vista con CSS propio (hereda de View)

Ejemplo: `src/views/header/header.ts`

Estas vistas tienen su propia carpeta con un fichero CSS:

```
src/views/header/
    header.ts     ← la vista
    header.css    ← su CSS

src/views/footer/
    footer.ts     ← la vista
    footer.css    ← su CSS
```

Primero, la clase base abstracta `src/views/types/view.ts`:

```typescript
import { readFileSync } from 'node:fs';

export abstract class View {
    template!: string;
    css: string;

    constructor(name: string) {
        this.css = readFileSync(`./src/views/${name}/${name}.css`, {
            encoding: 'utf8',
        });
    }

    abstract setTemplate(): void;
}
```

Explicacion:

- `abstract class View` — no se puede instanciar directamente (`new View()` daria error). Solo sirve como base para que otras clases hereden de ella.
- `template!: string` — propiedad que contendra el HTML final. El `!` le dice a TypeScript "confia en que se asignara despues" (lo asigna `setTemplate()`).
- `css: string` — propiedad que contendra el CSS leido del fichero.
- `constructor(name)` — recibe el nombre de la vista (ej: `'header'`) y lee el fichero CSS automaticamente: `./src/views/header/header.css`. Usa `readFileSync` porque se ejecuta una sola vez al arrancar el servidor.
- `abstract setTemplate()` — cada vista hija **debe** implementar este metodo. Es un contrato: "si heredas de View, tienes que definir como se genera tu HTML".

Ahora la vista hija `src/views/header/header.ts`:

```typescript
import { View } from '../types/view.ts';

export class HeaderView extends View {
    static viewName = 'header'

    static render() {
        return new HeaderView().template;
    }

    constructor() {
        super(HeaderView.viewName)
        this.setTemplate();
    }

    setTemplate(): void {
        this.template = /*html*/ `
            <style>
                ${this.css}
            </style>
            <header class="header">
                <nav>
                    <app-menu data-type="mobile-menu"></app-menu>
                    <app-menu data-type="full-menu"></app-menu>
                </nav>
            </header>
        `;
    }
}
```

El flujo paso a paso cuando alguien llama a `HeaderView.render()`:

```
1. HeaderView.render()
   │
2. └─ new HeaderView()           ← crea una instancia
      │
3.    └─ super('header')         ← llama al constructor de View
         │
4.       └─ readFileSync(        ← View lee el CSS del fichero
              './src/views/header/header.css'
            )
         └─ this.css = "..."     ← guarda el CSS como string
      │
5.    └─ this.setTemplate()      ← genera el HTML con el CSS incrustado
         │
6.       └─ this.template = `    ← el HTML final queda en this.template
              <style>
                  ${this.css}    ← aqui se inserta el CSS leido
              </style>
              <header>...</header>
            `
   │
7. └─ return this.template       ← devuelve el string HTML+CSS
```

**Cuando usar este tipo:** Cuando tu vista necesita CSS propio aislado. El CSS se incrusta con `<style>` directamente en el HTML.

---

## Como se conecta todo con Express

En `src/app.ts`:

```typescript
app.use('/home', (_req, res) => {
    res.send(HomeView.render())
})
```

Paso a paso:

1. El navegador pide `http://localhost:3003/home`.
2. Express encuentra la ruta `/home` y ejecuta el callback.
3. `HomeView.render()` se ejecuta **en el servidor** (en Node.js, no en el navegador).
4. Dentro, llama a `HeaderView.render()`, `MainView.render()`, `FooterView.render()`.
5. Cada uno devuelve su trozo de HTML como string.
6. Se concatenan todos dentro del template de HomeView.
7. El resultado es **un unico string gigante** con todo el HTML de la pagina.
8. `res.send(string)` envia ese string al navegador con `Content-Type: text/html`.
9. El navegador recibe HTML puro y lo renderiza directamente.

**El navegador NO ejecuta TypeScript.** Todo el TypeScript se ejecuta en el servidor. El navegador solo recibe el resultado: un string de HTML.

---

## Comparacion visual: Front separado vs SSR con vistas

### Con React (front separado):

```
Servidor                          Navegador
────────                          ─────────

Peticion GET /home ───────────>

<── HTML casi vacio ──────────    <div id="root"></div>
<── bundle.js (React) ───────
                                  React se ejecuta
                                  fetch('/api/products')
                                  Construye el DOM
                                  Pinta la pagina
```

El **trabajo pesado** lo hace el **navegador**.

### Con vistas SSR (este proyecto):

```
Servidor                          Navegador
────────                          ─────────

Peticion GET /home ───────────>

HomeView.render()
  HeaderView.render()
  MainView.render()
  FooterView.render()

<── HTML COMPLETO ────────────    Muestra la pagina
                                  (no necesita JS para pintar)
```

El **trabajo pesado** lo hace el **servidor**.

---

## Resumen: reglas simples

| Concepto | Que es |
|----------|--------|
| Una "vista" | Una funcion/clase que devuelve un **string de HTML** |
| `render()` | Metodo que genera y devuelve el string |
| `${OtraVista.render()}` | Insertar el HTML de otra vista dentro del template literal |
| `res.send(vista.render())` | Enviar el HTML generado al navegador |
| Template literal `` ` ` `` | String de JS que permite interpolar variables con `${}` |
| `/*html*/` | Comentario para activar syntax highlighting en VS Code |
| `extends View` | Hereda la capacidad de leer CSS automaticamente |
| Vista simple | Solo `render()` que devuelve un string. Sin CSS propio |
| Vista con CSS | Hereda de `View`, tiene carpeta propia con fichero `.css` |
