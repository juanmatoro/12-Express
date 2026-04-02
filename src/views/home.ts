/* eslint-disable @typescript-eslint/no-extraneous-class */
import { FooterView } from './footer/footer.ts';
import { HeaderView } from './header/header.ts';
import { MainView } from './main.ts';
import type { Note } from '../entities/note.ts';
import type { Product } from '../entities/product.ts';

export class HomeView {
    static render = (notes: Note[] = [], products: Product[] = []) => {
        const template = /*html*/ `
        <!doctype html>
        <html lang="en">
        <head>
            <meta charset="UTF-8" />
            <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
            <meta name="viewport" content="width=device-width, initial-scale=1.0" />
            <title>Express Store</title>
            <link rel="stylesheet" href="/styles.css">
            <script src="/theme.js"></script>
        </head>
        <body>
            ${HeaderView.render()}
            ${MainView.render('Express Store', notes, products)}
            ${FooterView.render()}
        </body>
        </html>
        `;
        return template;
    };
}
