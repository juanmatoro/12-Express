import * as z from 'zod';

export const ProductSchema = z.object({
    id: z.uuid(),
    name: z.string(),
    price: z.number().positive(),
    description: z.string().optional(),
    inStock: z.boolean(),
});

export const ProductSchemaDTO = ProductSchema.omit({
    id: true
})

export type Product = z.infer<typeof ProductSchema>;

export type ProductDTO = z.infer<typeof ProductSchemaDTO>;

export type ProductUpdateDTO = Partial<ProductDTO>; 

