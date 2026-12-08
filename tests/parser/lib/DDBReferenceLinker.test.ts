// @vitest-environment jsdom

import { parseTags, parseDamageRolls, parseMonsterDescription, parseToHitRoll, replaceMonsterALinks } from "../../../src/parser/lib/DDBReferenceLinker";
import { setMockSettings } from "../../_setup/foundryMocks";

const globals: any = globalThis;

// The default mock setting value is the string "OFF", which is truthy, so
// loose SRD reference matching would silently run in every test. Make the
// switch explicit for each test instead.
function setLooseMatching(loose: boolean, superLoose = false): void {
  setMockSettings({
    "use-loose-srd-reference-matching": loose,
    "use-super-loose-srd-reference-matching": superLoose,
  });
}

// =============================================================================
// parseTags: rule/condition/skill style tags
// =============================================================================

describe("parseTags", () => {
  beforeEach(() => {
    setLooseMatching(false);
  });

  it("passes plain text through unchanged", () => {
    expect(parseTags("Nothing special here.")).toBe("Nothing special here.");
  });

  it("replaces a known rule tag with an enricher reference", () => {
    const result = parseTags("You have [rule]Advantage[/rule] on the roll.");
    expect(result).toBe("You have &Reference[advantage]{Advantage} on the roll.");
  });

  it("replaces multiple rule tags in one text", () => {
    const result = parseTags("Gain [rule]Advantage[/rule] or [rule]Disadvantage[/rule].");
    expect(result).toBe("Gain &Reference[advantage]{Advantage} or &Reference[disadvantage]{Disadvantage}.");
  });

  it("strips the tag but keeps the text for unknown rule slugs", () => {
    expect(parseTags("You are [rule]Fancypants[/rule] now.")).toBe("You are Fancypants now.");
  });

  it("strips condition tags when no condition lookup data exists", () => {
    // the shared CONFIG.DND5E.conditionTypes mock carries no references, so the
    // condition cannot be linked and the tag decays to its plain text.
    expect(parseTags("You are [condition]Prone[/condition].")).toBe("You are Prone.");
  });

  it("strips skill tags when no skill lookup data exists", () => {
    expect(parseTags("Make an [skill]Acrobatics[/skill] check.")).toBe("Make an Acrobatics check.");
  });

  it("keeps the tag name when a compendium index is missing", () => {
    expect(parseTags("Cast [spell]Fireball[/spell] today.")).toBe("Cast Fireball today.");
  });

  describe("with a seeded spell compendium index", () => {
    beforeEach(() => {
      globals.CONFIG.DDBI.compendium = {
        index: {
          spell: [{
            _id: "abc123",
            name: "Fireball",
            uuid: "Compendium.world.ddb-spells.Item.abc123",
            system: { source: { rules: "2014" } },
            flags: { ddbimporter: { id: "999", originalName: "Fireball" } },
          }],
        },
        label: { spell: "world.ddb-spells" },
      };
    });

    afterEach(() => {
      delete globals.CONFIG.DDBI.compendium;
    });

    it("links spell tags via the compendium index", () => {
      const result = parseTags("Cast [spell]Fireball[/spell] today.");
      expect(result).toBe("Cast @Compendium[world.ddb-spells.abc123]{Fireball} today.");
    });

    it("links strong-wrapped spell names followed by the word spell", () => {
      const result = parseTags("as if using the <strong>fireball</strong> spell.");
      expect(result).toBe("as if using the @UUID[Compendium.world.ddb-spells.Item.abc123]{fireball} spell.");
    });

    it("links strong-wrapped spell names followed by a charge cost", () => {
      const result = parseTags("<strong>fireball</strong> (2 charges)");
      expect(result).toBe("@UUID[Compendium.world.ddb-spells.Item.abc123]{fireball} (2 charges)");
    });

    it("leaves unknown strong-wrapped spells alone", () => {
      const result = parseTags("the <strong>frostball</strong> spell");
      expect(result).toBe("the frostball spell");
    });

    it("looks up a split spell tag by its first part and labels it with the last", () => {
      const result = parseTags("Cast [spell]Fireball;fireballs[/spell] today.");
      expect(result).toBe("Cast @Compendium[world.ddb-spells.abc123]{fireballs} today.");
    });

    it("falls back to the display part when DDB reverses a split tag, and only then", () => {
      globals.CONFIG.DDBI.compendium.index.spell.push({ _id: "ghi789", name: "Spikes, Iron", uuid: "Compendium.world.ddb-spells.Item.ghi789" });
      globals.CONFIG.DDBI.compendium.index.spell.push({ _id: "def456", name: "Secret Chest", uuid: "Compendium.world.ddb-spells.Item.def456" });
      expect(parseTags("[spell]Iron Spikes;Spikes, Iron[/spell]")).toBe("@Compendium[world.ddb-spells.ghi789]{Spikes, Iron}");
      expect(parseTags("[spell]Lycan&nbsp;Fireball;Fireball[/spell]")).toBe("Fireball");
      expect(parseTags("[spell]Chest;Secret Chest[/spell]")).toBe("@Compendium[world.ddb-spells.def456]{Secret Chest}");
    });

    it("does not treat sibling elements as one wrapper", () => {
      expect(parseTags("[spell]<em>Fireball</em>;<em>fireballs</em>[/spell]")).toBe("<em>@Compendium[world.ddb-spells.abc123]{fireballs}</em>");
    });

    it("shows the display part of an unmatched split spell tag", () => {
      expect(parseTags("[spell]Frostball;frostballs[/spell]")).toBe("frostballs");
    });

    it("puts a wrapping element around the link, not inside its label", () => {
      expect(parseTags("[spell]<em>Fireball;fireballs</em>[/spell]")).toBe("<em>@Compendium[world.ddb-spells.abc123]{fireballs}</em>");
      expect(parseTags("[spell]<em>Fireball</em>[/spell]")).toBe("<em>@Compendium[world.ddb-spells.abc123]{Fireball}</em>");
      expect(parseTags("[spell]<em>Frostball</em>[/spell]")).toBe("<em>Frostball</em>");
    });

    it("does not split on a semicolon inside markup, and skips a blank display part", () => {
      expect(parseTags("[spell]<span style=\"color: red;\">Frostball</span>[/spell]")).toBe("<span style=\"color: red;\">Frostball</span>");
      expect(parseTags("[spell]Fireball; [/spell]")).toBe("@Compendium[world.ddb-spells.abc123]{Fireball}");
    });

    it("matches a non-breaking space in a split tag to an ordinary space in the index", () => {
      globals.CONFIG.DDBI.compendium.index.spell.push({ _id: "def456", name: "Secret Chest", uuid: "Compendium.world.ddb-spells.Item.def456" });
      expect(parseTags("[spell]Secret&nbsp;Chest;chests[/spell]")).toBe("@Compendium[world.ddb-spells.def456]{chests}");
    });
  });

  describe("split lookup;display tags", () => {
    it("leaves an image tag whole, as its semicolons separate arguments", () => {
      expect(parseTags("Art [compimg]7707;center;600[/compimg] here.")).toBe("Art 7707;center;600 here.");
      expect(parseTags("[s3compimg]a/b.png;center;300;[/s3compimg]")).toBe("a/b.png;center;300;");
    });

    it("shows the display part when a tag's compendium index is missing", () => {
      expect(parseTags("One of the smallest [vehicle]keelboat;keelboats[/vehicle] here."))
        .toBe("One of the smallest keelboats here.");
    });

    it("does not split on a semicolon that ends an HTML entity", () => {
      expect(parseTags("[magicitem]Silver&nbsp;Focus;Silver Focus[/magicitem]")).toBe("Silver Focus");
      expect(parseTags("[rule]Hit&nbsp;Points[/rule]")).toBe("Hit&nbsp;Points");
    });

    it("shows the last part of a tag with several semicolons", () => {
      expect(parseTags("the [monster]rust monster;s;rust monster's[/monster] bite")).toBe("the rust monster's bite");
    });

    it("shows the display part of a rule tag it cannot link", () => {
      expect(parseTags("[lore]Inner Planes;Inner Plane[/lore]")).toBe("Inner Plane");
    });

    it("links a split rule tag by its lookup part", () => {
      expect(parseTags("You have [rule]Advantage;advantage[/rule] on it.")).toBe("You have &Reference[advantage]{advantage} on it.");
    });

    it("links DDB's action tags, by the action list or else the rules", () => {
      expect(parseTags("Take the [action]Dash[/action] action.")).toBe("Take the &Reference[dash]{Dash} action.");
      expect(parseTags("[action]Opportunity Attack;opportunity attacks[/action]"))
        .toBe("&Reference[opportunityattacks]{opportunity attacks}");
      expect(parseTags("a [action]Flourish[/action]")).toBe("a Flourish");
    });

    it("links an action tag DDB's action list lacks through the rules", () => {
      // the shared mock leaves reaction out, so loose matching elsewhere is unchanged; the rule cache is rebuilt per test
      globals.CONFIG.DND5E.rules.reaction = "Compendium.dnd5e.content24.JournalEntry.phbAppendixDRule.JournalEntryPage.2VqLyxMyMxgXe2wC";
      try {
        expect(parseTags("<span>[action]Reaction[/action]</span>")).toBe("<span>&Reference[reaction]{Reaction}</span>");
      } finally {
        delete globals.CONFIG.DND5E.rules.reaction;
      }
    });

    it("links an action DDB names in the singular to dnd5e's plural rule key", () => {
      expect(parseTags("[actions]Opportunity Attack;Opportunity Attacks[/actions]"))
        .toBe("&Reference[opportunityattacks]{Opportunity Attacks}");
    });
  });

  describe("loose SRD reference matching", () => {
    it("does not replace rule words when loose matching is off", () => {
      setLooseMatching(false);
      expect(parseTags("You have Advantage.")).toBe("You have Advantage.");
    });

    it("does not replace super-loose rule words in plain loose mode", () => {
      // "rules" is in the SUPER_LOOSE list, so plain loose matching skips it.
      setLooseMatching(true, false);
      expect(parseTags("You have Advantage.")).toBe("You have Advantage.");
    });

    it("replaces rule words in super loose mode", () => {
      setLooseMatching(true, true);
      expect(parseTags("You have Advantage.")).toBe("You have &Reference[advantage]{Advantage}.");
    });

    it("converts a DC + saving throw phrase into a save roll link in super loose mode", () => {
      setLooseMatching(true, true);
      const result = parseTags("make a DC 13 Grappling saving throw now");
      expect(result).toBe("make a [[/save grappling 13 format=long]] now");
    });

    // dnd5e 6 conditions carry `name`, not `label`; pseudo-conditions are everyday words
    describe("conditions", () => {
      const types = () => globals.CONFIG.DND5E.conditionTypes as Record<string, any>;
      const saved: Record<string, any> = {};

      beforeEach(() => {
        for (const key of ["stunned", "burning"]) saved[key] = types()[key];
        types().stunned = { name: "Stunned", img: "stunned.svg", reference: "Compendium.dnd5e.rules.JournalEntryPage.stunned" };
        types().burning = { name: "Burning", img: "burning.svg", reference: "Compendium.dnd5e.rules.JournalEntryPage.burning", pseudo: true };
      });

      afterEach(() => {
        for (const [key, value] of Object.entries(saved)) {
          if (value === undefined) delete types()[key];
          else types()[key] = value;
        }
      });

      it("links a condition name in plain loose mode", () => {
        setLooseMatching(true, false);
        expect(parseTags("The target is stunned until the end of its next turn."))
          .toBe("The target is &Reference[stunned]{stunned} until the end of its next turn.");
      });

      it("leaves an already linked condition alone", () => {
        setLooseMatching(true, false);
        const text = "The target has the &Reference[stunned]{Stunned} condition.";
        expect(parseTags(text)).toBe(text);
      });

      it("does not loosely link a pseudo-condition, but still resolves its explicit tag", () => {
        setLooseMatching(true, true);
        expect(parseTags("A burning torch.")).toBe("A burning torch.");
        expect(parseTags("It is [condition]Burning[/condition].")).toBe("It is &Reference[burning]{Burning}.");
      });
    });
  });
});

// =============================================================================
// parseDamageRolls
// =============================================================================

describe("parseDamageRolls", () => {
  beforeEach(() => {
    setLooseMatching(false);
  });

  it("converts a parenthesised dice damage expression to a damage roll", () => {
    const text = "Melee Attack. Hit: 7 (2d6 + 4) slashing damage.";
    const result = parseDamageRolls({ text });
    expect(result).toContain("[[/damage 2d6 + 4 type=slashing average=true]]");
    expect(result).not.toContain("(2d6 + 4)");
  });

  it("converts multiple damage expressions", () => {
    const text = "Hit: 7 (2d6) fire damage plus 3 (1d6) cold damage.";
    const result = parseDamageRolls({ text });
    expect(result).toContain("[[/damage 2d6 type=fire average=true]]");
    expect(result).toContain("[[/damage 1d6 type=cold average=true]]");
  });

  it("leaves plain fixed damage without dice untouched", () => {
    // Characterization: the damage regex requires a dice expression, so fixed
    // "takes 5 fire damage" text never matches and is returned unchanged.
    const text = "The creature takes 5 fire damage.";
    expect(parseDamageRolls({ text })).toBe(text);
  });

  it("leaves a roll that is not damage alone when the words before 'damage' are not a damage type", () => {
    const text = "Roll 1d20 if you are wearing the ring and take Fire damage as a result of failing a save.";
    expect(parseDamageRolls({ text })).toBe(text);
  });

  it("keeps damage types written with filler words", () => {
    const text = "it deals an extra 1d6 magical piercing damage and 2d4 points of fire or cold damage.";
    const result = parseDamageRolls({ text });
    expect(result).toContain("[[/damage 1d6 type=piercing average=true]]");
    expect(result).toContain("[[/damage 2d4 type=fire/cold average=true]]");
  });

  it("keeps filler words between the dice and 'damage' out of the damage type", () => {
    const text = "it deals 1d6 extra fire damage, 2d6 extra damage, 1d8 bonus cold damage and 1d4 nonmagical bludgeoning damage.";
    const result = parseDamageRolls({ text });
    expect(result).toContain("[[/damage 1d6 type=fire average=true]]");
    expect(result).toContain("[[/damage 2d6 average=true]]");
    expect(result).toContain("[[/damage 1d8 type=cold average=true]]");
    expect(result).toContain("[[/damage 1d4 type=bludgeoning average=true]]");
  });

  it("converts PB damage bonuses to @prof", () => {
    const text = "the target takes 1d8 + PB fire damage.";
    const result = parseDamageRolls({ text });
    expect(result).toContain("[[/damage 1d8 + @prof type=fire average=true]]");
  });

  it("converts spell level bonuses to @item.level", () => {
    const text = "the target takes 1d8 + the spell's level force damage.";
    const result = parseDamageRolls({ text });
    expect(result).toContain("[[/damage 1d8 + @item.level type=force average=true]]");
  });

  it("converts dice hit point regains to heal rolls", () => {
    // Characterization: Number.parseInt("3d6") === 3, so the dice regain hits
    // the "integer" fast path and gets average=false instead of going through
    // the dice roll generator (which would emit average=true).
    const text = "The troll regains 10 (3d6) hit points at the start of its turn.";
    const result = parseDamageRolls({ text });
    expect(result).toContain("[[/damage 3d6 type=heal average=false]]");
  });

  it("converts fixed hit point regains to flat heal rolls", () => {
    const text = "It regains 10 hit points when it eats.";
    const result = parseDamageRolls({ text });
    expect(result).toContain("[[/damage 10 type=heal average=false]] hit points");
  });

  it("handles multiple damage types joined with or", () => {
    const text = "Hit: 5 (1d10) bludgeoning or piercing damage.";
    const result = parseDamageRolls({ text });
    expect(result).toContain("type=bludgeoning/piercing");
  });
});

// =============================================================================
// parseToHitRoll
// =============================================================================

describe("parseToHitRoll", () => {
  const attackText = "<em>Melee Weapon Attack:</em> +5 to hit, reach 5 ft., one target.";

  it("returns text unchanged without a document", () => {
    expect(parseToHitRoll({ text: attackText })).toBe(attackText);
  });

  it("removes empty strong tags even without a document", () => {
    const result = parseToHitRoll({ text: "<strong></strong>hello" });
    expect(result).toBe("hello");
  });

  it("replaces a to-hit preamble with an extended attack enricher", () => {
    const result = parseToHitRoll({ text: attackText, document: {} as any });
    expect(result).toContain("[[/attack extended]]");
    expect(result).not.toContain("+5 to hit");
    expect(result).not.toContain("<em>");
  });

  it("handles ranged spell attacks", () => {
    const text = "<em>Ranged Spell Attack:</em> +7 to hit, range 120 ft., one target.";
    const result = parseToHitRoll({ text, document: {} as any });
    expect(result).toContain("[[/attack extended]]");
    expect(result).not.toContain("+7 to hit");
  });

  it("handles 2024 style attack roll wording", () => {
    const text = "<em>Melee Attack Roll:</em> +9, reach 10 ft.";
    const result = parseToHitRoll({ text, document: {} as any });
    expect(result).toContain("[[/attack extended]]");
  });

  it("ignores non-numeric to-hit bonuses", () => {
    const text = "Melee Weapon Attack: your spell attack modifier to hit, reach 5 ft.";
    expect(parseToHitRoll({ text, document: {} as any })).toBe(text);
  });

  it("ignores text without an attack preamble", () => {
    const text = "The creature bites for 1d6 damage.";
    expect(parseToHitRoll({ text, document: {} as any })).toBe(text);
  });
});

// A monster weapon item as the monster parser builds it: the hit lives in the weapon's base
// damage and the attack activity includes it.
function monsterWeapon({ target = { type: "", count: "1" }, base = { number: 1, denomination: 6, bonus: "@mod", types: ["slashing"] }, parts = [] as any[], extraActivities = {} as Record<string, any> } = {}): any {
  return {
    type: "weapon",
    system: {
      damage: { base },
      activities: {
        attackScimitar000: {
          type: "attack",
          target: { affects: { ...target, special: "" } },
          damage: { includeBase: true, parts },
        },
        ...extraActivities,
      },
    },
  };
}

describe("parseToHitRoll with an attack activity", () => {
  const melee2014 = "<p><em>Melee Weapon Attack:</em> +4 to hit, reach 5 ft., one target. <em>Hit:</em> 5 (1d6 + 2) slashing damage.</p>";

  it("lets the 2014 enricher print the range and target when the activity target matches the text", () => {
    const result = parseToHitRoll({ text: melee2014, document: monsterWeapon(), rules: "2014" });
    expect(result).toBe("<p>[[/attack extended]]. <em>Hit:</em> 5 (1d6 + 2) slashing damage.</p>");
  });

  it("consumes a 2014 ranged attack's range so it is not printed twice", () => {
    const text = "<p><em>Ranged Weapon Attack:</em> +4 to hit, range 80/320 ft., one target. <em>Hit:</em></p>";
    const result = parseToHitRoll({ text, document: monsterWeapon({ target: { type: "", count: "" } }), rules: "2014" });
    expect(result).toBe("<p>[[/attack extended]]. <em>Hit:</em></p>");
  });

  it("consumes melee or ranged reach and range together", () => {
    const text = "<em>Melee or Ranged Weapon Attack:</em> +4 to hit, reach 5 ft. or range 20/60 ft., one creature. <em>Hit:</em>";
    const result = parseToHitRoll({ text, document: monsterWeapon({ target: { type: "creature", count: "1" } }), rules: "2014" });
    expect(result).toBe("[[/attack extended]]. <em>Hit:</em>");
  });

  it("lets a creature-or-object target stand in for a written 2014 \"one target\"", () => {
    const result = parseToHitRoll({ text: melee2014, document: monsterWeapon({ target: { type: "creatureOrObject", count: "1" } }), rules: "2014" });
    expect(result).toBe("<p>[[/attack extended]]. <em>Hit:</em> 5 (1d6 + 2) slashing damage.</p>");
  });

  it("only rolls the to-hit when the 2014 target the enricher would print differs from the text", () => {
    const result = parseToHitRoll({ text: melee2014, document: monsterWeapon({ target: { type: "creature", count: "1" } }), rules: "2014" });
    expect(result).toBe("<p><em>Melee Weapon Attack:</em> [[/attack]], reach 5 ft., one target. <em>Hit:</em> 5 (1d6 + 2) slashing damage.</p>");
  });

  it("only rolls the to-hit when the 2014 target says more than the enricher prints", () => {
    const text = "<em>Melee Weapon Attack:</em> +6 to hit, reach 0 ft., one creature in the swarm's space. <em>Hit:</em>";
    const result = parseToHitRoll({ text, document: monsterWeapon({ target: { type: "creature", count: "1" } }), rules: "2014" });
    expect(result).toBe("<em>Melee Weapon Attack:</em> [[/attack]], reach 0 ft., one creature in the swarm's space. <em>Hit:</em>");
  });

  it("consumes a 2024 ranged attack's range", () => {
    const text = "<p><em>Ranged Attack Roll:</em> +4, range 80/320 ft. <em>Hit:</em></p>";
    const result = parseToHitRoll({ text, document: monsterWeapon(), rules: "2024" });
    expect(result).toBe("<p>[[/attack extended]]. <em>Hit:</em></p>");
  });
});

describe("parseDamageRolls with an activity", () => {
  const hit = "<em>Hit:</em> 5 (1d6 + 2) slashing damage.";

  it("collapses a lone hit to the activity's damage", () => {
    const result = parseDamageRolls({ text: hit, document: monsterWeapon(), linkActivity: true });
    expect(result).toMatch(/^<em>Hit:<\/em>\s+\[\[\/damage average=true\]\] damage\.$/);
  });

  it("keeps the written roll without linkActivity", () => {
    const result = parseDamageRolls({ text: hit, document: monsterWeapon() });
    expect(result).toContain("[[/damage 1d6 + 2 type=slashing average=true]]");
  });

  it("keeps the written roll when the activity's dice differ", () => {
    const document = monsterWeapon({ base: { number: 2, denomination: 6, bonus: "@mod", types: ["slashing"] } });
    expect(parseDamageRolls({ text: hit, document, linkActivity: true })).toContain("1d6 + 2 type=slashing");
  });

  it("keeps the written roll when the activity's type differs", () => {
    const document = monsterWeapon({ base: { number: 1, denomination: 6, bonus: "@mod", types: ["piercing"] } });
    expect(parseDamageRolls({ text: hit, document, linkActivity: true })).toContain("1d6 + 2 type=slashing");
  });

  it("keeps written rolls when the text has more than one", () => {
    const text = "<em>Hit:</em> 5 (1d6 + 2) slashing damage, plus 2 (1d4) slashing damage if the attack roll had Advantage.";
    const result = parseDamageRolls({ text, document: monsterWeapon(), linkActivity: true });
    expect(result).not.toContain("[[/damage average=true]]");
  });

  it("keeps the written roll when the activity rolls more than one part", () => {
    const document = monsterWeapon({ parts: [{ number: 1, denomination: 4, types: ["poison"] }] });
    expect(parseDamageRolls({ text: hit, document, linkActivity: true })).toContain("1d6 + 2 type=slashing");
  });

  it("keeps the written roll when another activity also rolls damage", () => {
    const document = monsterWeapon({
      extraActivities: { saveScimitar0000: { type: "save", damage: { parts: [{ number: 1, denomination: 6, types: ["slashing"] }] } } },
    });
    expect(parseDamageRolls({ text: hit, document, linkActivity: true })).toContain("1d6 + 2 type=slashing");
  });

  it("reads a damage activity's own part", () => {
    const document = {
      type: "feat",
      system: { activities: { damage: { type: "damage", damage: { parts: [{ number: 3, denomination: 6, types: ["fire"] }] } } } },
    } as any;
    const result = parseDamageRolls({ text: "takes 10 (3d6) fire damage.", document, linkActivity: true });
    expect(result).toMatch(/^takes\s+\[\[\/damage average=true\]\] damage\.$/);
  });
});

describe("parseMonsterDescription", () => {
  it("applies the shared monster attack, damage, and tag linking pipeline", async () => {
    setLooseMatching(false);
    const actor = {
      name: "Test Monster",
      system: { source: { rules: "2024" } },
      flags: { ddbimporter: { is2024: true } },
    } as any;
    const text = "<em>Melee Weapon Attack:</em> +5 to hit, reach 5 ft., one target. Hit: 7 (2d6) piercing damage. [rule]Advantage[/rule].";

    const result = await parseMonsterDescription({ text, document: {} as any, actor });

    expect(result).toContain("[[/attack extended]]");
    expect(result).toContain("[[/damage 2d6 type=piercing average=true]]");
    expect(result).toContain("&Reference[advantage]{Advantage}");
  });
});

// =============================================================================
// replaceMonsterALinks: D&D Beyond monster links in a monster's own text
// =============================================================================

describe("replaceMonsterALinks", () => {
  const actor: any = {
    _id: "selfMonster00001",
    name: "Adult Test Wyrm",
    flags: { ddbimporter: { id: 1001 } },
    system: { source: { rules: "2024" } },
  };
  const link = (id: number, slug: string, text: string) =>
    `<a class="tooltip-hover monster-tooltip" href="/monsters/${id}-${slug}" data-tooltip-href="/monsters/${id}-tooltip">${text}</a>`;

  beforeEach(() => {
    const index: any = [{
      _id: "otherMonster0001",
      name: "Young Test Wyrm",
      uuid: "Compendium.world.ddb-monsters.Actor.otherMonster0001",
      system: { source: { rules: "2024" } },
      flags: { ddbimporter: { id: 1003 } },
    }];
    globals.CONFIG.DDBI.compendium = {
      index: { monsters: index },
      label: { monsters: "world.ddb-monsters" },
    };
  });

  afterEach(() => {
    delete globals.CONFIG.DDBI.compendium;
  });

  it("does not link a monster missing from the compendium to the monster being parsed", () => {
    const result = replaceMonsterALinks(`<p>An adult or ${link(1002, "ancient-test-wyrm", "ancient")} wyrm.</p>`, actor);
    // the unmatched tooltip link is stripped later, leaving its text
    expect(result).toBe("<p>An adult or ancient wyrm.</p>");
  });

  it("links the monster's own page to its compendium entry", () => {
    const byId = replaceMonsterALinks(`<p>See ${link(1001, "adult-test-wyrm", "this wyrm")}.</p>`, actor);
    expect(byId).toContain("[world.ddb-monsters.selfMonster00001]{this wyrm}");
    const byName = replaceMonsterALinks(`<p>See ${link(9999, "adult-test-wyrm", "this wyrm")}.</p>`, actor);
    expect(byName).toContain("[world.ddb-monsters.selfMonster00001]{this wyrm}");
  });

  it("links other monsters found in the compendium by name", () => {
    const result = replaceMonsterALinks(`<p>A ${link(1003, "young-test-wyrm", "young")} wyrm.</p>`, actor);
    expect(result).toContain("{young}");
    expect(result).toContain("otherMonster0001");
    expect(result).not.toContain("selfMonster00001");
  });
});
