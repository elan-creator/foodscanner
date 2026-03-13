import { Router, type IRouter } from "express";
import healthRouter from "./health";
import productsRouter from "./products";
import recipesRouter from "./recipes";

const router: IRouter = Router();

router.use(healthRouter);
router.use(productsRouter);
router.use(recipesRouter);

export default router;
