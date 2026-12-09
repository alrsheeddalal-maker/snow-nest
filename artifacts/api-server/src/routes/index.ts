import { Router, type IRouter } from "express";
import healthRouter from "./health";
import skiAdvisorRouter from "./ski-advisor";

const router: IRouter = Router();

router.use(healthRouter);
router.use(skiAdvisorRouter);

export default router;
