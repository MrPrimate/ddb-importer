import { describe, expect, it } from "vitest";
import DDBCharacterImporter from "../../src/muncher/DDBCharacterImporter";
import { utils } from "../../src/lib/_module";

describe("DDBCharacterImporter.dedupeItemIds", () => {
  it("gives two names that truncate to the same stub different ids", () => {
    const first = { _id: utils.namedIDStub("Bloodcurse (H)", { postfix: "124" }), name: "Bloodcurse (H)" };
    const second = { _id: utils.namedIDStub("Bloodseal (H)", { postfix: "124" }), name: "Bloodseal (H)" };
    expect(first._id).toBe(second._id);

    DDBCharacterImporter.dedupeItemIds([first, second]);

    expect(first._id).toBe("ddbBloodH124IIII");
    expect(second._id).toBe("ddbBloodH124II02");
  });

  it("is stable across runs and skips ids already in the batch or on the actor", () => {
    const run = () => {
      const items = [
        { _id: "ddbAbcdefgh24III", name: "A" },
        { _id: "ddbAbcdefgh24III", name: "B" },
        { _id: "ddbAbcdefgh24I02", name: "C" },
        { _id: "ddbAbcdefgh24III", name: "D" },
        { _id: null, name: "E" },
      ];
      DDBCharacterImporter.dedupeItemIds(items, ["ddbAbcdefgh24I03"]);
      return items.map((i) => i._id);
    };
    const ids = run();
    expect(ids).toEqual(["ddbAbcdefgh24III", "ddbAbcdefgh24I04", "ddbAbcdefgh24I02", "ddbAbcdefgh24I05", null]);
    expect(run()).toEqual(ids);
  });

  it("leaves unique ids alone", () => {
    const items = [{ _id: "aaaaaaaaaaaaaaaa", name: "A" }, { _id: "bbbbbbbbbbbbbbbb", name: "B" }];
    DDBCharacterImporter.dedupeItemIds(items);
    expect(items.map((i) => i._id)).toEqual(["aaaaaaaaaaaaaaaa", "bbbbbbbbbbbbbbbb"]);
  });
});
