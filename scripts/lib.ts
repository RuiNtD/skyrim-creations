import * as z from "zod";
import * as YAML from "@std/yaml";
import $ from "@david/dax";

export const Creation = z.object({
  title: z.string(),
  id: z.uuid(),
  master: z.string().optional(),
});
export const Creations = Creation.array();

export async function getList(name: string) {
  return Creations.parse(
    YAML.parse(await $.path(`lists/${name}.yml`).readText()),
  );
}
