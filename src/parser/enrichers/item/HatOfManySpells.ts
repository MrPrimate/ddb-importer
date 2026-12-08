import DDBEnricherData from "../data/DDBEnricherData";
import { castFallbacks, dropCastFallbacks, itemCast, itemCheck, itemFeature } from "./_ItemActivities";

/**
 * Hat of Many Spells (2024 Dungeon Master's Guide). Unknown Spell: an Intelligence (Arcana) check at
 * DC 10 plus the level of a Wizard spell you don't know, cast from your own slot; the spell level is
 * picked as the activity's scaling, as on the official item. A success casts the spell and the hat
 * can't do so again until a Short or Long Rest: DDB's one use, spent by the Unknown Spell Cast
 * activity rather than the check, since a failure leaves it. A failure rolls on the d100 table,
 * whose first band casts one of ten spells (a d10). Those casts are free and use the caster's own save DC and attack bonus; a spell missing
 * from the compendium leaves a free "Cast <Spell>" utility in its place.
 */
export default class HatOfManySpells extends DDBEnricherData {

  static RANDOM_SPELLS = [
    "Enlarge/Reduce",
    "Faerie Fire",
    "Fireball",
    "Gust of Wind",
    "Invisibility",
    "Lightning Bolt",
    "Phantasmal Force",
    "Polymorph",
    "Stinking Cloud",
  ];

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const check = itemCheck("Unknown Spell Check", {
      ability: "int",
      skill: "arc",
      dc: "10 + @scaling",
      self: true,
      activationType: "special",
      condition: "Expend a spell slot of the spell's level and pick that level as the scaling. On a success you cast the spell and use Unknown Spell Cast to spend the hat's use; on a failure roll a Random Effect",
    });
    foundry.utils.setProperty(check, "overrides.data.consumption.scaling", { allowed: true, max: "9" });
    return [
      check,
      itemFeature("Unknown Spell Cast", {
        condition: "After a successful Unknown Spell Check: you cast the spell with its normal casting time, and can't use this property again until you finish a Short or Long Rest",
        charges: "1",
      }),
      itemFeature("Random Effect", {
        condition: "After a failed Unknown Spell Check; on 01-50 roll a Random Spell",
        roll: { formula: "1d100", name: "Random Effect" },
      }),
      itemFeature("Random Spell", {
        condition: "1 Enlarge/Reduce (enlarge), 2 Enlarge/Reduce (reduce), 3 Faerie Fire, 4 Fireball, 5 Gust of Wind, 6 Invisibility (on yourself), 7 Lightning Bolt, 8 Phantasmal Force, 9 Polymorph, 10 Stinking Cloud",
        roll: { formula: "1d10", name: "Random Spell" },
      }),
      ...castFallbacks(HatOfManySpells.RANDOM_SPELLS.map((spell) => ({ spell, condition: "a Random Spell result, at your own spell save DC" }))),
      ...HatOfManySpells.RANDOM_SPELLS.map((spell) => itemCast(spell)),
    ];
  }

  override async cleanup(): Promise<void> {
    dropCastFallbacks(this, HatOfManySpells.RANDOM_SPELLS);
  }

}
