import { resolve } from 'node:path';
import express from 'express';
import debug from 'debug';
import morgan from 'morgan';
import cors from 'cors';
import { errorHandler } from './middleware/error-handler.ts';
import { NotesController } from './controller/notes.ts';
import { ProductsController } from './controller/products.ts';
import { NotesRepoJson } from './services/notes-repo-json.ts';
import { ProductsRepoJson } from './services/products-repo.json.ts';
import notesRouter from './router/notes.ts';
import productsRouter from './router/products.ts';
import { HomeView } from './views/home.ts';

const log = debug('12-express:app');
export const app = express();
app.disable('x-powered-by');
log('Express app created');

// Middleware Utilities
app.use(morgan('dev'));
app.use(
    cors({
        origin: '*',
    }),
);
app.use(express.json());
app.use(express.urlencoded());
app.use(express.static('./public'));


const repo = new NotesRepoJson();
const controller = new NotesController(repo);

const productsRepo = new ProductsRepoJson();
const productController = new ProductsController(productsRepo);

app.get('/home', async (_req, res) => {
    const notes = await repo.read();
    const products = await productsRepo.read();
    res.send(HomeView.render(notes, products));
})

// Rutas de paginas (CSR) - sirven el HTML estatico
// Las rutas con palabras fijas van ANTES que las rutas con :id
app.get('/products/create', (_req, res) => {
    res.sendFile(resolve('public/product-form.html'));
});
app.get('/products/:id/edit', (_req, res) => {
    res.sendFile(resolve('public/product-form.html'));
});
app.get('/products', (_req, res) => {
    res.sendFile(resolve('public/products.html'));
});
app.get('/products/:id', (_req, res) => {
    res.sendFile(resolve('public/product-detail.html'));
});
app.get('/notes/create', (_req, res) => {
    res.sendFile(resolve('public/note-form.html'));
});
app.get('/notes/:id/edit', (_req, res) => {
    res.sendFile(resolve('public/note-form.html'));
});
app.get('/notes', (_req, res) => {
    res.sendFile(resolve('public/notes.html'));
});
app.get('/notes/:id', (_req, res) => {
    res.sendFile(resolve('public/note-detail.html'));
});

// Rutas de API
app.use('/api/notes', notesRouter(controller));
app.use('/api/products', productsRouter(productController));

app.use((_req, res) => {
    res.status(404);
    res.statusMessage = 'Not Found';
    res.json({
        message: 'Resource not found',
    });
    return;
});

app.use(errorHandler);
