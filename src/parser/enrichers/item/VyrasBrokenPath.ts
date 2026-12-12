import DDBEnricherData from "../data/DDBEnricherData";
import { dropAutoChanges, itemFeature } from "./_ItemActivities";
import { activityDuration, activityRange, attackPatch, damagePatch, selfEnchant, specialDuration, visibilityPatch } from "../data/ActivityShapes";

/**
 * Vyra's Broken Path (The Griffon's Saddlebag: Book Two): a cloak giving Advantage on Stealth checks
 * (DDB's effect) that a bonus action turns into a +3 longbow and back. DDB ships it as equipment, so
 * it is stubbed as a weapon whose attack is hidden in cloak form, and the Transform self-enchantment
 * makes it the longbow (martial ranged, 1d8 piercing, Ammunition, Heavy, Two-Handed, Slow), with
 * proficiency, as the attuned wielder has. Once per dawn, either form senses the creature types
 * present within 1 mile for 1 hour (DDB's use).
 *
 * DDB's Stealth Advantage is gated on the item still being the improvised cloak: dnd5e evaluates an
 * effect's own conditions against its item's prepared data, enchantments included (dnd5e 6.0+).
 *
 * Not automated: the bow's attacks ignoring half cover.
 */
export default class VyrasBrokenPath extends DDBEnricherData {

  static TRANSFORM = "Transform";

  static SENSE = "Sense the Region";

  override get documentStub(): IDDBDocumentStub {
    return {
      documentType: "weapon",
      parsingType: "weapon",
      systemType: { value: "improv", baseItem: "" },
    };
  }

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.ATTACK;
  }

  override get activity(): IDDBActivityData {
    return {
      noConsumeTargets: true,
      allowCritical: true,
      data: {
        // dnd5e reads melee or ranged from the weapon's type, which the bow form changes
        attack: attackPatch({ type: "", classification: "weapon" }),
        damage: damagePatch({ includeBase: true, parts: [] }),
        // a level range of 1 to 0 hides the attack at every level while the item is a cloak
        visibility: visibilityPatch({ minLevel: 1, maxLevel: 0 }),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: { name: VyrasBrokenPath.TRANSFORM, type: DDBEnricherData.ACTIVITY_TYPES.ENCHANT },
        build: { generateActivation: true, generateConsumption: false },
        overrides: {
          activationType: "bonus",
          activationCondition: "Break the cloak's clasp with a free hand: it becomes a +3 longbow in your hand. Speak its command phrase in Elvish to turn it back into the cloak",
          noConsumeTargets: true,
          noTemplate: true,
          targetType: "self",
          allowMagical: true,
          data: {
            enchant: selfEnchant(),
            duration: specialDuration("Until you speak the command phrase"),
          },
        },
      },
      itemFeature(VyrasBrokenPath.SENSE, {
        activationType: "action",
        condition: "While the cloak or bow is on your person: sense whether aberrations, celestials, dragons, elementals, fey, fiends, or undead are within 1 mile, and their type, but not their identity, location or number",
        charges: "1",
        range: activityRange({ units: "mi", value: "1" }),
        duration: activityDuration({ units: "hour", value: "1" }),
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      data: {
        system: {
          damage: {
            base: { number: 1, denomination: 4, types: ["bludgeoning"], bonus: "", custom: { enabled: false, formula: "" }, scaling: { number: 1 } },
          },
          range: { value: null, long: null, reach: 5, units: "ft" },
          magicalBonus: null,
          mastery: "",
        },
      },
      func: ({ enricher }) => {
        // the bow form carries the proficiency, rather than a custom weapon proficiency on the wearer
        dropAutoChanges(enricher.data, ["system.traits.weaponProf.custom"]);
        for (const effect of (enricher.data.effects ?? []) as I5eEffectData[]) {
          if (effect.name !== enricher.data.name) continue;
          foundry.utils.setProperty(effect, "system.conditions", DDBEnricherData.ChangeHelper.conditions({ k: "item.type.value", o: "exact", v: "improv" }));
          foundry.utils.setProperty(effect, "description", "While you wear the cloak (not in its longbow form), you have Advantage on Dexterity (Stealth) checks.");
        }
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Longbow Form",
        type: "enchant",
        activityMatch: VyrasBrokenPath.TRANSFORM,
        changes: [
          helper.overrideChange("{} (Longbow)", 20, "name"),
          helper.overrideChange("Revert to Cloak", 20, "activities[enchant].name"),
          helper.overrideChange("martialR", 20, "system.type.value"),
          helper.overrideChange("longbow", 20, "system.type.baseItem"),
          helper.overrideChange("slow", 20, "system.mastery"),
          helper.overrideChange("3", 20, "system.magicalBonus"),
          helper.overrideChange("1", 20, "system.proficient"),
          helper.overrideChange("arrow", 20, "system.ammunition.type"),
          helper.overrideChange("8", 20, "system.damage.base.denomination"),
          helper.unsignedAddChange("-bludgeoning", 20, "system.damage.base.types"),
          helper.unsignedAddChange("piercing", 20, "system.damage.base.types"),
          ...["mgc", "amm", "hvy", "two"].map((property) => helper.unsignedAddChange(property, 20, "system.properties")),
          helper.overrideChange("150", 20, "system.range.value"),
          helper.overrideChange("600", 20, "system.range.long"),
          // dnd5e prepares the attack's type from the improvised weapon before enchantments apply
          helper.overrideChange("ranged", 20, "activities[attack].attack.type.value"),
          helper.overrideChange("0", 20, "activities[attack].visibility.level.min"),
          helper.overrideChange("20", 20, "activities[attack].visibility.level.max"),
        ],
        options: {
          // otherwise the effect takes the transform activity's duration
          durationSeconds: null,
          expiry: null,
          description: "The cloak is a +3 longbow, with which you are proficient while attuned. Its ranged attacks ignore half cover.",
        },
      },
    ];
  }

}
