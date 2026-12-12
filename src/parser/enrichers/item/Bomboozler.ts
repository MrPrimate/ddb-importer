import DDBEnricherData from "../data/DDBEnricherData";
import { itemCheck, itemFeature, itemProperty } from "./_ItemActivities";
import { rarityAtLeast, rarityValue } from "./_RarityTier";
import { activityRoll, activitySave, damagePatch, feetRange, instantDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Bomboozler (Heliana's Guide to Monster Hunting: Part 1): Caustic Calamity, the device's dawn use, is
 * thrown up to 60 feet: a 20-foot radius, DC 15 (Very Rare 16) Dexterity save, 4d6 acid, half on a
 * success. A creature that fails rolls on the biomantic table (Very Rare rolls twice): Biomantic
 * Effect rolls the d10 and offers the table's effects, a minute-long one ending on a Constitution save
 * at the end of each of the creature's turns. Very Rare's Trigger Warning plants the bomb instead,
 * disarmed with a DC 16 Dexterity (Sleight of Hand) check. DDB's unsuffixed record reads as Rare.
 */
export default class Bomboozler extends DDBEnricherData {

  static TABLE = "Biomantic Effect";

  get recordName(): string {
    return this.ddbName;
  }

  get dc(): string {
    return rarityValue(this.recordName, { rare: "15", "very rare": "16" });
  }

  get veryRare(): boolean {
    return rarityAtLeast(this.recordName, "very rare", "rare");
  }

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Caustic Calamity",
      activationType: "action",
      activationCondition: this.veryRare
        ? "Crush the phial and toss the device up to 60 feet, or a planted bomb (Trigger Warning) goes off. A new phial of ooze acid must be installed before the next use"
        : "Crush the phial and toss the device up to 60 feet. A new phial of ooze acid must be installed before the next use",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      noeffect: true,
      overrideTarget: true,
      data: {
        save: activitySave({ ability: ["dex"], dc: this.dc }),
        damage: damagePatch({ onSave: "half", parts: [DDBEnricherData.basicDamagePart({ number: 4, denomination: 6, types: ["acid"] })] }),
        range: feetRange("60"),
        target: targetPatch({
          type: "creature",
          count: "",
          choice: false,
          template: templatePatch({ count: "1", contiguous: false, type: "sphere", size: "20", units: "ft" }),
          override: true,
        }),
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const result = [
      itemFeature(Bomboozler.TABLE, {
        condition: this.veryRare
          ? "Each creature that failed the save: roll twice on the table, ignoring duplicates (a 10 rolls twice more, rerolling further 10s and duplicates), and apply only the rolled effects (the card selects the first effect by default)"
          : "Each creature that failed the save: roll on the table (a 10 rolls twice, rerolling further 10s and duplicates) and apply only the rolled effects (the card selects the first effect by default)",
        targetCreature: true,
        roll: activityRoll({ formula: "1d10", name: this.veryRare ? "Biomantic Table (roll twice)" : "Biomantic Table" }),
        effects: true,
      }),
      itemProperty("Biomantic Effect: End", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["con"], dc: this.dc },
        condition: "A creature under a 1-minute biomantic effect, at the end of each of its turns: a success ends the effect on it",
        noeffect: true,
      }),
      itemProperty("Dissolving Acid", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, types: ["acid"] })],
        condition: "A creature under the Dissolving biomantic effect, at the start of each of its turns",
        noeffect: true,
      }),
    ];
    if (this.veryRare) {
      result.push(
        itemFeature("Trigger Warning", {
          activationType: "action",
          condition: "Instead of throwing it, plant the bomb on a surface with a proximity trigger (0 to 20 feet; a DC 16 Dexterity (Stealth) check approaches unnoticed) or a timer (1 to 100 rounds, on initiative count 20). When it goes off, use Caustic Calamity",
        }),
        itemCheck("Trigger Warning: Disarm", {
          ability: "dex",
          skill: "slt",
          dc: "16",
          condition: "A creature disarms the planted bomb. On a failure it goes off and that creature automatically fails the save",
        }),
      );
    }
    return result;
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const minute = (name: string, description: string, extra: Partial<IDDBEffectHint> = {}): IDDBEffectHint => ({
      name: `Biomantic: ${name}`,
      activityMatch: Bomboozler.TABLE,
      options: { transfer: false, durationSeconds: 60, description: `${description} A Constitution save at the end of each of its turns ends this.` },
      ...extra,
    });
    const nextTurn = (status: string, roll: number): IDDBEffectHint => ({
      name: `Biomantic: ${status} (${roll})`,
      activityMatch: Bomboozler.TABLE,
      statuses: [status],
      options: { transfer: false, durationSeconds: 6, expiry: "sourceEnd" },
    });
    return [
      minute("No Healing (1)", "The creature can't regain hit points."),
      minute("Dissolving (2)", "The creature takes 2d6 acid damage at the start of each of its turns (Dissolving Acid)."),
      minute("Melded (3)", "The creature has Disadvantage on attack rolls.", {
        changes: [helper.disadvantageAttackChange()],
      }),
      nextTurn("Restrained", 4),
      nextTurn("Blinded", 5),
      minute("Phosphorescent (6)", "As faerie fire: attack rolls against the creature have Advantage, and it can't benefit from being Invisible.", {
        changes: [helper.upgradeChange("10", 20, "token.light.dim")],
        ac5eChanges: [helper.ac5eChange("1", 20, "flags.automated-conditions-5e.grants.attack.advantage")],
      }),
      minute("Hindered (7)", "As bane: subtract 1d4 from attack rolls and saving throws.", {
        changes: [
          ...["mwak", "rwak", "msak", "rsak"].map((type) => helper.signedAddChange("-1d4", 0, `system.rolls.attack.${type}.bonus`)),
          helper.signedAddChange("-1d4", 20, "system.rolls.ability.save.bonus"),
        ],
      }),
      minute("Shrunk (8)", "The creature is under the reduce effect of enlarge/reduce."),
      minute("Mouth Fused (9)", "The creature is under the effect of the zippit! spell."),
    ];
  }

}
