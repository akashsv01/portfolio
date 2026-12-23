/** Components import their styles. Node has no use for them when rendering markup. */
import { createRequire } from "node:module";
createRequire(__filename).extensions[".css"] = () => {};
