// @vitest-environment jsdom
import SpeciesLineage from "../../../src/parser/lib/SpeciesLineage";

const ELVEN_TABLE = `<p>Choose a lineage from the Elven Lineages table.</p>
<table><thead><tr><th>Lineage</th><th>Level 1</th><th>Level 3</th><th>Level 5</th></tr></thead>
<tbody>
<tr><td>Drow</td><td>Dancing Lights</td><td>Faerie Fire</td><td>Darkness</td></tr>
<tr><td>High Elf</td><td>Prestidigitation</td><td>Detect Magic</td><td>Misty Step</td></tr>
<tr><td>Wood Elf</td><td>Druidcraft</td><td>Longstrider</td><td>Pass without Trace</td></tr>
</tbody></table>
<p>Intelligence, Wisdom, or Charisma is your spellcasting ability for the spells you cast with this trait.</p>`;

const ELF_2024 = { baseRaceName: "Elf", is2014: false };
const GNOME_2024 = { baseRaceName: "Gnome", is2014: false };
const TIEFLING_2024 = { baseRaceName: "Tiefling", is2014: false };
const DRAGONBORN_2024 = { baseRaceName: "Dragonborn", is2014: false };
const GOLIATH_2024 = { baseRaceName: "Goliath", is2014: false };

describe("SpeciesLineage names", () => {
  it.each([
    ["Elven Lineage", ELF_2024, true],
    ["Gnomish Lineage", GNOME_2024, true],
    ["Fiendish Legacy", TIEFLING_2024, true],
    ["Elven Lineage (Drow)", ELF_2024, true],
    ["Draconic Ancestry", ELF_2024, false],
    ["Elven Lineage Spells", ELF_2024, false],
    [null, ELF_2024, false],
    // other species reusing the trait names keep their choice as DDB ships it
    ["Elven Lineage", { baseRaceName: "Elf", is2014: true }, false],
    ["Elven Lineage", { baseRaceName: "Lorwyn-Shadowmoor Elf", is2014: false }, false],
    ["Fiendish Legacy", { baseRaceName: "Tiefling (Frontiers of Eberron)", is2014: false }, false],
    ["Gnomish Lineage", ELF_2024, false],
    ["Elven Lineage", null, false],
    ["Draconic Ancestry", DRAGONBORN_2024, true],
    ["Giant Ancestry", GOLIATH_2024, true],
    // the 2014 Dragonborn keeps the choice on the species; DDB sends Fizban's Chromatic, Metallic and
    // Gem Dragonborn the same way (base race "Dragonborn", 2014 rules)
    ["Draconic Ancestry", { baseRaceName: "Dragonborn", is2014: true }, false],
  ])("isChoiceTrait(%s, %o) is %s", (name, species, expected) => {
    expect(SpeciesLineage.isChoiceTrait(name, species)).toBe(expected);
  });

  it("knows the species whose per-lineage documents the model replaces", () => {
    expect(SpeciesLineage.isLineageSpecies(ELF_2024)).toBe(true);
    expect(SpeciesLineage.isLineageSpecies(TIEFLING_2024)).toBe(true);
    expect(SpeciesLineage.isLineageSpecies({ baseRaceName: "Elf", is2014: true })).toBe(false);
    expect(SpeciesLineage.isLineageSpecies({ baseRaceName: "Lorwyn-Shadowmoor Elf", is2014: false })).toBe(false);
    expect(SpeciesLineage.isLineageSpecies(null)).toBe(false);
  });

  it("maps a companion spells trait to its lineage trait", () => {
    expect(SpeciesLineage.spellsTraitParent("Elven Lineage Spells", ELF_2024)).toBe("Elven Lineage");
    expect(SpeciesLineage.spellsTraitParent("Fiendish Legacy Spells", TIEFLING_2024)).toBe("Fiendish Legacy");
    expect(SpeciesLineage.spellsTraitParent("Drow Magic Spells", ELF_2024)).toBeNull();
    expect(SpeciesLineage.spellsTraitParent("Elven Lineage", ELF_2024)).toBeNull();
    expect(SpeciesLineage.spellsTraitParent("Elven Lineage Spells", { baseRaceName: "Elf", is2014: true })).toBeNull();
    expect(SpeciesLineage.spellsTraitName("Gnomish Lineage")).toBe("Gnomish Lineage Spells");
  });

  it.each([
    ["Drow Lineage", "Drow"],
    ["High Elf Lineage", "High Elf"],
    ["Abyssal Legacy", "Abyssal"],
    ["Cthonic Legacy", "Chthonic"],
    ["Rock Gnome", "Rock Gnome"],
  ])("names the %s option %s", (label, expected) => {
    expect(SpeciesLineage.optionName(label)).toBe(expected);
  });

  it("names ancestry options as the book does", () => {
    expect(SpeciesLineage.optionName("Black Dragon", "Draconic Ancestry")).toBe("Black Dragon Ancestor");
    expect(SpeciesLineage.optionName("Fire’s Burn (Fire Giant)", "Giant Ancestry")).toBe("Fire's Burn (Fire Giant)");
    expect(SpeciesLineage.optionName("Drow Lineage", "Elven Lineage")).toBe("Drow");
  });

  it("gives options the official identifiers", () => {
    expect(SpeciesLineage.optionIdentifier("Elven Lineage", "Drow Lineage")).toBe("drow");
    expect(SpeciesLineage.optionIdentifier("Elven Lineage", "High Elf Lineage")).toBe("high-elf");
    expect(SpeciesLineage.optionIdentifier("Gnomish Lineage", "Rock Gnome")).toBe("rock-gnome");
    expect(SpeciesLineage.optionIdentifier("Fiendish Legacy", "Cthonic Legacy")).toBe("fiendish-legacy-chthonic");
    expect(SpeciesLineage.optionIdentifier("Draconic Ancestry", "Black Dragon")).toBe("black-dragon-ancestor");
    expect(SpeciesLineage.optionIdentifier("Giant Ancestry", "Fire’s Burn (Fire Giant)")).toBe("fires-burn");
    expect(SpeciesLineage.optionIdentifier("Giant Ancestry", "Cloud’s Jaunt (Cloud Giant)")).toBe("clouds-jaunt");
  });

  it("finds the table row an option label or species name names", () => {
    const rows = ["Abyssal", "Chthonic", "Infernal"];
    expect(SpeciesLineage.rowIndex(rows, "Infernal Legacy")).toBe(2);
    expect(SpeciesLineage.rowIndex(rows, "Cthonic Legacy")).toBe(1);
    expect(SpeciesLineage.rowIndex(rows, "Tiefling (Cthonic)")).toBe(1);
    expect(SpeciesLineage.rowIndex(rows, "Verdant Legacy")).toBe(-1);
  });

  it("recognises a built lineage option document by its flag", () => {
    const option = { flags: { ddbimporter: { type: "race", lineageOption: true, dndbeyond: { choice: { parentName: "Elven Lineage" } } } } };
    // an Aereni Elf's Elven Lineage pick is a choice of the same trait name, but no lineage document
    const aereni = { flags: { ddbimporter: { type: "race", dndbeyond: { choice: { parentName: "Elven Lineage" } } } } };
    const trait = { flags: { ddbimporter: { type: "race" } } };
    expect(SpeciesLineage.isOptionDocument(option)).toBe(true);
    expect(SpeciesLineage.isOptionDocument(aereni)).toBe(false);
    expect(SpeciesLineage.isOptionDocument(trait)).toBe(false);
  });

  it("finds the option documents an earlier munch built under DDB's names", () => {
    const option = (name: string, optionId: number, lineageOption = false, is2014 = false) => ({
      name,
      flags: { ddbimporter: { id: 13856090, is2014, ...(lineageOption ? { lineageOption } : {}), dndbeyond: { choice: { optionId } } } },
    });
    const black = option("Black Dragon Ancestor", 3727487, true);
    const oldBlack = option("Draconic Ancestry: Black Dragon", 3727487);
    // no lineage document for Blue yet, and a 2014 document of the same ids is another ruleset's
    const oldBlue = option("Draconic Ancestry: Blue Dragon", 3727488);
    const black2014 = option("Draconic Ancestry: Black Dragon", 3727487, false, true);
    const trait = { name: "Draconic Ancestry", flags: { ddbimporter: { id: 13856090 } } };
    expect(SpeciesLineage.supersededOptionDocuments([black, oldBlack, oldBlue, black2014, trait])).toEqual([oldBlack]);
  });
});

describe("SpeciesLineage.optionDescription", () => {
  it("cuts the trait table to the option's row and keeps the casting rules", () => {
    const html = SpeciesLineage.optionDescription({
      traitDescription: ELVEN_TABLE,
      optionDescription: "<p>Drow lore.</p>",
      label: "Drow Lineage",
    });
    expect(html).toContain("<p>Drow lore.</p>");
    expect(html).toContain("Dancing Lights");
    expect(html).not.toContain("Prestidigitation");
    expect(html).not.toContain("Druidcraft");
    expect(html).toContain("is your spellcasting ability");
    expect(html).not.toContain("Choose a lineage");
  });

  it("keeps the option text alone when no row matches", () => {
    expect(SpeciesLineage.optionDescription({
      traitDescription: ELVEN_TABLE,
      optionDescription: "<p>Other lore.</p>",
      label: "Sea Elf Lineage",
    })).toBe("<p>Other lore.</p>");
  });

  it("adds the trait's spellcasting ability sentence to an option without a table", () => {
    const traitDescription = "<p>Choose one of the following options; whichever one you choose, Intelligence, Wisdom, or Charisma is your spellcasting ability for the spells you cast with this trait:</p>";
    const html = SpeciesLineage.optionDescription({
      traitDescription,
      optionDescription: "<p>You know the Minor Illusion cantrip.</p>",
      label: "Forest Gnome",
    });
    expect(html).toContain("You know the Minor Illusion cantrip.");
    expect(html).toContain("Intelligence, Wisdom, or Charisma is your spellcasting ability for the spells you cast with this trait.");
  });
});

describe("SpeciesLineage picks", () => {
  function ddbWithPick(label: string | null): any {
    return {
      character: {
        race: {
          racialTraits: [
            { definition: { id: 10, name: "Elven Lineage" } },
            { definition: { id: 11, name: "Elven Lineage Spells" } },
          ],
        },
        options: { race: [], class: [], feat: [] },
        choices: {
          race: label === null
            ? []
            : [{ id: "c1", componentId: 10, componentTypeId: 77, parentChoiceId: null, type: 3, optionValue: 501, optionIds: [500, 501] }],
          choiceDefinitions: [{
            id: "77-3",
            options: [{ id: 500, label: "High Elf Lineage" }, { id: 501, label }],
          }],
        },
      },
    };
  }

  it("names the picked lineage as the spells' source", () => {
    expect(SpeciesLineage.pickedOption(ddbWithPick("Drow Lineage"), "Elven Lineage")?.label).toBe("Drow Lineage");
    expect(SpeciesLineage.spellSourceIdentifier(ddbWithPick("Drow Lineage"), "Elven Lineage Spells", ELF_2024)).toBe("drow");
  });

  it("falls back to the trait when the pick is only a spellcasting ability or missing", () => {
    expect(SpeciesLineage.spellSourceIdentifier(ddbWithPick("Wisdom"), "Elven Lineage Spells", ELF_2024)).toBe("elven-lineage");
    expect(SpeciesLineage.spellSourceIdentifier(ddbWithPick(null), "Elven Lineage Spells", ELF_2024)).toBe("elven-lineage");
  });

  it("leaves other spells to the caller", () => {
    expect(SpeciesLineage.spellSourceIdentifier(ddbWithPick("Drow Lineage"), "Otherworldly Presence", ELF_2024)).toBeNull();
    expect(SpeciesLineage.spellSourceIdentifier(ddbWithPick("Drow Lineage"), "Elven Lineage Spells", { baseRaceName: "Elf", is2014: true })).toBeNull();
  });
});
