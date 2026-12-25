/* 
* Inventory Management System
* REST API route architecture
* backend/src/routes/product.routes.js 
*/

import { Router } from "express";

import ProductController from "../controllers/ProductController.js";

import { authenticate } from "../middleware/auth.middleware.js";
import { authorize } from "../middleware/permission.middleware.js";

const router = Router();

router.use(authenticate);

router.get(
    "/",
    authorize("products.view"),
    ProductController.index
);

router.get(
    "/:id",
    authorize("products.view"),
    ProductController.show
);

router.post(
    "/",
    authorize("products.create"),
    ProductController.store
);

router.put(
    "/:id",
    authorize("products.update"),
    ProductController.update
);

router.patch(
    "/:id",
    authorize("products.update"),
    ProductController.update
);

router.delete(
    "/:id",
    authorize("products.delete"),
    ProductController.destroy
);

export default router;