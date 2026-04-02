import {readFile, writeFile} from 'node:fs/promises';
import type { Product, ProductDTO, ProductUpdateDTO } from '../entities/product.ts';
import type { Repository } from '../types/repo.ts';
import { configDB } from '../config/db-config.ts';
import debug from 'debug';

const log = debug('12-express:repo:products');

export class ProductsRepoJson implements Repository<Product> {
    #products: Product[] = [];
    #file: string;
    #collection: string;

    constructor(collection = 'products') {
        log('ProductsRepoJson created')
        this.#file = configDB();
        this.#collection = collection;
    }

    private async load() {
        const fileContent = await readFile(this.#file, { encoding: 'utf8' });
        this.#products = JSON.parse(fileContent)[this.#collection];
    }

    private async save() {
        const fileContent = await readFile(this.#file, { encoding: 'utf8' });
        const data = JSON.parse(fileContent);
        data[this.#collection] = this.#products;
        const content = JSON.stringify(data, null, 4);
        await writeFile(this.#file, content, { encoding: 'utf8' });
    }

    async read(): Promise<Product[]> {
        await this.load();
        return [...this.#products];
    }

    async readById(id: string): Promise<Product> {
        await this.load();
        const product = this.#products.find((p) => p.id === id);
        if (!product) throw new Error(`Product with id ${id} not found`);
        return product;
    }

    async create(productData: ProductDTO): Promise<Product> {
        await this.load();
        // Crear un producto
        const product: Product = { ...productData, id: crypto.randomUUID() };
        this.#products.push(product);
        // Añadirlo al fichero
        await this.save();
        // Devolverlo
        return product;
    }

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

    async deleteById(id: string): Promise<Product> {
        await this.load();
        const index = this.#products.findIndex((p) => p.id === id);
        if (index === -1) throw new Error(`Product with id ${id} not found`);
        const deletedProduct = this.#products.splice(index, 1)[0] as Product;
        await this.save();
        return deletedProduct;
    }
}  