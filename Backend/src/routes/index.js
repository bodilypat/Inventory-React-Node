/* 
* Inventory Management System
* REST API route architecture
* backend/src/routes/index.js 
*/

import { Router } from "express";

import authRoutes from "./auth.routes.js";
import dashboardRoutes from "./dashboard.routes.js";
import productRoutes from "./product.routes.js";
import categoryRoutes from "./category.routes.js";
import inventoryRoutes from "./inventory.routes.js";
import purchaseRoutes from "./purchase.routes.js";
import saleRoutes from "./sale.routes.js";
import supplierRoutes from "./supplier.routes.js";
import customerRoutes from "./customer.routes.js";
import reportRoutes from "./report.routes.js";
import userRoutes from "./user.routes.js";
import profileRoutes from "./profile.routes.js";
import settingRoutes from "./setting.routes.js";

const router = Router();

router.use("/auth", authRoutes);
router.use("/dashboard", dashboardRoutes);
router.use("/products", productRoutes);
router.use("/categories", categoryRoutes);
router.use("/inventory", inventoryRoutes);
router.use("/purchases", purchaseRoutes);
router.use("/sales", saleRoutes);
router.use("/suppliers", supplierRoutes);
router.use("/customers", customerRoutes);
router.use("/reports", reportRoutes);
router.use("/users", userRoutes);
router.use("/profile", profileRoutes);
router.use("/settings", settingRoutes);

export default router;

