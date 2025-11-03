import $ from "@david/dax";
import { getList } from "./lib.ts";
import { assert } from "@std/assert/assert";
import clipboard from "clipboardy";

const list = await getList("verified");

let result = "###### Verified Creations ######\n";
for (const entry of list) {
  const { title, master } = entry;
  assert(title && master);
  result += `\n  # ${title}`;
  result += `\n  - name: '${master?.replaceAll("'", "''")}'`;
  result += `\n    group: *verifiedCreationsGroup`;
  result += `\n`;
}
$.log(result);
await clipboard.write(result);
