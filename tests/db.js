import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
export function database(path = ":memory:") {
  const d = new DatabaseSync(path);
  if (!d.prepare("select 1 from sqlite_master where name='players'").get())
    for (const f of readdirSync("drizzle")
      .filter((f) => f.endsWith(".sql"))
      .sort())
      d.exec(readFileSync("drizzle/" + f, "utf8"));
  return {
    prepare(q) {
      const s = d.prepare(q);
      return {
        bind(...values) {
          return {
            first: () => s.get(...values),
            run: () => s.run(...values),
            all: () => ({ results: s.all(...values) }),
          };
        },
      };
    },
    batch(ops) {
      d.exec("BEGIN");
      try {
        let rows = ops.map((x) => x.run());
        d.exec("COMMIT");
        return rows;
      } catch (e) {
        d.exec("ROLLBACK");
        throw e;
      }
    },
  };
}
