import $ from "@david/dax";
import { getList } from "./lib.ts";
import { parseArgs } from "@std/cli/parse-args";
import { grantOrThrow } from "@ruintd/permissions";
import { assert } from "@std/assert/assert";

const check = "✅";
const cross = "❌";

const args = parseArgs(Deno.args, {
  string: ["steam"],
  default: {
    steam: "C:\\Program Files (x86)\\Steam",
  },
});

const list = await getList("verified");
const sseData = $.path(args.steam).join(
  "steamapps\\common\\Skyrim Special Edition\\Data",
);
await grantOrThrow([{ name: "read", path: sseData.toString() }]);
assert(await sseData.exists(), "Could not find SSE");

for (const entry of list) {
  const { title, master } = entry;
  let result = "";
  if (master) {
    const exist = await sseData.join(master).exists();
    result += exist ? check : cross;
  }
  $.log(result || "❓", title);
}
