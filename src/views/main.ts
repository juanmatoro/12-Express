/* eslint-disable @typescript-eslint/no-extraneous-class */

import type { Note } from '../entities/note.ts';
import type { Product } from '../entities/product.ts';

export class MainView {

    static render = (title: string, notes: Note[] = [], products: Product[] = []) => {

        const notesList = notes.map(note => /*html*/`
            <li><a href="/notes/${note.id}">${note.title}</a></li>
        `).join('');

        const productsList = products.map(product => /*html*/`
            <li>
                <a href="/products/${product.id}">
                    ${product.name} - ${product.price} EUR
                </a>
            </li>
        `).join('');

        const template = /*html*/`
            <main>
                <div class="hero">
                    <h1>${title}</h1>
                    <p>Tu tienda de productos tech favorita</p>
                </div>

                <section>
                    <h2>Notas</h2>
                    <ul>${notesList || '<li>No hay notas</li>'}</ul>
                    <a href="/notes">Ver todas las notas</a>
                </section>

                <section>
                    <h2>Productos</h2>
                    <ul>${productsList || '<li>No hay productos</li>'}</ul>
                    <a href="/products">Ver todos los productos</a>
                </section>
            </main>
            `;
        return template;
    };
}



