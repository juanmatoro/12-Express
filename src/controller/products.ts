import type { NextFunction, Request, Response } from 'express';
import { ProductSchemaDTO, type Product, type ProductUpdateDTO } from '../entities/product.ts';
import type { Repository } from '../types/repo.ts';
import { HttpError } from '../errors/http-error.ts';

export class ProductsController {
    repo: Repository<Product>;

    constructor(repo: Repository<Product>) {
        this.repo = repo;
    }

    getAll = async (_req: Request, res: Response) => {
        const products = await this.repo.read();
        res.json(products);
        return;
    };
    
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
}