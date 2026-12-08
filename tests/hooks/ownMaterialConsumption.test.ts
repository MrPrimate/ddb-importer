import { ownMaterialTarget, restoreOwnMaterialIdentifiers } from "../../src/hooks/init/ownMaterialConsumption";

/** An activity of an item on an actor holding two stacks of it. */
function activityOf({
  id = "secondStack",
  actor = { items: new Set(["firstStack", "secondStack"]) } as unknown,
  identifier = "alchemists-fire",
  ownMaterial = true,
}: {
  id?: string;
  actor?: unknown;
  identifier?: string;
  ownMaterial?: boolean;
} = {}) {
  return {
    flags: { ddbimporter: { ownMaterial } },
    item: { id, actor, identifier, system: { identifier } },
    _source: { consumption: { targets: [{ type: "material", target: identifier }] } } as { consumption: { targets: { type: string; target: string }[] } },
  };
}

describe("ownMaterialTarget", () => {
  it("binds a target naming the item's own identifier to the item, not the actor's first stack", () => {
    expect(ownMaterialTarget(activityOf(), "alchemists-fire")).toBe("secondStack");
  });

  it("leaves a target naming another item to dnd5e", () => {
    expect(ownMaterialTarget(activityOf(), "oil-flask")).toBeNull();
  });

  it("leaves an item that is not on an actor to dnd5e", () => {
    expect(ownMaterialTarget(activityOf({ actor: null }), "alchemists-fire")).toBeNull();
  });

  it("leaves a same-identifier target to dnd5e unless the importer converted it from the item's own uses", () => {
    expect(ownMaterialTarget(activityOf({ ownMaterial: false }), "alchemists-fire")).toBeNull();
  });

  it("leaves a clone whose id is not an item on the actor to dnd5e", () => {
    expect(ownMaterialTarget(activityOf({ id: "temporary" }), "alchemists-fire")).toBeNull();
  });

  it("leaves the identifier to dnd5e when another row of another type names it too", () => {
    const activity = activityOf();
    activity._source.consumption.targets.push({ type: "itemUses", target: "alchemists-fire" });
    expect(ownMaterialTarget(activity, "alchemists-fire")).toBeNull();
  });

  it("matches on dnd5e's item identifier, which falls back to the name", () => {
    const activity = activityOf();
    activity.item.system.identifier = "";
    expect(ownMaterialTarget(activity, "alchemists-fire")).toBe("secondStack");
  });
});

describe("restoreOwnMaterialIdentifiers", () => {
  function sheetActivity(ownMaterial = true) {
    return { ...activityOf({ ownMaterial }), _source: { consumption: { targets: [{ type: "material", target: "alchemists-fire" }, { type: "itemUses", target: "oilFlask" }] } } };
  }

  it("puts the identifier back on a target the sheet submits as the activity's own item id", () => {
    const submitData = { consumption: { targets: [{ type: "material", target: "secondStack" }, { type: "itemUses", target: "oilFlask" }] } };
    restoreOwnMaterialIdentifiers(sheetActivity(), submitData);
    expect(submitData.consumption.targets.map((target) => target.target)).toEqual(["alchemists-fire", "oilFlask"]);
  });

  it("keeps a target the owner pointed at another stack, and leaves unflagged activities alone", () => {
    const moved = { consumption: { targets: [{ type: "material", target: "firstStack" }, { type: "itemUses", target: "oilFlask" }] } };
    restoreOwnMaterialIdentifiers(sheetActivity(), moved);
    expect(moved.consumption.targets[0].target).toBe("firstStack");
    const unflagged = { consumption: { targets: [{ type: "material", target: "secondStack" }, { type: "itemUses", target: "oilFlask" }] } };
    restoreOwnMaterialIdentifiers(sheetActivity(false), unflagged);
    expect(unflagged.consumption.targets[0].target).toBe("secondStack");
  });
});
