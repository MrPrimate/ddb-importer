import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemFeature, offMidiHitPath } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

const SPLIT = "Speak the command word while holding the halberd in two hands: it comes apart into the handaxe and the quarterstaff (swap the items by hand)";

const REFORM = "Speak the command word while holding the handaxe in one hand and the quarterstaff in the other: they reform into the halberd (swap the items by hand)";

/**
 * Splitter (The Griffon's Saddlebag: Book One), DDB's generic record and its Halberd, Handaxe and
 * Quarterstaff records. A Bonus Action splits the +3 halberd into a +1 handaxe and a +1 quarterstaff
 * (DDB's bonuses), both with the Light property, and back (Split or Reform, description only: the items are
 * swapped by hand). Halberd: rolling a 10 on its damage die saps the creature hit, Speed -10 for it and +10
 * for you until the start of your next turn (Sap Energy). Handaxe and quarterstaff wielded in different
 * hands: +1 AC (a disabled toggle) and the ability modifier on the Light extra attack (text). The handaxe
 * returns after a ranged attack (Returning); the quarterstaff deals Necrotic damage (its damage type).
 */
export default class Splitter extends WeaponProperties {

  static SAP = "Sap Energy";

  get form(): "halberd" | "handaxe" | "quarterstaff" | null {
    const match = (/\((Halberd|Handaxe|Quarterstaff)\)/).exec(this.recordName)?.[1];
    return match ? match.toLowerCase() as "halberd" | "handaxe" | "quarterstaff" : null;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity || !this.form) return [];
    const split = offMidiHitPath(itemFeature(this.form === "halberd" ? "Split the Halberd" : "Reform the Halberd", {
      activationType: "bonus",
      condition: this.form === "halberd" ? SPLIT : REFORM,
    }));
    if (this.form !== "halberd") return [split];
    return [
      split,
      offMidiHitPath(itemFeature(Splitter.SAP, {
        condition: "You hit a creature with the halberd and roll a 10 on the damage die: apply Sapped to it and Invigorated to yourself",
        targetCreature: true,
        rangeSpecial: "The creature hit",
        duration: activityDuration({ units: "round", value: "1" }),
        effects: true,
      })),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (this.stopDefaultActivity || !this.form) return [];
    if (this.form === "halberd") {
      return [
        {
          name: "Splitter: Sapped",
          activityMatch: Splitter.SAP,
          changes: [DDBEnricherData.ChangeHelper.movementBonusChange("-10")],
          options: { transfer: false, durationSeconds: 6, expiry: "sourceStart", description: "Your Speed is reduced by 10 feet until the start of the wielder's next turn." },
        },
        {
          name: "Splitter: Invigorated",
          activityMatch: Splitter.SAP,
          changes: [DDBEnricherData.ChangeHelper.movementBonusChange("10")],
          options: { transfer: false, durationSeconds: 6, expiry: "sourceStart", description: "Your Speed increases by 10 feet until the start of your next turn." },
        },
      ];
    }
    return [{
      name: "Splitter: Paired",
      changes: [DDBEnricherData.ChangeHelper.addChange("1", 20, "system.attributes.ac.bonus")],
      options: {
        transfer: true,
        disabled: true,
        description: "+1 bonus to AC while you wield the handaxe and the quarterstaff in different hands. Enable this effect on one of them while you do.",
      },
    }];
  }

  override get override(): IDDBOverrideData {
    if (this.form === "handaxe") {
      return {
        func: ({ enricher }) => {
          const system = enricher.data.system as { properties?: string[] };
          system.properties = [...new Set([...(system.properties ?? []), "lgt", "ret"])];
        },
      };
    }
    if (this.form === "quarterstaff") {
      return {
        data: { system: { damage: { base: { types: ["necrotic"] } } } },
        func: ({ enricher }) => {
          const system = enricher.data.system as { properties?: string[] };
          system.properties = [...new Set([...(system.properties ?? []), "lgt"])];
        },
      };
    }
    return {};
  }

}
