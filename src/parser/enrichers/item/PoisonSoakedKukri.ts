import DDBEnricherData from "../data/DDBEnricherData";
import { riders, toggleOffChanges } from "../data/SelfEnchant";
import utils from "../../../lib/Utils";
import { activitySave, damagePatch, durationPatch, instantDuration, limitedUses, selfEnchant, selfRange, specialActivation, targetPatch } from "../data/ActivityShapes";

/**
 * Poison Soaked Kukri (Stranger Things: Welcome to the Hellfire Club), as the Dagger of Venom: once per
 * dawn a Bonus Action coats the blade for 1 minute or until a hit, a self enchantment whose rider is
 * the Poison Save (DC 13 Constitution, 2d8 poison, Poisoned for 1 minute), which appears only while
 * the blade is coated; using the coat again wipes it off. The coat spends the item's use where DDB's
 * record carries one (live records do), else its own dawn use. The parser's always-visible save is
 * replaced.
 */
export default class PoisonSoakedKukri extends DDBEnricherData {

  static COAT_NAME = "Coat the Blade";

  static SAVE_ID = utils.namedIDStub("Poison Save", { prefix: "ddbItem" });

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const itemUses = Boolean(foundry.utils.getProperty(this.data, "system.uses.max"));
    return [
      {
        init: { name: PoisonSoakedKukri.COAT_NAME, type: DDBEnricherData.ACTIVITY_TYPES.ENCHANT },
        build: { generateActivation: true, generateConsumption: false },
        overrides: {
          activationType: "bonus",
          addItemConsume: itemUses,
          itemConsumeValue: "1",
          addActivityConsume: !itemUses,
          noTemplate: true,
          targetType: "self",
          allowMagical: true,
          data: {
            enchant: selfEnchant(),
            // the weapon's thrown range otherwise shows on coating your own blade
            range: selfRange(),
            duration: durationPatch({ units: "minute", value: "1", special: "Or until an attack with the blade hits a creature" }),
            ...(itemUses ? {} : { uses: limitedUses({ max: "1", period: "dawn" }) }),
          },
        },
      },
      {
        init: { name: "Poison Save", type: DDBEnricherData.ACTIVITY_TYPES.SAVE, id: PoisonSoakedKukri.SAVE_ID },
        build: {
          generateActivation: true,
          generateConsumption: false,
          generateSave: true,
          generateDamage: true,
          generateTarget: true,
          saveOverride: activitySave({ ability: ["con"], dc: "13" }),
          activationOverride: specialActivation("When a coated attack hits a creature; the coat then wipes off"),
          damageParts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 8, types: ["poison"] })],
          targetOverride: targetPatch({ type: "creature", count: "1", override: true }),
        },
        overrides: {
          noConsumeTargets: true,
          data: {
            damage: damagePatch({ onSave: "none" }),
            duration: instantDuration(),
          },
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Poisoned",
        activityMatch: "Poison Save",
        statuses: ["Poisoned"],
        options: {
          transfer: false,
          durationSeconds: 60,
        },
      },
      {
        name: "Poison Coat",
        type: "enchant",
        activityMatch: PoisonSoakedKukri.COAT_NAME,
        changes: [
          ...toggleOffChanges("Wipe Off Poison"),
          DDBEnricherData.ChangeHelper.overrideChange("{} On Hit: use the Poison Save activity.", 20, "activities[attack].description.chatFlavor"),
        ],
        data: {
          flags: {
            ddbimporter: riders({ activities: [PoisonSoakedKukri.SAVE_ID] }),
          },
        },
      },
    ];
  }

  // the coating's minute is the parse's duration for every activity; an attack has none
  override get override(): IDDBOverrideData {
    return {
      // the coat's dawn use survives a re-import, on the item's use or its own
      retainUseSpent: true,
      retainActivityUseSpent: true,
      func: ({ enricher }) => {
        const activities = (enricher.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
        for (const activity of Object.values(activities)) {
          if (activity.type !== "attack") continue;
          activity.duration = instantDuration();
        }
      },
    };
  }

}
