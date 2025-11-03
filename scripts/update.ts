import * as YAML from "@std/yaml";
import $ from "@david/dax";
import * as z from "zod";
import { assert } from "@std/assert/assert";
import { unescape } from "@std/html/entities";
import { parseArgs } from "@std/cli/parse-args";

const Args = z
  .object({ _: z.tuple([z.string("Must provide file name")]) })
  .extend({
    sort: z.boolean(),
    dry: z.boolean(),
    force: z.boolean(),
  });

const args = Args.parse(
  parseArgs(Deno.args, {
    boolean: ["sort", "dry", "force"],
    string: ["_"],
    collect: ["_"],
  }),
);

const bnetKey =
  "SHROCS4-WHtMJglvWDhSCShxXk9UUUVaWXZEUT9Ld3Q_UFs-UV1eOTpgcTFCCl5PdjtFYldiDEVLXzZIcX1LST8ofDhMb253Xk5NRG8-CkA7UyRIXH5ELT5fM0pfcz9P";

const ApiCreation = z.object({
  platform: z.object({
    code: z.literal(2000),
    message: z.literal("success"),
    response: z.object({
      content_id: z.uuid(),
      title: z
        .string()
        .trim()
        .transform((v) => unescape(v)),
    }),
  }),
});

async function getCreation(id: string) {
  const url = `https://api.bethesda.net/ugcmods/v2/content/${id}`;
  return ApiCreation.parse(
    await $.request(url).header("x-bnet-key", bnetKey).json(),
  ).platform.response;
}

const CreationId = z.uuid().or(
  z.url().transform((v, ctx) => {
    const match = v.match(/([0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12})/);
    if (!match) {
      ctx.issues.push({
        code: "custom",
        message: "URL does not contain a UUID",
        input: v,
      });
      return z.NEVER;
    }
    return match[1];
  }),
);
const Creation = CreationId.transform((v) => ({ id: v }))
  .or(z.unknown())
  .pipe(
    z.object({
      title: z.string().optional(),
      id: CreationId,
      master: z.string().optional(),
    }),
  );
const Creations = Creation.array();

const listFile = $.path(`lists/${args._[0]}.yml`);
let list = Creations.parse(YAML.parse(await listFile.readText()));
const pb = $.progress("Processing Items", { length: list.length });

for (const entry of list) {
  const first = list.findIndex((v) => v.title == entry.title);
  const last = list.findLastIndex((v) => v.title == entry.title);
  assert(first == last, `Duplicate entry: ${entry.title}`);
}

await pb.with(async () => {
  for (const entry of list) {
    if (!entry.title || args.force) {
      const bnet = await getCreation(entry.id);
      entry.title = bnet.title;
    }
    pb.increment();
  }
});

if (args.sort)
  list = list.sort((a, b) => {
    assert(a.title && b.title);
    return a.title.localeCompare(b.title);
  });
list = Creations.parse(list);

let yamlOut = YAML.stringify(list);
yamlOut = yamlOut.replaceAll(/(?=\n- )/g, "\n");

if (args.dry) $.log(yamlOut);
else await listFile.writeText(yamlOut);
