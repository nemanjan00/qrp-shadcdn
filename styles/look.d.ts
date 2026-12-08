// Types of a look module (styles/<look>.js) and its data (styles/data/<look>.js):
// importing either gives the look's data; importing styles/<look>.js also
// switches the look.
import type { LookData } from "./index.js";

declare const data: LookData;

export default data;
