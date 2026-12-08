/**
 * treeRootEdits — the tops of the trees can't be edited, as on a live bMS (bConnect-Mock#146)
 *
 * A live bMS (26.2.147.11, 2026-12-08) answers a PATCH on the built-in root folder of a folder
 * tree (job, operating system, software bundle, asset stock and asset type folders) with
 *   400 problem details, title "Root <kind> folder can not be edited."
 * and a PATCH on the top logical group, the one below the hidden root [environment], with
 *   500 problem details, title "Internal Server Error"
 * while their children accept the same request. Runs after authentication and the PATCH
 * content-type check, as the bMS checks these in the controller action.
 */

import type { Express, Request, Response, NextFunction, RequestHandler } from 'express';
import type { IProfile } from '../profiles/ProfileManager';
import { HIDDEN_TREE_ROOTS, TREE_ROOT_FOLDERS, rootFolderEditTitle } from '../profiles/treeRoots';
import { currentRecords } from '../routes/factories/currentRecords';
import { sendProblem } from './bmsErrors';

const GUID = '[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}';
const FOLDER = new RegExp(`/Folders/(${GUID})/?$`);
const LOGICAL_GROUP = new RegExp(`/LogicalGroups/(${GUID})/?$`);

/** The ID of the top logical group: the one whose parent is the hidden root */
function topLogicalGroupId(app: Express, profile: IProfile): string | undefined {
  const root = HIDDEN_TREE_ROOTS['logicalGroups']?.id;
  const top = (currentRecords(app, profile, 'logicalGroups') ?? []).find((g) => String(g['parentId']).toLowerCase() === root);
  return top ? String(top['id']).toLowerCase() : undefined;
}

export function createTreeRootEdits(app: Express, profile: IProfile): RequestHandler {
  const folders = Object.values(TREE_ROOT_FOLDERS);
  return (req: Request, res: Response, next: NextFunction) => {
    if (req.method !== 'PATCH') { next(); return; }
    const folderId = FOLDER.exec(req.path)?.[1]?.toLowerCase();
    const folder = folderId ? folders.find((f) => f.id === folderId) : undefined;
    if (folder) {
      sendProblem(res, 400, `${folder.name} is the root folder of its tree`, rootFolderEditTitle(folder));
      return;
    }
    const groupId = LOGICAL_GROUP.exec(req.path)?.[1]?.toLowerCase();
    if (groupId && groupId === topLogicalGroupId(app, profile)) {
      sendProblem(res, 500, 'the top logical group: a live bMS answers its PATCH with 500');
      return;
    }
    next();
  };
}
