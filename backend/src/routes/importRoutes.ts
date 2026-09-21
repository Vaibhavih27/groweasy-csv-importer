import { NextFunction, Request, Response, Router } from "express";
import { csvUpload } from "../middleware/upload";
import { handleImport, listLeads } from "../controllers/importController";

function asyncHandler(
  fn: (req: Request, res: Response) => Promise<void>
) {
  return (req: Request, res: Response, next: NextFunction) => {
    fn(req, res).catch(next);
  };
}

export const importRouter = Router();

importRouter.post(
  "/leads/import",
  csvUpload.single("file"),
  asyncHandler(handleImport)
);

importRouter.get("/leads", asyncHandler(listLeads));