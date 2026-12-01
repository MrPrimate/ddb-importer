import DDBEnricherData from "../data/DDBEnricherData";
import type DDBItem from "../../item/DDBItem";

/**
 * Corpse Slayer (Explorer's Guide to Wildemount), one record per weapon: +1 (DDB's modifiers). A hit
 * against an undead creature deals an extra 1d8 damage of the weapon's type, on the parser's
 * restricted attack, which keeps the weapon's own damage ("deals an extra") and takes the weapon's
 * damage type for the die; the creature then has Disadvantage on saves against effects that turn
 * undead until the start of the wielder's next turn. A DMG firearm record loads its base firearm's
 * enricher with these added (`withFirearm`), keeping its magazine and Reload activities, and the
 * undead attack spends a shot as the ordinary one does.
 */
export default class CorpseSlayer extends DDBEnricherData {

  static UNDEAD = "Against Undead";

  /** The parser's name for the restricted attack, which effects link by before it is renamed. */
  static RESTRICTION = "Restriction: Against undead targets.";

  static turningEffect(): IDDBEffectHint {
    return {
      name: "Corpse Slayer: Turning",
      activityMatch: CorpseSlayer.RESTRICTION,
      options: {
        transfer: false,
        expiry: "sourceStart",
        description: "An undead creature hit by the weapon has Disadvantage on saving throws against effects that turn undead until the start of the wielder's next turn.",
      },
    };
  }

  /**
   * Renames the restricted attack, gives its untyped die the weapon's damage type, and clears the
   * parsed turn durations; on a firearm the undead attack spends a shot from the magazine.
   */
  static fixAttacks(data: IEnricherItems, spendShot = false): void {
    const system = data.system as { damage?: { base?: { types?: string[] } }; activities?: Record<string, I5eActivity> };
    const weaponTypes = [...(system.damage?.base?.types ?? [])];
    for (const activity of Object.values(system.activities ?? {})) {
      if (activity.type !== "attack") continue;
      const attack = activity as I5eAttackActivity;
      // fresh objects: the parser's activities can share their duration, damage and consumption
      attack.duration = { value: "", units: "inst", special: "", override: true } as I5eActivity["duration"];
      // matches a second pass too, once the attack carries its new name
      if (!(attack.name ?? "").startsWith("Restriction:") && attack.name !== CorpseSlayer.UNDEAD) continue;
      attack.name = CorpseSlayer.UNDEAD;
      attack.damage = {
        ...attack.damage,
        parts: (attack.damage?.parts ?? []).map((part) => (part.types?.length ? part : { ...part, types: weaponTypes })),
      };
      if (spendShot) {
        attack.consumption = {
          ...attack.consumption,
          targets: [{ type: "itemUses", target: "", value: "1", scaling: { mode: "", formula: "" } }],
        } as I5eActivity["consumption"];
      }
    }
  }

  /** The base firearm's enricher with the family's undead attack and turning effect. */
  static withFirearm(Firearm: EnricherConstructor): EnricherConstructor {
    // a mixin base must be a plain constructor type; the firearm classes are concrete
    const Base = Firearm as new (...args: ConstructorParameters<EnricherConstructor>) => DDBEnricherData;
    return class CorpseSlayerFirearm extends Base {

      override get activity(): IDDBActivityData {
        return { ...(super.activity ?? {}), additionalDamageIncludeBase: true };
      }

      override get effects(): IDDBEffectHint[] {
        return [...super.effects, CorpseSlayer.turningEffect()];
      }

      override get override(): IDDBOverrideData {
        const base = super.override ?? {};
        return {
          ...base,
          func: (args) => {
            base.func?.(args);
            const uses = foundry.utils.getProperty(args.enricher.data, "system.uses.max");
            CorpseSlayer.fixAttacks(args.enricher.data, Boolean(uses));
          },
        };
      }

    };
  }

  override get activity(): IDDBActivityData {
    return {
      additionalDamageIncludeBase: true,
    };
  }

  // the family's Varies root (an ammunition consumable) has no undead attack for the effect to ride
  override get effects(): IDDBEffectHint[] {
    return (this.ddbParser as DDBItem | undefined)?.parsingType === "weapon" ? [CorpseSlayer.turningEffect()] : [];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => CorpseSlayer.fixAttacks(enricher.data),
    };
  }

}
