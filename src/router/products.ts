import { Router } from "express";
import debug from "debug";
import { ProductsController } from "../controller/products.ts";

const log = debug("12-express:router:products");

const router = (controller: ProductsController) => {
    const router = Router();
    // Asociado a la ruta api/products
    log("Products router created");

    router.get("/", controller.getAll);
    router.get("/:id", controller.getById);
    router.post("/", controller.create);
    router.patch("/:id", controller.updateById);
    router.delete("/:id", controller.delete);

    return router;
};

export default router;