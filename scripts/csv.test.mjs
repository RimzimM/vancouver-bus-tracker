import { test } from "node:test";
import assert from "node:assert/strict";
import { parseCsv } from "./csv.mjs";

test("parses headers, quoted commas, escaped quotes and CRLF", () => {
  const rows = parseCsv('\uFEFFstop_id,stop_name,stop_code\r\n1,"Main St @ ""E"" 2nd Ave, NB",50001\r\n2,Granville Stn,50002\r\n');
  assert.deepEqual(rows, [
    { stop_id: "1", stop_name: 'Main St @ "E" 2nd Ave, NB', stop_code: "50001" },
    { stop_id: "2", stop_name: "Granville Stn", stop_code: "50002" },
  ]);
});

test("fills missing trailing fields with empty strings", () => {
  assert.deepEqual(parseCsv("a,b,c\n1,2\n"), [{ a: "1", b: "2", c: "" }]);
});
