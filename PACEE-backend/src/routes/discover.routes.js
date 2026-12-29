import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware.js";
import {
  listPlayers,
  listSessionPlayers,
  searchPlayers,
  swipe,
  unswipe,
  listConnections,
} from "../controllers/discover.controller.js";

const router = Router();

router.use(requireAuth);

router.get("/players", listPlayers);
router.post("/players/session", listSessionPlayers);
router.get("/search", searchPlayers);
router.post("/swipe", swipe);
router.delete("/swipe/:swipeeId", unswipe);
router.get("/connections", listConnections);

export default router;
