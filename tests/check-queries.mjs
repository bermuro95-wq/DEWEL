// Prints SQL that lists any database request in src/ that the database would refuse.
import fs from "node:fs";
import ts from "typescript";
const cols = [], fns = [];
const q = (s) => `'${String(s).replaceAll("'", "''")}'`;
const keys = (o) => (o && ts.isObjectLiteralExpression(o) ? o.properties.filter((p) => p.name).map((p) => p.name.getText()) : []);
for (const file of fs.readdirSync("src", { recursive: true }).filter((f) => /\.tsx?$/.test(f))) {
  const source = ts.createSourceFile(file, fs.readFileSync("src/" + file, "utf8"), ts.ScriptTarget.Latest, true);
  const need = (t, c, priv) => cols.push(`(${[file, t, c, priv].map(q)})`);
  const select = (t, text) => {
    for (const [, sub, inner] of text.matchAll(/(\w+)\(([^)]*)\)/g)) select(sub, inner);
    for (const c of text.replace(/\w+\([^)]*\)/g, "").split(",").map((x) => x.trim())) if (c && c !== "*") need(t, c, "SELECT");
  };
  const visit = (node) => {
    if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression)) {
      const [first, second] = node.arguments, name = node.expression.name.text;
      const storage = /storage$|bucket$/.test(node.expression.expression.getText());
      if (first && ts.isStringLiteral(first) && name === "rpc") for (const a of keys(second).length ? keys(second) : [""]) fns.push(`(${[file, first.text, a].map(q)})`);
      if (first && ts.isStringLiteral(first) && name === "from" && !storage) {
        for (let n = node; ts.isPropertyAccessExpression(n.parent) && ts.isCallExpression(n.parent.parent); n = n.parent.parent) {
          const method = n.parent.name.text, arg = n.parent.parent.arguments[0];
          if (method === "select" && arg && ts.isStringLiteral(arg)) select(first.text, arg.text);
          else if (["eq", "order", "is", "in", "gte", "lt", "not", "ilike"].includes(method) && arg && ts.isStringLiteral(arg)) need(first.text, arg.text, "SELECT");
          else if (["insert", "upsert"].includes(method)) for (const c of keys(arg)) need(first.text, c, "INSERT");
          if (["update", "upsert"].includes(method)) for (const c of keys(arg)) need(first.text, c, "UPDATE");
          if (method === "delete") need(first.text, "id", "DELETE");
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
}
console.log(`with c(file,t,col,priv) as (values ${cols}) select 'BAD COLUMN', * from c where not coalesce((select case when priv='DELETE' then has_table_privilege('authenticated',a.attrelid,priv) else has_column_privilege('authenticated',a.attrelid,a.attnum,priv) end from pg_attribute a where a.attrelid=to_regclass('public.'||t) and a.attname=col and not a.attisdropped),false);`);
console.log(`with r(file,fn,arg) as (values ${fns}) select 'BAD FUNCTION', * from r where not exists(select 1 from pg_proc p where p.proname=fn and p.pronamespace='public'::regnamespace and (arg='' or arg=any(p.proargnames)) and has_function_privilege('authenticated',p.oid,'EXECUTE'));`);
console.log(`select ${cols.length} as columns_checked, ${fns.length} as function_arguments_checked;`);
