import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, litWeaponEnchantment } from "./_ItemActivities";
import { bonusActivation, durationPatch, instantDuration, selfEnchant, visibilityPatch, weaponRestrictions } from "../data/ActivityShapes";

/**
 * Dazzling Weapon (Eberron: Forge of the Artificer), one record per weapon: +1 (DDB's modifiers) and
 * DDB's 4 charges (1d4 at dawn) with the reaction's DC 15 Constitution save against Blinded. While
 * held, a Bonus Action makes it shed bright light in a 30-foot radius and dim light 30 feet beyond,
 * until extinguished as a Bonus Action: a self enchantment with the light as a rider, as the other lit
 * weapons. The family's root (an ammunition stub) gets no light.
 */
export default class DazzlingWeapon extends DDBEnricherData {

  static LIGHT = "Shed Light";

  // DDB's reaction save is built beside the light
  override get keepParsedActivities(): boolean {
    return true;
  }

  // DDB's own name, so a nickname cannot add the light to another weapon (a nickname without the
  // family word never reaches this enricher: the factory matches hints by the item's own name)
  get #isWeapon(): boolean {
    return this.data.type === "weapon"
      && String(foundry.utils.getProperty(this.ddbParser, "ddbName") ?? "").startsWith("Dazzling ");
  }

  /**
   * The parsed reaction save is kept, so it misses what the enricher gives the activities it builds:
   * hidden until attuned, as the official save, and aimed at the attacker that hit you.
   */
  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        if (!this.#isWeapon || enricher.data.type !== "weapon") return;
        const activities = (enricher.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
        for (const activity of Object.values(activities)) {
          if (activity.type !== "save") continue;
          // fresh objects: the parser's activities can share their range and target objects
          foundry.utils.setProperty(activity, "visibility.requireMagic", true);
          foundry.utils.setProperty(activity, "visibility.requireIdentification", true);
          activity.activation = {
            ...activity.activation,
            condition: "Immediately after being hit by an attack roll; the attacker makes the save",
          } as I5eActivity["activation"];
          activity.range = { override: true, value: null, units: "self", special: "" } as I5eActivity["range"];
          activity.duration = instantDuration();
          activity.target = {
            override: true,
            template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
            affects: { count: "1", type: "creature", choice: false, special: "The attacker that hit you" },
            prompt: false,
          } as I5eActivity["target"];
        }
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (!this.#isWeapon) return [];
    return [
      itemActivity(DazzlingWeapon.LIGHT, DDBEnricherData.ACTIVITY_TYPES.ENCHANT, {
        activationCondition: "While holding the weapon",
        noeffect: false,
        data: {
          enchant: selfEnchant(),
          restrictions: weaponRestrictions({ allowMagical: true }),
          duration: durationPatch({ units: "spec", value: "", special: "Until you extinguish it as a Bonus Action" }),
          visibility: visibilityPatch({ requireIdentification: true }),
        },
      }, { activationOverride: bonusActivation() }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.#isWeapon) return [];
    // an enricher's own effects stop the parser's status effect, so the save's Blinded is declared here
    const blinded: IDDBEffectHint = {
      name: "Blinded",
      statuses: ["Blinded"],
      activityMatch: "Save",
      options: { transfer: false, expiry: "targetEnd", description: "Blinded until the end of its next turn." },
    };
    return [blinded, ...litWeaponEnchantment({
      name: "Dazzling Weapon",
      activity: DazzlingWeapon.LIGHT,
      endName: "Extinguish Light",
      changes: [],
      light: { bright: 30, dim: 60 },
      description: "The weapon sheds bright light in a 30-foot radius and dim light for an additional 30 feet.",
    })];
  }

}
