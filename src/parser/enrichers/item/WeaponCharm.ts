import DDBEnricherData from "../data/DDBEnricherData";
import { riders } from "../data/SelfEnchant";
import { itemActivityId, itemFeature } from "./_ItemActivities";
import { permanentDuration, targetPatch, templatePatch, touchRange, weaponRestrictions } from "../data/ActivityShapes";

/**
 * Weapon Charms (Valda's Spire of Secrets: Player Pack 2), one record per charm: a Magic action
 * attaches the charm to a weapon (an enchantment, removed by deleting it), making it a magic weapon
 * that requires attunement. Blade: +1, +2 or +3 to attack and damage. Flame and Lightning Bolt: the
 * weapon's damage becomes Fire or Lightning, the bolt adding 1d6 Lightning. Quiver: no Loading.
 * Hook and Lance add the recall and the lunge to the weapon. Arrowhead (ignoring cover), Die
 * (exploding critical dice) and Flame's Burning are described: the importer never links an
 * enchantment's rider effects to an activity, so a rider activity can't apply Burning. The family
 * root keeps its parse.
 */
export default class WeaponCharm extends DDBEnricherData {

  static ATTACH = "Attach the Charm";
  static RECALL = "Recall the Weapon";
  static LUNGE = "Lunge";

  get recordName(): string {
    return this.ddbName;
  }

  get charm(): string | null {
    return (/^(Arrowhead|Blade|Die|Flame|Hook|Lance|Lightning Bolt|Quiver) Weapon Charm/).exec(this.recordName)?.[1] ?? null;
  }

  get bladeBonus(): string | null {
    return (/, \+(\d)$/).exec(this.recordName)?.[1] ?? null;
  }

  override get type(): IDDBActivityType | null {
    return this.charm ? DDBEnricherData.ACTIVITY_TYPES.ENCHANT : null;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.charm) return null;
    return {
      name: WeaponCharm.ATTACH,
      activationType: "action",
      activationCondition: "Attach the charm to a weapon, usually on its pommel; the same action removes it (delete the enchantment). The weapon becomes magical and requires attunement, and an already magic weapon must be attuned again (unattune it), before the charm's benefits apply. A weapon can have only one charm. On a firearm, whose damage is on its attack rather than the weapon, the Blade's damage bonus and the Flame or Lightning Bolt damage type are by hand",
      overrideActivation: true,
      noConsumeTargets: true,
      // the charm itself needs no attunement: the weapon it is attached to does
      requireMagic: false,
      data: {
        restrictions: weaponRestrictions({ allowMagical: true }),
        range: touchRange(),
        duration: permanentDuration(),
        target: targetPatch({
          type: "",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
      },
    };
  }

  get riderActivities(): IDDBAdditionalActivity[] {
    if (this.charm === "Hook") {
      return [itemFeature(WeaponCharm.RECALL, {
        activationType: "bonus",
        condition: "While the weapon is on the same plane of existence as you, it teleports to your hand",
      })];
    }
    if (this.charm === "Lance") {
      return [itemFeature(WeaponCharm.LUNGE, {
        condition: "Once on each of your turns, when you make a melee attack roll with the weapon against a creature you can see: lunge up to 15 feet toward it before the attack, without provoking Opportunity Attacks, even through the air (you fall after the attack if nothing holds you aloft)",
      })];
    }
    return [];
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return this.riderActivities;
  }

  // DDB marks each charm as needing attunement, but it is the charmed weapon that does
  override get override(): IDDBOverrideData | null {
    return this.charm ? { data: { "system.attunement": "" } } : null;
  }

  get charmChanges(): IActiveEffectChangeData[] {
    const helper = DDBEnricherData.ChangeHelper;
    switch (this.charm) {
      case "Flame":
        return [helper.overrideChange("fire", 30, "system.damage.base.types")];
      case "Lightning Bolt":
        return [
          helper.overrideChange("lightning", 30, "system.damage.base.types"),
          helper.unsignedAddChange(JSON.stringify({ number: 1, denomination: 6, bonus: "", types: ["lightning"] }), 20, "activities[attack].damage.parts"),
        ];
      case "Quiver":
        return [helper.subtractChange("lod", 20, "system.properties")];
      default:
        return [];
    }
  }

  get charmDescription(): string {
    switch (this.charm) {
      case "Arrowhead": return "Your ranged attacks with this weapon ignore Half Cover and Three-Quarters Cover.";
      case "Blade": return `A +${this.bladeBonus} bonus to attack and damage rolls with this weapon; if the weapon has its own bonus, the higher one applies.`;
      case "Die": return "When you score a Critical Hit with this weapon, each damage die that rolls its highest number adds another of that die, up to 5 extra dice.";
      case "Flame": return "The weapon deals Fire damage instead of its normal type. A creature or object it hits begins Burning for 1 minute; hitting a burning target again raises the burning damage one die step (d4, d6, d8, d10, d12).";
      case "Hook": return "While the weapon is on the same plane of existence as you, you can take a Bonus Action to teleport it to your hand.";
      case "Lance": return "Once on each of your turns, when you make a melee attack roll with this weapon against a creature you can see, you can lunge up to 15 feet toward it before the attack, without provoking Opportunity Attacks.";
      case "Lightning Bolt": return "The weapon deals Lightning damage instead of its normal type, and an extra 1d6 Lightning damage on a hit.";
      case "Quiver": return "The weapon ignores the Loading property, and ammunition you carry teleports into it when needed.";
      default: return "";
    }
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.charm) return [];
    const helper = DDBEnricherData.ChangeHelper;
    const riderIds = this.riderActivities.map((rider) => itemActivityId(rider.init!.name!));
    return [
      {
        type: "enchant",
        name: `${this.charm} Weapon Charm`,
        activityMatch: WeaponCharm.ATTACH,
        changes: [
          helper.overrideChange(`{} (${this.charm} Charm)`, 20, "name"),
          helper.addChange("mgc", 20, "system.properties"),
          helper.overrideChange("required", 20, "system.attunement"),
          // you choose between the charm's bonus and the weapon's own, so the higher (upgrade), set
          // directly as the magicalBonus hint would rename the weapon a second time
          ...(this.bladeBonus ? [helper.upgradeChange(this.bladeBonus, 20, "system.magicalBonus")] : []),
          ...this.charmChanges,
        ],
        ...(riderIds.length ? { data: { flags: { ddbimporter: riders({ activities: riderIds }) } } } : {}),
        // without these the Flame charm takes its Burning minute from the text
        options: { durationSeconds: null, expiry: null, description: this.charmDescription },
      },
    ];
  }

}
