import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import WeaponProperties from "./_WeaponProperties";
import { castFallbacks, dropCastFallbacks, offMidiHitPath, setItemCastDetails, weaponStrike } from "./_ItemActivities";

/**
 * Arcanist's Bowstaff (The Griffon's Saddlebag: Book One, attunement by a creature with Intelligence
 * 17+): a +2 quarterstaff (DDB's bonus). Bow Form, a self-enchantment, makes it a longbow you are
 * proficient with (1d8 piercing, 150/600 feet, two-handed, no Heavy property, firing arrows of its own
 * so it needs no ammunition) until used again: the staff reverts after each shot. You can use your
 * Intelligence modifier for its attacks (Intelligence Strike, in either form). 8 charges, 1d6 + 2 back
 * at dawn (DDB's): right after an attack roll with it as part of the Attack action, a bonus action
 * and a charge cast magic missile (DDB's cast).
 */
export default class ArcanistsBowstaff extends WeaponProperties {

  static FORM = "Bow Form";

  get itemActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    const intelligence = weaponStrike("Intelligence Strike", {
      parts: [],
      condition: "An attack with the staff, or with the bow in its Bow Form, using your Intelligence modifier",
      requireMagic: true,
    });
    foundry.utils.setProperty(intelligence, "overrides.data.attack.ability", "int");
    return [
      {
        init: { name: ArcanistsBowstaff.FORM, type: DDBEnricherData.ACTIVITY_TYPES.ENCHANT },
        build: { generateActivation: true, generateConsumption: false },
        overrides: {
          activationType: "special",
          activationCondition: "Whenever you attack with the staff: it curves into a longbow for a ranged attack, reverting to a staff after the arrow hits or misses (use this again)",
          noConsumeTargets: true,
          noTemplate: true,
          targetType: "self",
          allowMagical: true,
          data: {
            enchant: { self: true },
            visibility: { requireMagic: true },
          },
        },
      },
      intelligence,
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (this.stopDefaultActivity) return [];
    const helper = DDBEnricherData.ChangeHelper;
    return [{
      name: "Longbow Form",
      type: "enchant",
      activityMatch: ArcanistsBowstaff.FORM,
      changes: [
        helper.overrideChange("{} (Longbow)", 20, "name"),
        helper.overrideChange("Revert to Quarterstaff", 20, "activities[enchant].name"),
        helper.overrideChange("martialR", 20, "system.type.value"),
        helper.overrideChange("longbow", 20, "system.type.baseItem"),
        helper.overrideChange("slow", 20, "system.mastery"),
        helper.overrideChange("1", 20, "system.proficient"),
        helper.overrideChange("8", 20, "system.damage.base.denomination"),
        helper.overrideChange("150", 20, "system.range.value"),
        helper.overrideChange("600", 20, "system.range.long"),
        helper.overrideChange("ranged", 20, "activities[attack].attack.type.value"),
        helper.unsignedAddChange("-ver", 20, "system.properties"),
        helper.unsignedAddChange("two", 20, "system.properties"),
        helper.unsignedAddChange("-bludgeoning", 20, "system.damage.base.types"),
        helper.unsignedAddChange("piercing", 20, "system.damage.base.types"),
      ],
      options: {
        durationSeconds: null,
        expiry: null,
        description: "The staff is a longbow you are proficient with, without the Heavy property, firing glowing arrows of its own. It reverts to a quarterstaff after the arrow hits or misses.",
      },
      data: { _id: utils.namedIDStub("Longbow Form", { prefix: "ench", postfix: "ef" }) },
    }];
  }

  // fallbacks for DDB's casts, dropped in cleanup when the spell links
  get castFallbackActivities(): IDDBAdditionalActivity[] {
    return castFallbacks([{ spell: "Magic Missile", charges: 1, activationType: "bonus", condition: "Immediately after you make an attack roll with the staff as part of the Attack action" }])
      .map(offMidiHitPath);
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    return [...this.itemActivities, ...this.castFallbackActivities];
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      "Magic Missile": { activation: { type: "bonus", value: 1, condition: "Immediately after you make an attack roll with the staff as part of the Attack action. The darts fire from the bow or the staff" } },
    });
    dropCastFallbacks(this, ["Magic Missile"]);
    // dnd5e reads an attack's allowed types from its source data, so an empty type follows the item
    // into Bow Form instead of staying melee
    for (const activity of Object.values(this.data.system?.activities ?? {}) as I5eActivity[]) {
      if (activity.type === "attack") foundry.utils.setProperty(activity, "attack.type.value", "");
    }
  }

}
