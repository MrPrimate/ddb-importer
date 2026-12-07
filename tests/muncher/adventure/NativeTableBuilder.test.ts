// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import "../../_fixtures/ddb/stubs";
import { buildTables } from "../../../src/muncher/adventure/native/NativeTableBuilder";
import NativeIdFactory from "../../../src/muncher/adventure/native/NativeIdFactory";

function row(id: number, html: string): ProcessedRow {
  return {
    id,
    cobaltId: null,
    parentId: 1,
    slug: null,
    title: "Harbor",
    contentChunkId: null,
    content: html,
    sourceHtml: html,
    level: 1,
  };
}

const diceTable = (chunk: string | null, rumor: string) => `
<table class="table-compendium table--generic-dice"${chunk ? ` data-content-chunk-id="${chunk}"` : ""}>
<thead><tr><th>d4</th><th>Harbor Rumor</th></tr></thead>
<tbody>
<tr><td>1</td><td>${rumor} one.</td></tr>
<tr><td>2</td><td>${rumor} two.</td></tr>
<tr><td>3</td><td>${rumor} three.</td></tr>
<tr><td>4</td><td>${rumor} four.</td></tr>
</tbody>
</table>`;

const TWO_DICE_COLUMNS = `
<table class="table-compendium table--generic-dice" data-content-chunk-id="5b21c0aa">
<thead><tr><th>d6</th><th>d100</th><th>Harbor Sign</th></tr></thead>
<tbody>
<tr><td>1</td><td>01</td><td>A gull drops a ring.</td></tr>
<tr><td>2</td><td>02</td><td>The lanterns gutter.</td></tr>
<tr><td>3</td><td>03</td><td>The tide stalls.</td></tr>
<tr><td>4</td><td>04</td><td>A bell rings.</td></tr>
<tr><td>5</td><td>05</td><td>Fish leap.</td></tr>
<tr><td>6</td><td>06</td><td>The water warms.</td></tr>
</tbody>
</table>`;

describe("buildTables ids", () => {
  it("gives each dice column of one table its own id", async () => {
    const { tables } = await buildTables([row(10, `<h3>Harbor Signs</h3>${TWO_DICE_COLUMNS}`)], "Book", "bk", new NativeIdFactory());
    expect(tables).toHaveLength(2);
    expect(new Set(tables.map((t) => t._id)).size).toBe(2);
  });

  it("never repeats an id when two tables on one page share a name and have no chunk id", async () => {
    const html = `<h3>Rumors</h3>${diceTable(null, "First")}<h3>Rumors</h3>${diceTable(null, "Second")}`;
    const { tables } = await buildTables([row(11, html)], "Book", "bk", new NativeIdFactory());
    expect(tables).toHaveLength(2);
    expect(tables[0].name).toBe(tables[1].name);
    expect(new Set(tables.map((t) => t._id)).size).toBe(2);
  });

  it("keeps the id stable across builds", async () => {
    const build = async () => (await buildTables([row(12, diceTable("c1", "Only"))], "Book", "bk", new NativeIdFactory())).tables[0]._id;
    expect(await build()).toBe(await build());
  });
});
