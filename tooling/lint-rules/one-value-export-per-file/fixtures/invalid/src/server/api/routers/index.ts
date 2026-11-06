import { projectRouter } from "./project";
import { teamRouter } from "./team";

export type { ProjectRow } from "./project";
export { projectRouter, teamRouter }; // expect
export default projectRouter; // expect
