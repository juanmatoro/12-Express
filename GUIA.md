# Guia paso a paso - Challenge Express

## Contexto del proyecto

Tu proyecto ya tiene una base funcional con una API de **Notes**. El reto es crear un sistema de **Productos** con varias paginas y un CRUD completo. A continuacion tienes los pasos ordenados para completar el challenge.

---

## Indice

### Paso 0 — Estructura base del proyecto (ya hecha)
- [env.ts — Validacion de variables de entorno](#srcenvts--validacion-de-variables-de-entorno)
- [index.ts — Punto de entrada del servidor](#srcindexts--punto-de-entrada-del-servidor)
- [app.ts — Configuracion de Express](#srcappts--configuracion-de-express)
- [errors/http-error.ts — Error personalizado](#srcerrorshttp-errorts--error-personalizado)
- [middleware/error-handler.ts — Middleware de errores](#srcmiddlewareerror-handlerts--middleware-de-errores)
- [middleware/customs.ts — Middlewares personalizados](#srcmiddlewarecustomsts--middlewares-personalizados)
- [config/db-config.ts — Configuracion de la base de datos](#srcconfigdb-configts--configuracion-de-la-base-de-datos)
- [types/repo.ts — Interfaz del repositorio](#srctypesrepots--interfaz-del-repositorio)

### FASE 1 — Estructura base y paginas
- [Paso 1: Instalar dependencias y configurar](#paso-1-instalar-dependencias-y-configurar) ✅
- [Paso 2: Crear el modelo de Producto](#paso-2-crear-el-modelo-de-producto) ✅
- [Paso 3: Anadir los productos al fichero de datos JSON](#paso-3-anadir-los-productos-al-fichero-de-datos-json) ✅
- [Paso 4: Crear el repositorio de productos](#paso-4-crear-el-repositorio-de-productos-servicio-de-datos) ✅
- [Paso 5: Crear el controlador de productos](#paso-5-crear-el-controlador-de-productos) ✅
- [Paso 6: Crear las rutas de productos](#paso-6-crear-las-rutas-de-productos) ✅
- [Paso 7: Registrar las rutas en app.ts](#paso-7-registrar-las-rutas-en-appts) ✅
- [Paso 8: Crear la pagina Home (SSR)](#paso-8-crear-la-pagina-home-ssr---server-side-rendering) ⬜
- [Paso 9: Crear la pagina de Productos (CSR)](#paso-9-crear-la-pagina-de-productos-csr---client-side-rendering) ⬜
- [Paso 10: Crear la pagina de Detalle de Producto (CSR)](#paso-10-crear-la-pagina-de-detalle-de-producto-csr) ⬜
- [Paso 11: Crear la pagina About (SSG)](#paso-11-crear-la-pagina-about-ssg---static-site-generation) ⬜

### FASE 2 — CRUD completo de productos
- [Paso 12: Completar controlador y rutas con create, update, delete](#paso-12-completar-controlador-y-rutas-con-create-update-delete) ⬜
- [Paso 13: Formulario para crear un producto](#paso-13-formulario-para-crear-un-producto) ⬜
- [Paso 14: Formulario para editar un producto](#paso-14-formulario-para-editar-un-producto) ⬜
- [Paso 15: Boton para borrar un producto](#paso-15-boton-para-borrar-un-producto) ⬜
- [Paso 16: Verificar la persistencia en JSON](#paso-16-verificar-la-persistencia-en-json) ⬜

### Anexos
- [Resumen de ficheros a crear/modificar](#resumen-de-ficheros-a-crearmodificar)
- [Orden recomendado de trabajo](#orden-recomendado-de-trabajo)
- [Conceptos clave para el examen](#conceptos-clave-para-el-examen)

---

## PASO 0: Entender la estructura base del proyecto (ya hecha)

Antes de tocar nada, es importante entender los ficheros que ya existen y que hacen. Estos ficheros son la **base** sobre la que construimos todo lo demas.

### `src/env.ts` — Validacion de variables de entorno

```typescript
import * as z from "zod";
import { ZodError } from "zod";
```

Importamos Zod (para validar) y `ZodError` (para capturar errores de validacion).

```typescript
export const EnvSchema = z.object({
  PORT: z.coerce.number(),
  NODE_ENV: z.enum(['dev', 'prod', 'test']),
  DEBUG: z.string().optional()
});
```

Definimos un schema que valida las variables de entorno:

- `PORT: z.coerce.number()` — `coerce` convierte el string del `.env` a numero automaticamente. Si pones `PORT=3003`, lo convierte a `3003` (numero).
- `NODE_ENV: z.enum([...])` — solo acepta uno de los valores listados: `'dev'`, `'prod'` o `'test'`. Cualquier otro valor lanza error.
- `DEBUG: z.string().optional()` — opcional, es el patron de debug que usa la libreria `debug`.

```typescript
export type Env = z.infer<typeof EnvSchema>
```

Extrae el tipo TypeScript del schema (igual que hacemos con Product).

```typescript
export let env: Env
try {
    env = EnvSchema.parse(process.env)
} catch (error) {
    console.log(error as ZodError)
    process.exit(1)
}
```

Intentamos validar `process.env` contra el schema. Si falta alguna variable obligatoria o tiene un valor invalido, el servidor **no arranca** y muestra el error. `process.exit(1)` mata el proceso con codigo de error.

---

### `src/index.ts` — Punto de entrada del servidor

```typescript
import { createServer, type ServerResponse } from 'node:http';
import debug from 'debug';
import { app } from './app.ts';
import type { HttpError } from './errors/http-error.ts';
import { env } from './env.ts';
```

- `createServer` — funcion nativa de Node.js para crear un servidor HTTP.
- `debug` — libreria para logs de desarrollo. Solo se muestran si la variable `DEBUG` coincide con el patron.
- `app` — nuestra aplicacion Express (la importamos de `app.ts`).
- `HttpError` — nuestro tipo de error personalizado (solo se importa como tipo, no como valor).
- `env` — las variables de entorno ya validadas.

```typescript
const log = debug('12-express:index');
const port = env.PORT || 3000;
```

- `debug('12-express:index')` — crea un logger con ese namespace. Los mensajes solo se muestran si `DEBUG=12-express*` esta en el `.env`.
- `port` — usa el puerto del `.env`, o 3000 por defecto.

```typescript
const server = createServer(app);
log('Server created');
```

Creamos el servidor HTTP y le pasamos nuestra app Express como handler. Cada peticion que llegue sera procesada por Express.

```typescript
const listenManager = () => {
    const addr = server.address();
    if (addr === null) return;
    let bind;
    if (typeof addr === 'string') {
        bind = 'pipe ' + addr;
    } else {
        bind =
            addr.address === '::'
                ? `http://localhost:${addr?.port}`
                : `${addr.address}:${addr?.port}`;
    }
    if (env.NODE_ENV !== 'dev') {
        console.log(`Server listening on ${bind}`);
    } else {
        log(`Servidor escuchando en ${bind}`);
    }
};
```

Esta funcion se ejecuta cuando el servidor empieza a escuchar. Su unico trabajo es mostrar un mensaje con la URL donde esta corriendo. `server.address()` puede devolver un string (pipe Unix) o un objeto con `address` y `port`. El `::` significa "todas las interfaces" en IPv6, y lo reemplazamos por `localhost` para que sea mas legible. En modo `dev` usa `debug` (mensajes coloreados), en produccion usa `console.log`.

```typescript
const errorManager = (error: HttpError, response: ServerResponse) => {
    if (!('statusCode' in error)) {
        error = {
            ...new Error('Internal Server Error'),
            status: 500,
            statusMessage: 'Internal Server Error',
        };
    }
    const errorInfo = `Error ${error.status}: ${error.statusMessage}`;
    response.statusCode = error.status;
    response.statusMessage = error.statusMessage;
    log(errorInfo, error.message);
    response.end(errorInfo);
};
```

Maneja errores a nivel de servidor (no de Express). Por ejemplo, si el puerto ya esta ocupado. Comprueba si el error tiene `statusCode`; si no, crea uno generico 500. Luego envia la respuesta con el codigo de error.

```typescript
server.on('listening', listenManager);
server.on('error', errorManager);
server.listen(port);
```

- `server.on('listening', ...)` — cuando el servidor arranca, ejecuta `listenManager`.
- `server.on('error', ...)` — si hay un error (puerto ocupado, etc.), ejecuta `errorManager`.
- `server.listen(port)` — **arranca** el servidor en el puerto indicado.

---

### `src/app.ts` — Configuracion de Express

```typescript
import express from 'express';
import debug from 'debug';
import morgan from 'morgan';
import cors from 'cors';
import { errorHandler } from './middleware/error-handler.ts';
import { NotesController } from './controller/notes.ts';
import { NotesRepoJson } from './services/notes-repo-json.ts';
import notesRouter from './router/notes.ts';
import { HomeView } from './views/home.ts';
```

Importamos todo lo necesario:

- `express` — el framework web.
- `morgan` — middleware que loguea cada peticion HTTP (metodo, URL, status, tiempo).
- `cors` — middleware que permite peticiones desde otros origenes (necesario si el frontend esta en otro dominio/puerto).
- El resto son nuestros ficheros: error handler, controlador, repositorio, router y vista.

```typescript
const log = debug('12-express:app');
export const app = express();
app.disable('x-powered-by');
log('Express app created');
```

- `express()` — crea la aplicacion Express.
- `app.disable('x-powered-by')` — oculta la cabecera que dice "Express" por seguridad (para que un atacante no sepa que framework usas).

```typescript
app.use(morgan('dev'));
app.use(
    cors({
        origin: '*',
    }),
);
app.use(express.json());
app.use(express.urlencoded());
app.use(express.static('./public'));
```

Estos son los **middlewares globales**. Se ejecutan en **orden** para cada peticion:

1. `morgan('dev')` — loguea cada peticion: `GET /api/notes 200 3ms`.
2. `cors({ origin: '*' })` — permite peticiones desde cualquier origen. El `*` significa "todos".
3. `express.json()` — parsea el body de peticiones con `Content-Type: application/json`. Sin esto, `req.body` seria `undefined`.
4. `express.urlencoded()` — parsea el body de formularios HTML (`Content-Type: application/x-www-form-urlencoded`).
5. `express.static('./public')` — sirve ficheros estaticos de la carpeta `public`. Si pides `/styles.css`, busca `public/styles.css`.

```typescript
const repo = new NotesRepoJson();
const controller = new NotesController(repo);
```

Creamos el repositorio (acceso a datos) y el controlador (logica de negocio). El controlador recibe el repo por **inyeccion de dependencias**: asi podriamos cambiar el repo (por ejemplo, usar una base de datos real) sin tocar el controlador.

```typescript
app.use('/home', (_req, res) => {
    res.send(HomeView.render())
})
```

Ruta para la pagina Home. `HomeView.render()` genera el HTML en el servidor (SSR) y `res.send()` lo envia al navegador.

```typescript
app.use('/api/notes', notesRouter(controller));
```

Monta el router de notes en `/api/notes`. Todas las rutas dentro del router se anaden a ese prefijo: `router.get('/')` se convierte en `GET /api/notes/`.

```typescript
app.use((_req, res) => {
    res.status(404);
    res.statusMessage = 'Not Found';
    res.json({
        message: 'Resource not found',
    });
    return;
});
```

**Middleware 404.** Si ninguna ruta anterior coincide, llega aqui. Responde con un JSON y status 404. Va al final de todas las rutas.

```typescript
app.use(errorHandler);
```

**Middleware de errores.** Express lo reconoce como error handler porque tiene 4 parametros (error, req, res, next). Captura cualquier error lanzado por los controladores.

---

### `src/errors/http-error.ts` — Error personalizado

```typescript
export class HttpError extends Error {
    status: number
    statusMessage: string
    constructor(
        status: number,
        statusMessage?: string,
        message?: string | undefined,
        options?: ErrorOptions | undefined,
    ) {
        super(message, options);
        this.status = status
        this.statusMessage = statusMessage || ''
    }
}
```

Extiende la clase `Error` nativa de JavaScript anadiendo `status` (codigo HTTP como 404, 500) y `statusMessage` (texto como "Not Found"). `super(message, options)` llama al constructor de `Error` para que se comporte como un error normal (con `message`, `stack`, etc.). Usamos esto en los controladores para lanzar errores con informacion HTTP.

---

### `src/middleware/error-handler.ts` — Middleware de errores

```typescript
import type { Request, Response, NextFunction } from 'express';
import debug from 'debug';
import { HttpError } from '../errors/http-error.ts';
import { ZodError } from 'zod';

const log = debug('12-express:error-handler');
log('Error handler loaded');
```

Importaciones y creacion del logger de debug.

```typescript
export const errorHandler = (
    error: Error,
    _req: Request,
    res: Response,
    _next: NextFunction,
) => {
```

Express sabe que es un **error handler** porque tiene **4 parametros** (aunque no usemos `_req` y `_next`). Si tuviera 3, Express lo trataria como middleware normal.

```typescript
    log(error?.message);
    res.statusCode = 500;
    res.statusMessage = 'Internal Server Error';
```

Por defecto asumimos error 500 (error interno del servidor).

```typescript
    if (error instanceof HttpError) {
        res.statusCode = error.status;
        res.statusMessage = error.statusMessage;
        res.send(error.message);
    } else if (error instanceof ZodError) {
        res.statusCode = 400;
        res.statusMessage = 'Bad Request';
        res.json(error.issues);
    } else if (error instanceof Error) {
        res.send(error.message);
    } else {
        res.send(error);
    }
```

Comprueba **que tipo de error** es y responde de forma distinta:

- `HttpError` — nuestro error personalizado. Usa el status y mensaje que le pasamos (404 Not Found, etc.).
- `ZodError` — error de validacion de Zod. Responde 400 (Bad Request) con los detalles de que campo fallo.
- `Error` generico — envia solo el mensaje con status 500.
- Cualquier otra cosa — la envia tal cual.

---

### `src/middleware/customs.ts` — Middlewares personalizados

```typescript
export const customLogger = () => {
    return (req: Request, _res: Response, next: NextFunction) => {
        log(`[${req.method}] ${req.url}`);
        next();
        return;
    };
};
```

**Patron factory**: `customLogger()` es una funcion que **devuelve** un middleware. El middleware loguea el metodo y la URL de cada peticion, y luego llama a `next()` para pasar al siguiente middleware. Sin `next()`, la peticion se quedaria colgada.

```typescript
export const customHeaders = (brand: string) => {
    return (req: Request, res: Response, next: NextFunction) => {
        res.setHeader('X-Owner', brand);
        next();
        return;
    };
};
```

Otro factory que anade una cabecera personalizada `X-Owner` a cada respuesta. El parametro `brand` permite configurar el valor al registrarlo: `app.use(customHeaders('MiEmpresa'))`.

---

### `src/config/db-config.ts` — Configuracion de la base de datos

```typescript
import { join, resolve } from 'node:path';
import debug from 'debug';

const log = debug('12-express:config');

export const configDB = () => {
    log('Running config db/file connection');
    const __dirname = resolve('.');
    const file = join(__dirname, 'src', 'data', 'db.json');
    return file
}
```

- `resolve('.')` — obtiene la ruta absoluta del directorio actual del proyecto.
- `join(...)` — une las partes de la ruta de forma segura (funciona en Windows y Mac/Linux). El resultado seria algo como `/Users/torito/Desktop/12.Express/src/data/db.json`.
- Devuelve la ruta al fichero JSON que usamos como "base de datos".
- Tener esto en un fichero separado permite cambiarlo facilmente (por ejemplo, usar un fichero diferente en tests).

---

### `src/types/repo.ts` — Interfaz del repositorio

```typescript
export interface Repository<T extends WithId> {
    read: () => Promise<T[]>;
    readById: (id: T['id']) => Promise<T>;
    search?: (q: Query<T>) => Promise<T[]>
    create: (data: Omit<T, 'id'>) => Promise<T>;
    updateById: (
        id: T['id'],
        data: Omit<Partial<T>, 'id'>,
    ) => Promise<T>;
    replaceById?: (data: T) =>  Promise<T>
    deleteById: (id: T['id']) => Promise<T>;
}
```

Es una **interfaz generica** (`<T>`). Define el **contrato** que debe cumplir cualquier repositorio:

- `T extends WithId` — el tipo `T` debe tener al menos un campo `id`.
- `read()` — devuelve un array de todos los elementos. `Promise<T[]>` porque es asincrono (lee de fichero/DB).
- `readById(id)` — devuelve un solo elemento por su id.
- `search?(q)` — **opcional** (`?`). Busqueda por query.
- `create(data)` — crea un elemento. Recibe `Omit<T, 'id'>` (todo menos el id, porque el id lo genera el servidor).
- `updateById(id, data)` — actualiza parcialmente. `Partial<T>` hace todos los campos opcionales.
- `replaceById?(data)` — **opcional**. Reemplaza el elemento completo (PUT).
- `deleteById(id)` — elimina por id y devuelve el elemento eliminado.

Todos devuelven `Promise` porque las operaciones de lectura/escritura son asincronas.

```typescript
export interface WithId { id: string }
```

Interfaz auxiliar: cualquier cosa con un campo `id` de tipo string.

```typescript
export type Query<T> = Record<keyof T, unknown>
```

Tipo para las queries de busqueda: un objeto cuyas claves son las mismas que las de `T` (name, price, etc.) y los valores son `unknown` (cualquier cosa).

---

## FASE 1 - Estructura base y paginas

### Paso 1: Instalar dependencias y configurar

```bash
npm install
```

Luego crea tu fichero `.env` a partir del sample:

```bash
cp .env.sample .env
```

Edita `.env` y pon un puerto, por ejemplo:

```
PORT=3003
NODE_ENV=dev
DEBUG=12-express*
```

Verifica que el servidor arranca:

```bash
npm run dev
```

---

### Paso 2: Crear el modelo de Producto

**Fichero de referencia:** `src/entities/note.ts`

**Fichero a crear:** `src/entities/product.ts`

#### Explicacion linea a linea

```typescript
import * as z from 'zod';
```

Importamos la libreria **Zod**. Zod sirve para validar datos en tiempo de ejecucion. Por ejemplo, si alguien envia un `price: "hola"` en vez de un numero, Zod lanza un error automaticamente.

---

```typescript
export const ProductSchema = z.object({
    id: z.uuid(),
    name: z.string(),
    price: z.number().positive(),
    description: z.string().optional(),
    inStock: z.boolean(),
});
```

`z.object({...})` define la **forma** que debe tener un producto valido. Es como un "molde":

- `id: z.uuid()` — debe ser un UUID (un string unico tipo `"550e8400-e29b-41d4-a716-446655440000"`). Lo genera el servidor, nunca el cliente.
- `name: z.string()` — debe ser un string. Si llega un numero o un booleano, Zod lo rechaza.
- `price: z.number().positive()` — debe ser un numero **y ademas positivo**. `.positive()` es una validacion extra que encadenas.
- `description: z.string().optional()` — string pero **opcional**. Si no viene, no pasa nada. Sin `.optional()` seria obligatorio.
- `inStock: z.boolean()` — debe ser `true` o `false`.

`export const` hace que podamos importar este schema desde otros ficheros (el controlador lo usara para validar).

---

```typescript
export const ProductSchemaDTO = ProductSchema.omit({
    id: true
})
```

`.omit({ id: true })` crea una **copia** del schema pero **quitando** el campo `id`.

Por que? Porque cuando un cliente quiere crear un producto, envia `name`, `price`, `description`, `inStock`... pero **no el `id`**. El `id` lo genera el servidor. Entonces necesitamos un schema separado para validar lo que llega del cliente.

- `ProductSchema` = producto completo (con id) → para lo que esta en la base de datos
- `ProductSchemaDTO` = producto sin id → para lo que envia el cliente

---

```typescript
export type Product = z.infer<typeof ProductSchema>;
```

`z.infer<typeof ProductSchema>` le dice a TypeScript: "mira el schema de Zod y generame el tipo equivalente". El resultado es como si hubieras escrito:

```typescript
type Product = {
    id: string;
    name: string;
    price: number;
    description?: string;
    inStock: boolean;
}
```

Pero en vez de escribirlo a mano (y tenerlo duplicado), lo **infiere** del schema. Asi si cambias el schema, el tipo se actualiza solo.

---

```typescript
export type ProductDTO = z.infer<typeof ProductSchemaDTO>;
```

Lo mismo pero para el DTO. Genera el tipo sin `id`:

```typescript
type ProductDTO = {
    name: string;
    price: number;
    description?: string;
    inStock: boolean;
}
```

---

```typescript
export type ProductUpdateDTO = Partial<ProductDTO>;
```

`Partial<>` es un utility type de TypeScript que hace que **todos los campos sean opcionales**. El resultado seria:

```typescript
type ProductUpdateDTO = {
    name?: string;
    price?: number;
    description?: string;
    inStock?: boolean;
}
```

Esto se usa para el `PATCH` (editar). Si solo quieres cambiar el precio, envias `{ price: 15 }` sin tener que enviar todos los demas campos.

---

### Paso 3: Anadir los productos al fichero de datos JSON

**Fichero a modificar:** `src/data/db.json`

#### Explicacion linea a linea

El fichero `db.json` es nuestra "base de datos". Es un fichero JSON plano con varias colecciones. Simplemente anadimos una nueva propiedad `"products"` con un array de productos de ejemplo:

```json
{
    "notes": [ ... ],
    "users": [],
    "products": [
        {
            "id": "1",
            "name": "Producto 1",
            "description": "Camiseta de algodón con el escudo del equipo",
            "price": 10.99,
            "image": "https://via.placeholder.com/150",
            "category": "ropa"
        },
        {
            "id": "2",
            "name": "Taza Node.js",
            "description": "Taza con el logo de Node.js",
            "price": 9.99,
            "image": "https://via.placeholder.com/150",
            "category": "accesorios"
        },
        {
            "id": "3",
            "name": "Stickers Pack",
            "description": "Pack de stickers de tecnologias web",
            "price": 4.99,
            "image": "https://via.placeholder.com/150",
            "category": "accesorios"
        }
    ]
}
```

- Cada producto tiene un `id` (string), `name`, `description`, `price` (numero), `image` y `category`.
- Los `id` iniciales son "1", "2", "3" — strings simples. Cuando se creen nuevos productos desde la API, el servidor generara UUIDs con `crypto.randomUUID()`.
- Este fichero se lee y se escribe desde el repositorio (`ProductsRepoJson`). Cuando crees o borres un producto, el fichero se actualiza automaticamente.

---

### Paso 4: Crear el repositorio de productos (servicio de datos)

**Fichero de referencia:** `src/services/notes-repo-json.ts`

**Fichero a crear:** `src/services/products-repo.json.ts`

#### Explicacion linea a linea

```typescript
import {readFile, writeFile} from 'node:fs/promises';
import type { Product, ProductDTO, ProductUpdateDTO } from '../entities/product.ts';
import type { Repository } from '../types/repo.ts';
import { configDB } from '../config/db-config.ts';
import debug from 'debug';
```

- `readFile` / `writeFile` — funciones nativas de Node.js para leer y escribir ficheros. Usamos la version de `promises` para poder usar `async/await`.
- `Product`, `ProductDTO`, `ProductUpdateDTO` — nuestros tipos del Paso 2. Se importan como `type` porque solo se usan para tipar, no en tiempo de ejecucion.
- `Repository` — la interfaz generica que define los metodos obligatorios (read, create, update, delete...).
- `configDB` — funcion que devuelve la ruta al fichero `db.json`.
- `debug` — para los logs de desarrollo.

```typescript
const log = debug('12-express:repo:products');
```

Logger con namespace `12-express:repo:products`. Cuando veas ese texto en la consola, sabras que viene de este fichero.

```typescript
export class ProductsRepoJson implements Repository<Product> {
```

Declaramos una clase que **implementa** la interfaz `Repository<Product>`. Esto significa que **debe tener** todos los metodos obligatorios definidos en la interfaz (read, readById, create, updateById, deleteById). Si te falta alguno, TypeScript dara error.

```typescript
    #products: Product[] = [];
    #file: string;
    #collection: string;
```

**Propiedades privadas** (el `#` las hace privadas — no se pueden acceder desde fuera de la clase):

- `#products` — array en memoria donde cargamos los productos del JSON.
- `#file` — ruta al fichero `db.json`.
- `#collection` — nombre de la coleccion dentro del JSON (`"products"`).

```typescript
    constructor(collection = 'products') {
        log('ProductsRepoJson created')
        this.#file = configDB();
        this.#collection = collection;
    }
```

El constructor recibe el nombre de la coleccion (por defecto `'products'`). Llama a `configDB()` para obtener la ruta al fichero JSON.

```typescript
    private async load() {
        const fileContent = await readFile(this.#file, { encoding: 'utf8' });
        this.#products = JSON.parse(fileContent)[this.#collection];
    }
```

**Metodo privado** que lee el fichero JSON y carga los productos en memoria:

1. `readFile(...)` — lee el fichero como texto.
2. `JSON.parse(fileContent)` — convierte el texto a objeto JavaScript.
3. `[this.#collection]` — accede a la propiedad `"products"` del objeto (acceso dinamico por nombre). Esto nos da el array de productos.

Se llama al inicio de cada metodo publico para asegurar que siempre trabajamos con datos frescos.

```typescript
    private async save() {
        const fileContent = await readFile(this.#file, { encoding: 'utf8' });
        const data = JSON.parse(fileContent);
        data[this.#collection] = this.#products;
        const content = JSON.stringify(data, null, 4);
        await writeFile(this.#file, content, { encoding: 'utf8' });
    }
```

**Metodo privado** que guarda los productos en el fichero JSON:

1. Lee el fichero completo (para no perder las otras colecciones como `notes`).
2. Reemplaza solo la coleccion `products` con el array actual en memoria.
3. `JSON.stringify(data, null, 4)` — convierte a texto con indentacion de 4 espacios (para que sea legible).
4. `writeFile(...)` — escribe el texto en el fichero.

```typescript
    async read(): Promise<Product[]> {
        await this.load();
        return [...this.#products];
    }
```

Devuelve **todos** los productos. `[...this.#products]` crea una **copia** del array (spread operator) para que si alguien modifica el array devuelto, no afecte al original.

```typescript
    async readById(id: string): Promise<Product> {
        await this.load();
        const product = this.#products.find((p) => p.id === id);
        if (!product) throw new Error(`Product with id ${id} not found`);
        return product;
    }
```

Busca un producto por `id` usando `.find()`. Si no lo encuentra, lanza un error (que sera capturado por el error handler de Express y devolvera un 404).

```typescript
    async create(productData: ProductDTO): Promise<Product> {
        await this.load();
        const product: Product = { ...productData, id: crypto.randomUUID() };
        this.#products.push(product);
        await this.save();
        return product;
    }
```

Crea un nuevo producto:

1. Carga los datos actuales.
2. Combina los datos del cliente (`productData`) con un nuevo `id` generado por `crypto.randomUUID()` — esto genera un UUID v4 unico.
3. Lo anade al array con `.push()`.
4. Guarda el array actualizado en el fichero.
5. Devuelve el producto creado (con su id).

```typescript
    async updateById(
        id: string,
        data: ProductUpdateDTO,
    ): Promise<Product> {
        const product = await this.readById(id);
        const updatedProduct = { ...product, ...data };
        this.#products = this.#products.map((p) =>
            p.id === id ? updatedProduct : p,
        );
        await this.save();
        return updatedProduct;
    }
```

Actualiza un producto existente:

1. Busca el producto por id (si no existe, `readById` lanza error).
2. `{ ...product, ...data }` — crea un objeto nuevo con todos los campos del producto original, pero **sobreescribiendo** los campos que vienen en `data`. Si solo envias `{ price: 15 }`, solo cambia el precio.
3. `.map()` — recorre el array y reemplaza el producto que coincide con el id.
4. Guarda y devuelve el producto actualizado.

```typescript
    async deleteById(id: string): Promise<Product> {
        await this.load();
        const index = this.#products.findIndex((p) => p.id === id);
        if (index === -1) throw new Error(`Product with id ${id} not found`);
        const deletedProduct = this.#products.splice(index, 1)[0] as Product;
        await this.save();
        return deletedProduct;
    }
```

Elimina un producto:

1. Busca el **indice** del producto con `.findIndex()`. Si no existe, devuelve `-1`.
2. Si es `-1`, lanza error.
3. `.splice(index, 1)` — elimina 1 elemento en esa posicion del array y lo devuelve como array. `[0]` saca el primer (y unico) elemento.
4. Guarda el array sin el producto eliminado.
5. Devuelve el producto eliminado (util para confirmar que se ha borrado).

---

### Paso 5: Crear el controlador de productos

**Fichero de referencia:** `src/controller/notes.ts`

**Fichero a crear:** `src/controller/products.ts`

#### Explicacion linea a linea

```typescript
import type { NextFunction, Request, Response } from 'express';
import { ProductSchemaDTO, type Product, type ProductUpdateDTO } from '../entities/product.ts';
import type { Repository } from '../types/repo.ts';
import { HttpError } from '../errors/http-error.ts';
```

- `Request`, `Response`, `NextFunction` — tipos de Express para tipar los parametros de los handlers. Se importan como `type` porque solo se usan para tipar.
- `ProductSchemaDTO` — se importa como **valor** (sin `type`) porque lo usamos en tiempo de ejecucion para llamar a `.parse()`.
- `Product`, `ProductUpdateDTO` — se importan como **tipo** (con `type`) porque solo se usan para tipar variables, no en codigo ejecutable.
- `Repository` — la interfaz generica del repo, importada como tipo.
- `HttpError` — se importa como **valor** porque hacemos `new HttpError(...)` en tiempo de ejecucion.

> **Regla simple:** si haces `new X()`, `X.parse()`, o `throw X` → importa como valor. Si solo aparece en `: X` (tipando) → importa como `type`.

---

```typescript
export class ProductsController {
    repo: Repository<Product>;

    constructor(repo: Repository<Product>) {
        this.repo = repo;
    }
```

El controlador guarda una referencia al repositorio. Esto es **inyeccion de dependencias**: el controlador no crea el repo, lo recibe por parametro.

Usamos `Repository<Product>` (la interfaz generica) en vez de `ProductsRepoJson` (la clase concreta). Esto es mas flexible: si manana cambias el repo por uno que use MongoDB, el controlador no necesita cambiar. En el controlador de notes se usa la clase concreta `NotesRepoJson` directamente — ambos enfoques funcionan, pero usar la interfaz es la mejor practica.

---

#### Arrow functions vs metodos normales (por que importa)

**Todos los metodos del controlador de products son arrow functions** (`=`). A diferencia del controlador de notes, donde `getAll` es un metodo normal:

```typescript
// Notes - metodo normal (PIERDE el this al usarlo como callback)
async getAll(_req, res) { ... }

// Products - arrow function (MANTIENE el this siempre)
getAll = async (_req, res) => { ... }
```

Cuando Express llama a un callback, internamente hace algo asi:

```typescript
const fn = controller.getAll;  // extrae la funcion del objeto
fn(req, res);                  // la llama SIN contexto → this = undefined
```

- **Metodo normal**: `this` depende de **como se llama** la funcion. Al extraerla, pierde el `this`. Solucion: `.bind(controller)` en el router.
- **Arrow function**: `this` se captura de **donde se creo** (el constructor). No importa como la llames despues, `this` siempre apunta al controlador.

Por eso en el router de notes veras:

```typescript
router.get('/', controller.getAll.bind(controller));  // necesita .bind() porque es metodo normal
router.get('/:id', controller.getById);               // NO necesita .bind() porque es arrow
```

Al hacer **todo arrow functions** en products, el router es mas limpio y no hay riesgo de olvidar un `.bind()`.

---

```typescript
    getAll = async (_req: Request, res: Response) => {
        const products = await this.repo.read();
        res.json(products);
        return;
    };
```

Handler para `GET /api/products`. Llama al repo para leer todos los productos y los envia como JSON. `_req` lleva `_` porque no se usa (convencion de TypeScript para evitar warnings). `res.json(products)` convierte el array a JSON y lo envia con `Content-Type: application/json`.

---

```typescript
    getById = async (req: Request, res: Response, next: NextFunction) => {
        const { id } = req.params;
        try {
            const product = await this.repo.readById(id as string);
            res.json(product);
            return;
        } catch (error) {
            const finalError = new HttpError(
                404,
                'NotFound',
                (error as Error).message,
            );
            finalError.cause = error;
            next(finalError);
        }
    };
```

Handler para `GET /api/products/:id`:

- `const { id } = req.params` — destructuring. Extrae el parametro `id` de la URL. Si la ruta es `/api/products/abc-123`, entonces `id` es `"abc-123"`.
- `id as string` — le decimos a TypeScript que confiamos en que `id` es un string (por defecto `req.params` puede ser `undefined`).
- Si el repo lanza error (producto no encontrado), lo captura y crea un `HttpError` con status 404.
- `finalError.cause = error` — guarda el error original como causa (util para debugging).
- `next(finalError)` — pasa el error al middleware de errores. Express sabe que es un error porque `next()` recibe un argumento.

---

```typescript
    create = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const data = ProductSchemaDTO.parse(req.body);
            const result = await this.repo.create(data);
            res.status(201).json(result);
            return;
        } catch (error) {
            const finalError = new HttpError(
                400,
                'BadRequest',
                (error as Error).message,
            );
            finalError.cause = error;
            next(finalError);
        }
    };
```

Handler para `POST /api/products`:

- `ProductSchemaDTO.parse(req.body)` — valida los datos del body contra el schema Zod. Si falta un campo obligatorio o un tipo no coincide, Zod lanza un `ZodError`.
- `this.repo.create(data)` — crea el producto en el JSON (el repo le anade el `id` automaticamente).
- `res.status(201).json(result)` — responde con status 201 ("Created") y el producto creado como JSON. Encadena `.status()` y `.json()`.
- Si falla la validacion, responde con 400 ("Bad Request").

---

```typescript
    updateById = async (req: Request, res: Response, next: NextFunction) => {
        const { id } = req.params;
        try {
            const data = ProductSchemaDTO.partial().parse(req.body) as ProductUpdateDTO;
            const result = await this.repo.updateById(id as string, data);
            res.json(result);
            return;
        } catch (error) {
            const finalError = new HttpError(
                404,
                'NotFound',
                (error as Error).message,
            );
            finalError.cause = error;
            next(finalError);
        }
    };
```

Handler para `PATCH /api/products/:id`:

- `ProductSchemaDTO.partial().parse(req.body)` — `.partial()` hace que **todos** los campos del schema sean opcionales. Asi puedes enviar solo `{ price: 15 }` sin tener que mandar `name`, `description`, etc. Zod validara solo los campos que vengan.
- `as ProductUpdateDTO` — cast al tipo TypeScript para que el compilador sepa que es un update parcial.
- Si el producto no existe, el repo lanza error y respondemos con 404.

> **Diferencia entre errores:** En `create` usamos 400 (datos invalidos del cliente). En `updateById` usamos 404 (producto no encontrado). Elegir el status correcto es importante para que el cliente sepa que fallo.

---

```typescript
    delete = async (req: Request, res: Response, next: NextFunction) => {
        const { id } = req.params;
        try {
            await this.repo.deleteById(id as string);
            res.statusCode = 204;
            res.statusMessage = 'No Content';
            res.end();
            return;
        } catch (error) {
            const finalError = new HttpError(
                404,
                'NotFound',
                (error as Error).message,
            );
            finalError.cause = error;
            next(finalError);
        }
    };
```

Handler para `DELETE /api/products/:id`:

- `await this.repo.deleteById(id)` — llama al repo para eliminar el producto del JSON. Si no existe, el repo lanza error.
- `res.statusCode = 204` — 204 "No Content" es el status HTTP estandar para confirmar que se borro correctamente.
- `res.end()` — cierra la respuesta **sin body**. No tiene sentido devolver datos de algo que acabas de borrar (aunque algunos APIs devuelven el objeto eliminado, aqui optamos por no hacerlo).
- Si el producto no existe, respondemos con 404.

---

#### Errores que teniamos y como se corrigieron

Al crear este fichero cometimos 5 errores comunes. Es importante conocerlos para no repetirlos:

| # | Error | Correccion | Leccion |
|---|-------|------------|---------|
| 1 | `impor` en vez de `import` | Typo, faltaba la `t` | Revisar siempre las palabras clave |
| 2 | `import { ProductDTO, ProductUpdateDTO }` como valores | Importar `ProductSchemaDTO` como valor y los tipos con `type` | Los tipos no existen en runtime, los schemas si |
| 3 | `'../utils/http-error.ts'` ruta incorrecta | Cambiar a `'../errors/http-error.ts'` | Verificar siempre la ruta real del fichero |
| 4 | `repo: ProductsRepoJson` sin importarlo | Cambiar a `repo: Repository<Product>` | Usar el tipo que ya tienes importado |
| 5 | `ProductDTO.parse()` sobre un tipo | Cambiar a `ProductSchemaDTO.parse()` | Solo los schemas de Zod tienen `.parse()`, los tipos de TS no |

**Regla clave:** Los **tipos** (`type Product`) solo existen en compilacion (TypeScript los borra al ejecutar). Los **schemas** (`ProductSchemaDTO`) son objetos reales de JavaScript que existen en runtime y tienen metodos como `.parse()`.

---

### Paso 6: Crear las rutas de productos

**Fichero de referencia:** `src/router/notes.ts`

**Fichero a crear:** `src/router/products.ts`

#### Explicacion del router de notes (referencia)

```typescript
import { Router } from 'express';
import debug from 'debug';
import { NotesController } from '../controller/notes.ts';

const log = debug('12-express:router:notes');
```

Importamos `Router` de Express (para crear un mini-router independiente) y el controlador.

```typescript
const router = (controller: NotesController) => {
    const router = Router();
    log('Notes router created');
```

**Patron factory**: la funcion `router` recibe el controlador y devuelve un router configurado. `Router()` crea una instancia de router de Express.

```typescript
    router.get('/', controller.getAll.bind(controller));
    router.get('/search', controller.query);
    router.get('/:id', controller.getById);
    router.post('/', controller.create);
    router.patch('/:id', controller.update);
    router.put('/:id', controller.replace);
    router.delete('/:id', controller.delete);

    return router
};
```

Cada linea asocia un **metodo HTTP + ruta** con un **metodo del controlador**:

- `router.get('/')` — `GET` a la raiz del router (que sera `/api/notes` por como lo montamos en `app.ts`).
- `router.get('/:id')` — `:id` es un parametro dinamico. `/api/notes/abc-123` hace que `req.params.id` sea `"abc-123"`.
- `.bind(controller)` — necesario para `getAll` porque es un **metodo normal** (no arrow function). Sin `.bind()`, perderia el `this` al usarse como callback. Los demas metodos son arrow functions, asi que no lo necesitan.
- `/search` va **antes** de `/:id` porque si no, Express pensaria que "search" es un id.

```typescript
export default router;
```

Exportamos la funcion factory para usarla en `app.ts`.

#### Explicacion linea a linea del router de products

```typescript
import { Router } from "express";
import debug from "debug";
import { ProductsController } from "../controller/products.ts";
```

Las mismas importaciones que en notes pero con `ProductsController`.

```typescript
const log = debug("12-express:router:products");
```

Logger con namespace propio para products.

```typescript
const router = (controller: ProductsController) => {
    const router = Router();
    log("Products router created");
```

Mismo **patron factory** que notes: una funcion que recibe el controlador y devuelve un router configurado.

```typescript
    router.get("/", controller.getAll);
    router.get("/:id", controller.getById);
    router.post("/", controller.create);
    router.patch("/:id", controller.updateById);
    router.delete("/:id", controller.delete);

    return router;
};
```

Las rutas del CRUD completo. **Ninguna lleva `.bind()`** porque todos los metodos del controlador de products son arrow functions (capturan el `this` automaticamente).

Comparacion con notes:

| Notes | Products | Por que es diferente |
|-------|----------|---------------------|
| `controller.getAll.bind(controller)` | `controller.getAll` | En products `getAll` es arrow function, no necesita `.bind()` |
| Tiene `router.get('/search', ...)` | No la tiene | Products no tiene metodo `query` |
| Tiene `router.put('/:id', ...)` | No la tiene | Products no tiene metodo `replace` |

```typescript
export default router;
```

Exportamos la funcion factory. En `app.ts` se usara asi:

```typescript
app.use('/api/products', productsRouter(productsController));
```

El prefijo `/api/products` se anade en `app.ts`, por eso las rutas del router son relativas (`/`, `/:id`).

---

### Paso 7: Registrar las rutas en app.ts

**Fichero a modificar:** `src/app.ts`

#### Explicacion linea a linea

Lo que anadimos al fichero `app.ts` que ya existia:

**1. Imports nuevos (lineas 7, 9, 11):**

```typescript
import { ProductsController } from './controller/products.ts';
import { ProductsRepoJson } from './services/products-repo.json.ts';
import productsRouter from './router/products.ts';
```

Importamos las tres piezas que hemos creado en los pasos anteriores: el controlador, el repositorio y el router de productos. Se anaden junto a los imports de notes que ya existian.

**2. Crear las instancias (lineas 34-35):**

```typescript
const productsRepo = new ProductsRepoJson();
const productController = new ProductsController(productsRepo);
```

- `new ProductsRepoJson()` — crea el repositorio que lee/escribe en `db.json` (coleccion `"products"`).
- `new ProductsController(productsRepo)` — crea el controlador y le **inyecta** el repo. El controlador no sabe ni le importa que el repo usa un fichero JSON; solo sabe que tiene los metodos `read()`, `readById()`, `create()`, etc.

Esto es el mismo patron que se usa para notes (lineas 31-32):

```typescript
const repo = new NotesRepoJson();
const controller = new NotesController(repo);
```

**3. Montar el router (linea 42):**

```typescript
app.use('/api/products', productsRouter(productController));
```

- `productsRouter(productController)` — llama a la funcion factory del router, pasandole el controlador. Devuelve un router de Express ya configurado con todas las rutas.
- `app.use('/api/products', ...)` — monta ese router bajo el prefijo `/api/products`. Las rutas del router (`/`, `/:id`) se combinan con el prefijo:
  - `router.get('/')` → `GET /api/products`
  - `router.get('/:id')` → `GET /api/products/:id`
  - `router.post('/')` → `POST /api/products`
  - etc.

**4. El orden importa:**

El fichero `app.ts` completo queda asi (simplificado):

```
1. Middlewares globales (morgan, cors, json, static)
2. Instancias de repos y controladores
3. Ruta /home (SSR)
4. Rutas API (/api/notes, /api/products)        ← aqui montamos products
5. Middleware 404 (si ninguna ruta coincide)
6. Middleware de errores (captura throw y next(error))
```

El orden es critico:

- Las **rutas** deben ir **antes** del middleware 404. Si no, el 404 captaria todas las peticiones antes de llegar a las rutas.
- El **error handler** va al **final** de todo. Express lo reconoce como error handler por tener 4 parametros y solo lo ejecuta cuando alguien llama a `next(error)` o hace `throw`.

**Prueba:** Arranca el servidor y accede a `http://localhost:3003/api/products`. Deberias ver el array de productos en JSON.

---

### Paso 8: Crear la pagina Home (SSR - Server Side Rendering)

La Home ya existe en `src/views/home.ts`. Usa el sistema de vistas del proyecto.

#### Explicacion del sistema de vistas (referencia)

**`src/views/types/view.ts`** — Clase base abstracta:

```typescript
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

- `abstract class` — no se puede instanciar directamente. Solo sirve como base para otras clases.
- `template!: string` — el `!` le dice a TypeScript "confía en que se asignara mas tarde" (en `setTemplate()`).
- El constructor lee el fichero CSS de la vista automaticamente por convencion de nombre (la carpeta y el fichero CSS se llaman igual que la vista).
- `abstract setTemplate()` — cada vista hija **debe** implementar este metodo.

**`src/views/home.ts`** — La vista Home:

```typescript
export class HomeView {
    static render = () => {
        const template = /*html*/ `
        <!doctype html>
        <html lang="en">
        <head>
            <meta charset="UTF-8" />
            <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
            <meta name="viewport" content="width=device-width, initial-scale=1.0" />
            <title>10-front</title>
            <link rel="stylesheet" href="./base.css">
            <link rel="stylesheet" href="./index.css">
            <script type="module" src="/src/main.ts" defer></script>
        </head>
        <body>
            ${HeaderView.render()}
            ${MainView.render('Pepe')}
            ${FooterView.render()}
        </body>
        </html>
        `;
        return template;
    };
}
```

- `static render` — metodo estatico, se llama con `HomeView.render()` sin crear una instancia.
- El template es un **template literal** (backticks). `/*html*/` es un comentario que activa el syntax highlighting de HTML en VS Code (con la extension `es6-string-html`).
- `${HeaderView.render()}` — ejecuta el render del header e inserta el HTML resultante. Lo mismo con Main y Footer.
- **Esto es SSR:** el HTML se construye **en el servidor** (concatenando strings) y se envia completo al navegador.

**Que hacer:** Modifica el contenido de `HomeView` para que sea una landing page con titulo, descripcion y enlace a `/products`.

---

### Paso 9: Crear la pagina de Productos (CSR - Client Side Rendering)

Esta pagina carga un HTML basico y luego JavaScript en el **cliente** (navegador) hace un `fetch` a la API para obtener los productos y pintarlos.

**Ficheros a crear:** `public/products.html` y `public/products.js`

**Que hacer:**

1. Crea `public/products.html` con estructura HTML basica y un `<div id="products-container"></div>`.

2. Crea `public/products.js` con la logica del fetch:

```javascript
async function loadProducts() {
    const response = await fetch('/api/products');
    const products = await response.json();
    const container = document.getElementById('products-container');

    products.forEach(product => {
        const card = document.createElement('div');
        card.className = 'product-card';
        card.innerHTML = `
            <h3>${product.name}</h3>
            <p>${product.description}</p>
            <p class="price">${product.price} EUR</p>
            <a href="/products/${product.id}">Ver detalle</a>
        `;
        container.appendChild(card);
    });
}

loadProducts();
```

3. En `products.html` enlaza el script:
   ```html
   <script src="/products.js" defer></script>
   ```

4. En `app.ts`, anade una ruta para servir esta pagina:
   ```typescript
   app.get('/products', (req, res) => {
       res.sendFile(path.resolve('public/products.html'));
   });
   ```

**Concepto CSR:** El servidor envia un HTML casi vacio. El JavaScript del navegador pide los datos a la API y construye la interfaz dinamicamente.

---

### Paso 10: Crear la pagina de Detalle de Producto (CSR)

Similar al listado pero para un solo producto.

**Ficheros a crear:** `public/product-detail.html` y `public/product-detail.js`

**Que hacer:**

1. El JS debe:
   - Leer el `id` de la URL (por ejemplo con `window.location.pathname.split('/').pop()`).
   - Hacer `fetch('/api/products/' + id)`.
   - Pintar el detalle del producto.

2. En `app.ts`, anade la ruta:
```typescript
app.get('/products/:id', (req, res) => {
    res.sendFile(path.resolve('public/product-detail.html'));
});
```

> **Importante:** Estas rutas de "paginas" deben ir **antes** de las rutas de la API, para que no colisionen.

---

### Paso 11: Crear la pagina About (SSG - Static Site Generation)

**Fichero a crear:** `public/about.html`

1. Crea `public/about.html` con contenido estatico (informacion sobre el proyecto, tu nombre, etc.).

2. Express ya sirve ficheros estaticos de la carpeta `public` (configurado con `express.static` en `app.ts`), asi que accediendo a `http://localhost:3003/about.html` ya funciona.

3. Opcionalmente, anade una ruta limpia:
   ```typescript
   app.get('/about', (req, res) => {
       res.sendFile(path.resolve('public/about.html'));
   });
   ```

**Concepto SSG:** El HTML esta pre-generado como fichero estatico. No necesita logica del servidor ni del cliente.

---

## FASE 2 - CRUD completo de productos

### Paso 12: Completar controlador y rutas con create, update, delete

Si ya has hecho el controlador en el Paso 5 con todos los metodos, solo necesitas asegurarte de que el router (Paso 6) tiene todas las rutas:

```
POST    /api/products       -> productsController.create
PATCH   /api/products/:id   -> productsController.update
DELETE  /api/products/:id   -> productsController.delete
```

**Prueba con herramientas:** Usa `curl`, **Thunder Client** (extension VS Code) o **Postman**.

---

### Paso 13: Formulario para crear un producto

En `public/products.html`, anade un formulario:

```html
<form id="create-product-form">
    <input type="text" name="name" placeholder="Nombre" required />
    <textarea name="description" placeholder="Descripcion"></textarea>
    <input type="number" name="price" placeholder="Precio" step="0.01" required />
    <input type="checkbox" name="inStock" /> En stock
    <button type="submit">Crear producto</button>
</form>
```

En `public/products.js`, captura el submit:

```javascript
document.getElementById('create-product-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const product = Object.fromEntries(formData);
    product.price = Number(product.price);
    product.inStock = product.inStock === 'on';

    const response = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(product),
    });

    if (response.ok) {
        location.reload();
    }
});
```

- `e.preventDefault()` — evita que el formulario recargue la pagina (comportamiento por defecto del navegador).
- `new FormData(e.target)` — recoge todos los campos del formulario.
- `Object.fromEntries(formData)` — convierte el FormData a un objeto plano `{ name: "...", price: "..." }`.
- `Number(product.price)` — convierte el precio de string a numero (los inputs siempre devuelven strings).
- `JSON.stringify(product)` — convierte el objeto a texto JSON para enviarlo en el body.
- `'Content-Type': 'application/json'` — le dice al servidor que el body es JSON (necesario para que `express.json()` lo parsee).

---

### Paso 14: Formulario para editar un producto

En la pagina de detalle, anade un formulario **pre-rellenado** con los datos actuales y envia un `PATCH`:

```javascript
const response = await fetch(`/api/products/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(updatedProduct),
});
```

---

### Paso 15: Boton para borrar un producto

En la pagina de detalle o en cada card del listado:

```javascript
async function deleteProduct(id) {
    const confirmed = confirm('Seguro que quieres eliminar este producto?');
    if (!confirmed) return;

    const response = await fetch(`/api/products/${id}`, {
        method: 'DELETE',
    });

    if (response.ok) {
        window.location.href = '/products';
    }
}
```

- `confirm(...)` — muestra un dialogo nativo del navegador con "Aceptar" y "Cancelar". Devuelve `true` o `false`.

---

### Paso 16: Verificar la persistencia en JSON

1. Crea un producto desde el formulario.
2. Abre `src/data/db.json` y comprueba que aparece.
3. Reinicia el servidor y verifica que sigue ahi.
4. Repite con editar y borrar.

---

## Resumen de ficheros a crear/modificar

### Ficheros nuevos:

| Fichero                              | Proposito                       |
| ------------------------------------ | ------------------------------- |
| `src/entities/product.ts`            | Schema Zod del producto         |
| `src/services/products-repo.json.ts` | Repositorio JSON de productos   |
| `src/controller/products.ts`         | Controlador de productos        |
| `src/router/products.ts`             | Rutas API de productos          |
| `public/products.html`               | Pagina listado productos (CSR)  |
| `public/products.js`                 | Logica cliente listado          |
| `public/product-detail.html`         | Pagina detalle producto (CSR)   |
| `public/product-detail.js`           | Logica cliente detalle          |
| `public/about.html`                  | Pagina About (SSG)              |

### Ficheros a modificar:

| Fichero            | Cambio                                 |
| ------------------ | -------------------------------------- |
| `src/data/db.json` | Anadir coleccion `products`            |
| `src/app.ts`       | Registrar rutas de productos y paginas |
| `src/views/home.ts`| Adaptar como landing page              |

---

## Orden recomendado de trabajo

```
 1. Instalar y configurar (.env)                    ✅ HECHO
 2. Modelo (entity) de producto                     ✅ HECHO
 3. Datos iniciales en db.json                      ✅ HECHO
 4. Repositorio de productos                        ✅ HECHO
 5. Controlador de productos                        ✅ HECHO
 6. Router de productos                              ✅ HECHO
 7. Registrar rutas en app.ts                        ✅ HECHO
 8. Pagina Home (SSR)                               ⬜ PENDIENTE
 9. Pagina Productos listado (CSR)                  ⬜ PENDIENTE
10. Pagina Detalle producto (CSR)                   ⬜ PENDIENTE
11. Pagina About (SSG)                              ⬜ PENDIENTE
12. PROBAR que todas las paginas funcionan           ⬜ PENDIENTE
13. Completar CRUD en controlador y router           ⬜ PENDIENTE
14. Formulario crear producto                        ⬜ PENDIENTE
15. Formulario editar producto                       ⬜ PENDIENTE
16. Boton borrar producto                            ⬜ PENDIENTE
17. PROBAR CRUD completo y persistencia              ⬜ PENDIENTE
```

---

## Conceptos clave para el examen

| Termino | Significado |
|---------|-------------|
| **SSR** (Server Side Rendering) | El servidor genera el HTML completo y lo envia al navegador |
| **CSR** (Client Side Rendering) | El servidor envia un HTML minimo y JavaScript construye la interfaz en el navegador |
| **SSG** (Static Site Generation) | El HTML es un fichero estatico pre-generado, servido directamente |
| **DTO** | Data Transfer Object - los datos que envia el cliente (sin campos autogenerados como `id`) |
| **Repo** | Patron repositorio - abstrae el acceso a datos detras de una interfaz |
| **Middleware** | Funcion que se ejecuta entre la peticion y la respuesta (logging, errores, auth...) |
| **Inyeccion de dependencias** | Pasar las dependencias (como el repo) al constructor en vez de crearlas dentro de la clase |
| **Factory pattern** | Funcion que crea y devuelve otra funcion u objeto configurado (como los routers y middlewares) |
