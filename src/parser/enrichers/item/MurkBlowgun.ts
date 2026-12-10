import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemActivity, itemActivityId, itemProperty, weaponRange } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Murk Blowgun (The Griffon's Saddlebag: Book Two): ranged hits deal an extra 1d4 poison (DDB's). A
 * 20 on a ranged attack roll calls for a DC 13 Constitution save: poisoned, and incapacitated while
 * poisoned so, until the end of its next turn (Murk Venom). It can also be wielded as a magic club
 * (Club Strike).
 */
export default class MurkBlowgun extends WeaponProperties {

  static VENOM = "Murk Venom";

  static CLUB = "Club Strike";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty(MurkBlowgun.VENOM, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["con"], formula: "13" },
        condition: "You roll a 20 on a ranged attack roll with the blowgun",
        range: weaponRange(this),
        data: { duration: { value: "", units: "spec", special: "Until the end of its next turn", override: true } },
      }),
      itemActivity(MurkBlowgun.CLUB, DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
        activationType: "action",
        activationCondition: "Wielding the blowgun as a magic club (no ammunition). Your proficiency with clubs applies, not with blowguns: the roll takes the blowgun's, so adjust it if they differ",
        data: {
          attack: { ability: "str", type: { value: "melee", classification: "weapon" } },
          damage: { includeBase: false, parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, bonus: "@mod", types: ["bludgeoning"] })] },
          range: { value: "5", units: "ft", special: "", override: true },
          duration: instantDuration(),
        } as Partial<I5eActivity>,
        targetType: "creature",
        targetCount: "1",
      }, {
        generateAttack: true,
        generateRange: false,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Murk Blowgun: Murk Venom",
        activityMatch: MurkBlowgun.VENOM,
        statuses: ["Poisoned", "Incapacitated"],
        // incapacitated only while poisoned so: a creature immune to Poisoned takes neither
        data: {
          system: {
            conditions: DDBEnricherData.ChangeHelper.conditions({ o: "NOT", v: { k: "traits.ci.value", o: "has", v: "poisoned" } }),
          },
        },
        options: {
          transfer: false,
          durationSeconds: 6,
          expiry: "targetEnd",
          description: "Poisoned, and incapacitated while poisoned in this way, until the end of its next turn. Remove this whole effect if the poison ends early. Immunity to the Poisoned condition granted by another effect is not detected: remove Murk Venom by hand then.",
        },
      },
    ];
  }

  override async cleanup(): Promise<void> {
    // dnd5e picks the attack's ammunition from the last choice made for that activity, else the
    // blowgun's needles: the club swing spends none
    foundry.utils.setProperty(this.data, `flags.dnd5e.last.${itemActivityId(MurkBlowgun.CLUB)}.ammunition`, "");
  }

}
