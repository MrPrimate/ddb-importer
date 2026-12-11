import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemHeal, itemProperty } from "./_ItemActivities";
import { rarityAtLeast } from "./_RarityTier";
import { activityDuration, activityRoll, activityTemplate, feetRange, instantDuration } from "../data/ActivityShapes";

/**
 * Ring of Fungal Symbiosis (Heliana's Guide to Monster Hunting: Part 2). Grow Mushrooms is the roll
 * after each long rest wearing the ring (a d4, Very Rare d6, twice, or four times while attuned); each
 * grown mushroom is an action to throw or eat, with DCs of 13 (Very Rare 16). Boomshroom, a 10-foot
 * sphere within 60 feet, a Dexterity save for 4d6 fire, half on a success; Bloomshroom heals 2d4 + 2
 * with Advantage on Constitution saves for a minute; Doomshroom, a Constitution save or baned for a
 * minute; Gloomshroom, darkvision 60 feet (30 more with darkvision) for an hour. Very Rare adds
 * Rheumshroom (a Constitution save or slowed for a minute), Zoomshroom (hasted for a minute, a d6 each
 * turn ending it on a 1) and, attuned, Fungal Plating: barkskin for 24 hours with 5 temporary hit
 * points at the start of each turn. DDB's unsuffixed record reads as Uncommon.
 */
export default class RingOfFungalSymbiosis extends DDBEnricherData {

  static BLOOM = "Bloomshroom";

  static DOOM = "Doomshroom";

  static GLOOM = "Gloomshroom";

  static RHEUM = "Rheumshroom";

  static ZOOM = "Zoomshroom";

  static PLATING = "Fungal Plating";

  get veryRare(): boolean {
    return rarityAtLeast(this.ddbName, "very rare", "uncommon");
  }

  get dc(): string {
    return this.veryRare ? "16" : "13";
  }

  thrown(name: string, options: Parameters<typeof itemProperty>[2]): IDDBAdditionalActivity {
    return itemProperty(name, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
      activationType: "action",
      template: activityTemplate({ type: "sphere", size: "10" }),
      range: feetRange("60"),
      ...options,
    });
  }

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get clearAutoStatusEffect(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const minute = { duration: activityDuration({ units: "minute", value: "1" }) } as Partial<I5eActivity>;
    const result: IDDBAdditionalActivity[] = [
      itemFeature("Grow Mushrooms", {
        condition: "You finish a long rest wearing the ring: roll twice (four times while attuned) for the mushrooms that grow on that limb. They last until your next long rest, and lose their magic 10 minutes after being plucked (plucking is part of the action to use one)",
        roll: activityRoll({ formula: this.veryRare ? "1d6" : "1d4", name: "Mushroom" }),
      }),
      this.thrown("Boomshroom", {
        save: { ability: ["dex"], dc: this.dc },
        damageParts: [DDBEnricherData.basicDamagePart({ number: 4, denomination: 6, types: ["fire"] })],
        onSave: "half",
        condition: "Throw the mushroom at a point you can see: it explodes in flames, igniting unattended flammable objects",
        noeffect: true,
        data: { duration: instantDuration() } as Partial<I5eActivity>,
      }),
      itemHeal(RingOfFungalSymbiosis.BLOOM, DDBEnricherData.basicDamagePart({ number: 2, denomination: 4, bonus: "2", types: ["healing"] }), {
        activationType: "action",
        condition: "Eat the mushroom",
        selfTarget: true,
        noeffect: false,
        data: minute,
      }),
      this.thrown(RingOfFungalSymbiosis.DOOM, {
        save: { ability: ["con"], dc: this.dc },
        condition: "Throw the mushroom at a point you can see: it bursts into purple spores",
        data: minute,
      }),
      itemFeature(RingOfFungalSymbiosis.GLOOM, {
        activationType: "action",
        condition: "Eat the mushroom",
        duration: activityDuration({ units: "hour", value: "1" }),
        effects: true,
      }),
    ];
    if (this.veryRare) {
      result.push(
        this.thrown(RingOfFungalSymbiosis.RHEUM, {
          save: { ability: ["con"], dc: this.dc },
          condition: "Throw the mushroom at a point you can see: it bursts into sticky, arthritis-inducing spores",
          data: minute,
        }),
        itemFeature(RingOfFungalSymbiosis.ZOOM, {
          activationType: "action",
          condition: "Eat the mushroom. At the start of each of your turns, roll a d6: on a 1 the haste ends and the wave of lethargy sweeps over you",
          duration: activityDuration({ units: "minute", value: "1" }),
          roll: activityRoll({ formula: "1d6", name: "Zoom" }),
          effects: true,
        }),
      );
      const plating = itemFeature(RingOfFungalSymbiosis.PLATING, {
        condition: "You finish a long rest wearing the ring while attuned: mycoprotein plates cover your body",
        duration: activityDuration({ units: "hour", value: "24" }),
        effects: true,
      });
      foundry.utils.setProperty(plating, "overrides.data.visibility.requireAttunement", true);
      result.push(plating);
    }
    return result;
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const applied = { transfer: false, durationSeconds: null, expiry: null };
    const saveEnds = "It repeats the saving throw at the end of each of its turns, ending the effect on a success.";
    const result: IDDBEffectHint[] = [
      {
        name: "Bloomshroom: Hardy",
        activityMatch: RingOfFungalSymbiosis.BLOOM,
        options: { ...applied, description: "Advantage on Constitution saving throws." },
        changes: [helper.advantageAbilitySaveChange("con")],
      },
      {
        name: "Baned",
        activityMatch: RingOfFungalSymbiosis.DOOM,
        options: { ...applied, description: `As the bane spell: subtract 1d4 from attack rolls and saving throws. ${saveEnds}` },
        changes: [
          ...["mwak", "rwak", "msak", "rsak"].map((attack) => helper.signedAddChange("-1d4", 20, `system.rolls.attack.${attack}.bonus`)),
          helper.signedAddChange("-1d4", 20, "system.rolls.ability.save.bonus"),
        ],
      },
      // two effects on the one activity: apply the one that fits the eater
      {
        name: "Gloomshroom: Darkvision",
        activityMatch: RingOfFungalSymbiosis.GLOOM,
        options: { ...applied, description: "Darkvision out to 60 feet, for a creature without darkvision." },
        changes: [helper.upgradeChange("60", 20, "system.attributes.senses.ranges.darkvision")],
      },
      {
        name: "Gloomshroom: Darkvision +30",
        activityMatch: RingOfFungalSymbiosis.GLOOM,
        options: { ...applied, description: "A creature that already has darkvision: its range increases by 30 feet." },
        changes: [helper.unsignedAddChange("30", 20, "system.attributes.senses.ranges.darkvision")],
      },
    ];
    if (this.veryRare) {
      result.push(
        {
          name: "Slowed",
          activityMatch: RingOfFungalSymbiosis.RHEUM,
          options: { ...applied, description: `As the slow spell: speed halved, -2 to AC and Dexterity saving throws, no reactions, an action or a bonus action on a turn (not both), one attack with the Attack action, and somatic spells may fail. ${saveEnds}` },
          changes: [
            helper.signedAddChange("-2", 20, "system.attributes.ac.bonus"),
            helper.signedAddChange("-2", 20, "system.abilities.dex.bonuses.save"),
            helper.movementMultiplierChange("0.5", 30),
          ],
        },
        {
          name: "Hasted",
          activityMatch: RingOfFungalSymbiosis.ZOOM,
          options: { ...applied, description: "As the haste spell: +2 AC, Advantage on Dexterity saving throws, doubled speed and an additional action each turn. Roll the d6 at the start of each of your turns." },
          changes: [
            helper.signedAddChange("2", 20, "system.attributes.ac.bonus"),
            helper.movementMultiplierChange("2", 30),
            helper.advantageAbilitySaveChange("dex"),
          ],
        },
        {
          name: RingOfFungalSymbiosis.PLATING,
          activityMatch: RingOfFungalSymbiosis.PLATING,
          options: { ...applied, description: "The barkskin spell's benefit (your AC can't be less than 16, no Concentration), and 5 temporary hit points at the start of each of your turns." },
          changes: [helper.upgradeChange("16", 20, "system.attributes.ac.min")],
        },
      );
    }
    return result;
  }

}
